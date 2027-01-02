const GITHUB_API = "https://api.github.com";

const githubFetch = async (path) => {
  const response = await fetch(`${GITHUB_API}${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "DevCollab",
    },
  });

  if (response.status === 404) return null;
  if (response.status === 409) return []; // repo has no commits yet

  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status}`);
  }

  return response.json();
};

const getRepo = (fullName) => githubFetch(`/repos/${fullName}`);

const getCommits = (fullName) =>
  githubFetch(`/repos/${fullName}/commits?per_page=5`);

const getPullRequests = (fullName) =>
  githubFetch(`/repos/${fullName}/pulls?state=all&per_page=5`);

const exchangeCodeForToken = async (code) => {
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      redirect_uri: process.env.GITHUB_CALLBACK_URL,
      code,
    }),
  });
  const data = await response.json();
  return data.access_token || null;
};

const getAuthenticatedUser = async (token) => {
  const response = await fetch(`${GITHUB_API}/user`, {
    headers: { Authorization: `Bearer ${token}`, "User-Agent": "DevCollab" },
  });
  if (!response.ok) throw new Error(`GitHub API error: ${response.status}`);
  return response.json();
};

module.exports = {
  getRepo,
  getCommits,
  getPullRequests,
  exchangeCodeForToken,
  getAuthenticatedUser,
};