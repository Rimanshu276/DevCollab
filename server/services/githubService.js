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

module.exports = { getRepo, getCommits, getPullRequests };