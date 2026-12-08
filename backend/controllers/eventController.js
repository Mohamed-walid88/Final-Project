const Event = require("../models/Event");
const Club = require("../models/Club");
const User = require("../models/User");
const Registration = require("../models/Registration");
const Review = require("../models/Review");
const { loadOwnedEvent } = require("../utils/eventAccess");
const { startOfToday } = require("../utils/registerForEvent");
const { getRegisteredCounts, withCapacity } = require("../utils/eventStats");
const { uploadImage, deleteImage } = require("../utils/cloudinaryImages");

// Only these fields may come from the request body. "organizer" is never accepted from the client.
const EDITABLE_FIELDS = [
  "title", "description", "category", "instructorName", "poster",
  "date", "startTime", "endTime", "location", "capacity", "club", "status",
];

const pick = (body, fields) =>
  Object.fromEntries(fields.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

// Stops search text like "c++" or "(" from breaking the regex
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const endOfDay = (value) => {
  const date = new Date(value);
  date.setHours(23, 59, 59, 999);
  return date;
};

// Which status changes are allowed
const ALLOWED_TRANSITIONS = {
  draft: ["published", "cancelled"],
  published: ["cancelled", "completed"],
  cancelled: [],
  completed: [],
};

// If a club is attached, it must exist, be active, and belong to the caller (or the caller is admin)
async function checkClub(clubId, req) {
  if (!clubId) return null;
  const club = await Club.findById(clubId);
  if (!club || !club.isActive) return { status: 404, message: "Club not found" };
  if (club.organizer.toString() !== req.user.id && req.user.role !== "admin") {
    return { status: 403, message: "You can only add events to your own clubs" };
  }
  return null;
}
const listEvents = async (req, res) => {
  const { q, category, club, from, to } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

  // ?past=true lists finished events (newest first) instead of upcoming ones
  const past = req.query.past === "true";

  const filter = past
    ? { status: { $in: ["published", "completed"] } } // never drafts or cancelled
    : { status: "published" }; // students never see drafts
  if (q) {
    const rx = new RegExp(escapeRegex(String(q)), "i");
    const matchingClubIds = await Club.find({ name: rx }).distinct("_id");
    filter.$or = [
      { title: rx },
      { instructorName: rx },
      { category: rx },
      ...(matchingClubIds.length ? [{ club: { $in: matchingClubIds } }] : []),
    ];
  }
  if (category)
    filter.category = new RegExp(escapeRegex(String(category)), "i");
  if (club) filter.club = club;
  if (past) {
    filter.date = { $lt: startOfToday() };
    if (from) filter.date.$gte = new Date(from);
  } else {
    filter.date = { $gte: from ? new Date(from) : startOfToday() }; // upcoming by default
    if (to) filter.date.$lte = endOfDay(to);
  }

  const [events, total] = await Promise.all([
    Event.find(filter)
      .sort(past ? { date: -1, startTime: -1 } : { date: 1, startTime: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("club", "name logo")
      .lean(),
    Event.countDocuments(filter),
  ]);

  const counts = await getRegisteredCounts(events.map((e) => e._id));
  let result = events.map((e) => withCapacity(e, counts));

  // Finished events also carry their average rating so the UI can show how they went
  if (past && events.length) {
    const ratings = await Review.aggregate([
      { $match: { event: { $in: events.map((e) => e._id) } } },
      { $group: { _id: "$event", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    const byEvent = new Map(ratings.map((r) => [r._id.toString(), r]));
    result = result.map((e) => {
      const r = byEvent.get(e._id.toString());
      return {
        ...e,
        averageRating: r ? Math.round(r.avg * 10) / 10 : null,
        reviewCount: r?.count || 0,
      };
    });
  }

  res.json({
    events: result,
    page,
    limit,
    total,
  });
};
const getEvent = async (req, res) => {
  const event = await Event.findById(req.params.eventId)
    .populate("club", "name logo")
    .populate("organizer", "name"); // name only, never the email
  if (!event) return res.status(404).json({ message: "Event not found" });

  const userId = req.user?.id; // set by optionalAuth, if the caller is logged in

  // Drafts are visible only to their organizer or an admin. Everyone else gets 404.
  if (event.status === "draft") {
    const isOwner = userId && event.organizer._id.toString() === userId;
    const isAdmin =
      userId && !isOwner && (await User.findById(userId))?.role === "admin";
    if (!isOwner && !isAdmin)
      return res.status(404).json({ message: "Event not found" });
  }

  const [registeredCount, ratingRows, myRegistration] = await Promise.all([
    Registration.countDocuments({ event: event._id, status: "registered" }),
    Review.aggregate([
      { $match: { event: event._id } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]),
    userId ? Registration.findOne({ user: userId, event: event._id }) : null,
  ]);

  res.json({
    event,
    registeredCount,
    remainingCapacity: Math.max(event.capacity - registeredCount, 0),
    averageRating: ratingRows[0] ? Math.round(ratingRows[0].avg * 10) / 10 : null,
    reviewCount: ratingRows[0]?.count || 0,
    myRegistrationStatus: myRegistration?.status || null, // null, "registered", "cancelled" or "attended"
  });
};
const createEvent = async (req, res) => {
  const data = pick(req.body, EDITABLE_FIELDS);
  data.status = data.status || "draft";

  if (!["draft", "published"].includes(data.status)) {
    return res.status(400).json({ message: "A new event must be draft or published" });
  }
  if (data.date && new Date(data.date) < startOfToday()) {
    return res.status(400).json({ message: "Event date cannot be in the past" });
  }

  const clubError = await checkClub(data.club, req);
  if (clubError) return res.status(clubError.status).json({ message: clubError.message });

  let uploaded;
  if (req.file) {
    try {
      uploaded = await uploadImage(req.file, "campus-events/events");
      data.poster = uploaded.secure_url;
      data.posterPublicId = uploaded.public_id;
    } catch (error) {
      console.error("Event poster upload failed:", error);
      return res.status(502).json({ message: "Event poster upload failed. Please try again." });
    }
  } else {
    data.poster = data.poster || "";
    data.posterPublicId = "";
  }

  data.organizer = req.user.id;

  let event;
  try {
    event = await Event.create(data);
  } catch (error) {
    if (uploaded) {
      try {
        await deleteImage(uploaded.public_id);
      } catch (cleanupError) {
        console.error("Could not clean up failed event poster upload:", cleanupError);
      }
    }
    throw error;
  }

  res.status(201).json({ event });
};
 const updateEvent = async (req, res) => {
  const event = await loadOwnedEvent(req.params.eventId, req, res);
  if (!event) return;

  if (["cancelled", "completed"].includes(event.status)) {
    return res.status(400).json({ message: `A ${event.status} event can't be edited` });
  }

  const changes = pick(req.body, EDITABLE_FIELDS);
  const removeImage = req.body.removeImage === "true" || req.body.removeImage === true;

  if (req.file && removeImage) {
    return res.status(400).json({ message: "Choose a new poster or remove the current one, not both" });
  }

  const previousPublicId = event.posterPublicId;

  if (changes.status && changes.status !== event.status &&
      !ALLOWED_TRANSITIONS[event.status].includes(changes.status)) {
    return res.status(400).json({ message: `Cannot change status from ${event.status} to ${changes.status}` });
  }

  if (changes.capacity !== undefined) {
    const registeredCount = await Registration.countDocuments({
      event: event._id,
      status: "registered",
    });
    if (Number(changes.capacity) < registeredCount) {
      return res.status(400).json({
        message: `Capacity can't be lower than the ${registeredCount} current registrations`,
      });
    }
  }

  if (changes.club) {
    const clubError = await checkClub(changes.club, req);
    if (clubError) return res.status(clubError.status).json({ message: clubError.message });
  } else if (changes.club === "") {
    changes.club = null;
  }

  let uploaded;
  if (req.file) {
    try {
      uploaded = await uploadImage(req.file, "campus-events/events");
      changes.poster = uploaded.secure_url;
      changes.posterPublicId = uploaded.public_id;
    } catch (error) {
      console.error("Event poster upload failed:", error);
      return res.status(502).json({ message: "Event poster upload failed. Please try again." });
    }
  } else if (removeImage) {
    changes.poster = "";
    changes.posterPublicId = "";
  } else if (changes.poster !== undefined) {
    changes.posterPublicId = "";
  }

  event.set(changes);

  try {
    await event.save();
  } catch (error) {
    if (uploaded) {
      try {
        await deleteImage(uploaded.public_id);
      } catch (cleanupError) {
        console.error("Could not clean up failed event poster upload:", cleanupError);
      }
    }
    throw error;
  }

  let warning;
  if (previousPublicId && previousPublicId !== event.posterPublicId) {
    try {
      await deleteImage(previousPublicId);
    } catch (error) {
      console.error("Could not remove previous event poster:", error);
      warning = "The event was saved, but its previous poster could not be deleted.";
    }
  }

  res.json({ event, ...(warning ? { warning } : {}) });
};
const getOrganizerDashboard = async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { organizer: req.user.id };
  const events = await Event.find(filter).sort({ date: 1 }).populate("club", "name").lean();

  const counts = await getRegisteredCounts(events.map((e) => e._id));
  const all = events.map((e) => withCapacity(e, counts));
  const today = startOfToday();

  const upcoming = all.filter((e) => new Date(e.date) >= today && ["draft", "published"].includes(e.status));
  const past = all.filter((e) => !upcoming.includes(e));

  res.json({
    totals: {
      events: all.length,
      published: all.filter((e) => e.status === "published").length,
      drafts: all.filter((e) => e.status === "draft").length,
      upcoming: upcoming.length,
      registrations: all.reduce((sum, e) => sum + e.registeredCount, 0),
    },
    upcoming,
    past,
  });
};
module.exports = { listEvents, getEvent, createEvent, updateEvent, getOrganizerDashboard };