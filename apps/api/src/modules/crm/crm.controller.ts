import type { DealStage, LeadStatus, Prisma } from "@prisma/client";
import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";

const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  q: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

const leadPayloadSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email().optional(),
  company: z.string().optional(),
  phone: z.string().optional(),
  source: z.string().optional(),
  followUpAt: z.string().datetime().optional(),
  status: z.enum(["new", "contacted", "qualified", "unqualified"]).optional(),
  assignedToId: z.string().optional(),
});

const contactPayloadSchema = z.object({
  leadId: z.string().optional(),
  fullName: z.string().min(2),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  title: z.string().optional(),
  assignedToId: z.string().optional(),
});

const dealPayloadSchema = z.object({
  leadId: z.string().optional(),
  contactId: z.string().optional(),
  name: z.string().min(2),
  value: z.coerce.number().nonnegative(),
  stage: z.enum(["new", "qualified", "proposal", "won", "lost"]).optional(),
  closeDate: z.string().datetime().optional(),
  assignedToId: z.string().optional(),
});

const activityPayloadSchema = z.object({
  type: z.string().min(2),
  note: z.string().optional(),
});

const STAGE_PROGRESS: Record<DealStage, number> = {
  new: 0,
  qualified: 1,
  proposal: 2,
  won: 3,
  lost: 3,
};

const STAGE_WEIGHTS: Record<DealStage, number> = {
  new: 0.2,
  qualified: 0.45,
  proposal: 0.7,
  won: 1,
  lost: 0,
};

function parsePagination(req: Request) {
  const parsed = paginationQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new Error("INVALID_QUERY");
  }
  const { page, limit, q, sortBy, sortOrder } = parsed.data;
  const skip = (page - 1) * limit;
  return { page, limit, q, sortBy, sortOrder, skip };
}

function paginationMeta(page: number, limit: number, total: number) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

function sendValidationError(res: Response, error: unknown) {
  if (!(error instanceof Error) || error.message !== "INVALID_QUERY") {
    return false;
  }
  res.status(400).json({
    success: false,
    error: { code: "VALIDATION_ERROR", message: "Invalid query parameters" },
  });
  return true;
}

async function writeAuditLog(input: {
  actorId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  changes?: Prisma.InputJsonValue;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      changes: input.changes,
    },
  });
}

