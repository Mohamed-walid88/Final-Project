const mongoose = require("mongoose");
const User = require("../models/User");
const Club = require("../models/Club");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const Review = require("../models/Review");

const badRequest = (message) => {
  const error = new Error(message);
  error.status = 400;
  return error;
};

const getAdminOverview = async (req, res) => {
  const [totalUsers, totalClubs, totalEvents, totalRegistrations, reviewStats] =
    await Promise.all([
      User.countDocuments(),
      Club.countDocuments(),
      Event.countDocuments(),
      Registration.countDocuments(),
      Review.aggregate([
        { $match: { isHidden: { $ne: true } } },
        { $group: { _id: null, averageRating: { $avg: "$rating" } } },
      ]),
    ]);

  res.json({
    overview: {
      totalUsers,
      totalClubs,
      totalEvents,
      totalRegistrations,
      averageRating: reviewStats.length
        ? Math.round(reviewStats[0].averageRating * 10) / 10
        : null,
    },
  });
};

const listUsers = async (req, res) => {
  const filter = {};
  if (req.query.role) {
    if (!["student", "organizer", "admin"].includes(req.query.role)) {
      throw badRequest("Invalid role filter");
    }
    filter.role = req.query.role;
  }
  if (req.query.search) {
    const search = String(req.query.search).trim();
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { id: { $regex: search, $options: "i" } },
      ];
    }
  }

  const users = await User.find(filter)
    .select("name email id role isActive avatar createdAt updatedAt")
    .sort({ createdAt: -1 });

  res.json({ users });
};

const updateUser = async (req, res) => {
  const { userId } = req.params;
  if (!mongoose.isValidObjectId(userId)) throw badRequest("Invalid user ID");

  const changes = ["role", "isActive"].filter((key) => req.body[key] !== undefined);
  if (!changes.length) throw badRequest("Provide role or isActive");

  const user = await User.findById(userId);
  if (!user) return res.status(404).json({ message: "User not found" });

  if (req.body.role !== undefined) {
    if (!["student", "organizer", "admin"].includes(req.body.role)) {
      throw badRequest("Invalid role");
    }
    user.role = req.body.role;
  }
  if (req.body.isActive !== undefined) {
    if (typeof req.body.isActive !== "boolean") {
      throw badRequest("isActive must be true or false");
    }
    user.isActive = req.body.isActive;
  }

  await user.save();
  res.json({ user });
};

const listModerationItems = async (req, res) => {
  const { resource } = req.params;
  let items;

  if (resource === "clubs") {
    items = await Club.find()
      .populate("organizer", "name email")
      .sort({ createdAt: -1 });
  } else if (resource === "events") {
    items = await Event.find()
      .populate("organizer", "name email")
      .populate("club", "name")
      .sort({ createdAt: -1 });
  } else if (resource === "reviews") {
    items = await Review.find()
      .populate("user", "name avatar")
      .populate("event", "title")
      .sort({ createdAt: -1 });
  } else {
    throw badRequest("Moderation resource must be clubs, events, or reviews");
  }

  res.json({ [resource]: items });
};

const moderateItem = async (req, res) => {
  const { resource, itemId } = req.params;
  if (!mongoose.isValidObjectId(itemId)) throw badRequest("Invalid item ID");

  let item;
  if (resource === "clubs") {
    if (typeof req.body.isActive !== "boolean") {
      throw badRequest("isActive must be true or false");
    }
    item = await Club.findByIdAndUpdate(
      itemId,
      { isActive: req.body.isActive },
      { new: true, runValidators: true }
    );
  } else if (resource === "events") {
    if (!["draft", "published", "cancelled", "completed"].includes(req.body.status)) {
      throw badRequest("Invalid event status");
    }
    item = await Event.findByIdAndUpdate(
      itemId,
      { status: req.body.status },
      { new: true, runValidators: true }
    );
  } else if (resource === "reviews") {
    if (typeof req.body.isHidden !== "boolean") {
      throw badRequest("isHidden must be true or false");
    }
    item = await Review.findByIdAndUpdate(
      itemId,
      { isHidden: req.body.isHidden },
      { new: true, runValidators: true }
    );
  } else {
    throw badRequest("Moderation resource must be clubs, events, or reviews");
  }

  if (!item) return res.status(404).json({ message: "Moderation item not found" });
  const key =
    resource === "clubs" ? "club" : resource === "events" ? "event" : "review";
  res.json({ [key]: item });
};

module.exports = {
  getAdminOverview,
  listUsers,
  updateUser,
  listModerationItems,
  moderateItem,
};
