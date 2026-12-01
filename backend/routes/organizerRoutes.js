const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const { getOrganizerDashboard } = require("../controllers/eventController");

const router = express.Router();

router.get("/dashboard", protect, authorize("organizer", "admin"), getOrganizerDashboard);

module.exports = router;