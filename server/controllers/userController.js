const User = require("../models/User");

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/users/search?username=ri
const searchUsers = async (req, res) => {
  try {
    const { username } = req.query;

    if (typeof username !== "string" || username.trim().length < 2) {
      return res.status(400).json({ message: "Enter at least 2 characters" });
    }

    const users = await User.find({
      username: { $regex: "^" + escapeRegex(username.trim().toLowerCase()) },
      _id: { $ne: req.user._id },
    })
      .select("name username avatar")
      .limit(10);

    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { searchUsers };