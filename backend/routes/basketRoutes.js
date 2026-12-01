const express = require("express");
const { protect } = require("../middleware/auth");
const {
  getBasket, addToBasket, removeFromBasket, checkout,
} = require("../controllers/basketController");

const router = express.Router();

router.use(protect); // safe here: every basket route requires login

router.get("/", getBasket);
router.post("/events", addToBasket);
router.delete("/events/:eventId", removeFromBasket);
router.post("/checkout", checkout);

module.exports = router;