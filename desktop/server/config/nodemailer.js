const nodemailer = require('nodemailer');
const loadConfig = require('./load-config.obf');

const SMTP_USER = loadConfig().SMTP_USER;
const SMTP_PASSWORD = loadConfig().SMTP_PASSWORD;

const transporter = nodemailer.createTransport({
    host: 'smtp-relay.brevo.com',
    port: 587,
    secure: false,
    auth: {
        user: SMTP_USER,
        pass: SMTP_PASSWORD
    }
})

module.exports = transporter;