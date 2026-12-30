const mongoose = require("mongoose");
const Project = require("../models/Project");
const { getUserRole, canManageMembers } = require("../utils/roles");
const { getRepo } = require("../services/githubService");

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

module.exports = { linkRepo };