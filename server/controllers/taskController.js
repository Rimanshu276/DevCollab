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

const getProjectTasks = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.query;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    if (status !== undefined && !Task.schema.path("status").enumValues.includes(status)) {
      return res.status(400).json({ message: "Invalid status filter" });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (!getUserRole(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const filter = { project: project._id };
    if (status) filter.status = status;

    const tasks = await Task.find(filter)
      .populate("assignedTo", "name username")
      .populate("createdBy", "name username")
      .sort({ createdAt: -1 });

    res.status(200).json(tasks);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getTaskById = async (req, res) => {
  try {
    const { id, taskId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (!getUserRole(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const task = await Task.findOne({ _id: taskId, project: project._id })
      .populate("assignedTo", "name username")
      .populate("createdBy", "name username");

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    res.status(200).json(task);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { createTask, getProjectTasks, getTaskById };