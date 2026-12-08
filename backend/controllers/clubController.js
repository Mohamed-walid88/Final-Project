const mongoose = require("mongoose");
const Club = require("../models/Club");
const Membership = require("../models/Membership");
const Event = require("../models/Event");
const { uploadImage, deleteImage } = require("../utils/cloudinaryImages");

const ORGANIZER_FIELDS = "name email avatar";
const MEMBER_FIELDS = "name email avatar id";
const CLUB_TEXT_LIMITS = {
  name: 100,
  description: 2000,
  category: 80,
  logo: 500,
};

const badRequest = (message) => {
  const error = new Error(message);
  error.status = 400;
  return error;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const readText = (value, field, { required = false } = {}) => {
  if (value === undefined || value === null) {
    if (required) throw badRequest(`${field} is required`);
    return undefined;
  }

  if (typeof value !== "string") throw badRequest(`${field} must be a string`);

  const trimmed = value.trim();
  if (required && !trimmed) throw badRequest(`${field} is required`);
  if (trimmed.length > CLUB_TEXT_LIMITS[field]) {
    throw badRequest(`${field} must be at most ${CLUB_TEXT_LIMITS[field]} characters`);
  }

  return trimmed;
};

const organizerIdOf = (club) => String(club.organizer?._id || club.organizer);

const canManageClub = (club, user) =>
  user.role === "admin" || organizerIdOf(club) === String(user.id);

const assertCanManageClub = (club, user) => {
  if (!canManageClub(club, user)) {
    const error = new Error("You can only manage clubs you organize");
    error.status = 403;
    throw error;
  }
};

const findClubById = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw badRequest("Invalid ID format");

  const club = await Club.findById(id);
  if (!club) {
    const error = new Error("Club not found");
    error.status = 404;
    throw error;
  }

  return club;
};

const memberCountsByClub = async (clubIds) => {
  if (!clubIds.length) return new Map();

  const rows = await Membership.aggregate([
    { $match: { club: { $in: clubIds }, status: "active" } },
    { $group: { _id: "$club", count: { $sum: 1 } } },
  ]);

  return new Map(rows.map((row) => [String(row._id), row.count]));
};

const startOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

// GET /api/clubs?search=&category=
const getClubs = async (req, res) => {
  const { search, category } = req.query;
  const filter = { isActive: true };

  if (search !== undefined && search !== "") {
    if (typeof search !== "string") throw badRequest("search must be a string");
    const term = search.trim();
    if (term.length > 100) throw badRequest("search must be at most 100 characters");

    if (term) {
      const pattern = new RegExp(escapeRegex(term), "i");
      filter.$or = [{ name: pattern }, { description: pattern }, { category: pattern }];
    }
  }

  if (category !== undefined && category !== "") {
    const categoryText = readText(category, "category", { required: true });
    filter.category = new RegExp(`^${escapeRegex(categoryText)}$`, "i");
  }

  const clubs = await Club.find(filter)
    .populate("organizer", ORGANIZER_FIELDS)
    .sort({ createdAt: -1 });

  const counts = await memberCountsByClub(clubs.map((club) => club._id));

  res.json({
    clubs: clubs.map((club) => ({
      ...club.toObject(),
      memberCount: counts.get(String(club._id)) || 0,
    })),
  });
};

// GET /api/clubs/managed
const getManagedClubs = async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { organizer: req.user.id };
  const clubs = await Club.find(filter)
    .populate("organizer", ORGANIZER_FIELDS)
    .sort({ createdAt: -1 });
  const counts = await memberCountsByClub(clubs.map((club) => club._id));

  res.json({
    clubs: clubs.map((club) => ({
      ...club.toObject(),
      memberCount: counts.get(String(club._id)) || 0,
    })),
  });
};

