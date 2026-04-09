export type Role = "admin" | "manager" | "viewer";

export type PaginatedMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ApiSuccess<T> = {
  success: true;
  data: T;
  meta?: PaginatedMeta;
};

export type User = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
};

export type AuthPayload = {
  user: User;
  accessToken: string;
  refreshToken: string;
};

export type Lead = {
  id: string;
  fullName: string;
  email?: string | null;
  company?: string | null;
  status: "new" | "contacted" | "qualified" | "unqualified";
  leadScore?: number;
  temperature?: "hot" | "warm" | "cold";
  hasOpenDeal?: boolean;
  followUpAt?: string | null;
  createdAt: string;
};

export type Contact = {
  id: string;
  leadId?: string | null;
  fullName: string;
  email?: string | null;
  title?: string | null;
  createdAt: string;
};

export type Deal = {
  id: string;
  name: string;
  value: string;
  stage: "new" | "qualified" | "proposal" | "won" | "lost";
  closeDate?: string | null;
  createdAt: string;
};

export type Summary = {
  leads: number;
  deals: number;
  wonDeals: number;
  winRate: number;
  overdueFollowUps: number;
  staleDeals: number;
  weightedPipelineValue: number;
  monthlyForecastValue: number;
};

export type DealActivity = {
  id: string;
  dealId: string;
  type: string;
  note?: string | null;
  createdBy?: string | null;
  createdAt: string;
};

export type AuditLog = {
  id: string;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  changes?: Record<string, unknown> | null;
  createdAt: string;
};
