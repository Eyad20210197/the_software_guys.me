import { Router } from "express";
import { z } from "zod";
import { ApiError } from "../identity/identity.errors.js";
import {
  createAuthenticationMiddleware,
  requestContext,
} from "../identity/identity.middleware.js";

const idParams = z.object({ id: z.uuid() });
const inquiryParams = z.object({ inquiryId: z.uuid() });
const inboxQuery = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    status: z
      .enum(["unassigned", "assigned", "qualified", "closed"])
      .optional(),
    recordType: z.enum(["lead", "customer"]).optional(),
    entrySource: z.enum(["website", "manual", "bulk-import"]).optional(),
    ownerId: z.uuid().optional(),
    search: z.string().trim().max(100).optional(),
    archived: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
  })
  .strict();
const optionalTrimmedString = (max) =>
  z.union([z.string().trim().max(max), z.null()]).optional();
const optionalProjectType = z
  .union([
    z.enum([
      "website",
      "web-app",
      "mobile-app",
      "ecommerce",
      "automation",
      "other",
      "",
    ]),
    z.null(),
  ])
  .optional();
const optionalTimeline = z
  .union([
    z.enum([
      "asap",
      "one-three-months",
      "three-six-months",
      "exploring",
      "",
    ]),
    z.null(),
  ])
  .optional();
const optionalPreferredContact = z
  .union([z.enum(["whatsapp", "phone", "email", ""]), z.null()])
  .optional();
const optionalUuid = z
  .union([z.uuid(), z.literal(""), z.null()])
  .optional()
  .transform((value) => value || null);
const leadSchema = z
  .object({
    contactName: z.string().trim().min(1).max(120),
    phone: z.string().trim().min(1).max(40),
    email: optionalTrimmedString(320),
    company: optionalTrimmedString(160),
    recordType: z.enum(["lead", "customer"]).default("lead"),
    projectType: optionalProjectType,
    otherProjectType: optionalTrimmedString(80),
    summary: optionalTrimmedString(3000),
    timeline: optionalTimeline,
    preferredContact: optionalPreferredContact,
    locale: z.enum(["ar", "en"]).default("en"),
    assigneeId: optionalUuid,
  })
  .strict();
const bulkLeadItemSchema = z
  .object({
    contactName: z.string().max(120).optional().default(""),
    phone: z.string().max(40).optional().default(""),
    email: optionalTrimmedString(320),
    company: optionalTrimmedString(160),
    recordType: z.union([z.enum(["lead", "customer", ""]), z.null()]).optional(),
    projectType: optionalProjectType,
    otherProjectType: optionalTrimmedString(80),
    summary: optionalTrimmedString(3000),
    timeline: optionalTimeline,
    preferredContact: optionalPreferredContact,
    locale: z.union([z.enum(["ar", "en", ""]), z.null()]).optional(),
    assigneeId: optionalUuid,
  })
  .strict();
const bulkLeadsSchema = z
  .object({
    items: z.array(bulkLeadItemSchema).min(1).max(500),
    defaultRecordType: z.enum(["lead", "customer"]).default("lead"),
    defaultLocale: z.enum(["ar", "en"]).default("en"),
    assignmentMode: z
      .enum(["unassigned", "single", "round-robin"])
      .default("unassigned"),
    assigneeId: optionalUuid,
    assigneeIds: z.array(z.uuid()).max(100).optional().default([]),
    skipDuplicates: z.boolean().default(true),
  })
  .strict();
const updateLeadSchema = z
  .object({
    contactName: z.string().trim().min(1).max(120).optional(),
    phone: z.string().trim().min(1).max(40).optional(),
    email: optionalTrimmedString(320),
    company: optionalTrimmedString(160),
    recordType: z.enum(["lead", "customer"]).optional(),
    projectType: optionalProjectType,
    otherProjectType: optionalTrimmedString(80),
    summary: optionalTrimmedString(3000),
    timeline: optionalTimeline,
    preferredContact: optionalPreferredContact,
  })
  .strict();
