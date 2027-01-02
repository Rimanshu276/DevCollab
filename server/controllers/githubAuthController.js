const User = require("../models/User");
const { encrypt } = require("../utils/tokenCrypto");
const { exchangeCodeForToken, getAuthenticatedUser } = require("../services/githubService");

const jwt = require("jsonwebtoken");

const getConnectUrl = (req, res) => {
  const state = jwt.sign(
    { userId: req.user._id, purpose: "github-connect" },
    process.env.JWT_SECRET,
    { expiresIn: "10m" }
  );

  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: process.env.GITHUB_CALLBACK_URL,
    scope: "read:user repo",
    state,
  });

  res.json({ url: `https://github.com/login/oauth/authorize?${params}` });
};

const handleCallback = (req, res) => {
  const { code, state } = req.query;
  if (!code || !state) {
    return res.status(400).json({ message: "GitHub authorization was not completed" });
  }
  res.json({ message: "Now send these to /api/github/connect/complete", code, state });
};

const completeConnection = async (req, res) => {
  try {
    const { code, state } = req.body || {};
    if (typeof code !== "string" || typeof state !== "string") {
      return res.status(400).json({ message: "code and state are required" });
    }

    let payload;
    try {
      payload = jwt.verify(state, process.env.JWT_SECRET);
    } catch {
      return res.status(400).json({ message: "Invalid or expired state" });
    }

    if (payload.purpose !== "github-connect" || payload.userId !== String(req.user._id)) {
      return res.status(403).json({ message: "This request was not started by you" });
    }

    const token = await exchangeCodeForToken(code);
    if (!token) {
      return res.status(400).json({ message: "Invalid or expired code" });
    }

    const githubUser = await getAuthenticatedUser(token);

    await User.findByIdAndUpdate(req.user._id, {
      github: { username: githubUser.login, accessToken: encrypt(token) },
    });

    res.json({ message: "GitHub connected", username: githubUser.login });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not connect GitHub" });
  }
};

module.exports = { getConnectUrl, handleCallback, completeConnection };
