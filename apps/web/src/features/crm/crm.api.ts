import { api } from "../../lib/api";
import type {
  ApiSuccess,
  Contact,
  Deal,
  DealActivity,
  Lead,
  PaginatedMeta,
  Summary,
  AuditLog,
} from "../../types/crm";

type ListParams = {
  page?: number;
  limit?: number;
  q?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  status?: string;
  stage?: string;
};

type CreateLeadInput = {
  fullName: string;
  email?: string;
  company?: string;
  followUpAt?: string;
  status?: "new" | "contacted" | "qualified" | "unqualified";
};

type UpdateLeadInput = Partial<CreateLeadInput>;

type CreateContactInput = {
  leadId?: string;
  fullName: string;
  email?: string;
  title?: string;
};

type UpdateContactInput = Partial<CreateContactInput>;

type CreateDealInput = {
  leadId?: string;
  contactId?: string;
  name: string;
  value: number;
  stage?: "new" | "qualified" | "proposal" | "won" | "lost";
};

type UpdateDealInput = Partial<CreateDealInput>;

export async function fetchSummary() {
  const response = await api.get<ApiSuccess<Summary>>("/crm/summary");
  return response.data.data;
}

export async function fetchLeads(params: ListParams) {
  const response = await api.get<ApiSuccess<Lead[]>>("/crm/leads", { params });
  return { items: response.data.data, meta: response.data.meta as PaginatedMeta };
}

export async function fetchContacts(params: ListParams) {
  const response = await api.get<ApiSuccess<Contact[]>>("/crm/contacts", { params });
  return { items: response.data.data, meta: response.data.meta as PaginatedMeta };
}

export async function fetchDeals(params: ListParams) {
  const response = await api.get<ApiSuccess<Deal[]>>("/crm/deals", { params });
  return { items: response.data.data, meta: response.data.meta as PaginatedMeta };
}

export async function createLead(payload: CreateLeadInput) {
  const response = await api.post<ApiSuccess<Lead>>("/crm/leads", payload);
  return response.data.data;
}

export async function updateLead(id: string, payload: UpdateLeadInput) {
  const response = await api.patch<ApiSuccess<Lead>>(`/crm/leads/${id}`, payload);
  return response.data.data;
}

export async function deleteLead(id: string) {
  await api.delete(`/crm/leads/${id}`);
}

export async function createContact(payload: CreateContactInput) {
  const response = await api.post<ApiSuccess<Contact>>("/crm/contacts", payload);
  return response.data.data;
}

export async function updateContact(id: string, payload: UpdateContactInput) {
  const response = await api.patch<ApiSuccess<Contact>>(`/crm/contacts/${id}`, payload);
  return response.data.data;
}

export async function deleteContact(id: string) {
  await api.delete(`/crm/contacts/${id}`);
}

export async function createDeal(payload: CreateDealInput) {
  const response = await api.post<ApiSuccess<Deal>>("/crm/deals", payload);
  return response.data.data;
}

export async function updateDeal(id: string, payload: UpdateDealInput) {
  const response = await api.patch<ApiSuccess<Deal>>(`/crm/deals/${id}`, payload);
  return response.data.data;
}

export async function deleteDeal(id: string) {
  await api.delete(`/crm/deals/${id}`);
}

export async function fetchDealActivities(dealId: string) {
  const response = await api.get<ApiSuccess<DealActivity[]>>(`/crm/deals/${dealId}/activities`);
  return response.data.data;
}

export async function createDealActivity(
  dealId: string,
  payload: { type: string; note?: string },
) {
  const response = await api.post<ApiSuccess<DealActivity>>(
    `/crm/deals/${dealId}/activities`,
    payload,
  );
  return response.data.data;
}

export async function fetchAuditLogs(params: ListParams & { entityType?: string }) {
  const response = await api.get<ApiSuccess<AuditLog[]>>("/crm/audit-logs", { params });
  return { items: response.data.data, meta: response.data.meta as PaginatedMeta };
}

export async function downloadAuditLogsCsv(entityType?: string) {
  const response = await api.get("/crm/audit-logs/export", {
    params: entityType ? { entityType } : undefined,
    responseType: "blob",
  });
  const blob =
    response.data instanceof Blob ? response.data : new Blob([response.data], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "audit-logs.csv";
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
