const mongoose = require("mongoose");
const Project = require("../models/Project");
const { getUserRole, canManageMembers } = require("../utils/roles");
const { getRepo, getCommits, getPullRequests } = require("../services/githubService");

const REPO_PATTERN = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;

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

    const data = await getRepo(repo);

    if (!data) {
      return res.status(404).json({ message: "GitHub repo not found" });
    }

    project.githubRepo = { fullName: data.full_name, url: data.html_url };
    await project.save();

    res.status(200).json(project.githubRepo);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getRepoInfo = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (!getUserRole(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (!project.githubRepo?.fullName) {
      return res.status(404).json({ message: "No repo linked to this project" });
    }

    const data = await getRepo(project.githubRepo.fullName);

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
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getRepoActivity = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (!getUserRole(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const fullName = project.githubRepo?.fullName;

    if (!fullName) {
      return res.status(404).json({ message: "No repo linked to this project" });
    }

    const [commits, pulls] = await Promise.all([
      getCommits(fullName),
      getPullRequests(fullName),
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

module.exports = { linkRepo, getRepoInfo, getRepoActivity };