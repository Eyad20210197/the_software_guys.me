import { randomUUID } from "node:crypto";
import { ApiError } from "../identity/identity.errors.js";

const MANAGER_ROLES = new Set(["platform-admin", "sales-manager"]);
const SALES_ROLES = new Set([...MANAGER_ROLES, "sales-employee"]);
const DEAL_STAGES = new Set([
  "discovery",
  "proposal",
  "negotiation",
  "won",
  "lost",
]);
const FOLLOW_UP_STATUSES = new Set(["pending", "completed", "cancelled"]);

function assertSales(actor) {
  if (!actor || !SALES_ROLES.has(actor.role))
    throw new ApiError(
      403,
      "FORBIDDEN",
      "You do not have permission to access sales records.",
    );
}
function assertManager(actor) {
  if (!actor || !MANAGER_ROLES.has(actor.role))
    throw new ApiError(
      403,
      "FORBIDDEN",
      "A sales manager is required for this action.",
    );
}
function assertOwned(actor, record) {
  assertSales(actor);
  if (actor.role === "sales-employee" && record.ownerId !== actor.id)
    throw new ApiError(
      404,
      "SALES_RECORD_NOT_FOUND",
      "Sales record was not found.",
    );
}
function userView(user) {
  return user
    ? {
        id: user.id,
        displayName: user.displayName,
        email: user.email,
        role: user.role,
      }
    : null;
}
function customerView(customer) {
  return customer
    ? {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        company: customer.company,
        locale: customer.locale,
        ownerId: customer.ownerId,
        archivedAt: customer.archivedAt,
      }
    : null;
}
function inquiryListView(item) {
  return {
    id: item.id,
    contactName: item.contactName,
    email: item.email,
    phone: item.phone,
    company: item.company,
    projectType: item.projectType,
    summary: item.summary,
    budgetRange: item.budgetRange,
    timeline: item.timeline,
    preferredContact: item.preferredContact,
    locale: item.locale,
    reviewStatus: item.reviewStatus,
    salesStatus: item.salesStatus,
    ownerId: item.ownerId,
    owner: userView(item.owner),
    customer: customerView(item.customer),
    sourcePath: item.sourcePath,
    submittedAt: item.submittedAt,
    archivedAt: item.archivedAt,
  };
}
function followUpView(item) {
  return {
    id: item.id,
    inquiryId: item.inquiryId,
    customerId: item.customerId,
    dealId: item.dealId,
    ownerId: item.ownerId,
    owner: userView(item.owner),
    customer: customerView(item.customer),
    kind: item.kind,
    notes: item.notes,
    dueAt: item.dueAt,
    status: item.status,
    completedAt: item.completedAt,
  };
}
function dealView(item) {
  return {
    id: item.id,
    inquiryId: item.inquiryId,
    customerId: item.customerId,
    ownerId: item.ownerId,
    owner: userView(item.owner),
    customer: customerView(item.customer),
    title: item.title,
    valueAmount: item.valueAmount,
    currency: item.currency,
    stage: item.stage,
    lostReason: item.lostReason,
    archivedAt: item.archivedAt,
    stageHistory:
      item.stageHistory?.map((history) => ({
        id: history.id,
        fromStage: history.fromStage,
        toStage: history.toStage,
        changedBy: userView(history.changedBy),
        createdAt: history.createdAt,
      })) || [],
  };
}
function inquiryDetailView(item) {
  return {
    ...inquiryListView(item),
    firstRespondedAt: item.firstRespondedAt,
    answers: item.answers,
    assignments: (item.assignments || [])
      .toSorted((a, b) => b.createdAt - a.createdAt)
      .map((value) => ({
        id: value.id,
        assignee: userView(value.assignee),
        previousAssignee: userView(value.previousAssignee),
        assignedBy: userView(value.assignedBy),
        createdAt: value.createdAt,
      })),
    notes: (item.notes || [])
      .toSorted((a, b) => b.createdAt - a.createdAt)
      .map((value) => ({
        id: value.id,
        body: value.body,
        author: userView(value.author),
        createdAt: value.createdAt,
      })),
    followUps: (item.followUps || [])
      .toSorted((a, b) => new Date(a.dueAt) - new Date(b.dueAt))
      .map(followUpView),
    deal: item.deal ? dealView(item.deal) : null,
  };
}