const bulkAssignSchema = z
  .object({
    inquiryIds: z.array(z.uuid()).min(1).max(200),
    assigneeId: z.uuid(),
  })
  .strict();
const ownerQuery = z
  .object({
    ownerId: z.uuid().optional(),
    archived: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
  })
  .strict();
const followUpQuery = z
  .object({
    ownerId: z.uuid().optional(),
    status: z.enum(["pending", "completed", "cancelled"]).optional(),
  })
  .strict();
const dealQuery = z
  .object({
    ownerId: z.uuid().optional(),
    stage: z
      .enum(["discovery", "proposal", "negotiation", "won", "lost"])
      .optional(),
    archived: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
  })
  .strict();
const assignSchema = z.object({ assigneeId: z.uuid() }).strict();
const noteSchema = z
  .object({ body: z.string().trim().min(1).max(3000) })
  .strict();
const followUpSchema = z
  .object({
    kind: z.enum(["email", "call", "whatsapp", "meeting", "other"]),
    notes: z.string().trim().max(1000).optional(),
    dueAt: z.coerce.date(),
  })
  .strict();
const followUpStatusSchema = z
  .object({ status: z.enum(["pending", "completed", "cancelled"]) })
  .strict();
const dealSchema = z
  .object({
    title: z.string().trim().min(1).max(180),
    valueAmount: z.number().min(0).max(999999999999.99).nullable().optional(),
    currency: z.enum(["EGP", "USD", "EUR"]).default("EGP"),
  })
  .strict();
const dealStageSchema = z
  .object({
    stage: z.enum(["discovery", "proposal", "negotiation", "won", "lost"]),
    lostReason: z.string().trim().max(500).optional(),
  })
  .strict();

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const error = new ApiError(
      422,
      "VALIDATION_ERROR",
      "The request contains invalid fields.",
    );
    error.issues = result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    throw error;
  }
  return result.data;
}

