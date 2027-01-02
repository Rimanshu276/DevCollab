const mongoose = require("mongoose");
const Project = require("../models/Project");
const User = require("../models/User");
const { getUserRole, canManageMembers } = require("../utils/roles");
const { decrypt } = require("../utils/tokenCrypto");
const { getRepo, getCommits, getPullRequests } = require("../services/githubService");

const REPO_PATTERN = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;

const getUserToken = async (userId) => {
  const user = await User.findById(userId).select("+github.accessToken");
  return user?.github?.accessToken ? decrypt(user.github.accessToken) : undefined;
};

const getLinkerToken = (project) => {
  const { linkedBy } = project.githubRepo;
  if (!linkedBy || !canManageMembers(getUserRole(project, linkedBy))) return undefined;
  return getUserToken(linkedBy);
};

const loadLinkedProject = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ message: "Invalid project ID" });
    return null;
  }

  const project = await Project.findById(req.params.id);

  if (!project) {
    res.status(404).json({ message: "Project not found" });
    return null;
  }

  if (!getUserRole(project, req.user._id)) {
    res.status(403).json({ message: "Access denied" });
    return null;
  }

  if (!project.githubRepo?.fullName) {
    res.status(404).json({ message: "No repo linked to this project" });
    return null;
  }

  return project;
};

const linkRepo = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const { repo } = req.body || {};

    if (typeof repo !== "string" || !REPO_PATTERN.test(repo)) {
      return res.status(400).json({ message: "Repo must look like owner/name" });
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (!canManageMembers(getUserRole(project, req.user._id))) {
      return res.status(403).json({ message: "Access denied" });
    }

    const token = await getUserToken(req.user._id);
    const data = await getRepo(repo, token);

    if (!data) {
      return res.status(404).json({ message: "GitHub repo not found" });
    }

    project.githubRepo = {
      fullName: data.full_name,
      url: data.html_url,
      linkedBy: req.user._id,
    };
    await project.save();

    res.status(200).json(project.githubRepo);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getRepoInfo = async (req, res) => {
  try {
    const project = await loadLinkedProject(req, res);
    if (!project) return;

    const token = await getLinkerToken(project);
    const data = await getRepo(project.githubRepo.fullName, token);

    if (!data) {
      return res.status(404).json({ message: "GitHub repo not found" });
    }

    res.status(200).json({
      fullName: data.full_name,
      url: data.html_url,
      description: data.description,
      language: data.language,
      stars: data.stargazers_count,
      forks: data.forks_count,
      openIssues: data.open_issues_count,
      defaultBranch: data.default_branch,
      lastPushed: data.pushed_at,
      private: data.private,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getRepoActivity = async (req, res) => {
  try {
    const project = await loadLinkedProject(req, res);
    if (!project) return;

    const fullName = project.githubRepo.fullName;
    const token = await getLinkerToken(project);

    const [commits, pulls] = await Promise.all([
      getCommits(fullName, token),
      getPullRequests(fullName, token),
    ]);

    if (!commits || !pulls) {
      return res.status(404).json({ message: "GitHub repo not found" });
    }

    res.status(200).json({
      commits: commits.map((c) => ({
        sha: c.sha.slice(0, 7),
        message: c.commit.message.split("\n")[0],
        author: c.commit.author.name,
        date: c.commit.author.date,
        url: c.html_url,
      })),
      pullRequests: pulls.map((p) => ({
        number: p.number,
        title: p.title,
        state: p.state,
        author: p.user?.login,
        url: p.html_url,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const unlinkRepo = async (req, res) => {
  try {
    const project = await loadLinkedProject(req, res);
    if (!project) return;

    if (!canManageMembers(getUserRole(project, req.user._id))) {
      return res.status(403).json({ message: "Access denied" });
    }

    project.githubRepo = undefined;
    await project.save();

    res.status(200).json({ message: "Repo unlinked" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { linkRepo, getRepoInfo, getRepoActivity, unlinkRepo };