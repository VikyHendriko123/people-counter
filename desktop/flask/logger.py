import logging
from logging.handlers import TimedRotatingFileHandler
import os

BASE_LOG_DIR = "logs"

def get_feature_logger(name: str) -> logging.Logger:
    logger = logging.getLogger(name)
    logger.setLevel(logging.INFO)

    log_dir = os.path.join(BASE_LOG_DIR, name) if name else BASE_LOG_DIR
    os.makedirs(log_dir, exist_ok=True)
    
    log_file = os.path.join(log_dir, f"{name}.log")

    handler = TimedRotatingFileHandler(
        filename=log_file,
        when="midnight",
        interval=1,
        backupCount=7,
        encoding='utf-8',
        utc=False
    )
    
    handler.suffix = "%Y-%m-%d"
    formatter = logging.Formatter('%(asctime)s %(levelname)s: %(message)s')
    handler.setFormatter(formatter)

    if not logger.handlers:
        logger.addHandler(handler)
        logger.addHandler(logging.StreamHandler())  

    return logger