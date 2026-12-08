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
const { protect, authorize, optionalAuth } = require("../middleware/auth");

const router = express.Router();
const organizerOnly = [protect, authorize("organizer", "admin")];
const signedIn = [protect, authorize()];
const imageUpload = require("../middleware/imageUpload");
const { uploadClubLogo, deleteClubLogo } = require("../controllers/imageController");

router.get("/", getClubs);
router.post("/", ...organizerOnly, createClub);

router.get("/:id", optionalAuth, getClubById);
router.patch("/:id", ...organizerOnly, updateClub);

router.post("/:id/memberships/me", ...signedIn, joinClub);
router.delete("/:id/memberships/me", ...signedIn, leaveClub);
router.get("/:id/memberships", ...organizerOnly, getClubMembers);
router.delete("/:id/memberships/:userId", ...organizerOnly, removeClubMember);
router.post("/:id/logo", ...organizerOnly, imageUpload, uploadClubLogo);
router.delete("/:id/logo", ...organizerOnly, deleteClubLogo);
module.exports = router;
