const Event = require("../models/Event");

// Returns the event if the caller owns it (or is admin).
// Otherwise sends the error response and returns null.
async function loadOwnedEvent(eventId, req, res) {
  const event = await Event.findById(eventId);

  if (!event) {
    res.status(404).json({ message: "Event not found" });
    return null;
  }

  const isOwner = event.organizer.toString() === req.user.id;
  const isAdmin = req.user.role === "admin";

  if (!isOwner && !isAdmin) {
    res.status(403).json({ message: "You can only manage your own events" });
    return null;
  }

  return event;
}

module.exports = { loadOwnedEvent };