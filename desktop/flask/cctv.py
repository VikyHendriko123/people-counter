from flask import request, jsonify
from dotenv import load_dotenv
from Crypto.Cipher import AES
from Crypto.Util.Padding import pad, unpad
from binascii import unhexlify
import base64
import os
import json
import stream
import threading
import time
import requests
import logger
import sys

cctv_logger = logger.get_feature_logger("cctv")

PROTECTED_FOLDER = "./data/lines"
if not os.path.exists(PROTECTED_FOLDER):
    os.makedirs(PROTECTED_FOLDER)

lock = threading.Lock()

if getattr(sys, 'frozen', False):
    base_path = sys._MEIPASS
    dotenv_path = os.path.join(sys._MEIPASS, '.env')
else:
    base_path = os.path.dirname(os.path.abspath(__file__))
    dotenv_path = os.path.join(base_path, '.env')

load_dotenv(dotenv_path)

AES_KEY = unhexlify(os.getenv("AES_SECRET_KEY"))
AES_IV = unhexlify(os.getenv("AES_SECRET_IV"))

if not AES_KEY or not AES_IV:
    raise EnvironmentError(".env not found.")

AES_KEY = AES_KEY.ljust(32, b'\0')[:32]  
AES_IV = AES_IV.ljust(16, b'\0')[:16] 

def encrypt(text):
    cipher = AES.new(AES_KEY, AES.MODE_CBC, AES_IV)
    padded_text = pad(text.encode(), AES.block_size)
    encrypted_bytes = cipher.encrypt(padded_text)
    return base64.b64encode(encrypted_bytes).decode().strip()  

def decrypt(encrypted_text):
    try:
        encrypted_text = encrypted_text.strip()  
        encrypted_bytes = base64.b64decode(encrypted_text)
        cipher = AES.new(AES_KEY, AES.MODE_CBC, AES_IV)
        decrypted_bytes = cipher.decrypt(encrypted_bytes)
        return unpad(decrypted_bytes, AES.block_size).decode()
    except ValueError as e:
        raise ValueError(f"Decryption failed: {e}")  
    
def get_user_file(userId):
    return os.path.join(PROTECTED_FOLDER, f"{userId}_lines.json")
    
def load_cctv_data(userId):
    user_file = get_user_file(userId)
    if os.path.exists(user_file):
        try:
            with open(user_file, "r") as f:
                return json.load(f)
        except json.JSONDecodeError:
            return []
    return []
    
def save_cctv_data(userId, data):
    user_file = get_user_file(userId)
    with open(user_file, "w") as f:
        json.dump(data, f, indent=4)
    
def add_cctv():
    data = request.get_json()
    userId = request.headers.get("x-user-id")

    if not data or not userId:
        cctv_logger.warning("No data received for user %s", userId[:6])
        return jsonify({"error": "No data received"}), 400 

    cctvName = data.get("name")
    link = data.get("link")
    
    if not cctvName or not link:
        return jsonify({"success":False, "message":"Missing required fields"})

    cctv_list = load_cctv_data(userId)
    if len(cctv_list) >= 8:
        cctv_logger.warning("User %s tried to add more than 8 CCTV", userId[:6])
        return jsonify({"success": False, "message": "You can't add more than 8 CCTV"}), 400
    
    for cctv in cctv_list:
        if cctv["name"] == cctvName:
            cctv_logger.warning("CCTV with this name already exists at user %s", userId[:6])
            return jsonify({"success": False, "message": "CCTV with this name already exists"})
        
    encrypted_link = encrypt(link)
    new_cctv = {
        "name": cctvName,
        "link": encrypted_link,
        "status": False,
        "exitLine": [],  
        "enterLine": []   
    }

    cctv_list.append(new_cctv)
    save_cctv_data(userId, cctv_list)
    
    cctv_logger.info("Successfully added %s in CCTV List at user %s", cctvName, userId[:6])
    return jsonify({"success":True, "message":"Successfully added CCTV"})

