import os
import sys
import cv2
import numpy as np
import cvzone
import requests
import datetime
import time
import json
import threading
import cctv as cctv_file
import torch
import logger
import sys
from flask import Response, jsonify, request
from ultralytics import YOLO
from dotenv import load_dotenv
from collections import deque
from threading import Event
from apscheduler.schedulers.background import BackgroundScheduler

PROTECTED_FOLDER = "./data/lines"
if not os.path.exists(PROTECTED_FOLDER):
    os.makedirs(PROTECTED_FOLDER)
    
SETTINGS_FOLDER = "./data/settings"
if not os.path.exists(SETTINGS_FOLDER):
    os.makedirs(SETTINGS_FOLDER)

if getattr(sys, 'frozen', False):
    base_path = sys._MEIPASS
    dotenv_path = os.path.join(sys._MEIPASS, '.env')
else:
    base_path = os.path.dirname(os.path.abspath(__file__))
    dotenv_path = os.path.join(base_path, '.env')

load_dotenv(dotenv_path)

scheduler_logger = logger.get_feature_logger("scheduler")
stream_logger = logger.get_feature_logger("stream")
visitor_logger = logger.get_feature_logger("visitor")
hardware_logger = logger.get_feature_logger("hardware")

def load_settings(user_id):
    SETTINGS_FILE = os.path.join(SETTINGS_FOLDER, f"{user_id}_settings.json")
    
    if os.path.exists(SETTINGS_FILE):
        with open(SETTINGS_FILE, "r") as file:
            return json.load(file)
    return {"use_gpu": False}

def save_settings(settings, user_id):
    SETTINGS_FILE = os.path.join(SETTINGS_FOLDER, f"{user_id}_settings.json")
    
    with open(SETTINGS_FILE, "w") as file:
        json.dump(settings, file, indent=4)
        
def get_gpu():
    user_id = request.headers.get("x-user-id")
    settings = load_settings(user_id)
    return jsonify({"success": True, "data": settings})

def set_gpu():
    data = request.get_json()
    user_id = request.headers.get("x-user-id")
    
    if not is_cuda_available():
        return jsonify({"success": False, "message": "CUDA and CUDNN not installed"})
    
    if "use_gpu" not in data or not isinstance(data["use_gpu"], bool):
        return jsonify({"success": False, "message": "Invalid request data"})

    settings = load_settings(user_id)
    settings["use_gpu"] = data["use_gpu"]
    save_settings(settings, user_id)
    
    if settings["use_gpu"]:
        hardware_logger.info("GPU mode enabled for user %s ", user_id)
        return jsonify({"success": True, "message": "GPU mode enabled for better performance", "use_gpu": True})
    else:
        hardware_logger.info("GPU mode disabled for user %s ", user_id)
        return jsonify({"success": True, "message": "Switched to CPU mode", "use_gpu": False})

def resource_path(relative_path):
    try:
        base_path = sys._MEIPASS
    except AttributeError:
        base_path = os.path.abspath(".")
    return os.path.join(base_path, relative_path)
    
def is_cuda_available():
    try:
        return torch.cuda.is_available()
    except:
        return False

def load_model(user_id):
    settings = load_settings(user_id)
    use_gpu = settings.get("use_gpu", False)
    
    if is_cuda_available() and use_gpu:
        return YOLO(resource_path("yolo_model/best.engine"))
    else:
        return YOLO(resource_path("yolo_model/best.onnx"))

def get_user_file(userId):
    return os.path.join(PROTECTED_FOLDER, f"{userId}_lines.json")

def load_lines(userId, cctv_name):
    user_file = get_user_file(userId)

    if not os.path.exists(user_file):
        return [], [], "", ""

    try:
        with open(user_file, "r") as f:
            data = json.load(f)
            if isinstance(data, list):
                for cctv in data:
                    if cctv.get("name") == cctv_name:
                        encrypted_link = cctv.get("link", "")
                        decrypted_link = cctv_file.decrypt(encrypted_link) if isinstance(encrypted_link, str) else ""

                        return (
                            cctv.get("entryLine", []), 
                            cctv.get("exitLine", []), 
                            cctv.get("name", ""),  
                            decrypted_link,
                            cctv.get("status", False) 
                        )
    except (json.JSONDecodeError, FileNotFoundError):
        pass 

    return [], [], "", ""

