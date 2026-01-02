import os
from flask import Flask, Response, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from flask_compress import Compress
import stream
import lines
import cctv
import logger
import sys

app_logger = logger.get_feature_logger("app")
app_logger.info("Application started")

if getattr(sys, 'frozen', False):
    base_path = sys._MEIPASS
    dotenv_path = os.path.join(sys._MEIPASS, '.env')
else:
    base_path = os.path.dirname(os.path.abspath(__file__))
    dotenv_path = os.path.join(base_path, '.env')

load_dotenv(dotenv_path)

app = Flask(__name__)
Compress(app)  

ENV = os.getenv("FLASK_ENV", "development") 
if not ENV : 
    raise EnvironmentError("APP_ENV is not set")

if ENV == "development":
    CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)
else:
    allowed_origins = [
        "file://", 
        os.getenv("EXPRESS_URL", "http://localhost:5000"), 
    ]
    CORS(app, resources={r"/*": {"origins": allowed_origins}}, supports_credentials=True)
    
@app.route('/start', methods=["GET"])
def start():
    return jsonify({"success": True, "message": "Application started"}), 200

# CCTV
@app.errorhandler(Exception)
def handle_all_exceptions(e):
    app_logger.error(f"Unhandled Exception: {e}", exc_info=True)
    return jsonify({"success": False, "message": "Internal Server Error"}), 500

@app.route('/add_cctv', methods=["POST"])
def add_cctv():
    return cctv.add_cctv()

@app.route('/update_cctv', methods=["PATCH"])
def update_cctv():
    return cctv.update_cctv()

@app.route('/delete_cctv', methods=["DELETE"])
def delete_cctv():
    return cctv.delete_cctv()

@app.route('/get_all_cctv', methods=["GET"])
def get_cctv():
    return cctv.get_all_cctv()

@app.route('/get_all_cctv_name', methods=["GET"])
def get_all_cctv_name():
    return cctv.get_all_cctv_name()

@app.route('/get_cctv_by_name', methods=["GET"])
def get_cctv_by_name():
    return cctv.get_cctv_by_name()

# Setting hardware
@app.route('/get_gpu', methods=["GET"])
def get_gpu_status():
    return stream.get_gpu()

@app.route('/set_gpu', methods=["POST"])
def set_gpu_status():
    return stream.set_gpu()

# Stream 
@app.route('/video_feed', methods=["GET"])
def video_feed():
    return stream.video_feed()

@app.route('/start_all_video_feed', methods=["GET"])
def start_all_video_feed():
    return stream.start_all_video_feed()

@app.route('/start_video_feed_by_name', methods=["GET"])
def start_video_feed_by_name():
    return stream.start_video_feed_by_name()

@app.route('/stop_all_video_feed', methods=["GET"])
def stop_all_video_feed():
    return stream.stop_all_video_feed()

@app.route('/stop_video_feed_by_name', methods=["GET"])
def stop_video_feed_by_name():
    return stream.stop_video_feed_by_name()

# Scheduler
@app.route("/set_autorun", methods=["POST"])
def set_autorun():
    return stream.set_autorun()

@app.route("/get_autorun", methods=["GET"])
def get_autorun():
    return stream.get_autorun()

@app.route("/set_schedule", methods=["POST"])
def set_schedule():
    return stream.set_schedule()

@app.route("/get_schedule", methods=["GET"])
def get_schedule():
    return stream.get_schedule()

@app.route('/apply_schedule', methods=["GET"])
def apply_schedule():
    user_id = request.headers.get("x-user-id")
    if not user_id:
        return jsonify({"success": False, "message": "Missing user ID"}), 400
    
    stream.apply_schedule(user_id)
    return jsonify({"success": True, "message": "Schedule applied"})

@app.route('/disable_schedule', methods=["GET"])
def disable_schedule():
    user_id = request.headers.get("x-user-id")
    if not user_id:
        return jsonify({"success": False, "message": "Missing user ID"}), 400
    
    stream.disable_schedule(user_id)
    return jsonify({"success": True, "message": "Schedule applied"})

# Lines
@app.route("/get_video_for_lines", methods=["GET"])
def get_video():
    cctv_name = request.args.get("cctvName")
    user_id = request.headers.get("x-user-id")
    
    return Response(stream.generate_video_for_line(user_id, cctv_name), mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route("/save_lines", methods=["POST"])
def save_lines():
    return lines.save_lines()

@app.route("/get_lines", methods=["GET"])
def get_lines():
    return lines.get_lines()

if __name__ == '__main__':
    from waitress import serve
    import os
    
    try:
        serve(app, host=os.getenv("HOST"), port=os.getenv("PORT"), threads=8)
    except Exception as e:
        app_logger.error(f"Error starting the server: {e}", exc_info=True)
