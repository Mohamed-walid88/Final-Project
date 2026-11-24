const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Counter = require("../models/Counter");

const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

// Builds the next student ID: current year + 3-digit counter (e.g. "2026001").
// $inc is atomic, so two people registering at the same time never get the same number.
const generateStudentId = async () => {
  const year = new Date().getFullYear();
  const counter = await Counter.findOneAndUpdate(
    { _id: `student-${year}` },
    { $inc: { seq: 1 } },
    { returnDocument: "after", upsert: true }
  );
  return `${year}${String(counter.seq).padStart(3, "0")}`;
};

// POST /api/auth/register
const register = async (req, res) => {
  // `id` is NOT read from the body anymore: the server assigns it.
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "name, email and password are required" });
  }

  // Retry in the rare case the generated ID is already taken
  // (e.g. a user that was created manually with the same ID).
  const MAX_ATTEMPTS = 5;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const id = await generateStudentId();
      const user = await User.create({ id, name, email, password });
      return res.status(201).json({ token: generateToken(user._id), user });
    } catch (error) {
      const idCollision = error.code === 11000 && error.keyValue && "id" in error.keyValue;
      if (!idCollision || attempt === MAX_ATTEMPTS) throw error;
    }
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "email and password are required" });
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  res.json({ token: generateToken(user._id), user });
};

module.exports = { register, login };
