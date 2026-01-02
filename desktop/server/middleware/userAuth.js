const jwt = require('jsonwebtoken');
const loadConfig = require('../config/load-config.obf');

const JWT_SECRET = loadConfig().JWT_SECRET;

const userAuth = async (req, res, next) => {
    const { token } = req.cookies;

    if(!token) {
        return res.status(401).json({success: false, message: 'Not Authorized. Login Again'});
    }

    try {
        const tokenDecode = jwt.verify(token, JWT_SECRET);
        req.body.userId = tokenDecode.id;
        next();
    } catch (error) {
        return res.status(401).json({ success: false, message: "Invalid or Expired Token. Login Again" });
    }    
}

module.exports = userAuth