// GET /api/clubs/:id
const getClubById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw badRequest("Invalid ID format");

  const club = await Club.findById(req.params.id).populate("organizer", ORGANIZER_FIELDS);
  if (!club) return res.status(404).json({ message: "Club not found" });

  const viewer = req.user || null;
  const viewerCanManage = viewer ? canManageClub(club, viewer) : false;

  if (!club.isActive && !viewerCanManage) {
    return res.status(404).json({ message: "Club not found" });
  }

  const [memberCount, upcomingEvents, membership] = await Promise.all([
    Membership.countDocuments({ club: club._id, status: "active" }),
    Event.find({
      club: club._id,
      status: "published",
      date: { $gte: startOfToday() },
    })
      .sort({ date: 1, startTime: 1 })
      .select("title category poster date startTime endTime location capacity status"),
    viewer
      ? Membership.findOne({ user: viewer._id, club: club._id }).select("status joinedAt")
      : null,
  ]);

  const payload = {
    ...club.toObject(),
    memberCount,
    upcomingEvents,
    membershipStatus: membership?.status || null,
  };

  if (viewerCanManage) {
    payload.events = await Event.find({ club: club._id }).sort({ date: 1, startTime: 1 });
  }

  res.json({ club: payload });
};

// POST /api/clubs
const createClub = async (req, res) => {
  const name = readText(req.body.name, "name", { required: true });
  const description = readText(req.body.description, "description", { required: true });
  const category = readText(req.body.category, "category", { required: true });

  let uploaded;
  if (req.file) {
    try {
      uploaded = await uploadImage(req.file, "campus-events/clubs");
    } catch (error) {
      console.error("Club logo upload failed:", error);
      return res.status(502).json({ message: "Club logo upload failed. Please try again." });
    }
  }

  let club;
  try {
    club = await Club.create({
      name,
      description,
      category,
      logo: uploaded?.secure_url || readText(req.body.logo, "logo") || "",
      logoPublicId: uploaded?.public_id || "",
      organizer: req.user.id,
      isActive: true,
    });
  } catch (error) {
    if (uploaded) {
      try {
        await deleteImage(uploaded.public_id);
      } catch (cleanupError) {
        console.error("Could not clean up failed club logo upload:", cleanupError);
      }
    }
    throw error;
  }

  await club.populate("organizer", ORGANIZER_FIELDS);

  res.status(201).json({
    club: { ...club.toObject(), memberCount: 0 },
  });
};

// PATCH /api/clubs/:id
// Deactivate by sending { isActive: false }. The same call can turn a club back on.
const updateClub = async (req, res) => {
  const club = await findClubById(req.params.id);
  assertCanManageClub(club, req.user);

  const removeImage = req.body.removeImage === "true" || req.body.removeImage === true;
  if (req.file && removeImage) {
    throw badRequest("Choose a new logo or remove the current one, not both");
  }

  const editable = ["name", "description", "category", "logo", "isActive"];
  if (!editable.some((field) => req.body[field] !== undefined) && !req.file && !removeImage) {
    throw badRequest("No valid fields to update");
  }

  if (req.body.name !== undefined) club.name = readText(req.body.name, "name", { required: true });
  if (req.body.description !== undefined) {
    club.description = readText(req.body.description, "description", { required: true });
  }
  if (req.body.category !== undefined) {
    club.category = readText(req.body.category, "category", { required: true });
  }
  if (req.body.isActive !== undefined) {
    if (typeof req.body.isActive !== "boolean" && !["true", "false"].includes(req.body.isActive)) {
      throw badRequest("isActive must be true or false");
    }
    club.isActive = req.body.isActive === true || req.body.isActive === "true";
  }

  const previousPublicId = club.logoPublicId;
  let uploaded;

  if (req.file) {
    try {
      uploaded = await uploadImage(req.file, "campus-events/clubs");
      club.logo = uploaded.secure_url;
      club.logoPublicId = uploaded.public_id;
    } catch (error) {
      console.error("Club logo upload failed:", error);
      return res.status(502).json({ message: "Club logo upload failed. Please try again." });
    }
  } else if (removeImage) {
    club.logo = "";
    club.logoPublicId = "";
  } else if (req.body.logo !== undefined) {
    club.logo = readText(req.body.logo, "logo") || "";
    club.logoPublicId = "";
  }

  try {
    await club.save();
  } catch (error) {
    if (uploaded) {
      try {
        await deleteImage(uploaded.public_id);
      } catch (cleanupError) {
        console.error("Could not clean up failed club logo upload:", cleanupError);
      }
    }
    throw error;
  }

  await club.populate("organizer", ORGANIZER_FIELDS);

  let warning;
  if (previousPublicId && previousPublicId !== club.logoPublicId) {
    try {
      await deleteImage(previousPublicId);
    } catch (error) {
      console.error("Could not remove previous club logo:", error);
      warning = "The club was saved, but its previous logo could not be deleted.";
    }
  }

  const memberCount = await Membership.countDocuments({ club: club._id, status: "active" });
  res.json({
    club: { ...club.toObject(), memberCount },
    ...(warning ? { warning } : {}),
  });
};

