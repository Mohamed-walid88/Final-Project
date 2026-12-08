const Basket = require("../models/Basket");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const { registerUserForEvent, startOfToday } = require("../utils/registerForEvent");
const { getRegisteredCounts, withCapacity } = require("../utils/eventStats");

// Every user gets a basket automatically the first time they use it
async function getOrCreateBasket(userId) {
  let basket = await Basket.findOne({ user: userId });
  if (!basket) basket = await Basket.create({ user: userId, events: [] });
  return basket;
}

// Builds the basket response: each event with capacity and whether it can still be checked out
async function buildBasketResponse(userId) {
  const basket = await Basket.findOne({ user: userId })
    .populate({ path: "events", populate: { path: "club", select: "name" } })
    .lean();

  const events = (basket?.events || []).filter(Boolean);
  const ids = events.map((e) => e._id);

  const [counts, myRegs] = await Promise.all([
    getRegisteredCounts(ids),
    Registration.find({ user: userId, event: { $in: ids }, status: { $ne: "cancelled" } })
      .select("event")
      .lean(),
  ]);
  const alreadyRegistered = new Set(myRegs.map((r) => r.event.toString()));
  const today = startOfToday();

  const items = events.map((e) => {
    const item = withCapacity(e, counts);
    let unavailableReason = null;
    if (e.status !== "published") unavailableReason = "Event is not open for registration";
    else if (new Date(e.date) < today) unavailableReason = "Event has already taken place";
    else if (alreadyRegistered.has(e._id.toString())) unavailableReason = "You are already registered";
    else if (item.remainingCapacity === 0) unavailableReason = "Event is full";
    return { ...item, available: !unavailableReason, unavailableReason };
  });

  return { _id: basket?._id, events: items, updatedAt: basket?.updatedAt };
}

// GET /api/basket
const getBasket = async (req, res) => {
  await getOrCreateBasket(req.user.id);
  res.json({ basket: await buildBasketResponse(req.user.id) });
};

// POST /api/basket/events   body: { eventId }
const addToBasket = async (req, res) => {
  const { eventId } = req.body;
  if (!eventId) return res.status(400).json({ message: "eventId is required" });

  const event = await Event.findById(eventId);
  if (!event || event.status !== "published") {
    return res.status(404).json({ message: "Event not found or not open for registration" });
  }
  if (event.date < startOfToday()) {
    return res.status(400).json({ message: "Event has already taken place" });
  }

  const existing = await Registration.findOne({
    user: req.user.id, event: eventId, status: { $ne: "cancelled" },
  });
  if (existing) return res.status(409).json({ message: "You are already registered for this event" });

  const registeredCount = await Registration.countDocuments({ event: eventId, status: "registered" });
  if (registeredCount >= event.capacity) return res.status(409).json({ message: "Event is full" });

  await getOrCreateBasket(req.user.id);
  // $addToSet adds the event only if it isn't already there, so there are no duplicates
  await Basket.updateOne({ user: req.user.id }, { $addToSet: { events: event._id } });

  res.json({ basket: await buildBasketResponse(req.user.id) });
};

// DELETE /api/basket/events/:eventId
const removeFromBasket = async (req, res) => {
  await Basket.updateOne({ user: req.user.id }, { $pull: { events: req.params.eventId } });
  res.json({ basket: await buildBasketResponse(req.user.id) });
};

// POST /api/basket/checkout
const checkout = async (req, res) => {
  const basket = await Basket.findOne({ user: req.user.id }).populate("events", "title");
  if (!basket || basket.events.length === 0) {
    return res.status(400).json({ message: "Your basket is empty" });
  }

  const registered = [];
  const failed = [];

  // One at a time (not Promise.all) so the capacity checks don't race each other
  for (const event of basket.events) {
    const result = await registerUserForEvent(req.user.id, event._id);
    if (result.ok) registered.push(result.registration);
    else failed.push({ eventId: event._id, title: event.title, reason: result.reason });
  }

  // Remove only the events that succeeded. Failed ones stay so the student can see why.
  if (registered.length) {
    await Basket.updateOne(
      { user: req.user.id },
      { $pull: { events: { $in: registered.map((r) => r.event) } } }
    );
  }

  res.json({
    registered,
    failed,
    failures: failed,
    basket: await buildBasketResponse(req.user.id),
  });
};

module.exports = { getBasket, addToBasket, removeFromBasket, checkout };