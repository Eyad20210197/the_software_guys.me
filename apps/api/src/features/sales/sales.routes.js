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
    pageSize: z.coerce.number().int().min(1).max(50).default(20),
    status: z
      .enum(["unassigned", "assigned", "qualified", "closed"])
      .optional(),
    ownerId: z.uuid().optional(),
    search: z.string().trim().max(100).optional(),
    archived: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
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
