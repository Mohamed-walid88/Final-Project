const express = require("express");
const { protect, requireActiveUser } = require("../middleware/auth");
const { getMe, updateMe, deleteMe } = require("../controllers/userController");
const { getMyClubs } = require("../controllers/clubController");

const router = express.Router();

router.use(protect); // every route below requires a valid token

router.get("/me", getMe);
router.put("/me", updateMe);
router.delete("/me", deleteMe);
router.get("/me/clubs", requireActiveUser, getMyClubs);

module.exports = router;
