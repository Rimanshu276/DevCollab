const crypto = require("crypto");
const mongoose = require("mongoose");
const Project = require("../models/Project");
const { getUserRole, canManageMembers } = require("../utils/roles");

// POST /api/projects/:id/invite
const createInvite = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const requesterRole = getUserRole(project, req.user._id);
    if (!canManageMembers(requesterRole)) {
      return res.status(403).json({ message: "Access denied" });
    }

    project.inviteCode = crypto.randomBytes(6).toString("hex");
    await project.save();

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

    res.status(201).json({
      inviteCode: project.inviteCode,
      inviteLink: `${clientUrl}/join/${project.inviteCode}`,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { createInvite };