def is_crossing_line(x1, y1, x2, y2, cx, cy, prev_cx, prev_cy):
    if x2 - x1 != 0:  
        m = (y2 - y1) / (x2 - x1)
        c = y1 - (m * x1)
        
        y_line_prev = m * prev_cx + c
        y_line_now = m * cx + c

        offset = 10
        
        return (prev_cy < y_line_prev + offset and cy > y_line_now - offset) or (prev_cy > y_line_prev - offset and cy < y_line_now + offset)
    
    return False 

enter_counts = {}
exit_counts = {}

video_sources = {}
stream_running = {}
caps = {}
lock = threading.Lock()
frame_events = {} 

import logging
logging.basicConfig(level=logging.DEBUG)

def start_stream(cctv_name, user_id):
    global caps, stream_running, enter_counts, exit_counts
    
    with lock:
        if cctv_name in stream_running and stream_running[cctv_name]:
            return
        
    model = load_model(user_id)
    names = "person"
    
    entryLine, exitLine, name, link, status = load_lines(user_id, cctv_name)
    
    if not status:
        with lock:
            stream_running[cctv_name] = False
        return
    
    if cctv_name not in frame_events:
        frame_events[cctv_name] = Event()

    if len(entryLine) != 2 or len(exitLine) != 2:
        with lock:
            stream_running[cctv_name] = False
        return
    
    x1enter, y1enter, x2enter, y2enter = entryLine[0]["x"], entryLine[0]["y"], entryLine[1]["x"], entryLine[1]["y"]
    x1exit, y1exit, x2exit, y2exit = exitLine[0]["x"], exitLine[0]["y"], exitLine[1]["x"], exitLine[1]["y"]
    
    with lock:  
        stream_running[cctv_name] = True 
        enter_counts[cctv_name] = 0
        exit_counts[cctv_name] = 0
        
    if cctv_name in caps:
        caps[cctv_name].release()
        with lock:
            del caps[cctv_name]
            
    stream_logger.info("Trying to open stream for CCTV %s at link %s", cctv_name, link)        
    cap = cv2.VideoCapture(link)
    if not cap.isOpened():
        with lock:
            stream_running[cctv_name] = False
        return
    
    caps[cctv_name] = cap
    prev_positions = {}
    enter = []
    exit = []
    inp = deque(maxlen=500)
    exp = deque(maxlen=500)
    counted_in_ids = deque(maxlen=500)
    counted_out_ids = deque(maxlen=500)
    
    last_sent_time = time.time()
    last_hour = datetime.datetime.now().hour
    
    try:  
        while stream_running.get(cctv_name, False):
            with lock:
                if not stream_running.get(cctv_name, False):  
                    break
                
            ret, frame = cap.read()
            if not ret:
                with lock:
                    stream_running[cctv_name] = False  
                time.sleep(2) 
                cap.release()
                cap = cv2.VideoCapture(link)  
                with lock:
                    stream_running[cctv_name] = True 
                continue
            
            results = model.track(frame, task="detect", persist=True, classes=0, conf=0.4, tracker="bytetrack.yaml")

            if results[0].boxes is not None and results[0].boxes.id is not None:  
                boxes, class_ids, track_ids, confidences = [], [], [], []
                if(is_cuda_available()):     
                    boxes = results[0].boxes.xyxy.int().cuda().tolist()  # Bounding boxes
                    class_ids = results[0].boxes.cls.int().cuda().tolist()  # Class IDs
                    track_ids  = results[0].boxes.id.int().cuda().tolist()  # Track IDs
                    confidences = results[0].boxes.conf.cuda().tolist()  # Confidence score
                else:
                    boxes = results[0].boxes.xyxy.int().cpu().tolist()  # Bounding boxes
                    class_ids = results[0].boxes.cls.int().cpu().tolist()  # Class IDs
                    track_ids  = results[0].boxes.id.int().cpu().tolist()  # Track IDs
                    confidences = results[0].boxes.conf.cpu().tolist()  # Confidence score

                for box, class_id, track_id, conf in zip(boxes, class_ids, track_ids, confidences):
                    c = names[class_id]
                    x1, y1, x2, y2 = box
                    cx = int(x1 + x2) // 2
                    cy = int(y1 + y2) // 2
                    
                    unique_id = f"{cctv_name}_{track_id}"
                    
                    prev_cx, prev_cy = prev_positions.get(unique_id, (cx, cy))
                    prev_positions[unique_id] = (cx, cy)
                        
                    # Person In
                    if is_crossing_line(x1enter, y1enter, x2enter, y2enter, cx, cy, prev_cx, prev_cy):
                        inp.append(unique_id)
                        if unique_id in inp and unique_id not in exp:
                            cv2.circle(frame, (cx, cy), 4, (255, 0, 0), -1)
                            cv2.rectangle(frame, (x1, y1), (x2, y2), (255, 0, 0), 2)
                            cvzone.putTextRect(frame, f'{track_id}', (x1, y2), 1, 1)
                            cvzone.putTextRect(frame, f'{c}', (x1, y1), 1, 1)
                            if enter.count(unique_id) == 0 and unique_id not in counted_in_ids:
                                enter.append(unique_id)
                                counted_in_ids.append(unique_id)

                    # Person Out
                    if is_crossing_line(x1exit, y1exit, x2exit, y2exit, cx, cy, prev_cx, prev_cy):
                        exp.append(unique_id) 
                        if unique_id in exp and unique_id not in inp:
                            cv2.circle(frame, (cx, cy), 4, (0, 0, 255), -1)
                            cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 2)
                            cvzone.putTextRect(frame, f'{track_id}', (x1, y2), 1, 1)
                            cvzone.putTextRect(frame, f'{c}', (x1, y1), 1, 1)
                            if exit.count(unique_id) == 0 and unique_id not in counted_out_ids: 
                                exit.append(unique_id)
                                counted_out_ids.append(unique_id)
                                
            cv2.line(frame, (int(x1enter), int(y1enter)), (int(x2enter), int(y2enter)), (255, 0, 0), 2) 
            cv2.line(frame, (int(x1exit), int(y1exit)), (int(x2exit), int(y2exit)), (0, 0, 255), 2) 
            
            enter_counts[cctv_name] = len(enter)
            exit_counts[cctv_name] = len(exit)
            
            # Send Data to Express Route
            if time.time() - last_sent_time >= 5:
                threading.Thread(
                    target=send_data_to_backend, 
                    args=(user_id, enter_counts[cctv_name], exit_counts[cctv_name], cctv_name)
                ).start()
                enter_counts[cctv_name] = 0
                exit_counts[cctv_name] = 0
                enter = []
                exit = []
                last_sent_time = time.time() 
            
            if datetime.datetime.now().hour != last_hour:
                last_hour = datetime.datetime.now().hour
            
            frame = cv2.resize(frame, (640, 480))
            _, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 70])  
            frame_data = buffer.tobytes()
            
            with lock:
                caps[cctv_name] = frame_data
            frame_events[cctv_name].set() 
            
    except Exception as e:
        stream_running[cctv_name] = False
        time.sleep(5) 
        stream_logger.exception("Error to open stream for CCTV %s with error: %s", cctv_name, e)
        
    finally:
        cap.release()
        with lock:
            stream_running[cctv_name] = False
            stream_logger.info("Stream %s stopped", cctv_name)
            if cctv_name in caps:
                del caps[cctv_name]
            if cctv_name in stream_running:
                del stream_running[cctv_name]
            if cctv_name in enter_counts:
                del enter_counts[cctv_name]
            if cctv_name in exit_counts:
                del exit_counts[cctv_name]  
            if cctv_name in frame_events:
                del frame_events[cctv_name]   

