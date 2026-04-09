export const crmQueryKeys = {
  root: ["crm"] as const,
  summary: () => ["crm", "summary"] as const,
  leads: (page: number, q: string, status: string) =>
    ["crm", "leads", page, q, status] as const,
  leadsList: () => ["crm", "leads"] as const,
  contacts: (page: number, q: string) => ["crm", "contacts", page, q] as const,
  contactsList: () => ["crm", "contacts"] as const,
  deals: (page: number, q: string, stage: string) =>
    ["crm", "deals", page, q, stage] as const,
  dealsList: () => ["crm", "deals"] as const,
  dealActivities: (dealId: string) => ["crm", "deals", dealId, "activities"] as const,
  auditLogs: (page: number, entityType: string) =>
    ["crm", "audit-logs", page, entityType] as const,
};
