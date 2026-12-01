const Event = require("../models/Event");
const Registration = require("../models/Registration");

const ok = (registration) => ({ ok: true, registration });
const fail = (status, reason) => ({ ok: false, status, reason });

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// Returns { ok: true, registration } or { ok: false, status, reason }
async function registerUserForEvent(userId, eventId) {
  const event = await Event.findById(eventId);
  if (!event) return fail(404, "Event not found");
  if (event.status !== "published") return fail(400, "Event is not open for registration");
  if (event.date < startOfToday()) return fail(400, "Event has already taken place");

  const existing = await Registration.findOne({ user: userId, event: eventId });
  if (existing && existing.status !== "cancelled") return fail(409, "You are already registered for this event");

  const count = await Registration.countDocuments({ event: eventId, status: "registered" });
  if (count >= event.capacity) return fail(409, "Event is full");

  if (existing) {           // re-register after a cancellation: update the existing row, don't insert a new one
    existing.status = "registered"; existing.registeredAt = new Date(); existing.checkedInAt = null;
    await existing.save(); return ok(existing);
  }
  try { return ok(await Registration.create({ user: userId, event: eventId })); }
  catch (e) { if (e.code === 11000) return fail(409, "You are already registered"); throw e; }
}
module.exports = { registerUserForEvent, startOfToday };