def generate_frames(cctv_name):
    while True:
        try:
            with lock:
                if cctv_name not in stream_running or not stream_running[cctv_name]:
                    break

            if cctv_name in frame_events:
                event_set = frame_events[cctv_name].wait(timeout=5)
                if event_set:
                    frame_events[cctv_name].clear()
                else:
                    continue
            
            with lock:
                if cctv_name in caps and caps[cctv_name] is not None:
                    frame_data = caps[cctv_name]
                    yield (b'--frame\r\n'
                           b'Content-Type: image/jpeg\r\n\r\n' + frame_data + b'\r\n')
                else:
                    raise KeyError("Stream stopped")
        
        except KeyError: 
            error_frame = create_black_frame("Stream stopped")
            _, buffer = cv2.imencode('.jpg', error_frame)
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + buffer.tobytes() + b'\r\n')
            break
        
        except Exception as e:
            break
      
def video_feed():
    cctv_name = request.args.get("cctvName")
    
    if not cctv_name:
        return jsonify({"success": False, "message": "CCTV name is required"}), 400
    
    if cctv_name not in stream_running or not stream_running[cctv_name]:
        return jsonify({"success": False, "message": f"Stream for {cctv_name} is not running"}), 404
    
    try:
        stream_logger.info("Streaming for %s", cctv_name)
        return Response(generate_frames(cctv_name), mimetype='multipart/x-mixed-replace; boundary=frame', headers={"Cache-Control": "no-cache", "Pragma": "no-cache"})

    except Exception as e:
        return jsonify({"success": False, "message": "An error occurred while processing the video feed"})

