const express = require("express");
const {
  getClubs,
  getClubById,
  createClub,
  updateClub,
  joinClub,
  leaveClub,
  getClubMembers,
  removeClubMember,
} = require("../controllers/clubController");
const { protect, requireActiveUser, requireRole, optionalAuth } = require("../middleware/auth");

const router = express.Router();
const organizerOnly = [protect, requireActiveUser, requireRole("organizer", "admin")];
const signedIn = [protect, requireActiveUser];

router.get("/", getClubs);
router.post("/", ...organizerOnly, createClub);

router.get("/:id", optionalAuth, getClubById);
router.patch("/:id", ...organizerOnly, updateClub);

router.post("/:id/memberships/me", ...signedIn, joinClub);
router.delete("/:id/memberships/me", ...signedIn, leaveClub);
router.get("/:id/memberships", ...organizerOnly, getClubMembers);
router.delete("/:id/memberships/:userId", ...organizerOnly, removeClubMember);

module.exports = router;
