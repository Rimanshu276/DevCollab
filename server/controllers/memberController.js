const Task = require("../models/Task");
const mongoose = require("mongoose");
const Project = require("../models/Project");
const User = require("../models/User");
const { ROLES, getUserRole, canManageMembers } = require("../utils/roles");

const addMember = async (req, res) => {
  try {
    const { email, userId, role = ROLES.MEMBER } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const hasEmail = typeof email === "string" && email.trim() !== "";
    const hasUserId = typeof userId === "string" && mongoose.Types. ObjectId.isValid(userId);

    if (!hasEmail && !hasUserId) {
      return res.status(400).json({ message: "A valid email or userId is required" });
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

    const user = hasUserId
     ? await User.findById(userId)
     : await User.findOne({ email: email.trim().toLowerCase() });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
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

const updateMemberRole = async (req, res) => {
  try {
    const { id, userId } = req.params;
    const { role } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    if (role !== ROLES.ADMIN && role !== ROLES.MEMBER) {
      return res.status(400).json({ message: "Role must be Admin or Member" });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const requesterRole = getUserRole(project, req.user._id);
    if (requesterRole !== ROLES.OWNER) {
      return res.status(403).json({ message: "Only the owner can change roles" });
    }

    const target = project.members.find((m) => String(m.user) === userId);
    if (!target) {
      return res.status(404).json({ message: "User is not a member of this project" });
    }

    if (target.role === role) {
      return res.status(400).json({ message: `User is already ${role}` });
    }

    target.role = role;
    await project.save();
    await project.populate("members.user", "name username email");

    res.status(200).json(project.members);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const removeMember = async (req, res) => {
  try {
    const { id, userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const requesterRole = getUserRole(project, req.user._id);
    if (!requesterRole) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (String(project.owner) === userId) {
      return res.status(400).json({ message: "The owner cannot be removed" });
    }

    const target = project.members.find((m) => String(m.user) === userId);
    if (!target) {
      return res.status(404).json({ message: "User is not a member of this project" });
    }

    const isSelf = String(req.user._id) === userId;
    const allowed =
      isSelf ||
      requesterRole === ROLES.OWNER ||
      (requesterRole === ROLES.ADMIN && target.role === ROLES.MEMBER);

    if (!allowed) {
      return res.status(403).json({ message: "You cannot remove this member" });
    }

    project.members = project.members.filter((m) => String(m.user) !== userId);
    await project.save(); 
    await Task.updateMany(
      { 
          project: project._id, assignedTo: userId 
      },
      { 
        assignedTo: null 
      }
    );
    await project.populate("members.user", "name username email");

    res.status(200).json(project.members);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const transferOwnership = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id) || typeof userId !== "string" || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (getUserRole(project, req.user._id) !== ROLES.OWNER) {
      return res.status(403).json({ message: "Only the owner can transfer ownership" });
    }

    const target = project.members.find((m) => String(m.user) === userId);
    if (!target) {
      return res.status(404).json({ message: "User is not a member of this project" });
    }

    project.owner = target.user;
    project.members = project.members.filter((m) => String(m.user) !== userId);
    project.members.push({ user: req.user._id, role: ROLES.ADMIN });
    await project.save();

    await project.populate("owner", "name username email");
    await project.populate("members.user", "name username email");

    res.status(200).json({ owner: project.owner, members: project.members });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { addMember, getMembers, removeMember, updateMemberRole, transferOwnership };