def update_cctv():
    data = request.get_json()
    userId = request.headers.get("x-user-id")

    if not data or not userId:
        cctv_logger.warning("No data received for user %s", userId[:6])
        return jsonify({"error": "No data received"}), 400 

    old_cctvName = data.get("old_cctvName")
    new_cctvName = data.get("new_cctvName")
    link = data.get("link")
    
    if not new_cctvName or not link:
        return jsonify({"success": False, "message": "Missing required fields"})
    
    is_streaming = stream.stream_running.get(old_cctvName, False)
    
    if is_streaming:
        with lock:
            stream.stream_running[old_cctvName] = False
    
    encrypted_link = encrypt(link)
    cctv_list = load_cctv_data(userId)
    
    for cctv in cctv_list:
        if cctv["name"] == old_cctvName:
            cctv["name"] = new_cctvName
            cctv["link"] = encrypted_link
            save_cctv_data(userId,cctv_list)
            
            postUrl = os.getenv("EXPRESS_URL")
            payload = {
                "oldCctvName": old_cctvName,
                "newCctvName": new_cctvName,
                "userId": userId
            }     
            requests.patch(f"{postUrl}/api/visitor/update_cctv_name", json=payload)
            
            if is_streaming:
                time.sleep(1)
                with lock:
                    stream.start_video_feed_by_name(new_cctvName, userId)
            
            cctv_logger.info("Successfully updated %s in CCTV List at user %s", new_cctvName, userId[:6])
            return jsonify({"success": True, "message": "CCTV updated successfully"})

    cctv_logger.warning("CCTV not found at user %s", userId[:6])
    return jsonify({"success": False, "message": "CCTV not found"})

def delete_cctv():
    userId = request.headers.get("x-user-id")
    cctvName = request.args.get("cctvName")
    
    if not cctvName or not userId:
        cctv_logger.warning("CCTV name is not found at user %s", userId[:6])
        return jsonify({"success": False, "message": "CCTV name is not found"}), 400
    
    cctv_list = load_cctv_data(userId)
    
    for cctv in cctv_list:
        if cctv["name"] == cctvName:
            
            if cctvName in stream.stream_running and stream.stream_running[cctvName]:
                with lock:
                    stream.stream_running[cctvName] = False
            
            cctv_list.remove(cctv)
            save_cctv_data(userId, cctv_list)
            
            cctv_logger.info("Successfully deleted %s in CCTV List at user %s", cctvName, userId[:6])
            return jsonify({"success": True, "message": "CCTV deleted successfully"})
    
    cctv_logger.warning("CCTV not found at user %s", userId[:6])
    return jsonify({"success": False, "message": "CCTV not found"})

def get_cctv_by_name():
    name = request.args.get("name")
    userId = request.headers.get("x-user-id")
    
    if not name or not userId:
        return jsonify({"success": False, "message": "CCTV name is not found"}), 400
    
    cctv_list = load_cctv_data(userId)
    
    for cctv in cctv_list:
        if cctv["name"] == name:
            decrypted_link = decrypt(cctv["link"])
            if not decrypted_link:
                return jsonify({"success": False, "message": "Failed to decrypt link"}), 500
            
            cctv["link"] = decrypted_link
            return jsonify({"success": True, "data": cctv}) 

    return jsonify({"success": False, "message": "CCTV not found"}), 404

def get_all_cctv_name():
    userId = request.headers.get("x-user-id")
    
    cctv_list = load_cctv_data(userId)
    
    if not cctv_list:
        return jsonify({"success": True, "data": []})  

    cctv_names = [cctv.get("name") for cctv in cctv_list if "name" in cctv] 

    return jsonify({"success": True, "data": cctv_names})


def get_all_cctv():
    userId = request.headers.get("x-user-id")
    
    cctv_list = load_cctv_data(userId)
    
    if not cctv_list:
        return jsonify({"success": False, "message": "No CCTV found"}), 404

    return jsonify({ "success": True, "data": cctv_list })
