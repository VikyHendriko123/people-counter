const express = require("express");
const userAuth = require("../middleware/userAuth");
const {
    addCctv,
    deleteCctv,
    getAllCctv,
    getAllCctvName,
    getAutorun,
    getCctvByName,
    getGpu,
    getLines,
    getScheduler,
    getVideoForLines,
    saveLines,
    setAutorun,
    setGpu,
    setScheduler,
    startAllVideoFeed,
    startVideoFeedByName,
    stopAllVideoFeed,
    stopVideoFeedByName,
    updateCctv,
    videoFeed,
    startScheduler,
    disableScheduler
} = require("../controllers/flaskController");

const flaskRouter = express.Router();


// CCTV
flaskRouter.get('/get_all_cctv', userAuth, getAllCctv);
flaskRouter.get('/get_all_cctv_name', userAuth, getAllCctvName);
flaskRouter.get('/get_cctv_by_name', userAuth, getCctvByName);
flaskRouter.post('/add_cctv', userAuth, addCctv);
flaskRouter.patch('/update_cctv', userAuth, updateCctv);
flaskRouter.post('/delete_cctv', userAuth, deleteCctv);

// Stream
flaskRouter.get('/video_feed', userAuth, videoFeed);
flaskRouter.post('/start_all_video_feed', userAuth, startAllVideoFeed);
flaskRouter.post('/start_video_feed_by_name', userAuth, startVideoFeedByName);
flaskRouter.post('/stop_all_video_feed', userAuth, stopAllVideoFeed);
flaskRouter.post('/stop_video_feed_by_name', userAuth, stopVideoFeedByName);

// Scheduler
flaskRouter.get('/get_schedule', userAuth, getScheduler);
flaskRouter.post('/set_schedule', userAuth, setScheduler);
flaskRouter.get('/start_scheduler', userAuth, startScheduler);
flaskRouter.get('/disable_scheduler', disableScheduler);
flaskRouter.get("/get_autorun", userAuth, getAutorun);
flaskRouter.post("/set_autorun", userAuth, setAutorun);

// Lines
flaskRouter.get('/get_video_for_lines', userAuth, getVideoForLines);
flaskRouter.get('/get_lines', userAuth, getLines);
flaskRouter.post('/save_lines', userAuth, saveLines);

// Hardware
flaskRouter.get('/get_gpu', userAuth, getGpu);
flaskRouter.post('/set_gpu', userAuth, setGpu)

module.exports = flaskRouter;