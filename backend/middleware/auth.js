const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

const protect = (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  const token = header.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id };
    next();
  } catch (error) {
    return res.status(401).json({ message: "Not authorized, token invalid or expired" });
  }
};

// Loads the account behind the token and blocks deactivated users.
const requireActiveUser = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.user?.id)) {
    return res.status(401).json({ message: "Not authorized, token invalid or expired" });
  }

  const user = await User.findById(req.user.id);

  if (!user) {
    return res.status(401).json({ message: "Not authorized, user not found" });
  }

  if (!user.isActive) {
    return res.status(403).json({ message: "This account is inactive" });
  }

  req.user = user;
  next();
};

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user?.role || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "You do not have permission to perform this action" });
  }

  next();
};

// Public routes keep working when no token is sent. A valid token attaches the user.
const optionalAuth = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return next();
  }

  try {
    const decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    if (!mongoose.isValidObjectId(decoded.id)) return next();

    const user = await User.findById(decoded.id);
    if (user && user.isActive) req.user = user;
  } catch (error) {
    // Ignore invalid tokens on public routes.
  }

  next();
};

module.exports = { protect, requireActiveUser, requireRole, optionalAuth };
