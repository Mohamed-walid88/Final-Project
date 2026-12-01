const Review = require("../models/Review");
const Event = require("../models/Event");
const Registration = require("../models/Registration");

// GET /api/events/:eventId/reviews: public
const listReviews = async (req, res) => {
  const event = await Event.findById(req.params.eventId).select("status");
  if (!event || event.status === "draft") {
    return res.status(404).json({ message: "Event not found" });
  }

  const reviews = await Review.find({ event: event._id, isHidden: { $ne: true } })
    .populate("user", "name avatar")            // never the email or student ID publicly
    .sort({ createdAt: -1 })
    .lean();

  const count = reviews.length;
  const averageRating = count
    ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / count) * 10) / 10
    : null;

  res.json({ reviews, averageRating, count });
};

// POST /api/events/:eventId/reviews: only students who ATTENDED
const createReview = async (req, res) => {
  const { eventId } = req.params;
  const rating = Number(req.body.rating);
  const comment = typeof req.body.comment === "string" ? req.body.comment.trim() : "";

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Rating must be a whole number from 1 to 5" });
  }
  if (!comment) {
    return res.status(400).json({ message: "Comment is required" });
  }

  // The main rule of this task: the user must have attended
  const attended = await Registration.findOne({ user: req.user.id, event: eventId, status: "attended" });
  if (!attended) {
    return res.status(403).json({ message: "You can only review events you attended" });
  }

  const existing = await Review.findOne({ user: req.user.id, event: eventId });
  if (existing) {
    return res.status(409).json({ message: "You have already reviewed this event" });
  }

  try {
    const review = await Review.create({ user: req.user.id, event: eventId, rating, comment });
    await review.populate("user", "name avatar");
    res.status(201).json({ review });
  } catch (error) {
    // Two clicks at the same moment: the unique index catches the second one
    if (error.code === 11000) {
      return res.status(409).json({ message: "You have already reviewed this event" });
    }
    throw error;
  }
};

module.exports = { listReviews, createReview };