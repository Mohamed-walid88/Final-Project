const Registration = require("../models/Registration");
const Basket = require("../models/Basket");
const Review = require("../models/Review");
const {
  registerUserForEvent,
  startOfToday,
} = require("../utils/registerForEvent");
const { loadOwnedEvent } = require("../utils/eventAccess");

// POST /api/events/:eventId/registrations/me: register directly
const registerMe = async (req, res) => {
  const result = await registerUserForEvent(req.user.id, req.params.eventId);
  if (!result.ok)
    return res.status(result.status).json({ message: result.reason });

  // If this event was also in the basket, remove it from there
  await Basket.updateOne(
    { user: req.user.id },
    { $pull: { events: req.params.eventId } },
  );

  res.status(201).json({ registration: result.registration });
};

// DELETE /api/events/:eventId/registrations/me: cancel (keeps the row, changes its status)
const cancelMe = async (req, res) => {
  const registration = await Registration.findOne({
    user: req.user.id,
    event: req.params.eventId,
  });

  if (!registration || registration.status === "cancelled") {
    return res
      .status(404)
      .json({ message: "You are not registered for this event" });
  }
  if (registration.status === "attended") {
    return res
      .status(400)
      .json({ message: "You can't cancel an event you already attended" });
  }

  registration.status = "cancelled";
  await registration.save();
  res.json({ registration });
};

// GET /api/users/me/registrations: upcoming registrations for My Dashboard
const getMyRegistrations = async (req, res) => {
  const status = req.query.status || "registered";

  const registrations = await Registration.find({ user: req.user.id, status })
    .populate({ path: "event", populate: { path: "club", select: "name" } })
    .lean();

  const today = startOfToday();
  const list = registrations
    .filter((r) => r.event) // skip deleted events
    .filter(
      (r) =>
        req.query.includePast === "true" || new Date(r.event.date) >= today,
    )
    .sort((a, b) => new Date(a.event.date) - new Date(b.event.date));

  res.json({ registrations: list });
};

// GET /api/events/:eventId/registrations: attendee list for Manage Event (owner or admin only)
const getEventRegistrations = async (req, res) => {
  const event = await loadOwnedEvent(req.params.eventId, req, res);
  if (!event) return; // 404 or 403 already sent

  const filter = { event: event._id };
  if (req.query.status) filter.status = req.query.status;

  const [registrations, statusRows] = await Promise.all([
    Registration.find(filter)
      .populate("user", "name email id avatar") // the organizer needs to identify the student
      .sort({ registeredAt: 1 })
      .lean(),
    Registration.aggregate([
      { $match: { event: event._id } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const counts = { registered: 0, attended: 0, cancelled: 0 };
  statusRows.forEach((row) => {
    counts[row._id] = row.count;
  });

  res.json({
    event: {
      _id: event._id,
      title: event.title,
      date: event.date,
      capacity: event.capacity,
      status: event.status,
    },
    counts,
    remainingCapacity: Math.max(event.capacity - counts.registered, 0),
    registrations,
  });
};

// PATCH /api/registrations/:registrationId/check-in: the organizer marks a student as attended
const checkIn = async (req, res) => {
  const registration = await Registration.findById(req.params.registrationId);
  if (!registration)
    return res.status(404).json({ message: "Registration not found" });

  // Ownership: only the organizer of THIS event (or an admin) can check people in
  const event = await loadOwnedEvent(registration.event, req, res);
  if (!event) return;

  if (event.status === "cancelled") {
    return res.status(400).json({ message: "This event was cancelled" });
  }
  if (registration.status === "attended") {
    return res
      .status(409)
      .json({ message: "This student is already checked in" });
  }
  if (registration.status === "cancelled") {
    return res.status(400).json({ message: "This registration was cancelled" });
  }

  registration.status = "attended";
  registration.checkedInAt = new Date();
  await registration.save();
  await registration.populate("user", "name email id");

  res.json({ registration });
};

// GET /api/users/me/attendance: attended events for Attendance History, plus whether each is reviewed
const getMyAttendance = async (req, res) => {
  const registrations = await Registration.find({
    user: req.user.id,
    status: "attended",
  })
    .populate({ path: "event", populate: { path: "club", select: "name" } })
    .sort({ checkedInAt: -1 })
    .lean();

  const list = registrations.filter((r) => r.event); // skip deleted events

  // One query for all reviews, not one per event
  const reviews = await Review.find({
    user: req.user.id,
    event: { $in: list.map((r) => r.event._id) },
  })
    .select("event")
    .lean();
  const reviewed = new Set(reviews.map((r) => r.event.toString()));

  res.json({
    registrations: list.map((r) => ({
      ...r,
      hasReviewed: reviewed.has(r.event._id.toString()),
    })),
  });
};

module.exports = {
  registerMe,
  cancelMe,
  getMyRegistrations,
  getEventRegistrations,
  checkIn,
  getMyAttendance,
};