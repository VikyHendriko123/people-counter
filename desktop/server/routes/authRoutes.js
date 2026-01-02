const express = require("express");
const { 
    isAuthenticated,
    login,
    logout,
    refreshAccessToken,
    resetPassword,
    sendResetOtp,
    sendVerifyOtp,
    verifyEmail,
    verifyResetOtp,
    register
} = require("../controllers/authController");
const userAuth = require("../middleware/userAuth");

const authRouter = express.Router();

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.post('/logout', logout);
authRouter.post('/send-verify-otp', userAuth, sendVerifyOtp);
authRouter.post('/verify-account', userAuth, verifyEmail);
authRouter.get('/is-auth', userAuth, isAuthenticated);
authRouter.post('/refresh-token', refreshAccessToken);
authRouter.post('/send-reset-otp', sendResetOtp);
authRouter.post('/verify-reset-otp', verifyResetOtp);
authRouter.post('/reset-password', resetPassword);

module.exports = authRouter