const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const { checkIn } = require("../controllers/registrationController");

const router = express.Router();

router.patch("/:registrationId/check-in", protect, authorize("organizer", "admin"), checkIn);

module.exports = router;