# Sent data to database
def send_data_to_backend(user_id, enter, out, cctv_name):
    current_time = datetime.datetime.now()
    date = current_time.strftime("%Y-%m-%d")
    hour = current_time.hour

    payload = {
        "userId": user_id,
        "date": date,
        "cctvName": cctv_name,
        "hour": hour,
        "visitorIn": enter,
        "visitorOut": out
    }

    try:
        postUrl = os.getenv("EXPRESS_URL")
        response = requests.patch(f"{postUrl}/api/visitor/update", json=payload, timeout=4)
        
        if response.status_code == 200:
            visitor_logger.info("Patch success for user %s in %s at hour %d", user_id[:6], cctv_name, hour)
        else:
            cctv_list = cctv_file.load_cctv_data(user_id) 
            cctv_names = [cctv.get("name") for cctv in cctv_list if "name" in cctv] 
            payload_post = {
                "userId": user_id,
                "date": date,
                "cctvNames": cctv_names
            }
            requests.post(f"{postUrl}/api/visitor/post-visitor-data", json=payload_post)
            visitor_logger.info("Post success for user %s in %s at hour %d", user_id[:6], cctv_name, hour)
      
    except Exception as e:
        visitor_logger.error("Error sending data to backend for user %s in %s at hour %d: %s", user_id[:6], cctv_name, hour, e)

from concurrent.futures import ThreadPoolExecutor
executor = ThreadPoolExecutor(max_workers=8)
        
def stop_all_video_feed():
    user_id = request.headers.get("x-user-id")
    
    global stream_running
    cctv_list = cctv_file.load_cctv_data(user_id) 
    for cctv in cctv_list:
        if "status" in cctv:
            cctv["status"] = False    
    cctv_file.save_cctv_data(user_id, cctv_list)
    
    with lock:
        active_streams = [status for status in stream_running.values() if status]
        if not active_streams:
            logging.warning("All video feeds are already stopped at user %s", user_id[:6])
            return jsonify({"success": False, "message": "All video feeds are already stopped"})
        for cctv_name in list(stream_running.keys()):
            stream_running[cctv_name] = False
        logging.info("All video feeds stopped at user %s", user_id[:6])
        return jsonify({"success": True, "message": "All video feeds stopped"})
            
def stop_video_feed_by_name():    
    user_id = request.headers.get("x-user-id")
    cctv_name = request.args.get("cctvName")
    
    cctv_list = cctv_file.load_cctv_data(user_id) 
    
    for cctv in cctv_list:
        if cctv.get("name") == cctv_name:
            cctv["status"] = False
                    
    cctv_file.save_cctv_data(user_id, cctv_list)
    
    global stream_running
    with lock:
        if cctv_name in stream_running and stream_running[cctv_name]:
            stream_running[cctv_name] = False
            time.sleep(0.1)
            return jsonify({"success": True, "message": f"Video feed for {cctv_name} stopped"})
        elif cctv_name not in stream_running:
            return jsonify({"success": False, "message": f"Video feed for {cctv_name} is already stopped"})
        
    return jsonify({"success": False, "message": f"Video feed for {cctv_name} not found"})
        
