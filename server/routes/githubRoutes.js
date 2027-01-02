const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const { getConnectUrl, handleCallback, completeConnection } = require("../controllers/githubAuthController");

router.get("/connect", protect, getConnectUrl);
router.get("/callback", handleCallback);
router.post("/connect/complete", protect, completeConnection);

module.exports = router;