function normalizeOptionalText(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function calculateLeadScore(input: {
  email?: string | null;
  company?: string | null;
  phone?: string | null;
  source?: string | null;
  status?: LeadStatus;
}) {
  let score = 15;
  if (normalizeOptionalText(input.email)) score += 25;
  if (normalizeOptionalText(input.company)) score += 20;
  if (normalizeOptionalText(input.phone)) score += 10;
  if (normalizeOptionalText(input.source)) score += 10;
  if (input.status === "contacted") score += 5;
  if (input.status === "qualified") score += 20;
  if (input.status === "unqualified") score = Math.min(score, 20);
  return Math.max(0, Math.min(100, score));
}

function getLeadTemperature(score: number) {
  if (score >= 75) return "hot";
  if (score >= 45) return "warm";
  return "cold";
}

function getMonthRange(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return { start, end };
}

export async function getSummary(_req: Request, res: Response) {
  const now = new Date();
  const staleCutoff = new Date(now.getTime() - 1000 * 60 * 60 * 24 * 14);
  const { start: monthStart, end: monthEnd } = getMonthRange(now);

  const [leads, deals, wonDeals, overdueFollowUps, staleDeals, weightedDeals, monthlyForecastDeals] =
    await Promise.all([
    prisma.lead.count({ where: { deletedAt: null } }),
    prisma.deal.count({ where: { deletedAt: null } }),
    prisma.deal.count({ where: { deletedAt: null, stage: "won" } }),
    prisma.lead.count({
      where: {
        deletedAt: null,
        status: { not: "unqualified" },
        followUpAt: { lt: now },
      },
    }),
    prisma.deal.count({
      where: {
        deletedAt: null,
        stage: { in: ["new", "qualified", "proposal"] },
        OR: [
          { createdAt: { lt: staleCutoff }, activities: { none: {} } },
          { activities: { some: {} }, AND: [{ activities: { none: { createdAt: { gte: staleCutoff } } } }] },
        ],
      },
    }),
    prisma.deal.findMany({
      where: { deletedAt: null, stage: { in: ["new", "qualified", "proposal", "won"] } },
      select: { value: true, stage: true },
    }),
    prisma.deal.findMany({
      where: {
        deletedAt: null,
        stage: { in: ["new", "qualified", "proposal", "won"] },
        closeDate: { gte: monthStart, lt: monthEnd },
      },
      select: { value: true, stage: true },
    }),
  ]);

  const weightedPipelineValue = weightedDeals.reduce(
    (acc, item) => acc + Number(item.value) * STAGE_WEIGHTS[item.stage],
    0,
  );
  const monthlyForecastValue = monthlyForecastDeals.reduce(
    (acc, item) => acc + Number(item.value) * STAGE_WEIGHTS[item.stage],
    0,
  );
  const winRate = deals === 0 ? 0 : Number(((wonDeals / deals) * 100).toFixed(2));
  res.json({
    success: true,
    data: {
      leads,
      deals,
      wonDeals,
      winRate,
      overdueFollowUps,
      staleDeals,
      weightedPipelineValue: Number(weightedPipelineValue.toFixed(2)),
      monthlyForecastValue: Number(monthlyForecastValue.toFixed(2)),
    },
  });
}

export async function listLeads(req: Request, res: Response) {
  try {
    const { page, limit, skip, q, sortBy, sortOrder } = parsePagination(req);
    const status = req.query.status as LeadStatus | undefined;
    const where: Prisma.LeadWhereInput = {
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { fullName: { contains: q } },
              { email: { contains: q } },
              { company: { contains: q } },
            ],
          }
        : {}),
    };
    const orderBy: Prisma.LeadOrderByWithRelationInput = {
      [sortBy ?? "createdAt"]: sortOrder,
    };
    const [items, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: { deals: { where: { deletedAt: null }, select: { id: true }, take: 1 } },
      }),
      prisma.lead.count({ where }),
    ]);
    res.json({
      success: true,
      data: items.map((item) => ({
        ...item,
        leadScore: calculateLeadScore(item),
        temperature: getLeadTemperature(calculateLeadScore(item)),
        hasOpenDeal: item.deals.length > 0,
      })),
      meta: paginationMeta(page, limit, total),
    });
  } catch (error) {
    if (!sendValidationError(res, error)) throw error;
  }
}

export async function createLead(req: Request, res: Response) {
  const parsed = leadPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.message },
    });
  }
  const normalizedEmail = normalizeOptionalText(parsed.data.email)?.toLowerCase();
  if (normalizedEmail) {
    const duplicate = await prisma.lead.findFirst({
      where: { deletedAt: null, email: { equals: normalizedEmail } },
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        error: { code: "DUPLICATE_LEAD", message: "A lead with this email already exists." },
      });
    }
  }

  const item = await prisma.lead.create({
    data: {
      ...parsed.data,
      email: normalizedEmail ?? null,
      followUpAt: parsed.data.followUpAt
        ? new Date(parsed.data.followUpAt)
        : new Date(Date.now() + 1000 * 60 * 60 * 24 * 3),
    },
  });
  await writeAuditLog({
    actorId: req.auth?.userId,
    action: "lead.create",
    entityType: "lead",
    entityId: item.id,
    changes: { ...parsed.data, leadScore: calculateLeadScore(item) },
  });
  const leadScore = calculateLeadScore(item);
  return res.status(201).json({
    success: true,
    data: { ...item, leadScore, temperature: getLeadTemperature(leadScore), hasOpenDeal: false },
  });
}

