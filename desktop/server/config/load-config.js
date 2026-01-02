const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const dotenv = require("dotenv");

dotenv.config();

const password = process.env.PASSWORD_SECRET;
const salt = process.env.SALT_SECRET; 

const getAssetPath = (filename) => {
    if (process.pkg) {
      return path.join(path.dirname(process.execPath), filename);
    } else {
      return path.join(__dirname, filename);
    }
};

function loadConfig() {
  const configPath = getAssetPath("config.enc.json");
  const raw = fs.readFileSync(configPath, "utf8");
  const { iv, data } = JSON.parse(raw);

  const key = crypto.scryptSync(password, salt, 32);
  const ivBuffer = Buffer.from(iv, "hex");

  const decipher = crypto.createDecipheriv("aes-256-cbc", key, ivBuffer);
  let decrypted = decipher.update(data, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return JSON.parse(decrypted);
};

module.exports = loadConfig;