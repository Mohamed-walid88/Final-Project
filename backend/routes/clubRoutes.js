const express = require("express");
const {
  getClubs,
  getManagedClubs,
  getClubById,
  createClub,
  updateClub,
  joinClub,
  leaveClub,
  getClubMembers,
  removeClubMember,
} = require("../controllers/clubController");
const { protect, authorize, optionalAuth } = require("../middleware/auth");
const imageUpload = require("../middleware/imageUpload");
const router = express.Router();
const organizerOnly = [protect, authorize("organizer", "admin")];
const signedIn = [protect, authorize()];

router.get("/", getClubs);
router.post("/", ...organizerOnly, imageUpload, createClub);
router.get("/managed", ...organizerOnly, getManagedClubs);

router.get("/:id", optionalAuth, getClubById);
router.patch("/:id", ...organizerOnly, imageUpload, updateClub);

router.post("/:id/memberships/me", ...signedIn, joinClub);
router.delete("/:id/memberships/me", ...signedIn, leaveClub);
router.get("/:id/memberships", ...organizerOnly, getClubMembers);
router.delete("/:id/memberships/:userId", ...organizerOnly, removeClubMember);

module.exports = router;