export async function updateLead(req: Request, res: Response) {
  const parsed = leadPayloadSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.message },
    });
  }
  if (parsed.data.email) {
    const normalizedEmail = normalizeOptionalText(parsed.data.email)?.toLowerCase();
    if (normalizedEmail) {
      const duplicate = await prisma.lead.findFirst({
        where: { deletedAt: null, email: { equals: normalizedEmail }, id: { not: req.params.id } },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          error: { code: "DUPLICATE_LEAD", message: "A lead with this email already exists." },
        });
      }
      parsed.data.email = normalizedEmail;
    }
  }

  const existing = await prisma.lead.findFirst({ where: { id: req.params.id, deletedAt: null } });
  if (!existing) {
    return res
      .status(404)
      .json({ success: false, error: { code: "NOT_FOUND", message: "Lead not found" } });
  }
  const nextStatus = parsed.data.status ?? existing.status;
  const followUpAt =
    nextStatus === "qualified"
      ? null
      : parsed.data.status && parsed.data.status !== existing.status
        ? new Date(Date.now() + 1000 * 60 * 60 * 24 * 3)
        : undefined;

  const manualFollowUpAt =
    parsed.data.followUpAt === undefined ? undefined : new Date(parsed.data.followUpAt);

  const item = await prisma.lead.update({
    where: { id: req.params.id },
    data: {
      ...parsed.data,
      ...(followUpAt !== undefined ? { followUpAt } : {}),
      ...(manualFollowUpAt !== undefined ? { followUpAt: manualFollowUpAt } : {}),
    },
  });
  const leadScore = calculateLeadScore(item);
  await writeAuditLog({
    actorId: req.auth?.userId,
    action: "lead.update",
    entityType: "lead",
    entityId: item.id,
    changes: { ...parsed.data, leadScore },
  });
  const hasOpenDeal = await prisma.deal.findFirst({
    where: { leadId: item.id, deletedAt: null, stage: { in: ["new", "qualified", "proposal"] } },
    select: { id: true },
  });
  return res.json({
    success: true,
    data: { ...item, leadScore, temperature: getLeadTemperature(leadScore), hasOpenDeal: Boolean(hasOpenDeal) },
  });
}

export async function deleteLead(req: Request, res: Response) {
  const existing = await prisma.lead.findFirst({ where: { id: req.params.id, deletedAt: null } });
  if (!existing) {
    return res
      .status(404)
      .json({ success: false, error: { code: "NOT_FOUND", message: "Lead not found" } });
  }
  await prisma.lead.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
  await writeAuditLog({
    actorId: req.auth?.userId,
    action: "lead.delete",
    entityType: "lead",
    entityId: req.params.id,
  });
  return res.json({ success: true, data: { id: req.params.id } });
}

export async function listContacts(req: Request, res: Response) {
  try {
    const { page, limit, skip, q, sortBy, sortOrder } = parsePagination(req);
    const where: Prisma.ContactWhereInput = {
      deletedAt: null,
      ...(q
        ? {
            OR: [
              { fullName: { contains: q } },
              { email: { contains: q } },
              { title: { contains: q } },
            ],
          }
        : {}),
    };
    const orderBy: Prisma.ContactOrderByWithRelationInput = {
      [sortBy ?? "createdAt"]: sortOrder,
    };
    const [items, total] = await Promise.all([
      prisma.contact.findMany({ where, skip, take: limit, orderBy }),
      prisma.contact.count({ where }),
    ]);
    res.json({ success: true, data: items, meta: paginationMeta(page, limit, total) });
  } catch (error) {
    if (!sendValidationError(res, error)) throw error;
  }
}

export async function createContact(req: Request, res: Response) {
  const parsed = contactPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.message },
    });
  }
  const item = await prisma.contact.create({ data: parsed.data });
  await writeAuditLog({
    actorId: req.auth?.userId,
    action: "contact.create",
    entityType: "contact",
    entityId: item.id,
    changes: parsed.data,
  });
  return res.status(201).json({ success: true, data: item });
}

