const mongoose = require('mongoose');
const loadConfig = require('./load-config');

const connectDB = async () => {
    mongoose.connection.on('connected', () => {
        console.log('Connected to MongoDB');
    })

    const MONGODB_URI = loadConfig().MONGODB_URI;

    await mongoose.connect(`${MONGODB_URI}/people-counter`);
}

module.exports = connectDB; 