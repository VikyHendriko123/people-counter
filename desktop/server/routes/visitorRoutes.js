const express = require("express");
const userAuth = require("../middleware/userAuth");
const {
  getVisitorByDaily,
  getVisitorByMonth,
  getVisitorByWeek,
  postVisitorData,
  updateVisitorData,
  updateCctvName
} = require("../controllers/visitorController");

const visitorRouter = express.Router();

visitorRouter.post('/post-visitor-data', postVisitorData);
visitorRouter.get('/daily/:date', userAuth, getVisitorByDaily);
visitorRouter.get('/weekly/:startDate/:endDate', userAuth, getVisitorByWeek);
visitorRouter.get('/monthly/:year/:month', userAuth, getVisitorByMonth);
visitorRouter.patch('/update', updateVisitorData);
visitorRouter.patch('/update_cctv_name', updateCctvName);

module.exports = visitorRouter