const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const {
  addMember,
  getMembers,
  removeMember,
  updateMemberRole,
  transferOwnership,
} = require("../controllers/memberController");

const { createInvite, joinProject } = require("../controllers/inviteController");

const {
  createProject,
  getMyProjects,
  getProjectById,
  updateProject,
  deleteProject,
} = require("../controllers/projectController");

const {
  createTask,
  getProjectTasks,
  getTaskById,
  updateTaskStatus,
  updateTask,
  deleteTask,
  getTaskBoard,
} = require("../controllers/taskController");

const {
  linkRepo,
  getRepoInfo,
  getRepoActivity,
  unlinkRepo,
} = require("../controllers/githubController");

router.post("/", protect, createProject);
router.post("/join", protect, joinProject);
router.get("/", protect, getMyProjects);
router.get("/:id", protect, getProjectById);
router.put("/:id", protect, updateProject);
router.delete("/:id", protect, deleteProject);

router.post("/:id/members", protect, addMember);
router.get("/:id/members", protect, getMembers);
router.delete("/:id/members/:userId", protect, removeMember);
router.patch("/:id/members/:userId", protect, updateMemberRole);
router.post("/:id/invite", protect, createInvite);

router.post("/:id/tasks", protect, createTask);
router.get("/:id/tasks", protect, getProjectTasks);
router.get("/:id/tasks/board", protect, getTaskBoard);
router.get("/:id/tasks/:taskId", protect, getTaskById);
router.patch("/:id/tasks/:taskId/status", protect, updateTaskStatus);
router.patch("/:id/tasks/:taskId", protect, updateTask);
router.delete("/:id/tasks/:taskId", protect, deleteTask);

router.put("/:id/repo", protect, linkRepo);
router.get("/:id/repo", protect, getRepoInfo);
router.delete("/:id/repo", protect, unlinkRepo);
router.get("/:id/repo/activity", protect, getRepoActivity);
router.patch("/:id/owner", protect, transferOwnership);

module.exports = router;