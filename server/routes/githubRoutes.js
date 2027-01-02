const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const { getConnectUrl } = require("../controllers/githubAuthController");

router.get("/connect", protect, getConnectUrl);

module.exports = router;