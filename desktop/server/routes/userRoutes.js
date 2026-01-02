const express = require("express");
const { getUserData, updateUserData } = require("../controllers/userController");
const userAuth = require("../middleware/userAuth")

const userRouter = express.Router();

userRouter.get('/data', userAuth, getUserData);
userRouter.patch('/update-user', userAuth, updateUserData);

module.exports = userRouter;