def start_all_video_feed():
    user_id = request.headers.get("x-user-id")
    
    global stream_running
    cctv_list = cctv_file.load_cctv_data(user_id) 
    for cctv in cctv_list:
        if "status" in cctv:
            cctv["status"] = True 
    cctv_file.save_cctv_data(user_id, cctv_list)
    
    with lock:
        for cctv in cctv_list:
            cctv_name = cctv.get("name")
            if cctv_name and not stream_running.get(cctv_name, False): 
                executor.submit(start_stream, cctv_name, user_id)
                time.sleep(0.05)
        logging.info("All video feeds started at user %s", user_id)
        return jsonify({"success": True, "message": "All video feeds started"})
    logging.warning("All video feeds are already started at user %s", user_id,)   
    return jsonify({"success": False, "message": "All video feeds are already started"})
    
def start_video_feed_by_name(cctv_name, user_id):
    global stream_running
    
    with lock: 
        executor.submit(start_stream, cctv_name, user_id)       
        
def create_black_frame(message="Error"):
    frame = np.zeros((640, 640, 3), dtype=np.uint8)  
    font = cv2.FONT_HERSHEY_COMPLEX
    font_scale = 0.4
    font_thickness = 1
    text_size = cv2.getTextSize(message, font, font_scale, font_thickness)[0]
    text_x = (frame.shape[1] - text_size[0]) // 2
    text_y = (frame.shape[0] + text_size[1]) // 2
    cv2.putText(frame, message, (text_x, text_y), font, font_scale, (255, 255, 255), font_thickness)
    
    return frame

def generate_video_for_line(user_id, cctv_name):
    entryLine, exitLine, name, link, status = load_lines(user_id, cctv_name)
    
    cap = cv2.VideoCapture(link)

    if not cap.isOpened():
        error_frame = create_black_frame("CCTV link is invalid, cannot start stream")
        _, buffer = cv2.imencode('.jpg', error_frame)
        yield (b'--frame\r\n'b'Content-Type: image/jpeg\r\n\r\n' + buffer.tobytes() + b'\r\n')
        time.sleep(0.03)
        return
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break

        _, buffer = cv2.imencode('.jpg', frame)
        yield (b'--frame\r\n'b'Content-Type: image/jpeg\r\n\r\n' + buffer.tobytes() + b'\r\n')
        time.sleep(0.03)
    
    cap.release()
    
def stop_scheduler(user_id):
    try:
        global stream_running
        with lock:
            for cctv_name in stream_running:
                stream_running[cctv_name] = False
        scheduler_logger.info("Scheduler stopped at user %s", user_id[:6])
    except Exception as e:
        scheduler_logger.exception("Error in stop_scheduler: %s", e)

def start_scheduler(user_id):
    try:
        global stream_running
        cctv_list = cctv_file.load_cctv_data(user_id) 
        cctv_names = [cctv.get("name") for cctv in cctv_list if "name" in cctv] 
        with lock:
            for cctv_name in cctv_names:
                executor.submit(start_stream, cctv_name, user_id)
                time.sleep(0.05)
        scheduler_logger.info("Scheduler started at user %s", user_id[:6])
    except Exception as e:
        scheduler_logger.exception("Error in start_scheduler: %s", e)

# Scheduler 
scheduler = BackgroundScheduler()
scheduler.start()

def get_settings_file(user_id):
    return os.path.join(SETTINGS_FOLDER, f"{user_id}_settings.json")

def load_status_autorun(user_id):
    settings_file = get_settings_file(user_id)

    os.makedirs(SETTINGS_FOLDER, exist_ok=True)

    if os.path.exists(settings_file):
        with open(settings_file, "r") as file:
            settings = json.load(file)
        
        autorun = settings.get("autorun", False)
        
        if "autorun" not in settings:
            settings["autorun"] = autorun
            with open(settings_file, "w") as file:
                json.dump(settings, file, indent=4)

        return autorun
    
    settings = {"autorun": False}
    with open(settings_file, "w") as file:
        json.dump(settings, file, indent=4)

    return False

