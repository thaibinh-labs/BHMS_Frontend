const apiV1 = '/api/v1';
const users = `${apiV1}/users`;
const properties = `${apiV1}/properties`;

const buildings = (propertyId: string) =>
  `${properties}/${propertyId}/buildings`;

const floors = (propertyId: string, buildingId: string) =>
  `${buildings(propertyId)}/${buildingId}/floors`;

export const apiRoutes = {
  audit: {
    collection: `${apiV1}/audit-events`,
    detail: (eventId: string) => `${apiV1}/audit-events/${eventId}`,
    actors: `${apiV1}/audit-events/actors`,
    filterOptions: `${apiV1}/audit-events/filter-options`,
  },
  session: {
    login: `${users}/login`,
    refresh: `${users}/refresh`,
    logout: `${users}/logout`,
    currentUser: `${users}/me`,
    changePassword: `${users}/change-password`,
  },
  users: {
    collection: users,
    detail: (userId: string) => `${users}/${userId}`,
    status: (userId: string) => `${users}/${userId}/status`,
    resetPassword: (userId: string) => `${users}/${userId}/reset-password`,
    access: (userId: string) => `${users}/${userId}/access`,
  },
  properties: {
    collection: properties,
    detail: (propertyId: string) => `${properties}/${propertyId}`,
    status: (propertyId: string) => `${properties}/${propertyId}/status`,
    access: (propertyId: string) => `${properties}/${propertyId}/access`,
  },
  buildings: {
    collection: buildings,
    detail: (propertyId: string, buildingId: string) =>
      `${buildings(propertyId)}/${buildingId}`,
    status: (propertyId: string, buildingId: string) =>
      `${buildings(propertyId)}/${buildingId}/status`,
  },
  floors: {
    collection: floors,
    detail: (propertyId: string, buildingId: string, floorId: string) =>
      `${floors(propertyId, buildingId)}/${floorId}`,
    status: (propertyId: string, buildingId: string, floorId: string) =>
      `${floors(propertyId, buildingId)}/${floorId}/status`,
  },
  rooms: {
    collection: (propertyId: string) => `${properties}/${propertyId}/rooms`,
    detail: (propertyId: string, roomId: string) =>
      `${properties}/${propertyId}/rooms/${roomId}`,
    status: (propertyId: string, roomId: string) =>
      `${properties}/${propertyId}/rooms/${roomId}/status`,
  },
  tenants: {
    collection: (propertyId: string) => `${properties}/${propertyId}/tenants`,
    search: (propertyId: string) =>
      `${properties}/${propertyId}/tenants/search`,
    detail: (propertyId: string, tenantId: string) =>
      `${properties}/${propertyId}/tenants/${tenantId}`,
    scopeSearch: `${apiV1}/tenants/search`,
    link: (propertyId: string, tenantId: string) =>
      `${properties}/${propertyId}/tenants/${tenantId}/link`,
    endLink: (propertyId: string, tenantId: string) =>
      `${properties}/${propertyId}/tenants/${tenantId}/end-link`,
    status: (propertyId: string, tenantId: string) =>
      `${properties}/${propertyId}/tenants/${tenantId}/status`,
    contractRoles: (propertyId: string, tenantId: string) =>
      `${properties}/${propertyId}/tenants/${tenantId}/contract-roles`,
    occupancies: (propertyId: string, tenantId: string) =>
      `${properties}/${propertyId}/tenants/${tenantId}/occupancies`,
    attachment: (propertyId: string, tenantId: string, side: string) =>
      `${properties}/${propertyId}/tenants/${tenantId}/attachments/${side}`,
  },
  contracts: {
    collection: (propertyId: string) => `${properties}/${propertyId}/contracts`,
    search: (propertyId: string) =>
      `${properties}/${propertyId}/contracts/search`,
    detail: (propertyId: string, contractId: string) =>
      `${properties}/${propertyId}/contracts/${contractId}`,
    submit: (propertyId: string, contractId: string) =>
      `${properties}/${propertyId}/contracts/${contractId}/submit`,
    revise: (propertyId: string, contractId: string) =>
      `${properties}/${propertyId}/contracts/${contractId}/revise`,
    deposits: (propertyId: string, contractId: string) =>
      `${properties}/${propertyId}/contracts/${contractId}/deposits`,
    voidDeposit: (propertyId: string, contractId: string, depositId: string) =>
      `${properties}/${propertyId}/contracts/${contractId}/deposits/${depositId}/void`,
    attachments: (propertyId: string, contractId: string) =>
      `${properties}/${propertyId}/contracts/${contractId}/attachments`,
    attachment: (
      propertyId: string,
      contractId: string,
      attachmentId: string,
    ) =>
      `${properties}/${propertyId}/contracts/${contractId}/attachments/${attachmentId}`,
    activate: (propertyId: string, contractId: string) =>
      `${properties}/${propertyId}/contracts/${contractId}/activate`,
    moveIn: (propertyId: string, contractId: string) =>
      `${properties}/${propertyId}/contracts/${contractId}/move-in`,
    cancel: (propertyId: string, contractId: string) =>
      `${properties}/${propertyId}/contracts/${contractId}/cancel`,
    close: (propertyId: string, contractId: string) =>
      `${properties}/${propertyId}/contracts/${contractId}/close`,
    participants: (propertyId: string, contractId: string) =>
      `${properties}/${propertyId}/contracts/${contractId}/participants`,
    services: (propertyId: string, contractId: string) =>
      `${properties}/${propertyId}/contracts/${contractId}/services`,
  },
  deposits: {
    search: (propertyId: string) =>
      `${properties}/${propertyId}/deposits/search`,
  },
  invoices: {
    drafts: (propertyId: string) =>
      `${properties}/${propertyId}/invoices/drafts`,
    settlement: (propertyId: string) =>
      `${properties}/${propertyId}/invoices/settlement`,
    search: (propertyId: string) =>
      `${properties}/${propertyId}/invoices/search`,
    detail: (propertyId: string, invoiceId: string) =>
      `${properties}/${propertyId}/invoices/${invoiceId}`,
    issue: (propertyId: string, invoiceId: string) =>
      `${properties}/${propertyId}/invoices/${invoiceId}/issue`,
    cancel: (propertyId: string, invoiceId: string) =>
      `${properties}/${propertyId}/invoices/${invoiceId}/cancel`,
    adjustments: (propertyId: string, invoiceId: string) =>
      `${properties}/${propertyId}/invoices/${invoiceId}/adjustments`,
    cancelIssued: (propertyId: string, invoiceId: string) =>
      `${properties}/${propertyId}/invoices/${invoiceId}/cancel-issued`,
  },
  payments: {
    collection: (propertyId: string) => `${properties}/${propertyId}/payments`,
    search: (propertyId: string) =>
      `${properties}/${propertyId}/payments/search`,
    totals: (propertyId: string) =>
      `${properties}/${propertyId}/payments/totals`,
    detail: (propertyId: string, paymentId: string) =>
      `${properties}/${propertyId}/payments/${paymentId}`,
    allocations: (propertyId: string, paymentId: string) =>
      `${properties}/${propertyId}/payments/${paymentId}/allocations`,
    reverseAllocation: (
      propertyId: string,
      paymentId: string,
      allocationId: string,
    ) =>
      `${properties}/${propertyId}/payments/${paymentId}/allocations/${allocationId}/reverse`,
    void: (propertyId: string, paymentId: string) =>
      `${properties}/${propertyId}/payments/${paymentId}/void`,
    refunds: (propertyId: string, paymentId: string) =>
      `${properties}/${propertyId}/payments/${paymentId}/refunds`,
  },
  debt: {
    search: (propertyId: string) => `${properties}/${propertyId}/debt/search`,
    totals: (propertyId: string) => `${properties}/${propertyId}/debt/totals`,
  },
  meters: {
    collection: (propertyId: string) => `${properties}/${propertyId}/meters`,
    search: (propertyId: string) => `${properties}/${propertyId}/meters/search`,
    detail: (propertyId: string, meterId: string) =>
      `${properties}/${propertyId}/meters/${meterId}`,
    status: (propertyId: string, meterId: string) =>
      `${properties}/${propertyId}/meters/${meterId}/status`,
    replace: (propertyId: string, meterId: string) =>
      `${properties}/${propertyId}/meters/${meterId}/replace`,
  },
  billingPeriods: {
    collection: (propertyId: string) =>
      `${properties}/${propertyId}/billing-periods`,
    readingSheet: (propertyId: string, periodId: string) =>
      `${properties}/${propertyId}/billing-periods/${periodId}/reading-sheet`,
    readings: (propertyId: string, periodId: string) =>
      `${properties}/${propertyId}/billing-periods/${periodId}/readings`,
    charges: (propertyId: string, periodId: string) =>
      `${properties}/${propertyId}/billing-periods/${periodId}/charges`,
    usages: (propertyId: string, periodId: string) =>
      `${properties}/${propertyId}/billing-periods/${periodId}/usages`,
    usageCorrect: (propertyId: string, periodId: string, usageId: string) =>
      `${properties}/${propertyId}/billing-periods/${periodId}/usages/${usageId}/correct`,
    finalize: (propertyId: string, periodId: string) =>
      `${properties}/${propertyId}/billing-periods/${periodId}/finalize`,
    finalizeContract: (
      propertyId: string,
      periodId: string,
      contractId: string,
    ) =>
      `${properties}/${propertyId}/billing-periods/${periodId}/contracts/${contractId}/finalize`,
  },
  meterReadings: {
    correct: (propertyId: string, readingId: string) =>
      `${properties}/${propertyId}/meter-readings/${readingId}/correct`,
  },
  services: {
    collection: (propertyId: string) => `${properties}/${propertyId}/services`,
    detail: (propertyId: string, serviceId: string) =>
      `${properties}/${propertyId}/services/${serviceId}`,
    series: (propertyId: string, serviceId: string) =>
      `${properties}/${propertyId}/services/${serviceId}/series`,
    seriesDetail: (propertyId: string, serviceId: string, seriesId: string) =>
      `${properties}/${propertyId}/services/${serviceId}/series/${seriesId}`,
    seriesDefault: (propertyId: string, serviceId: string, seriesId: string) =>
      `${properties}/${propertyId}/services/${serviceId}/series/${seriesId}/default`,
    versions: (propertyId: string, serviceId: string, seriesId: string) =>
      `${properties}/${propertyId}/services/${serviceId}/series/${seriesId}/versions`,
    version: (propertyId: string, serviceId: string, versionId: string) =>
      `${properties}/${propertyId}/services/${serviceId}/versions/${versionId}`,
    publish: (propertyId: string, serviceId: string, versionId: string) =>
      `${properties}/${propertyId}/services/${serviceId}/versions/${versionId}/publish`,
    cancel: (propertyId: string, serviceId: string, versionId: string) =>
      `${properties}/${propertyId}/services/${serviceId}/versions/${versionId}/cancel`,
  },
  reports: {
    operationalSummary: `${apiV1}/reports/operational/summary`,
    operationalRooms: `${apiV1}/reports/operational/rooms/search`,
    operationalContracts: `${apiV1}/reports/operational/contracts/search`,
    operationalOccupants: `${apiV1}/reports/operational/occupants/search`,
    financialSummary: `${apiV1}/reports/financial/summary`,
    financialRevenueSeries: `${apiV1}/reports/financial/revenue-series`,
    financialDebtBreakdown: `${apiV1}/reports/financial/debt-breakdown`,
    financialRevenue: `${apiV1}/reports/financial/revenue/search`,
    financialDebt: `${apiV1}/reports/financial/debt/search`,
    financialDeposits: `${apiV1}/reports/financial/deposits/search`,
  },
  search: `${apiV1}/search`,
  roles: `${apiV1}/roles`,
} as const;

// Logout may refresh once: an expired access token must still end the server session.
export const sessionRequestsWithoutRefresh = [
  apiRoutes.session.login,
  apiRoutes.session.refresh,
] as const;
