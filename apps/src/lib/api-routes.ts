const apiV1 = '/api/v1';
const users = `${apiV1}/users`;
const properties = `${apiV1}/properties`;
const roles = `${apiV1}/roles`;

export const apiRoutes = {
  session: {
    login: `${users}/login`,
    refresh: `${users}/refresh`,
    logout: `${users}/logout`,
    currentUser: `${users}/me`,
  },
  users: {
    collection: users,
    access: (userId: string) => `${users}/${userId}/access`,
  },
  properties: {
    collection: properties,
    detail: (propertyId: string) => `${properties}/${propertyId}`,
    access: (propertyId: string) => `${properties}/${propertyId}/access`,
    users: (propertyId: string) => `${properties}/${propertyId}/users`,
    memberAccess: (propertyId: string, userId: string) =>
      `${properties}/${propertyId}/users/${userId}/access`,
    roles: (propertyId: string) => `${properties}/${propertyId}/roles`,
    role: (propertyId: string, roleId: string) =>
      `${properties}/${propertyId}/roles/${roleId}`,
  },
  roles: {
    collection: roles,
    detail: (roleId: string) => `${roles}/${roleId}`,
  },
  capabilities: `${apiV1}/access/capabilities`,
} as const;

export const sessionRequestsWithoutRefresh = [
  apiRoutes.session.login,
  apiRoutes.session.refresh,
  apiRoutes.session.logout,
] as const;
