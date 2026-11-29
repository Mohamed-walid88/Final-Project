const mongoose = require("mongoose");

const basketSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    events: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Event",
      },
    ],
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
  }
);

basketSchema.path("events").validate(function (events) {
  const eventIds = events.map((event) => event.toString());
  return eventIds.length === new Set(eventIds).size;
}, "An event can only appear once in the basket");

module.exports = mongoose.models.Basket || mongoose.model("Basket", basketSchema);