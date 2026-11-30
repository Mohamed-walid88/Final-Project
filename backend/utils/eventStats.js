const Registration = require("../models/Registration");

// Returns a Map: "eventId" -> number of registrations with status "registered"
async function getRegisteredCounts(eventIds) {
  const rows = await Registration.aggregate([
    { $match: { event: { $in: eventIds }, status: "registered" } },
    { $group: { _id: "$event", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [r._id.toString(), r.count]));
}

// Adds registeredCount and remainingCapacity to each event
function withCapacity(event, counts) {
  const registeredCount = counts.get(event._id.toString()) || 0;
  return {
    ...event,
    registeredCount,
    remainingCapacity: Math.max(event.capacity - registeredCount, 0),
  };
}

module.exports = { getRegisteredCounts, withCapacity };