def load_schedule(user_id):
    settings_file = get_settings_file(user_id)

    os.makedirs(SETTINGS_FOLDER, exist_ok=True)

    default_start = "10:00"
    default_stop = "23:00"
    
    if os.path.exists(settings_file):
        with open(settings_file, "r") as file:
            settings = json.load(file)
        
        start_time = settings.get("start_time", default_start)
        stop_time = settings.get("stop_time", default_stop)
        
        if "start_time" not in settings or "stop_time" not in settings:
            settings["start_time"] = start_time
            settings["stop_time"] = stop_time
            with open(settings_file, "w") as file:
                json.dump(settings, file, indent=4)

        return start_time, stop_time

    settings = {"start_time": default_start, "stop_time": default_stop}
    with open(settings_file, "w") as file:
        json.dump(settings, file, indent=4)

    return default_start, default_stop

def save_schedule(user_id, start_time, stop_time):
    settings_file = get_settings_file(user_id)
    settings = {}
    if os.path.exists(settings_file):
        with open(settings_file, "r") as file:
            settings = json.load(file)
    
    settings["start_time"] = start_time
    settings["stop_time"] = stop_time
    
    with open(settings_file, "w") as file:
        json.dump(settings, file, indent=4)
        
    scheduler_logger.info("Schedule saved for user %s at %s and stop at %s", user_id[:6], start_time, stop_time)
        
def apply_schedule(user_id):
    autorun = load_status_autorun(user_id)
    
    if not autorun:
        scheduler.remove_all_jobs()  
        logging.info("Autorun disabled for user %s. All jobs removed.", user_id[:6])
        return
    
    start_time, stop_time = load_schedule(user_id)
    start_time = datetime.datetime.strptime(start_time, "%H:%M").time()
    stop_time = datetime.datetime.strptime(stop_time, "%H:%M").time()
    
    scheduler.remove_all_jobs()
    scheduler.add_job(start_scheduler, "cron", hour=start_time.hour, minute=start_time.minute, args=[user_id])
    scheduler.add_job(stop_scheduler, "cron", hour=stop_time.hour, minute=stop_time.minute, args=[user_id])
    
    scheduler_logger.info("Scheduled start for user %s at %s and stop at %s", user_id[:6], start_time, stop_time)
    
def disable_schedule(user_id):
    scheduler.remove_all_jobs()
    scheduler_logger.info("Scheduler removed for user %s because user logged out", user_id[:6])
    
def set_autorun():
    user_id = request.headers.get("x-user-id")
    
    if not user_id:
        return jsonify({"error": "Missing user ID"}), 400
    
    data = request.get_json() 
    
    settings_file = get_settings_file(user_id)
    settings = {}
    if os.path.exists(settings_file):
        with open(settings_file, "r") as file:
            settings = json.load(file)
    
    settings["autorun"] = data.get("autorun", False)
    
    with open(settings_file, "w") as file:
        json.dump(settings, file, indent=4)
        
    apply_schedule(user_id) 
    scheduler_logger.info("Auto run updated for user %s", user_id[:6])
    return jsonify({"success": True, "message": "Auto start updated successfully", "autorun": settings["autorun"]})

def get_autorun():
    user_id = request.headers.get("x-user-id")
    if not user_id:
        return jsonify({"error": "Missing user ID"}), 400
    
    autorun = load_status_autorun(user_id)
    return jsonify({"success": True, "message": "Auto start loaded", "autorun": autorun})
    
def get_schedule():
    user_id = request.headers.get("x-user-id")
    if not user_id:
        return jsonify({"error": "Missing user ID"}), 400
    
    start_time, stop_time = load_schedule(user_id)
    return jsonify({"success": True, "message": "Schedule loaded","start_time": start_time, "stop_time": stop_time})

def set_schedule():
    user_id = request.headers.get("x-user-id")
    if not user_id:
        return jsonify({"error": "Missing user ID"}), 400
    
    data = request.get_json()
    new_start = data.get("start_time", "10:00")
    new_stop = data.get("stop_time", "23:00")
    
    save_schedule(user_id, new_start, new_stop)
    apply_schedule(user_id)
    
    scheduler_logger.info("Schedule updated for user %s", user_id[:6])
    return jsonify({"success": True, "message": "Schedule updated successfully", "start_time": new_start, "stop_time": new_stop})
