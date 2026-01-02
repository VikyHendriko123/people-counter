const { getVisitorModel } = require('../models/visitorModel');

const getVisitorByDaily = async (req, res) => {
    const { date } = req.params;
    const cctvName = req.query.cctvName;
    const { userId } = req.body || req.body.userId;

    if (!date) {
        return res.status(400).json({ success: false, message: 'Missing required fields' })
    }

    if (!userId) {
        return res.status(400).json({ success: false, message: "Not Authorized. Login Again" })
    }

    try {
        const visitorModel = getVisitorModel(userId);
        const visitor = await visitorModel.findOne({ date });

        if (!visitor) {
            return res.status(404).json({ success: false, message: "No data found in the given date" });
        }

        res.json({ success: true, message: "Data successfully fetched", visitor });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

const getVisitorByWeek = async (req, res) => {
    const { startDate, endDate } = req.params;
    const { userId } = req.body || req.body.userId;

    if (!startDate || !endDate) {
        return res.status(400).json({ success: false, message: "Missing required fields" })
    }

    if (!userId) {
        return res.status(400).json({ success: false, message: "Not Authorized. Login Again" });
    }

    try {
        const visitorModel = getVisitorModel(userId);
        const visitors = await visitorModel.find({
            date: { $gte: startDate, $lte: endDate }
        }).sort({ date: 1 });

        if (!visitors.length) {
            return res.status(404).json({ success: false, message: "No data found in the given range" });
        }

        res.json({ success: true, message: "Data successfully fetched", visitors });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error fetching weekly data", error });
    }
}

const getVisitorByMonth = async (req, res) => {
    const { year, month } = req.params;
    const { userId } = req.body || req.body.userId;

    if (!year || !month) {
        return res.status(400).json({ success: false, message: "Missing required fields" })
    }

    if (!userId) {
        return res.status(400).json({ success: false, message: "Not Authorized. Login Again" })
    }

    try {
        const visitorModel = getVisitorModel(userId);
        const regexPattern = new RegExp(`^${year}-${month.padStart(2, '0')}-\\d{2}$`);

        const visitors = await visitorModel.find({
            date: { $regex: regexPattern }
        }).sort({ date: 1 });

        if (!visitors.length) {
            return res.status(404).json({ success: false, message: "No data found for the given month" })
        }

        res.json({ success: true, message: "Data successfully fetched", visitors });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error fetching monthly data", error });
    }
}

const postVisitorData = async (req, res) => {
    const { date, cctvNames } = req.body;
    const { userId } = req.body || req.body.userId;

    if (!userId || !date) {
        return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    try {
        const visitorModel = getVisitorModel(userId);
        let visitors = await visitorModel.findOne({ date });

        if (!visitors) {
            visitors = new visitorModel({
                date,
                visitorToday: 0,
                cctvData: new Map()
            });

            cctvNames.forEach(cctvName => {
                visitors.cctvData.set(cctvName, { 
                    visitorTotal: 0,
                    visitorIn: Array(24).fill(0),
                    visitorOut: Array(24).fill(0),
                });
            });

            await visitors.save();
        }
        res.json({ success: true, message: visitors });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error fetching data", error });
    }
}

const updateVisitorData = async (req, res) => {
    const { date, hour, visitorIn, visitorOut, cctvName } = req.body;
    const { userId } = req.body || req.body.userId;

    if (!date || !hour || !cctvName || visitorIn === undefined || visitorOut === undefined) {
        return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    try {
        const visitorModel = getVisitorModel(userId);
        let visitor = await visitorModel.findOne({ date: date.trim() });

        if (visitor) {  
            if (!visitor.cctvData.has(cctvName)) {
                visitor.cctvData.set(cctvName, {
                    visitorIn: Array(24).fill(0),
                    visitorOut: Array(24).fill(0),
                    visitorTotal: 0
                });
            }

            visitor.cctvData.get(cctvName).visitorIn[hour] += visitorIn;
            visitor.cctvData.get(cctvName).visitorOut[hour] += visitorOut;
            visitor.cctvData.get(cctvName).visitorTotal = visitor.cctvData.get(cctvName).visitorIn.reduce((a, b) => a + b, 0);
            visitor.visitorToday = Array.from(visitor.cctvData.values()).reduce((total, cctv) => total + cctv.visitorTotal, 0);

            await visitor.save();
            res.status(200).json({ success: true, message: "Data updated successfully", visitor });
        } else {
            res.status(404).json({ success: false, message: "No data found for the given date" });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: "Error updating data", error });
    }
}

const updateCctvName = async (req, res) => {
    const { oldCctvName, newCctvName } = req.body;
    const { userId } = req.body || req.body.userId;

    if (!userId || !oldCctvName || !newCctvName) {
        return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    try {
        const visitorModel = getVisitorModel(userId);
        const visitors = await visitorModel.find({ [`cctvData.${oldCctvName}`]: { $exists: true } });

        if (visitors.length === 0) {
            return res.status(404).json({ success: false, message: "No data found for the given CCTV name" });
        }

        for (const visitor of visitors) {
            const oldData = visitor.cctvData.get(oldCctvName);
            visitor.cctvData.set(newCctvName, oldData);
            visitor.cctvData.delete(oldCctvName);
            await visitor.save();
        }

        res.status(200).json({ success: true, message: "CCTV name updated successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error updating CCTV name", error });
    }
}

module.exports = {
    getVisitorByDaily,
    getVisitorByMonth,
    getVisitorByWeek,
    postVisitorData,
    updateVisitorData,
    updateCctvName
}


