const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const {
  getAdminOverview,
  listUsers,
  updateUser,
  listModerationItems,
  moderateItem,
} = require("../controllers/adminController");

const router = express.Router();
router.use(protect, authorize("admin"));

router.get("/overview", getAdminOverview);
router.get("/users", listUsers);
router.patch("/users/:userId", updateUser);
router.get("/moderation/:resource", listModerationItems);
router.patch("/moderation/:resource/:itemId", moderateItem);

module.exports = router;
