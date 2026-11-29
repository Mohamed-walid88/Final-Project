const mongoose = require("mongoose");

const membershipSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  club: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Club",
    required: true,
  },
  joinedAt: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ["active", "left"],
    default: "active",
    required: true,
  },
});

membershipSchema.index({ user: 1, club: 1 }, { unique: true });
membershipSchema.index({ club: 1, status: 1 });
membershipSchema.index({ user: 1, status: 1 });

module.exports = mongoose.models.Membership || mongoose.model("Membership", membershipSchema);