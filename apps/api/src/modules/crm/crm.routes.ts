import { Router } from "express";
import { requireAuth } from "../../shared/middlewares/auth.middleware.js";
import { requireRoles } from "../../shared/middlewares/rbac.middleware.js";
import {
  createContact,
  createDealActivity,
  createDeal,
  createLead,
  deleteContact,
  deleteDeal,
  deleteLead,
  getSummary,
  exportAuditLogsCsv,
  listAuditLogs,
  listContacts,
  listDealActivities,
  listDeals,
  listLeads,
  updateContact,
  updateDeal,
  updateLead,
} from "./crm.controller.js";

const crmRouter = Router();

crmRouter.get("/summary", requireAuth, requireRoles("admin", "manager", "viewer"), getSummary);

crmRouter.get("/leads", requireAuth, requireRoles("admin", "manager", "viewer"), listLeads);
crmRouter.post("/leads", requireAuth, requireRoles("admin", "manager"), createLead);
crmRouter.patch("/leads/:id", requireAuth, requireRoles("admin", "manager"), updateLead);
crmRouter.delete("/leads/:id", requireAuth, requireRoles("admin", "manager"), deleteLead);

crmRouter.get("/contacts", requireAuth, requireRoles("admin", "manager", "viewer"), listContacts);
crmRouter.post("/contacts", requireAuth, requireRoles("admin", "manager"), createContact);
crmRouter.patch("/contacts/:id", requireAuth, requireRoles("admin", "manager"), updateContact);
crmRouter.delete("/contacts/:id", requireAuth, requireRoles("admin", "manager"), deleteContact);

crmRouter.get("/deals", requireAuth, requireRoles("admin", "manager", "viewer"), listDeals);
crmRouter.post("/deals", requireAuth, requireRoles("admin", "manager"), createDeal);
crmRouter.patch("/deals/:id", requireAuth, requireRoles("admin", "manager"), updateDeal);
crmRouter.delete("/deals/:id", requireAuth, requireRoles("admin", "manager"), deleteDeal);
crmRouter.get(
  "/deals/:dealId/activities",
  requireAuth,
  requireRoles("admin", "manager", "viewer"),
  listDealActivities,
);
crmRouter.post(
  "/deals/:dealId/activities",
  requireAuth,
  requireRoles("admin", "manager"),
  createDealActivity,
);
crmRouter.get(
  "/audit-logs/export",
  requireAuth,
  requireRoles("admin", "manager"),
  exportAuditLogsCsv,
);
crmRouter.get(
  "/audit-logs",
  requireAuth,
  requireRoles("admin", "manager"),
  listAuditLogs,
);

export { crmRouter };
