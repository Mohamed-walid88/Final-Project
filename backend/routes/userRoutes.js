const express = require("express");
const { protect } = require("../middleware/auth");
const { getMe, updateMe, deleteMe } = require("../controllers/userController");
const { getMyRegistrations, getMyAttendance } = require("../controllers/registrationController");

const router = express.Router();

router.use(protect);

router.get("/me", getMe);
router.put("/me", updateMe);
router.delete("/me", deleteMe);
router.get("/me/registrations", getMyRegistrations);
router.get("/me/attendance", getMyAttendance);

module.exports = router;