export function createSalesService(
  repository,
  identityService,
  {
    now = () => new Date(),
    notificationsService = null,
    logger = console,
  } = {},
) {
  async function accessibleInquiry(actor, id, options = {}) {
    const inquiry = await repository.findInquiry(id, options);
    if (!inquiry)
      throw new ApiError(
        404,
        "SALES_RECORD_NOT_FOUND",
        "Sales record was not found.",
      );
    assertOwned(actor, inquiry);
    return inquiry;
  }
  async function audit(
    actor,
    action,
    type,
    id,
    metadata,
    context,
    transaction,
  ) {
    await identityService.recordAudit(
      actor,
      { action, entityType: type, entityId: id, metadata },
      context,
      { transaction },
    );
  }
  return {
    async listAssignees(actor) {
      assertManager(actor);
      return (await repository.listAssignees()).map(userView);
    },
    async listInquiries(actor, filters) {
      assertSales(actor);
      const scoped = {
        ...filters,
        ownerId: actor.role === "sales-employee" ? actor.id : filters.ownerId,
      };
      const result = await repository.listInquiries(scoped);
      return {
        items: result.rows.map(inquiryListView),
        pagination: {
          page: filters.page,
          pageSize: filters.pageSize,
          total: result.count,
          pages: Math.ceil(result.count / filters.pageSize),
        },
      };
    },
    async getInquiry(actor, id) {
      return inquiryDetailView(await accessibleInquiry(actor, id));
    },
    async assign(actor, id, assigneeId, context = {}) {
      assertManager(actor);
      const assigned = await repository.transaction(async (transaction) => {
        const inquiry = await repository.findInquiry(id, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        if (!inquiry)
          throw new ApiError(
            404,
            "SALES_RECORD_NOT_FOUND",
            "Sales record was not found.",
          );
        if (inquiry.archivedAt)
          throw new ApiError(
            409,
            "INQUIRY_ARCHIVED",
            "Restore the inquiry before assigning it.",
          );
        const assignee = await repository.findAssignee(assigneeId, {
          transaction,
        });
        if (!assignee)
          throw new ApiError(
            422,
            "INVALID_ASSIGNEE",
            "Choose an active sales team member.",
          );
        const previousAssigneeId = inquiry.ownerId;
        let customer =
          inquiry.customer ||
          (await repository.findActiveCustomerByEmail(inquiry.email, {
            transaction,
            lock: transaction.LOCK?.UPDATE,
          }));
        if (!customer)
          customer = await repository.createCustomer(
            {
              id: randomUUID(),
              name: inquiry.contactName,
              email: inquiry.email,
              phone: inquiry.phone,
              company: inquiry.company,
              locale: inquiry.locale,
              ownerId: assignee.id,
              createdFromInquiryId: inquiry.id,
              archivedAt: null,
            },
            { transaction },
          );
        else
          await repository.updateCustomer(
            customer,
            {
              ownerId: assignee.id,
              name: inquiry.contactName,
              phone: inquiry.phone,
              company: inquiry.company,
            },
            { transaction },
          );
        const timestamp = now();
        await repository.updateInquiry(
          inquiry,
          {
            ownerId: assignee.id,
            customerId: customer.id,
            salesStatus: "assigned",
            firstRespondedAt: inquiry.firstRespondedAt || timestamp,
          },
          { transaction },
        );
        await repository.reassignInquiryWork(inquiry.id, assignee.id, {
          transaction,
        });
        await repository.createAssignment(
          {
            id: randomUUID(),
            inquiryId: inquiry.id,
            previousAssigneeId,
            assigneeId: assignee.id,
            assignedByUserId: actor.id,
          },
          { transaction },
        );
        await audit(
          actor,
          "inquiry.assigned",
          "inquiry",
          inquiry.id,
          { previousAssigneeId, assigneeId: assignee.id },
          context,
          transaction,
        );
        inquiry.owner = assignee;
        inquiry.customer = customer;
        return {
          inquiry: inquiryListView(inquiry),
          assigneeId: assignee.id,
        };
      });
      if (notificationsService && assigned.assigneeId !== actor.id) {
        Promise.resolve()
          .then(() =>
            notificationsService.notifyInquiryAssigned({
              inquiry: assigned.inquiry,
              assigneeId: assigned.assigneeId,
              assignedBy: actor,
            }),
          )
          .catch((error) =>
            logger.error("Assignment push dispatch failed", {
              name: error?.name || "Error",
            }),
          );
      }
      return { inquiry: assigned.inquiry };
    },
    async addNote(actor, id, body, context = {}) {
      return repository.transaction(async (transaction) => {
        const inquiry = await accessibleInquiry(actor, id, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        const note = await repository.createNote(
          {
            id: randomUUID(),
            inquiryId: inquiry.id,
            authorUserId: actor.id,
            body: body.trim(),
          },
          { transaction },
        );
        await audit(
          actor,
          "inquiry-note.created",
          "inquiry-note",
          note.id,
          { inquiryId: inquiry.id },
          context,
          transaction,
        );
        return {
          id: note.id,
          body: note.body,
          author: userView(actor),
          createdAt: note.createdAt,
        };
      });
    },
    async createFollowUp(actor, id, input, context = {}) {
      return repository.transaction(async (transaction) => {
        const inquiry = await accessibleInquiry(actor, id, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        if (!inquiry.ownerId || !inquiry.customerId)
          throw new ApiError(
            409,
            "INQUIRY_UNASSIGNED",
            "Assign the inquiry before scheduling follow-up.",
          );
        const followUp = await repository.createFollowUp(
          {
            id: randomUUID(),
            inquiryId: inquiry.id,
            customerId: inquiry.customerId,
            dealId: inquiry.deal?.id || null,
            ownerId: inquiry.ownerId,
            kind: input.kind,
            notes: input.notes?.trim() || null,
            dueAt: input.dueAt,
            status: "pending",
            completedAt: null,
          },
          { transaction },
        );
        await audit(
          actor,
          "follow-up.created",
          "follow-up",
          followUp.id,
          { inquiryId: inquiry.id },
          context,
          transaction,
        );
        return followUpView(followUp);
      });
    },
    async updateFollowUpStatus(actor, id, status, context = {}) {
      if (!FOLLOW_UP_STATUSES.has(status))
        throw new ApiError(
          422,
          "INVALID_FOLLOW_UP_STATUS",
          "Invalid follow-up status.",
        );
      return repository.transaction(async (transaction) => {
        const followUp = await repository.findFollowUp(id, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        if (!followUp)
          throw new ApiError(
            404,
            "SALES_RECORD_NOT_FOUND",
            "Sales record was not found.",
          );
        assertOwned(actor, followUp);
        await repository.updateFollowUp(
          followUp,
          { status, completedAt: status === "completed" ? now() : null },
          { transaction },
        );
        await audit(
          actor,
          "follow-up.status-changed",
          "follow-up",
          followUp.id,
          { status },
          context,
          transaction,
        );
        return followUpView(followUp);
      });
    },
    async createDeal(actor, id, input, context = {}) {
      return repository.transaction(async (transaction) => {
        const inquiry = await accessibleInquiry(actor, id, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        if (!inquiry.ownerId || !inquiry.customerId)
          throw new ApiError(
            409,
            "INQUIRY_UNASSIGNED",
            "Assign the inquiry before creating a deal.",
          );
        if (inquiry.deal)
          throw new ApiError(
            409,
            "DEAL_EXISTS",
            "This inquiry already has a deal.",
          );
        const deal = await repository.createDeal(
          {
            id: randomUUID(),
            inquiryId: inquiry.id,
            customerId: inquiry.customerId,
            ownerId: inquiry.ownerId,
            title: input.title.trim(),
            valueAmount: input.valueAmount ?? null,
            currency: input.currency,
            stage: "discovery",
            lostReason: null,
            archivedAt: null,
          },
          { transaction },
        );
        await repository.createStageHistory(
          {
            id: randomUUID(),
            dealId: deal.id,
            fromStage: null,
            toStage: "discovery",
            changedByUserId: actor.id,
          },
          { transaction },
        );
        await repository.updateInquiry(
          inquiry,
          { salesStatus: "qualified" },
          { transaction },
        );
        await audit(
          actor,
          "deal.created",
          "deal",
          deal.id,
          { inquiryId: inquiry.id },
          context,
          transaction,
        );
        return dealView(deal);
      });
    },
    async updateDealStage(actor, id, input, context = {}) {
      if (!DEAL_STAGES.has(input.stage))
        throw new ApiError(422, "INVALID_DEAL_STAGE", "Invalid deal stage.");
      return repository.transaction(async (transaction) => {
        const deal = await repository.findDeal(id, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        if (!deal)
          throw new ApiError(
            404,
            "SALES_RECORD_NOT_FOUND",
            "Sales record was not found.",
          );
        assertOwned(actor, deal);
        if (deal.archivedAt)
          throw new ApiError(
            409,
            "DEAL_ARCHIVED",
            "Restore the deal before changing its stage.",
          );
        const fromStage = deal.stage;
        const lostReason =
          input.stage === "lost" ? input.lostReason?.trim() || null : null;
        if (input.stage === "lost" && !lostReason)
          throw new ApiError(
            422,
            "LOST_REASON_REQUIRED",
            "Add a reason when marking a deal lost.",
          );
        if (fromStage !== input.stage) {
          await repository.updateDeal(
            deal,
            { stage: input.stage, lostReason },
            { transaction },
          );
          await repository.createStageHistory(
            {
              id: randomUUID(),
              dealId: deal.id,
              fromStage,
              toStage: input.stage,
              changedByUserId: actor.id,
            },
            { transaction },
          );
          await repository.setInquirySalesStatus(
            deal.inquiryId,
            ["won", "lost"].includes(input.stage) ? "closed" : "qualified",
            { transaction },
          );
          await audit(
            actor,
            "deal.stage-changed",
            "deal",
            deal.id,
            { fromStage, toStage: input.stage },
            context,
            transaction,
          );
        }
        return dealView(deal);
      });
    },
    async setInquiryArchived(actor, id, archived, context = {}) {
      assertManager(actor);
      return repository.transaction(async (transaction) => {
        const inquiry = await repository.findInquiry(id, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        if (!inquiry)
          throw new ApiError(
            404,
            "SALES_RECORD_NOT_FOUND",
            "Sales record was not found.",
          );
        await repository.updateInquiry(
          inquiry,
          { archivedAt: archived ? now() : null },
          { transaction },
        );
        await audit(
          actor,
          archived ? "inquiry.archived" : "inquiry.restored",
          "inquiry",
          inquiry.id,
          {},
          context,
          transaction,
        );
        return inquiryListView(inquiry);
      });
    },
    async setDealArchived(actor, id, archived, context = {}) {
      assertManager(actor);
      return repository.transaction(async (transaction) => {
        const deal = await repository.findDeal(id, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        if (!deal)
          throw new ApiError(
            404,
            "SALES_RECORD_NOT_FOUND",
            "Sales record was not found.",
          );
        await repository.updateDeal(
          deal,
          { archivedAt: archived ? now() : null },
          { transaction },
        );
        await audit(
          actor,
          archived ? "deal.archived" : "deal.restored",
          "deal",
          deal.id,
          {},
          context,
          transaction,
        );
        return dealView(deal);
      });
    },
    async listCustomers(actor, filters) {
      assertSales(actor);
      return (
        await repository.listCustomers({
          ...filters,
          ownerId: actor.role === "sales-employee" ? actor.id : filters.ownerId,
        })
      ).map(customerView);
    },
    async setCustomerArchived(actor, id, archived, context = {}) {
      assertManager(actor);
      return repository.transaction(async (transaction) => {
        const customer = await repository.findCustomer(id, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        if (!customer)
          throw new ApiError(
            404,
            "SALES_RECORD_NOT_FOUND",
            "Sales record was not found.",
          );
        await repository.updateCustomer(
          customer,
          { archivedAt: archived ? now() : null },
          { transaction },
        );
        await audit(
          actor,
          archived ? "customer.archived" : "customer.restored",
          "customer",
          customer.id,
          {},
          context,
          transaction,
        );
        return customerView(customer);
      });
    },
    async listFollowUps(actor, filters) {
      assertSales(actor);
      return (
        await repository.listFollowUps({
          ...filters,
          ownerId: actor.role === "sales-employee" ? actor.id : filters.ownerId,
        })
      ).map(followUpView);
    },
    async listDeals(actor, filters) {
      assertSales(actor);
      return (
        await repository.listDeals({
          ...filters,
          ownerId: actor.role === "sales-employee" ? actor.id : filters.ownerId,
        })
      ).map(dealView);
    },
    async dispatchDueFollowUpReminders({
      leadMinutes = 15,
      lookbackHours = 24,
      limit = 50,
    } = {}) {
      if (!notificationsService?.isEnabled?.()) {
        return { claimed: 0, delivered: 0 };
      }
      const timestamp = now();
      const dueBefore = new Date(timestamp.getTime() + leadMinutes * 60_000);
      const dueAfter = new Date(timestamp.getTime() - lookbackHours * 3_600_000);
      const claimed = await repository.claimDueFollowUpReminders({
        dueBefore,
        dueAfter,
        claimedAt: timestamp,
        limit,
      });
      if (!claimed.length) return { claimed: 0, delivered: 0 };

      const results = await Promise.allSettled(
        claimed.map((followUp) =>
          notificationsService.notifyFollowUpReminder(followUp),
        ),
      );
      let delivered = 0;
      for (const result of results) {
        if (result.status === "fulfilled") {
          delivered += result.value?.delivered || 0;
        } else {
          logger.error("Follow-up reminder push dispatch failed", {
            name: result.reason?.name || "Error",
          });
        }
      }
      return { claimed: claimed.length, delivered };
    },
  };
}
