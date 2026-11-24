const mongoose = require("mongoose");

// One document per counter, e.g. { _id: "student-2026", seq: 12 }.
// Used to hand out sequential student IDs safely (atomic $inc).
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

module.exports = mongoose.models.Counter || mongoose.model("Counter", counterSchema);
