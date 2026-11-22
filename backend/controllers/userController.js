const User = require("../models/User");

// GET /api/users/me
const getMe = async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.json({ user });
};

// PUT /api/users/me
const updateMe = async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const { name, email, password } = req.body;

  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;
  if (password !== undefined) user.password = password;

  await user.save();

  res.json({ user });
};

// DELETE /api/users/me
const deleteMe = async (req, res) => {
  const user = await User.findByIdAndDelete(req.user.id);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.json({ message: "Account deleted successfully" });
};

module.exports = { getMe, updateMe, deleteMe };
