const express = require("express");
const { protect, authorize} = require("../middleware/auth");
const { getMe, updateMe, deleteMe } = require("../controllers/userController");
const { getMyClubs } = require("../controllers/clubController");
const { getMyRegistrations, getMyAttendance } = require("../controllers/registrationController");

const router = express.Router();

router.use(protect);

router.get("/me", getMe);
router.put("/me", updateMe);
router.delete("/me", deleteMe);
router.get("/me/clubs", authorize(), getMyClubs);
router.get("/me/registrations", getMyRegistrations);
router.get("/me/attendance", getMyAttendance);

module.exports = router;