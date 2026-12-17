const mongoose = require("mongoose");
const Project = require("../models/Project");
const User = require("../models/User");
const { ROLES, getUserRole, canManageMembers } = require("../utils/roles");

// POST /api/projects/:id/members
const addMember = async (req, res) => {
  try {
    const { email, role = ROLES.MEMBER } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({ message: "Email is required" });
    }

    if (role !== ROLES.ADMIN && role !== ROLES.MEMBER) {
      return res.status(400).json({ message: "Role must be Admin or Member" });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const requesterRole = getUserRole(project, req.user._id);
    if (!canManageMembers(requesterRole)) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (role === ROLES.ADMIN && requesterRole !== ROLES.OWNER) {
      return res.status(403).json({ message: "Only the owner can add admins" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "No user with that email" });
    }

    if (getUserRole(project, user._id)) {
      return res.status(400).json({ message: "User is already in this project" });
    }

    project.members.push({ user: user._id, role });
    await project.save();
    await project.populate("members.user", "name username email");

    res.status(201).json(project.members);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// GET /api/projects/:id/members
const getMembers = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(req.params.id)
      .populate("owner", "name username email")
      .populate("members.user", "name username email");

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (!getUserRole(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    res.status(200).json({ owner: project.owner, members: project.members });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { addMember, getMembers };