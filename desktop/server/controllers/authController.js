const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const userModel = require("../models/userModel");
const transporter = require("../config/nodemailer");
const crypto = require("crypto");
const { EMAIL_VERIFY_TEMPLATE, PASSWORD_RESET_TEMPLATE } = require("../config/emailTemplate");
const loadConfig = require("../config/load-config.obf");

const JWT_SECRET = loadConfig().JWT_SECRET;
const REFRESH_SECRET = loadConfig().REFRESH_SECRET;
const NODE_ENV = loadConfig().NODE_ENV;
const SENDER_EMAIL = loadConfig().SENDER_EMAIL;

const generateHMAC = (deviceFingerprint, userId) => {
    const secretKey = loadConfig().DEVICE_SECRET;
    const rawString = `${userId}-${deviceFingerprint}`;
    
    return crypto.createHmac('sha256', secretKey).update(rawString).digest('hex');
};

const register = async (req, res) => {
    const {username, location, email, password} = req.body;

    if(!username || !location || !email || !password) {
        return res.status(400).json({success: false, message: 'Missing required fields'});
    }

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
        return res.status(400).json({
            success: false,
            message: 'Password must be at least 8 characters long, contain at least one uppercase letter and one number.'
        });
    }

    try {
        const existingUser = await userModel.findOne({email});
        if (existingUser){
            return res.json({success: false, message: 'User already exists'});
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new userModel({username, location, email, password: hashedPassword});
        await user.save();

        return res.json({success: true, message: 'User registered successfully'});
    } catch (error) {
        return res.json({success: false, message: "Don't use tethering to access the app"});
    }
}

const login = async (req, res) => {
    const {email, password} = req.body;

    if(!email || !password) {
        return res.status(400).json({success: false, message: 'Email and password are required'});
    }

    try {
        const user = await userModel.findOne({email});
        if (!user) {
            return res.json({success: false, message: 'User not found'});
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch){
            return res.json({success: false, message: 'Incorrect password'});
        }

        const token = jwt.sign({id: user._id}, JWT_SECRET, {expiresIn: '1d'});
        const refreshToken = jwt.sign({id: user._id}, REFRESH_SECRET, {expiresIn: '7d'});

        res.cookie('token', token, {
            httpOnly: true, 
            secure: NODE_ENV === 'production', 
            sameSite: NODE_ENV === 'production' ? 'none' : 'strict',
            maxAge:  1 * 24 * 60 * 60 * 1000
        });

        res.cookie("refreshToken", refreshToken, { 
            httpOnly: true,
            secure: NODE_ENV === "production",
            sameSite: NODE_ENV === "production" ? "none" : "strict",
            maxAge: 7 * 24 * 60 * 60 * 1000 
        });

        return res.json({success: true, message: 'User logged in successfully'});
    } catch (error) {
        return res.json({success: false, message: "Don't use tethering to access the app"});
    }
}

const refreshAccessToken = async (req, res) => {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
        return res.status(401).json({ success: false, message: "Access denied. Please log in again." });
    }

    try {
        const decoded = jwt.verify(refreshToken, REFRESH_SECRET);
        const newAccessToken = jwt.sign({id: decoded.id}, JWT_SECRET, {expiresIn: '1d'});
        const newRefreshToken = jwt.sign({id: decoded.id}, REFRESH_SECRET, {expiresIn: '7d'});

        res.cookie('token', newAccessToken, {
            httpOnly: true,
            secure: NODE_ENV === 'production',
            sameSite: NODE_ENV === 'production' ? 'none' : 'strict',
            maxAge: 1 * 24 * 60 * 60 * 1000
        });

        res.cookie('refreshToken', newRefreshToken, {
            httpOnly: true,
            secure: NODE_ENV === 'production',
            sameSite: NODE_ENV === 'production' ? 'none' : 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        return res.json({ success: true, message: "Token refreshed successfully", token: newAccessToken });
    } catch (error) {
        return res.status(401).json({ success: false, message: "Invalid or expired token. Login again." });
    }
}

const logout = async (req, res) => {
    try {
        res.clearCookie('token', {
            httpOnly: true, 
            secure: NODE_ENV === 'production', 
            sameSite: NODE_ENV === 'production' ? 'none' : 'strict'
        });

        res.clearCookie('refreshToken', {
            httpOnly: true, 
            secure: NODE_ENV === 'production', 
            sameSite: NODE_ENV === 'production' ? 'none' : 'strict'
        });

        return res.json({success: true, message: 'User logged out successfully'});
    } catch (error) {
        return res.json({success: false, message: error.message});
    }
}

const sendVerifyOtp = async (req, res) => {
    try {
        const {userId, deviceFingerprint} = req.body;
        if (!userId) return res.json({ success: false, message: 'User not authorized. Login again' })
        if (!deviceFingerprint) return res.json({ success: false, message: 'Device fingerprint is required' })

        const user = await userModel.findById(userId);
        if (!user) return res.json({ success: false, message: 'User not found' });

        const deviceHMAC = generateHMAC(deviceFingerprint, userId);
        const deviceData = user.verifiedDevices.get(deviceHMAC);

        if (!deviceData) {
            if (user.verifyOtp && user.verifyOtpExpiredAt > Date.now()) {
                return res.json({ success: true, isVerified: false, message: 'OTP is still valid. Please check your email' });
            }

            const otp = Math.floor(100000 + Math.random() * 900000);
            user.verifyOtp = otp;
            user.verifyOtpExpiredAt = Date.now() + 24 * 60 * 60 * 1000;
    
            await user.save();
    
            const mailOptions = {
                from: SENDER_EMAIL,
                to: user.email,
                subject: 'Verify your account',
                html: EMAIL_VERIFY_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}", user.email)
            }
    
            await transporter.sendMail(mailOptions);
    
            return res.json({success: true, isVerified: false, message: 'Verification code sent to your email'});
        } else if (deviceData && deviceData.device === deviceFingerprint) {
            return res.json({success: true, isVerified: true, message: 'Login Successful'});
        } else {
            return res.json({success: false, isVerified: false, message: 'failed to send verification code'});
        }
    } catch (error) {
        return res.json({success: false, message: error.message});
    }
}

