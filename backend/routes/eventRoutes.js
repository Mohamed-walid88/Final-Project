const express = require("express");
const { protect, authorize, optionalAuth } = require("../middleware/auth");
const {
  listEvents, getEvent, createEvent, updateEvent,
} = require("../controllers/eventController");
const {
  registerMe, cancelMe, getEventRegistrations,
} = require("../controllers/registrationController");
const { listReviews, createReview } = require("../controllers/reviewController");
const imageUpload = require("../middleware/imageUpload");
const router = express.Router();

// Events
router.get("/", listEvents);
router.get("/:eventId", optionalAuth, getEvent);
router.post("/", protect, authorize("organizer", "admin"), imageUpload, createEvent);
router.patch("/:eventId", protect, authorize("organizer", "admin"), imageUpload, updateEvent);

// Registrations
router.post("/:eventId/registrations/me", protect, registerMe);
router.delete("/:eventId/registrations/me", protect, cancelMe);
router.get("/:eventId/registrations", protect, authorize("organizer", "admin"), getEventRegistrations);

// Reviews
router.get("/:eventId/reviews", listReviews);
router.post("/:eventId/reviews", protect, createReview);

module.exports = router;