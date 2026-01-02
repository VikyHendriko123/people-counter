const crypto = require("crypto");
const fs = require("fs");
const dotenv = require("dotenv")

dotenv.config();

const config = {
    MONGODB_URI: process.env.MONGODB_URI,
    JWT_SECRET: process.env.JWT_SECRET, 
    REFRESH_SECRET: process.env.REFRESH_SECRET, 
    DEVICE_SECRET: process.env.DEVICE_SECRET,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASSWORD: process.env.SMTP_PASSWORD,
    SENDER_EMAIL: process.env.SENDER_EMAIL,
    NODE_ENV: process.env.NODE_ENV,
    FLASK_API_URL: process.env.FLASK_API_URL,
    EXPRESS_API: process.env.EXPRESS_API,
    EXPRESS_PORT: process.env.EXPRESS_PORT
};

const password = process.env.PASSWORD_SECRET; 
const salt = process.env.SALT_SECRET;

const key = crypto.scryptSync(password, salt, 32);
const iv = crypto.randomBytes(16);

const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
let encrypted = cipher.update(JSON.stringify(config), "utf8", "hex");
encrypted += cipher.final("hex");

const output = {
  iv: iv.toString("hex"),
  data: encrypted,
};

fs.writeFileSync("config.enc.json", JSON.stringify(output, null, 2));
console.log("Encrypted config saved to config.enc.json");
