export const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  USER: 'user',
  VIEWER: 'viewer'
};

export const ACTIONS = {
  VIEW_DASHBOARD: 'view_dashboard',
  VIEW_ANALYTICS: 'view_analytics',
  VIEW_SETTINGS: 'view_settings',
  MANAGE_EXCEPTIONS: 'manage_exceptions',
  CREATE_EXCEPTION: 'create_exception'
};

const rolePermissions = {
  [ROLES.ADMIN]: [
    ACTIONS.VIEW_DASHBOARD,
    ACTIONS.VIEW_ANALYTICS,
    ACTIONS.VIEW_SETTINGS,
    ACTIONS.MANAGE_EXCEPTIONS,
    ACTIONS.CREATE_EXCEPTION
  ],
  [ROLES.MANAGER]: [
    ACTIONS.VIEW_DASHBOARD,
    ACTIONS.VIEW_ANALYTICS,
    ACTIONS.MANAGE_EXCEPTIONS,
    ACTIONS.CREATE_EXCEPTION
  ],
  [ROLES.USER]: [
    ACTIONS.VIEW_DASHBOARD,
    ACTIONS.CREATE_EXCEPTION
  ],
  [ROLES.VIEWER]: [
    ACTIONS.VIEW_DASHBOARD
  ]
};

export function hasPermission(user, action) {
  if (!user || !user.role) return false;
  const permissions = rolePermissions[user.role.toLowerCase()];
  if (!permissions) return false;
  return permissions.includes(action);
}
