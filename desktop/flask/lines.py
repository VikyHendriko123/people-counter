import os
import time
import json
import threading
import stream
import logger
from flask import request, jsonify

lines_logger = logger.get_feature_logger("lines")
lock = threading.Lock()

PROTECTED_FOLDER = "./data/lines"
if not os.path.exists(PROTECTED_FOLDER):
    os.makedirs(PROTECTED_FOLDER)

def get_user_file(userId):
    return os.path.join(PROTECTED_FOLDER, f"{userId}_lines.json")

def load_cctv_data(userId):
    user_file = get_user_file(userId)
    if os.path.exists(user_file):
        try:
            with open(user_file, "r") as f:
                return json.load(f)
        except (json.JSONDecodeError, FileNotFoundError):
            return []
    return []

def save_cctv_data(userId, data):
    user_file = get_user_file(userId)
    with open(user_file, "w") as f:
        json.dump(data, f, indent=4)

def save_lines():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"success": False, "message": "No data received"}), 400
        
        userId = request.headers.get("x-user-id")
        if not userId:
            return jsonify({"success": False, "message": "User ID is required"}), 400
        
        cctvName = data.get("cctvName")
        entryLine = data.get("entryLine", [])
        exitLine = data.get("exitLine", [])

        if not cctvName or not entryLine or not exitLine:
            return jsonify({"success": False, "message": "Missing required fields"}), 400

        is_streaming = stream.stream_running.get(cctvName, False)
    
        if is_streaming:
            with lock:
                stream.stream_running[cctvName] = False
    
        cctv_list = load_cctv_data(userId)
        
        for cctv in cctv_list:
            if cctv["name"] == cctvName:
                cctv["entryLine"] = entryLine
                cctv["exitLine"] = exitLine
                save_cctv_data(userId, cctv_list)
                return jsonify({"success": True, "message": "Lines updated successfully"})

        cctv_list.append({
            "name": cctvName,
            "entryLine": entryLine,
            "exitLine": exitLine
        })
        save_cctv_data(userId, cctv_list)
        
        if is_streaming:
            time.sleep(1)
            with lock:
                stream.start_video_feed_by_name(cctvName, userId)

        lines_logger.info("Lines saved for user %s", userId)
        return jsonify({"success": True, "message": "Lines saved successfully"})
    
    except Exception as e:
        lines_logger.error("Error saving lines for user %s: %s", userId[:6], str(e))
        return jsonify({"success": False, "message": str(e)}), 500

def get_lines():
    try:
        userId = request.headers.get("x-user-id")
        if not userId:
            return jsonify({"success": False, "message": "User ID is required"}), 400

        cctvName = request.args.get("cctvName")
        if not cctvName:
            return jsonify({"success": False, "message": "CCTV name is required"}), 400
        
        cctv_list = load_cctv_data(userId)

        for cctv in cctv_list:
            if cctv["name"] == cctvName:
                lines_logger.info("Load lines for user %s in %s", userId[:6], cctvName)
                return jsonify({
                    "success": True,
                    "entryLine": cctv.get("entryLine", []),
                    "exitLine": cctv.get("exitLine", [])
                })
        
        lines_logger.warning("%s not found for user %s", cctvName, userId[:6])
        return jsonify({"success": False, "message": "CCTV not found"}), 404

    except Exception as e:
        lines_logger.error("Error getting lines for user %s: %s", userId[:6], str(e))
        return jsonify({"success": False, "message": str(e)}), 500
