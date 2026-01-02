const userModel = require('../models/userModel');

const getUserData = async (req, res) => {
    try {
        const {userId} = req.body;
        const user = await userModel.findById(userId);
        if (!user) {
            return res.json({success: false, message: 'User not found'});
        }
        res.json({
            success: true,
            userData: {
                userId: userId,
                username: user.username,
                isVerified: user.isVerified,
                location: user.location,
                email: user.email
            }
        })
    } catch (error) {
        return res.json({success: false, message: error.message})
    }
}

const updateUserData = async (req, res) => {
    try {
        const { userId, email, username, location } = req.body;
        if (!userId || !email || !username || !location) {
            return res.json({success: false, message: 'Missing required fields'});
        }

        const user = await userModel.findById(userId);
        if (!user) {
            return res.json({success: false, message: 'User not found'});
        }

        user.email = email;
        user.username = username;
        user.location = location;

        const userAgent = req.headers["user-agent"];
        const ip = req.ip;
        const deviceHMAC = generateHMAC(userAgent, ip, userId);

        Object.keys(user.verifiedDevices).forEach((key) => {
            if (key !== deviceHMAC) {
                const device = user.verifiedDevices.get(key);
                if (device) {
                    user.verifiedDevices.set(key, {
                        ...device,
                        isVerified: false
                    });
                }
            }
        });

        await user.save();

        return res.json({success: true, message: 'User data updated successfully'});
    } catch (error) {
        return res.json({success: false, message: error.message})
    }   
}

module.exports = { getUserData, updateUserData }