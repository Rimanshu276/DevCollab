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
    scope: "read:user",
    state,
  });

  res.json({ url: `https://github.com/login/oauth/authorize?${params}` });
};

module.exports = { getConnectUrl };