const verifyEmail = async (req, res) => {
    const {userId, otp, deviceFingerprint} = req.body;
        
    if(!userId || !otp || !deviceFingerprint) {
        return res.status(400).json({success: false, message: 'Missing required fields'});
    }

    try {
        const user = await userModel.findById(userId);
        if (!user) {
            return res.json({success: false, message: 'User not found'});
        }

        if (user.verifyOtp !== otp) {
            return res.json({success: false, message: 'Invalid OTP'});
        }
        
        if (user.verifyOtpExpiredAt < Date.now()) {
            return res.json({success: false, message: 'OTP expired'});
        }

        const deviceHMAC = generateHMAC(deviceFingerprint, userId);

        user.isVerified = true;
        user.verifyOtp = '';
        user.verifyOtpExpiredAt = 0;
        user.verifiedDevices.set(deviceHMAC, { device: deviceFingerprint, isVerified: true });
        await user.save();

        return res.json({success: true, message: 'User verified successfully'});
    } catch (error) {
        return res.json({success: false, message: error.message});
    }
}

const isAuthenticated = async (req, res) => {
    try {
        const {userId} = req.body;
        const deviceFingerprint = req.headers['device-fingerprint'];
        
        const user = await userModel.findById(userId);
        const deviceHMAC = generateHMAC(deviceFingerprint, userId);

        if (user && user.verifiedDevices.get(deviceHMAC) && user.verifiedDevices.get(deviceHMAC).isVerified) {
            return res.json({success: true, message: 'User already authenticated'});
        } else {
            res.clearCookie('token', {
                httpOnly: true, 
                secure: NODE_ENV === 'production', 
                sameSite: NODE_ENV === 'production' ? 'none' : 'strict'
            });
    
            res.clearCookie('refreshToken', {
                httpOnly: true, 
                secure: NODE_ENV === 'production', 
                sameSite: NODE_ENV === 'production' ? 'none' : 'strict'
            });

            return res.json({success: false, message: 'User not authenticated'});
        }
    } catch (error) {
        return res.json({success: false, message: error.message});
    }
}

const sendResetOtp = async (req, res) => {
    const {email} = req.body;

    if(!email){
        return res.status(400).json({success: false, message: 'Email is required'});
    }

    try {
        const user = await userModel.findOne({email});
        if(!user){
            return res.json({success: false, message: 'User not found'});
        }

        const otp = Math.floor(100000 + Math.random() * 900000);

        user.resetOtp = otp;
        user.resetOtpExpireAt = Date.now() + 15 * 60 * 1000;

        await user.save();

        const mailOptions = {
            from: SENDER_EMAIL,
            to: user.email,
            subject: 'Password Reset OTP',
            html: PASSWORD_RESET_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}", user.email)
        }

        await transporter.sendMail(mailOptions);

        return res.json({success: true, message: 'OTP sent to your email'});
    } catch (error) {
        return res.json({success: false, message: error.message});
    }
}

const verifyResetOtp = async (req, res) => {
    const { email, otp } = req.body;

    if (!email || !otp) {
        return res.status(400).json({ success: false, message: 'Email and OTP are required' });
    }

    try {
        const user = await userModel.findOne({ email });

        if (!user) {
            return res.json({ success: false, message: 'User not found' });
        }

        if (user.resetOtp !== otp) {
            return res.json({ success: false, message: 'Invalid OTP' });
        }

        if (user.resetOtpExpireAt < Date.now()) {
            return res.json({ success: false, message: 'OTP Expired' });
        }

        return res.json({ success: true, message: 'OTP verified successfully' });
    } catch (error) {
        return res.json({ success: false, message: error.message });
    }
}

const resetPassword = async (req, res) => {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
        return res.status(400).json({ success: false, message: 'Email and new password are required' });
    }

    try {
        const user = await userModel.findOne({ email });

        if (!user) {
            return res.json({ success: false, message: 'User not found' });
        }

        if (!user.resetOtp || user.resetOtpExpireAt < Date.now()) {
            return res.json({ success: false, message: 'OTP has expired' });
        }
        
        const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;
        if (!passwordRegex.test(newPassword)) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters long, contain at least one uppercase letter and one number.'
            });
        }
        
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        user.resetOtp = ''; 
        user.resetOtpExpireAt = 0;

        await user.save();

        return res.json({ success: true, message: 'Password has been reset successfully' });
    } catch (error) {
        return res.json({ success: false, message: error.message });
    }
};

module.exports = {
    login,
    register,
    refreshAccessToken,
    sendResetOtp,
    sendVerifyOtp,
    verifyEmail,
    isAuthenticated,
    resetPassword,
    verifyResetOtp,
    logout
}