// POST /api/clubs/:id/memberships/me
const joinClub = async (req, res) => {
  const club = await findClubById(req.params.id);

  if (!club.isActive) {
    return res.status(400).json({ message: "This club is not accepting members" });
  }

  const existing = await Membership.findOne({ user: req.user.id, club: club._id });

  if (existing?.status === "active") {
    return res.status(409).json({ message: "You are already a member of this club" });
  }

  if (existing) {
    existing.status = "active";
    existing.joinedAt = new Date();
    await existing.save();
    return res.json({ membership: existing });
  }

  try {
    const membership = await Membership.create({
      user: req.user.id,
      club: club._id,
      status: "active",
    });
    return res.status(201).json({ membership });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "You are already a member of this club" });
    }
    throw error;
  }
};

// DELETE /api/clubs/:id/memberships/me
const leaveClub = async (req, res) => {
  const club = await findClubById(req.params.id);
  const membership = await Membership.findOne({
    user: req.user.id,
    club: club._id,
    status: "active",
  });

  if (!membership) {
    return res.status(404).json({ message: "You are not a member of this club" });
  }

  membership.status = "left";
  await membership.save();

  res.json({ message: "You left the club", membership });
};

// GET /api/users/me/clubs
const getMyClubs = async (req, res) => {
  const memberships = await Membership.find({ user: req.user.id, status: "active" })
    .populate({
      path: "club",
      populate: { path: "organizer", select: ORGANIZER_FIELDS },
    })
    .sort({ joinedAt: -1 });

  const clubs = memberships.filter((membership) => membership.club).map((membership) => membership.club);
  const counts = await memberCountsByClub(clubs.map((club) => club._id));

  res.json({
    clubs: memberships
      .filter((membership) => membership.club)
      .map((membership) => ({
        ...membership.club.toObject(),
        memberCount: counts.get(String(membership.club._id)) || 0,
        joinedAt: membership.joinedAt,
        membershipStatus: membership.status,
      })),
  });
};

// GET /api/clubs/:id/memberships?status=active|left
const getClubMembers = async (req, res) => {
  const club = await findClubById(req.params.id);
  assertCanManageClub(club, req.user);

  const status = req.query.status || "active";
  if (!["active", "left"].includes(status)) {
    throw badRequest("status must be active or left");
  }

  const memberships = await Membership.find({ club: club._id, status })
    .populate("user", MEMBER_FIELDS)
    .sort({ joinedAt: -1 });

  res.json({
    members: memberships.map((membership) => ({
      user: membership.user,
      joinedAt: membership.joinedAt,
      status: membership.status,
    })),
  });
};

// DELETE /api/clubs/:id/memberships/:userId
const removeClubMember = async (req, res) => {
  const club = await findClubById(req.params.id);
  assertCanManageClub(club, req.user);

  if (!mongoose.isValidObjectId(req.params.userId)) throw badRequest("Invalid ID format");

  const membership = await Membership.findOne({
    user: req.params.userId,
    club: club._id,
    status: "active",
  });

  if (!membership) {
    return res.status(404).json({ message: "Active membership not found" });
  }

  membership.status = "left";
  await membership.save();

  res.json({ message: "Member removed", membership });
};

module.exports = {
  getClubs,
  getManagedClubs,
  getClubById,
  createClub,
  updateClub,
  joinClub,
  leaveClub,
  getMyClubs,
  getClubMembers,
  removeClubMember,
};
