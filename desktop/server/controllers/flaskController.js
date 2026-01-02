const axios = require("axios");
const loadConfig = require("../config/load-config.obf");

const FLASK_API_URL = loadConfig().FLASK_API_URL;

// Lines
const saveLines = async (req, res) => {
    try {
        const headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "x-user-id": req.body.userId
        }

        const response = await axios.post(`${FLASK_API_URL}/save_lines`, req.body, {
            headers: headers,
            withCredentials: true
        });
        
        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
};

const getLines = async (req, res) => {
    try {
        const cctvName = req.query.cctvName; 
        const { userId } = req.body;

        if (!cctvName || !userId) {
            return res.status(400).json({ error: "Missing cctvName or userId" });
        }

        const response = await axios({
            method: "GET",
            url: `${FLASK_API_URL}/get_lines?cctvName=${cctvName}`,
            headers: { "x-user-id": req.body.userId, "Content-Type": "application/json" },
        });
       
        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message});
    }
}

const getVideoForLines = async (req, res) => {
    try {
        const cctvName = req.query.cctvName;
        const headers = {
            "connection": "keep-alive",
            "x-user-id": req.body.userId
        };
        const response = await axios({
            method: "GET",
            url: `${FLASK_API_URL}/get_video_for_lines?cctvName=${cctvName}`,
            headers: headers,
            responseType: "stream", 
        });
        res.setHeader("Content-Type", "multipart/x-mixed-replace; boundary=frame");
        response.data.pipe(res);
    } catch (error) {
        res.status(error.response?.status || 500).json({error: "Internal Server Error"});
    }
}

// Stream
const videoFeed = async (req, res) => {
    try {
        const userId = req.body.userId;
        const cctvName = req.query.cctvName;
        const headers = {
            "connection": "keep-alive",
            "x-user-id": userId, 
        };
        const response = await axios({
            method: "GET",
            url: `${FLASK_API_URL}/video_feed?cctvName=${cctvName}`,
            headers: headers,
            responseType: "stream", 
        });
        res.setHeader("Content-Type", "multipart/x-mixed-replace; boundary=frame");
        response.data.pipe(res);
    } catch (error) {
        res.status(error.response?.status || 500).json({error: error.message});
    }
}

