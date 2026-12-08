const express = require("express");
const { protect, authorize} = require("../middleware/auth");
const { getMe, updateMe, deleteMe } = require("../controllers/userController");
const { getMyClubs } = require("../controllers/clubController");
const { getMyRegistrations, getMyAttendance } = require("../controllers/registrationController");
const imageUpload = require("../middleware/imageUpload");
const { uploadMyAvatar, deleteMyAvatar } = require("../controllers/imageController");

const router = express.Router();

router.use(protect);

router.get("/me", getMe);
router.put("/me", updateMe);
router.delete("/me", deleteMe);
router.get("/me/clubs", authorize(), getMyClubs);
router.get("/me/registrations", getMyRegistrations);
router.get("/me/attendance", getMyAttendance);
router.post("/me/avatar", imageUpload, uploadMyAvatar);
router.delete("/me/avatar", deleteMyAvatar);

module.exports = router;