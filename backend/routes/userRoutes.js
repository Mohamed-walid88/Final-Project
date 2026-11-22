const express = require("express");
const { protect } = require("../middleware/auth");
const { getMe, updateMe, deleteMe } = require("../controllers/userController");

const router = express.Router();

router.use(protect); // every route below requires a valid token

router.get("/me", getMe);
router.put("/me", updateMe);
router.delete("/me", deleteMe);

module.exports = router;