export async function updateContact(req: Request, res: Response) {
  const parsed = contactPayloadSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.message },
    });
  }
  const existing = await prisma.contact.findFirst({
    where: { id: req.params.id, deletedAt: null },
  });
  if (!existing) {
    return res
      .status(404)
      .json({ success: false, error: { code: "NOT_FOUND", message: "Contact not found" } });
  }
  const item = await prisma.contact.update({ where: { id: req.params.id }, data: parsed.data });
  await writeAuditLog({
    actorId: req.auth?.userId,
    action: "contact.update",
    entityType: "contact",
    entityId: item.id,
    changes: parsed.data,
  });
  return res.json({ success: true, data: item });
}

export async function deleteContact(req: Request, res: Response) {
  const existing = await prisma.contact.findFirst({
    where: { id: req.params.id, deletedAt: null },
  });
  if (!existing) {
    return res
      .status(404)
      .json({ success: false, error: { code: "NOT_FOUND", message: "Contact not found" } });
  }
  await prisma.contact.update({
    where: { id: req.params.id },
    data: { deletedAt: new Date() },
  });
  await writeAuditLog({
    actorId: req.auth?.userId,
    action: "contact.delete",
    entityType: "contact",
    entityId: req.params.id,
  });
  return res.json({ success: true, data: { id: req.params.id } });
}

export async function listDeals(req: Request, res: Response) {
  try {
    const { page, limit, skip, q, sortBy, sortOrder } = parsePagination(req);
    const stage = req.query.stage as DealStage | undefined;
    const where: Prisma.DealWhereInput = {
      deletedAt: null,
      ...(stage ? { stage } : {}),
      ...(q
        ? {
            OR: [{ name: { contains: q } }],
          }
        : {}),
    };
    const orderBy: Prisma.DealOrderByWithRelationInput = {
      [sortBy ?? "createdAt"]: sortOrder,
    };
    const [items, total] = await Promise.all([
      prisma.deal.findMany({ where, skip, take: limit, orderBy }),
      prisma.deal.count({ where }),
    ]);
    res.json({ success: true, data: items, meta: paginationMeta(page, limit, total) });
  } catch (error) {
    if (!sendValidationError(res, error)) throw error;
  }
}

export async function createDeal(req: Request, res: Response) {
  const parsed = dealPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.message },
    });
  }
  if (parsed.data.leadId) {
    const linkedLead = await prisma.lead.findFirst({
      where: { id: parsed.data.leadId, deletedAt: null },
      select: { status: true },
    });
    if (!linkedLead) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Lead not found" },
      });
    }
    if (linkedLead.status !== "qualified") {
      return res.status(400).json({
        success: false,
        error: {
          code: "LEAD_NOT_QUALIFIED",
          message: "Only qualified leads can be converted into deals.",
        },
      });
    }
  }

  const item = await prisma.deal.create({
    data: {
      ...parsed.data,
      value: parsed.data.value,
      closeDate: parsed.data.closeDate ? new Date(parsed.data.closeDate) : undefined,
    },
  });
  await writeAuditLog({
    actorId: req.auth?.userId,
    action: "deal.create",
    entityType: "deal",
    entityId: item.id,
    changes: parsed.data,
  });
  return res.status(201).json({ success: true, data: item });
}

export async function updateDeal(req: Request, res: Response) {
  const parsed = dealPayloadSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.message },
    });
  }
  const existing = await prisma.deal.findFirst({ where: { id: req.params.id, deletedAt: null } });
  if (!existing) {
    return res
      .status(404)
      .json({ success: false, error: { code: "NOT_FOUND", message: "Deal not found" } });
  }
  const targetStage = parsed.data.stage ?? existing.stage;
  const stageChanged = targetStage !== existing.stage;
  if (stageChanged && STAGE_PROGRESS[targetStage] < STAGE_PROGRESS[existing.stage]) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_STAGE_TRANSITION",
        message: `Cannot move deal from ${existing.stage} back to ${targetStage}.`,
      },
    });
  }
  if ((targetStage === "won" || targetStage === "lost") && existing.stage !== targetStage) {
    const activityCount = await prisma.activity.count({ where: { dealId: existing.id } });
    if (activityCount === 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: "DEAL_ACTIVITY_REQUIRED",
          message: "Add at least one timeline activity before closing a deal.",
        },
      });
    }
  }

  const item = await prisma.deal.update({
    where: { id: req.params.id },
    data: {
      ...parsed.data,
      ...(parsed.data.stage && (parsed.data.stage === "won" || parsed.data.stage === "lost")
        ? { closeDate: new Date() }
        : {}),
      closeDate:
        parsed.data.closeDate === undefined ? undefined : new Date(parsed.data.closeDate),
    },
  });
  await writeAuditLog({
    actorId: req.auth?.userId,
    action: "deal.update",
    entityType: "deal",
    entityId: item.id,
    changes: parsed.data,
  });
  return res.json({ success: true, data: item });
}

