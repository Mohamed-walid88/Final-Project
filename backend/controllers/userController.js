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
  const user = await User.findById(req.user.id).select("+password +passwordHash");

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const { name, email, password, currentPassword } = req.body;

  if (password !== undefined) {
    if (!currentPassword) {
      return res.status(400).json({ message: "Current password is required" });
    }

    const passwordMatches = await user.comparePassword(currentPassword);
    if (!passwordMatches) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    user.password = password;
  }

  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;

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
