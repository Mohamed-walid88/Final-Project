const User = require("../models/User");
const jwt = require("jsonwebtoken");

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
    return res
      .status(401)
      .json({ message: "Not authorized, token invalid or expired" });
  }
};

// Use after protect. Loads the user, blocks inactive accounts, and checks the role.
const authorize =
  (...roles) =>
  async (req, res, next) => {
    const user = await User.findById(req.user.id);
    if (!user || !user.isActive)
      return res.status(401).json({ message: "Account not found or inactive" });
    if (roles.length && !roles.includes(user.role))
      return res
        .status(403)
        .json({ message: "You do not have permission to do this" });
    req.user.role = user.role;
    next();
  };

// For public routes that behave differently when someone is logged in (event details).
const optionalAuth = (req, res, next) => {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    try {
      req.user = {
        id: jwt.verify(header.split(" ")[1], process.env.JWT_SECRET).id,
      };
    } catch {}
  }
  next();
};

module.exports = { protect, authorize, optionalAuth };
