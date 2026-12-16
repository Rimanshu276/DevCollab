const ROLES = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" };

function getUserRole(project, userId) {
  const id = String(userId);
  const ownerId = String(project.owner._id || project.owner);

  if (ownerId === id) return ROLES.OWNER;

  const member = project.members.find(
    (m) => String(m.user._id || m.user) === id
  );

  return member ? member.role : null;
}

function canManageMembers(role) {
  return role === ROLES.OWNER || role === ROLES.ADMIN;
}

module.exports = { ROLES, getUserRole, canManageMembers };