export async function deleteDeal(req: Request, res: Response) {
  const existing = await prisma.deal.findFirst({ where: { id: req.params.id, deletedAt: null } });
  if (!existing) {
    return res
      .status(404)
      .json({ success: false, error: { code: "NOT_FOUND", message: "Deal not found" } });
  }
  await prisma.deal.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
  await writeAuditLog({
    actorId: req.auth?.userId,
    action: "deal.delete",
    entityType: "deal",
    entityId: req.params.id,
  });
  return res.json({ success: true, data: { id: req.params.id } });
}

export async function listDealActivities(req: Request, res: Response) {
  const deal = await prisma.deal.findFirst({
    where: { id: req.params.dealId, deletedAt: null },
  });
  if (!deal) {
    return res
      .status(404)
      .json({ success: false, error: { code: "NOT_FOUND", message: "Deal not found" } });
  }

  const activities = await prisma.activity.findMany({
    where: { dealId: req.params.dealId },
    orderBy: { createdAt: "desc" },
  });

  return res.json({ success: true, data: activities });
}

export async function createDealActivity(req: Request, res: Response) {
  const parsed = activityPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.message },
    });
  }

  const deal = await prisma.deal.findFirst({
    where: { id: req.params.dealId, deletedAt: null },
  });
  if (!deal) {
    return res
      .status(404)
      .json({ success: false, error: { code: "NOT_FOUND", message: "Deal not found" } });
  }

  const activity = await prisma.activity.create({
    data: {
      dealId: req.params.dealId,
      type: parsed.data.type,
      note: parsed.data.note,
      createdBy: req.auth?.userId,
    },
  });
  await writeAuditLog({
    actorId: req.auth?.userId,
    action: "deal.activity.create",
    entityType: "activity",
    entityId: activity.id,
    changes: { dealId: req.params.dealId, ...parsed.data },
  });

  return res.status(201).json({ success: true, data: activity });
}

export async function listAuditLogs(req: Request, res: Response) {
  try {
    const { page, limit, skip, sortOrder } = parsePagination(req);
    const entityType = req.query.entityType as string | undefined;
    const where: Prisma.AuditLogWhereInput = {
      ...(entityType ? { entityType } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: sortOrder },
      }),
      prisma.auditLog.count({ where }),
    ]);
    return res.json({
      success: true,
      data: items,
      meta: paginationMeta(page, limit, total),
    });
  } catch (error) {
    if (!sendValidationError(res, error)) throw error;
  }
}

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  const s = typeof value === "string" ? value : JSON.stringify(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function exportAuditLogsCsv(req: Request, res: Response) {
  const entityType = req.query.entityType as string | undefined;
  const where: Prisma.AuditLogWhereInput = {
    ...(entityType ? { entityType } : {}),
  };
  const rows = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 10_000,
  });

  const header = ["id", "createdAt", "action", "entityType", "entityId", "actorId", "changes"];
  const lines = [
    header.join(","),
    ...rows.map((row) =>
      [
        csvEscape(row.id),
        csvEscape(row.createdAt.toISOString()),
        csvEscape(row.action),
        csvEscape(row.entityType),
        csvEscape(row.entityId ?? ""),
        csvEscape(row.actorId ?? ""),
        csvEscape(row.changes ?? ""),
      ].join(","),
    ),
  ];

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="audit-logs.csv"');
  res.send(lines.join("\n"));
}