export function createSalesRouter(
  salesService,
  identityService,
  { cookieName },
) {
  const router = Router();
  const authenticate = createAuthenticationMiddleware(
    identityService,
    cookieName,
  );
  router.use("/staff/sales", authenticate);
  router.get("/staff/sales/users", async (request, response) =>
    response.json({
      data: { users: await salesService.listAssignees(request.auth.user) },
    }),
  );
  router.post("/staff/sales/leads", async (request, response) => {
    const result = await salesService.createLead(
      request.auth.user,
      parse(leadSchema, request.body),
      requestContext(request),
    );
    response.status(201).json({ data: result });
  });
  router.post("/staff/sales/leads/bulk", async (request, response) => {
    const result = await salesService.bulkCreateLeads(
      request.auth.user,
      parse(bulkLeadsSchema, request.body),
      requestContext(request),
    );
    response.status(201).json({ data: result });
  });
  router.post(
    "/staff/sales/inquiries/bulk-assign",
    async (request, response) => {
      const result = await salesService.bulkAssign(
        request.auth.user,
        parse(bulkAssignSchema, request.body),
        requestContext(request),
      );
      response.json({ data: result });
    },
  );
  router.get("/staff/sales/inquiries", async (request, response) => {
    response.set("Cache-Control", "no-store");
    response.json({
      data: await salesService.listInquiries(
        request.auth.user,
        parse(inboxQuery, request.query),
      ),
    });
  });
  router.get("/staff/sales/inquiries/:inquiryId", async (request, response) => {
    response.set("Cache-Control", "no-store");
    response.json({
      data: {
        inquiry: await salesService.getInquiry(
          request.auth.user,
          parse(inquiryParams, request.params).inquiryId,
        ),
      },
    });
  });
  router.patch("/staff/sales/inquiries/:inquiryId", async (request, response) => {
    const { inquiryId } = parse(inquiryParams, request.params);
    response.json({
      data: {
        inquiry: await salesService.updateLead(
          request.auth.user,
          inquiryId,
          parse(updateLeadSchema, request.body),
          requestContext(request),
        ),
      },
    });
  });
  router.post(
    "/staff/sales/inquiries/:inquiryId/assign",
    async (request, response) => {
      const { inquiryId } = parse(inquiryParams, request.params);
      const { assigneeId } = parse(assignSchema, request.body);
      response.json({
        data: await salesService.assign(
          request.auth.user,
          inquiryId,
          assigneeId,
          requestContext(request),
        ),
      });
    },
  );
  router.post(
    "/staff/sales/inquiries/:inquiryId/notes",
    async (request, response) => {
      const { inquiryId } = parse(inquiryParams, request.params);
      const { body } = parse(noteSchema, request.body);
      response.status(201).json({
        data: {
          note: await salesService.addNote(
            request.auth.user,
            inquiryId,
            body,
            requestContext(request),
          ),
        },
      });
    },
  );
  router.post(
    "/staff/sales/inquiries/:inquiryId/follow-ups",
    async (request, response) => {
      const { inquiryId } = parse(inquiryParams, request.params);
      response.status(201).json({
        data: {
          followUp: await salesService.createFollowUp(
            request.auth.user,
            inquiryId,
            parse(followUpSchema, request.body),
            requestContext(request),
          ),
        },
      });
    },
  );
  router.post(
    "/staff/sales/inquiries/:inquiryId/deals",
    async (request, response) => {
      const { inquiryId } = parse(inquiryParams, request.params);
      response.status(201).json({
        data: {
          deal: await salesService.createDeal(
            request.auth.user,
            inquiryId,
            parse(dealSchema, request.body),
            requestContext(request),
          ),
        },
      });
    },
  );
  for (const archived of [true, false])
    router.post(
      `/staff/sales/inquiries/:inquiryId/${archived ? "archive" : "restore"}`,
      async (request, response) => {
        const { inquiryId } = parse(inquiryParams, request.params);
        response.json({
          data: {
            inquiry: await salesService.setInquiryArchived(
              request.auth.user,
              inquiryId,
              archived,
              requestContext(request),
            ),
          },
        });
      },
    );
  router.get("/staff/sales/customers", async (request, response) =>
    response.json({
      data: {
        customers: await salesService.listCustomers(
          request.auth.user,
          parse(ownerQuery, request.query),
        ),
      },
    }),
  );
  for (const archived of [true, false])
    router.post(
      `/staff/sales/customers/:id/${archived ? "archive" : "restore"}`,
      async (request, response) => {
        const { id } = parse(idParams, request.params);
        response.json({
          data: {
            customer: await salesService.setCustomerArchived(
              request.auth.user,
              id,
              archived,
              requestContext(request),
            ),
          },
        });
      },
    );
  router.get("/staff/sales/follow-ups", async (request, response) =>
    response.json({
      data: {
        followUps: await salesService.listFollowUps(
          request.auth.user,
          parse(followUpQuery, request.query),
        ),
      },
    }),
  );
  router.patch(
    "/staff/sales/follow-ups/:id/status",
    async (request, response) => {
      const { id } = parse(idParams, request.params);
      const { status } = parse(followUpStatusSchema, request.body);
      response.json({
        data: {
          followUp: await salesService.updateFollowUpStatus(
            request.auth.user,
            id,
            status,
            requestContext(request),
          ),
        },
      });
    },
  );
  router.get("/staff/sales/deals", async (request, response) =>
    response.json({
      data: {
        deals: await salesService.listDeals(
          request.auth.user,
          parse(dealQuery, request.query),
        ),
      },
    }),
  );
  router.patch("/staff/sales/deals/:id/stage", async (request, response) => {
    const { id } = parse(idParams, request.params);
    response.json({
      data: {
        deal: await salesService.updateDealStage(
          request.auth.user,
          id,
          parse(dealStageSchema, request.body),
          requestContext(request),
        ),
      },
    });
  });
  for (const archived of [true, false])
    router.post(
      `/staff/sales/deals/:id/${archived ? "archive" : "restore"}`,
      async (request, response) => {
        const { id } = parse(idParams, request.params);
        response.json({
          data: {
            deal: await salesService.setDealArchived(
              request.auth.user,
              id,
              archived,
              requestContext(request),
            ),
          },
        });
      },
    );
  return router;
}
