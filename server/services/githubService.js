const GITHUB_API = "https://api.github.com";

const getRepo = async (fullName) => {
  const response = await fetch(`${GITHUB_API}/repos/${fullName}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "DevCollab",
    },
  });

  if (response.status === 404) return null;

  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status}`);
  }

  return response.json();
};

module.exports = { getRepo };