const startAllVideoFeed = async (req, res) => {
    try {
        const { userId } = req.body || req.body.userId;

        if (!userId) {
            return res.status(400).json({ error: "Missing userId or cctvName" });
        }

        const headers = { "x-user-id": userId };
        const response = await axios({
            method: "GET",
            url: `${FLASK_API_URL}/start_all_video_feed`,
            headers: headers,
            responseType: "stream",
        });

        res.setHeader("Content-Type", "multipart/x-mixed-replace; boundary=frame");
        response.data.pipe(res);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

const stopAllVideoFeed = async (req, res) => {
    try {
        const { userId } = req.body;

        const response = await axios({
            method: "GET",
            url: `${FLASK_API_URL}/stop_all_video_feed`,
            headers: { "x-user-id": userId },
        });

        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

const startVideoFeedByName = async (req, res) => {
    try {
        const { userId, cctvName } = req.body;

        if (!userId || !cctvName) {
            return res.status(400).json({ error: "Missing userId or cctvName" });
        }

        const headers = { "x-user-id": userId };
        const response = await axios({
            method: "GET",
            url: `${FLASK_API_URL}/start_video_feed_by_name?cctvName=${cctvName}`,
            headers: headers,
            responseType: "stream",
        });

        res.setHeader("Content-Type", "multipart/x-mixed-replace; boundary=frame");
        response.data.pipe(res);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}


const stopVideoFeedByName = async (req, res) => {
    try {
        const { userId, cctvName } = req.body;

        if (!userId || !cctvName) {
            return res.status(400).json({ error: "Missing userId or cctvName" });
        }

        const headers = { "x-user-id": userId };
        const response = await axios({
            method: "GET",
            url: `${FLASK_API_URL}/stop_video_feed_by_name?cctvName=${cctvName}`,
            headers: headers,
            responseType: "stream",
        });

        res.setHeader("Content-Type", "multipart/x-mixed-replace; boundary=frame");
        response.data.pipe(res);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

// Hardware
const getGpu = async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({ error: "Missing userId" });
        }

        const response = await axios({
            method: "GET",
            url: `${FLASK_API_URL}/get_gpu`,
            headers: { "x-user-id": userId, "Content-Type": "application/json" },
        });

        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

const setGpu = async (req, res) => {
    try {
        const { userId, use_gpu } = req.body;

        if (!userId) {
            return res.status(400).json({ error: "Missing userId or GPU status" });
        }

        const response = await axios({
            method: "POST",
            url: `${FLASK_API_URL}/set_gpu`,
            headers: { "x-user-id": userId, "Content-Type": "application/json", "Accept": "application/json" },
            data: { use_gpu },
        });

        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

// Scheduler
const getScheduler = async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({ error: "Missing userId" });
        }

        const response = await axios({
            method: "GET",
            url: `${FLASK_API_URL}/get_schedule`,
            headers: { "x-user-id": userId, "Content-Type": "application/json" },
        });

        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

const setScheduler = async (req, res) => {
    try {
        const { userId, start_time, stop_time } = req.body;

        if (!userId || !start_time || !stop_time) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        const response = await axios({
            method: "POST",
            url: `${FLASK_API_URL}/set_schedule`,
            headers: { "x-user-id": userId, "Content-Type": "application/json", "Accept": "application/json" },
            data: { start_time, stop_time },
        });

        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

const startScheduler = async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({ error: "Missing userId" });
        }

        await axios({
            method: "GET",
            url: `${FLASK_API_URL}/apply_schedule`,
            headers: { "x-user-id": userId },
        });

        res.status(200).json({success: true, message: "Schedule started successfully"});
    } catch (error) {
        res.status(500).json({success: false, message: error.message });
    }
}

const disableScheduler = async (req, res) => {
    try {
        const userId  = req.query.userId;

        if (!userId) {
            return res.status(400).json({ error: "Missing userId" });
        }

        await axios({
            method: "GET",
            url: `${FLASK_API_URL}/disable_schedule`,
            headers: { "x-user-id": userId },
        });

        res.status(200).json({success: true, message: "Schedule disabled successfully"});
    } catch (error) {
        res.status(500).json({success: false, message: error.message });
    }
}

const getAutorun = async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({ error: "Missing userId" });
        }
        
        const response = await axios({
            method: "GET",
            url: `${FLASK_API_URL}/get_autorun`,
            headers: { "x-user-id": userId, "Content-Type": "application/json" },
        });

        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

const setAutorun = async (req, res) => {
    try {
        const { userId, autorun } = req.body;

        if (!userId) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        const response = await axios({
            method: "POST",
            url: `${FLASK_API_URL}/set_autorun`,
            headers: { "x-user-id": userId, "Content-Type": "application/json", "Accept": "application/json" },
            data: { autorun },
        });

        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

// CCTV
const getAllCctv = async (req, res) => {
    try {
        const userId = req.body.userId;
        const response = await axios.get(`${FLASK_API_URL}/get_all_cctv`, {
            withCredentials: true,
            headers: { "Content-Type": "application/json", "x-user-id": userId }
        });
        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

const getCctvByName = async (req, res) => {
    const { name } = req.query; 

    if (!name) {
        return res.status(400).json({ success: false, message: "Missing CCTV name" });
    }

    try {
        const userId = req.body.userId;
        const response = await axios.get(`${FLASK_API_URL}/get_cctv_by_name?name=${encodeURIComponent(name)}`, {
            withCredentials: true,
            headers: { "Content-Type": "application/json", "x-user-id": userId }
        });
        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

const getAllCctvName = async (req, res) => {
    try {
        const userId = req.body.userId;
        const response = await axios.get(`${FLASK_API_URL}/get_all_cctv_name`, {
            withCredentials: true,
            headers: { "Content-Type": "application/json", "x-user-id": userId }
        });
        res.json(response.data);
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

const addCctv = async (req, res) => {
    try {
        const userId = req.body.userId;
        const response = await axios.post(`${FLASK_API_URL}/add_cctv`, req.body, {
            headers: { "Content-Type": "application/json", "x-user-id": userId },
        })
        res.json(response.data)
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

const updateCctv = async (req, res) => {
    try {
        const userId = req.body.userId;
        const response = await axios.patch(`${FLASK_API_URL}/update_cctv`, req.body, {
            headers: { "Content-Type": "application/json", "Accept" : "application/json", "x-user-id": userId },
            withCredentials: true
        })
        res.json(response.data)
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

const deleteCctv= async (req, res) => {
    try {
        const userId = req.body.userId;
        const cctvName = req.body.cctvName;

        const response = await axios.delete(`${FLASK_API_URL}/delete_cctv?cctvName=${cctvName}`,  {
            headers: { "x-user-id": userId },
            withCredentials: true
        })
        res.json(response.data)
    } catch (error) {
        res.status(error.response?.status || 500).json({ error: error.message });
    }
}

module.exports = {
    saveLines,
    getLines,
    getVideoForLines,
    addCctv,
    deleteCctv,
    updateCctv,
    getAllCctv,
    getAllCctvName,
    getCctvByName,
    videoFeed,
    startAllVideoFeed,
    startVideoFeedByName,
    stopAllVideoFeed,
    stopVideoFeedByName,
    setGpu,
    getGpu,
    setScheduler,
    getScheduler,
    startScheduler,
    disableScheduler,
    setAutorun,
    getAutorun 
}