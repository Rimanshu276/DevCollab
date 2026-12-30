const mongoose = require("mongoose");
const Project = require("../models/Project");
const Task = require("../models/Task");
const { ROLES, getUserRole } = require("../utils/roles");

const createTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, assignedTo, priority, dueDate } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    if (typeof title !== "string" || !title.trim()) {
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
      dueDate,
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
    const { status, priority } = req.query;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    if (status !== undefined && !Task.schema.path("status").enumValues.includes(status)) {
      return res.status(400).json({ message: "Invalid status filter" });
    }

    if (priority !== undefined && !Task.schema.path("priority").enumValues.includes(priority)) {
      return res.status(400).json({ message: "Invalid priority filter" });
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
    if (priority) filter.priority = priority;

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

const updateTaskStatus = async (req, res) => {
  try {
    const { id, taskId } = req.params;
    const { status } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    if (!Task.schema.path("status").enumValues.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const role = getUserRole(project, req.user._id);
    if (!role) {
      return res.status(403).json({ message: "Access denied" });
    }

    const task = await Task.findOne({ _id: taskId, project: project._id });
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const isOwnerOrAdmin = role === ROLES.OWNER || role === ROLES.ADMIN;
    const isCreator = String(task.createdBy) === String(req.user._id);
    const isAssignee = task.assignedTo && String(task.assignedTo) === String(req.user._id);

    if (!isOwnerOrAdmin && !isCreator && !isAssignee) {
      return res.status(403).json({ message: "You cannot change this task's status" });
    }

    task.status = status;
    await task.save();
    await task.populate([
      { path: "assignedTo", select: "name username" },
      { path: "createdBy", select: "name username" },
    ]);

    res.status(200).json(task);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const updateTask = async (req, res) => {
  try {
    const { id, taskId } = req.params;
    const { title, description, priority, assignedTo, dueDate } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const role = getUserRole(project, req.user._id);
    if (!role) {
      return res.status(403).json({ message: "Access denied" });
    }

    const task = await Task.findOne({ _id: taskId, project: project._id });
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const isOwnerOrAdmin = role === ROLES.OWNER || role === ROLES.ADMIN;
    const isCreator = String(task.createdBy) === String(req.user._id);

    if (!isOwnerOrAdmin && !isCreator) {
      return res.status(403).json({ message: "You cannot edit this task" });
    }

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({ message: "Task title cannot be empty" });
      }
      task.title = title;
    }

    if (description !== undefined) task.description = description;
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate;

    if (assignedTo !== undefined) {
      if (assignedTo === null) {
        task.assignedTo = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
          return res.status(400).json({ message: "Invalid assignedTo user ID" });
        }
        if (!getUserRole(project, assignedTo)) {
          return res.status(400).json({ message: "Assignee must be a member of this project" });
        }
        task.assignedTo = assignedTo;
      }
    }

    await task.save();
    await task.populate([
      { path: "assignedTo", select: "name username" },
      { path: "createdBy", select: "name username" },
    ]);

    res.status(200).json(task);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const deleteTask = async (req, res) => {
  try {
    const { id, taskId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const role = getUserRole(project, req.user._id);
    if (!role) {
      return res.status(403).json({ message: "Access denied" });
    }

    const task = await Task.findOne({ _id: taskId, project: project._id });
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const isOwnerOrAdmin = role === ROLES.OWNER || role === ROLES.ADMIN;
    const isCreator = String(task.createdBy) === String(req.user._id);

    if (!isOwnerOrAdmin && !isCreator) {
      return res.status(403).json({ message: "You cannot delete this task" });
    }

    await task.deleteOne();

    res.status(200).json({ message: "Task deleted successfully", id: taskId });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getTaskBoard = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (!getUserRole(project, req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const tasks = await Task.find({ project: project._id })
      .populate("assignedTo", "name username")
      .populate("createdBy", "name username")
      .sort({ createdAt: -1 });

    const board = {};
    Task.schema.path("status").enumValues.forEach((status) => {
      board[status] = tasks.filter((task) => task.status === status);
    });

    res.status(200).json(board);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { createTask, getProjectTasks, getTaskById, updateTaskStatus, updateTask, deleteTask, getTaskBoard };