const mongoose = require("mongoose");
const Project = require("../models/Project");
const Task = require("../models/Task");
const { getUserRole } = require("../utils/roles");

const createTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, assignedTo, priority } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Task title is required" });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (!getUserRole(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (assignedTo) {
      if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
        return res.status(400).json({ message: "Invalid assignedTo user ID" });
      }
      if (!getUserRole(project, assignedTo)) {
        return res
          .status(400)
          .json({ message: "Assignee must be a member of this project" });
      }
    }

    const task = await Task.create({
      title,
      description,
      priority,
      assignedTo: assignedTo || null,
      project: project._id,
      createdBy: req.user._id,
    });

    res.status(201).json(task);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { createTask };