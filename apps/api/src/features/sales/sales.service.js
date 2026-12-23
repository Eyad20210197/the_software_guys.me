import { randomUUID } from "node:crypto";
import { ApiError } from "../identity/identity.errors.js";
import { cleanPhone, isValidPhone, normalizePhone } from "../inquiries/phone.js";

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
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RECORD_TYPES = new Set(["lead", "customer"]);
const PROJECT_TYPES = new Set([
  "website",
  "web-app",
  "mobile-app",
  "ecommerce",
  "automation",
  "other",
]);
const TIMELINES = new Set([
  "asap",
  "one-three-months",
  "three-six-months",
  "exploring",
]);
const CONTACT_METHODS = new Set(["whatsapp", "phone", "email"]);
const LOCALES = new Set(["ar", "en"]);

function cleanText(value, maximum) {
  return typeof value === "string" ? value.trim().slice(0, maximum) : "";
}

function normalizeLeadFields(raw, { defaultRecordType = "lead", defaultLocale = "en" } = {}) {
  const contactName = cleanText(raw.contactName, 120);
  const phone = cleanPhone(raw.phone, 40);
  const emailRaw = cleanText(raw.email, 320).toLowerCase();
  const company = cleanText(raw.company, 160) || null;
  const recordType = raw.recordType
    ? cleanText(raw.recordType, 20).toLowerCase()
    : defaultRecordType;
  const projectTypeRaw = cleanText(raw.projectType, 80);
  const otherProjectType = cleanText(raw.otherProjectType, 80) || null;
  const summary = cleanText(raw.summary, 3000) || null;
  const timelineRaw = cleanText(raw.timeline, 40);
  const preferredContactRaw = cleanText(raw.preferredContact, 20).toLowerCase();
  const localeRaw = cleanText(raw.locale, 2).toLowerCase();

  const issues = [];
  if (!contactName) issues.push({ path: "contactName", message: "Name is required." });
  if (!isValidPhone(phone)) issues.push({ path: "phone", message: "Valid phone number is required." });
  if (emailRaw && !EMAIL.test(emailRaw)) issues.push({ path: "email", message: "Email address is invalid." });
  if (!RECORD_TYPES.has(recordType)) issues.push({ path: "recordType", message: "Invalid record type." });
  if (projectTypeRaw && !PROJECT_TYPES.has(projectTypeRaw)) {
    issues.push({ path: "projectType", message: "Invalid project type." });
  }
  if (timelineRaw && !TIMELINES.has(timelineRaw)) {
    issues.push({ path: "timeline", message: "Invalid timeline." });
  }
  if (preferredContactRaw && !CONTACT_METHODS.has(preferredContactRaw)) {
    issues.push({ path: "preferredContact", message: "Invalid preferred contact." });
  }

  return {
    issues,
    value: {
      contactName,
      phone,
      phoneNormalized: normalizePhone(phone),
      email: emailRaw || null,
      company,
      recordType,
      projectType: projectTypeRaw || null,
      otherProjectType: projectTypeRaw === "other" ? otherProjectType : null,
      summary,
      timeline: timelineRaw || null,
      preferredContact: preferredContactRaw || null,
      locale: LOCALES.has(localeRaw) ? localeRaw : defaultLocale,
    },
  };
}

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
        owner: userView(customer.owner),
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
    recordType: item.recordType || "lead",
    entrySource: item.entrySource || "website",
    projectType: item.projectType,
    otherProjectType: item.answers?.otherProjectType || null,
    summary: item.summary,
    budgetRange: item.budgetRange,
    timeline: item.timeline,
    preferredContact: item.preferredContact,
    locale: item.locale,
    reviewStatus: item.reviewStatus,
    salesStatus: item.salesStatus,
    ownerId: item.ownerId,
    owner: userView(item.owner),
    createdBy: userView(item.createdBy),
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
  async function resolveOrCreateCustomer(
    {
      existingCustomer = null,
      inquiryId,
      name,
      email,
      phone,
      phoneNormalized,
      company,
      locale,
    },
    assigneeId,
    transaction,
  ) {
    const normalizedPhone = phoneNormalized || normalizePhone(phone);
    let customer = existingCustomer;
    if (!customer && email) {
      customer = await repository.findActiveCustomerByEmail(email, {
        transaction,
        lock: transaction.LOCK?.UPDATE,
      });
    }
    if (!customer && normalizedPhone && repository.findActiveCustomerByPhone) {
      customer = await repository.findActiveCustomerByPhone(normalizedPhone, {
        transaction,
        lock: transaction.LOCK?.UPDATE,
      });
    }
    if (!customer) {
      return repository.createCustomer(
        {
          id: randomUUID(),
          name,
          email: email || null,
          phone: phone || null,
          phoneNormalized: normalizedPhone,
          company: company || null,
          locale: locale || "en",
          ownerId: assigneeId,
          createdFromInquiryId: inquiryId,
          archivedAt: null,
        },
        { transaction },
      );
    }
    await repository.updateCustomer(
      customer,
      {
        ownerId: assigneeId,
        name,
        email: customer.email || email || null,
        phone: phone || customer.phone || null,
        phoneNormalized: normalizedPhone || customer.phoneNormalized || null,
        company: company || customer.company || null,
      },
      { transaction },
    );
    return customer;
  }

  function dispatchAssignmentPush(inquiry, assigneeId, actor) {
    if (!notificationsService || !assigneeId || assigneeId === actor.id) return;
    Promise.resolve()
      .then(() =>
        notificationsService.notifyInquiryAssigned({
          inquiry,
          assigneeId,
          assignedBy: actor,
        }),
      )
      .catch((error) =>
        logger.error("Assignment push dispatch failed", {
          name: error?.name || "Error",
        }),
      );
  }

  function dispatchBulkAssignmentPush(count, assigneeId, actor) {
    if (!notificationsService || !count || !assigneeId || assigneeId === actor.id) return;
    const send = notificationsService.notifyLeadsAssignedBulk
      ? () =>
          notificationsService.notifyLeadsAssignedBulk({
            count,
            assigneeId,
            assignedBy: actor,
          })
      : () =>
          notificationsService.notifyInquiryAssigned({
            inquiry: { id: randomUUID(), projectType: null },
            assigneeId,
            assignedBy: actor,
          });
    Promise.resolve()
      .then(send)
      .catch((error) =>
        logger.error("Bulk assignment push dispatch failed", {
          name: error?.name || "Error",
        }),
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
    async createLead(actor, input, context = {}) {
      assertSales(actor);
      const isManager = MANAGER_ROLES.has(actor.role);
      if (!isManager && input.assigneeId && input.assigneeId !== actor.id) {
        throw new ApiError(
          403,
          "FORBIDDEN",
          "A sales manager is required to assign leads to another team member.",
        );
      }
      const { issues, value } = normalizeLeadFields(input);
      if (issues.length) {
        const error = new ApiError(
          422,
          "VALIDATION_ERROR",
          "Complete the required customer or lead fields.",
        );
        error.issues = issues;
        throw error;
      }

      const created = await repository.transaction(async (transaction) => {
        let assignee = null;
        if (isManager && input.assigneeId) {
          assignee = await repository.findAssignee(input.assigneeId, {
            transaction,
          });
          if (!assignee) {
            throw new ApiError(
              422,
              "INVALID_ASSIGNEE",
              "Choose an active sales team member.",
            );
          }
        } else if (!isManager) {
          assignee = {
            id: actor.id,
            displayName: actor.displayName,
            email: actor.email,
            role: actor.role,
          };
        }

        const duplicate = repository.findActiveInquiryDuplicate
          ? await repository.findActiveInquiryDuplicate(
              { phoneNormalized: value.phoneNormalized, email: value.email },
              { transaction },
            )
          : null;
        const timestamp = now();
        const inquiryId = randomUUID();
        const inquiry = await repository.createInquiry(
          {
            id: inquiryId,
            draftId: null,
            wizardVersion: null,
            locale: value.locale,
            projectId: null,
            customerId: null,
            ownerId: assignee?.id || null,
            createdByUserId: actor.id,
            recordType: value.recordType,
            entrySource: "manual",
            salesStatus: assignee ? "assigned" : "unassigned",
            firstRespondedAt: assignee ? timestamp : null,
            contactName: value.contactName,
            email: value.email,
            phone: value.phone,
            phoneNormalized: value.phoneNormalized,
            company: value.company,
            projectType: value.projectType,
            summary: value.summary,
            budgetRange: null,
            timeline: value.timeline,
            preferredContact: value.preferredContact,
            consent: false,
            marketingConsent: false,
            answers: value.otherProjectType
              ? { otherProjectType: value.otherProjectType }
              : {},
            sourcePath: null,
            referrer: null,
            utmSource: null,
            utmMedium: null,
            utmCampaign: null,
            utmContent: null,
            utmTerm: null,
            duplicateOfInquiryId: duplicate?.id || null,
            duplicateScore: duplicate ? 1 : 0,
            spamSignals: [],
            reviewStatus: duplicate ? "suspected-duplicate" : "new",
            submittedAt: timestamp,
            archivedAt: null,
          },
          { transaction },
        );

        let customer = null;
        if (assignee) {
          customer = await resolveOrCreateCustomer(
            {
              inquiryId: inquiry.id,
              name: value.contactName,
              email: value.email,
              phone: value.phone,
              phoneNormalized: value.phoneNormalized,
              company: value.company,
              locale: value.locale,
            },
            assignee.id,
            transaction,
          );
          await repository.updateInquiry(
            inquiry,
            { customerId: customer.id },
            { transaction },
          );
          await repository.createAssignment(
            {
              id: randomUUID(),
              inquiryId: inquiry.id,
              previousAssigneeId: null,
              assigneeId: assignee.id,
              assignedByUserId: actor.id,
            },
            { transaction },
          );
        }

        await audit(
          actor,
          "lead.created",
          "inquiry",
          inquiry.id,
          {
            recordType: value.recordType,
            entrySource: "manual",
            assigneeId: assignee?.id || null,
          },
          context,
          transaction,
        );

        inquiry.owner = assignee;
        inquiry.customer = customer;
        inquiry.createdBy = actor;
        return {
          inquiry: inquiryListView(inquiry),
          assigneeId: assignee?.id || null,
          duplicateWarning: Boolean(duplicate),
        };
      });

      if (created.assigneeId) {
        dispatchAssignmentPush(created.inquiry, created.assigneeId, actor);
      }
      return {
        inquiry: created.inquiry,
        duplicateWarning: created.duplicateWarning,
      };
    },
    async bulkCreateLeads(actor, input, context = {}) {
      assertManager(actor);
      const {
        items = [],
        defaultRecordType = "lead",
        defaultLocale = "en",
        assignmentMode = "unassigned",
        assigneeId = null,
        assigneeIds = [],
        skipDuplicates = true,
      } = input;

      if (!Array.isArray(items) || items.length === 0 || items.length > 500) {
        throw new ApiError(
          422,
          "INVALID_BULK_IMPORT",
          "Provide between 1 and 500 contacts to import.",
        );
      }

      const validRows = [];
      const invalidRows = [];
      items.forEach((row, index) => {
        const { issues, value } = normalizeLeadFields(row || {}, {
          defaultRecordType,
          defaultLocale,
        });
        if (issues.length) {
          invalidRows.push({
            rowNumber: index + 1,
            contactName: cleanText(row?.contactName, 120),
            phone: cleanPhone(row?.phone, 40),
            reason: issues.map((issue) => issue.message).join(" "),
          });
        } else {
          validRows.push({
            rowNumber: index + 1,
            value,
            rowAssigneeId: row?.assigneeId || null,
          });
        }
      });

      if (!validRows.length) {
        const error = new ApiError(
          422,
          "BULK_IMPORT_EMPTY",
          "No valid contacts were found to import.",
        );
        error.issues = invalidRows.slice(0, 20).map((row) => ({
          path: `items.${row.rowNumber - 1}`,
          message: row.reason,
        }));
        throw error;
      }

      const result = await repository.transaction(async (transaction) => {
        const requestedAssigneeIds = new Set();
        if (assignmentMode === "single") {
          if (!assigneeId) {
            throw new ApiError(
              422,
              "INVALID_ASSIGNEE",
              "Choose an active sales team member.",
            );
          }
          requestedAssigneeIds.add(assigneeId);
        } else if (assignmentMode === "round-robin") {
          const uniquePool = [...new Set(assigneeIds.filter(Boolean))];
          if (!uniquePool.length) {
            throw new ApiError(
              422,
              "INVALID_ASSIGNEE",
              "Choose at least one active sales team member for distribution.",
            );
          }
          for (const id of uniquePool) requestedAssigneeIds.add(id);
        }
        for (const row of validRows) {
          if (row.rowAssigneeId) requestedAssigneeIds.add(row.rowAssigneeId);
        }

        const assigneeMap = new Map();
        if (requestedAssigneeIds.size) {
          const ids = [...requestedAssigneeIds];
          const found = repository.findAssigneesByIds
            ? await repository.findAssigneesByIds(ids, { transaction })
            : (
                await Promise.all(
                  ids.map((id) => repository.findAssignee(id, { transaction })),
                )
              ).filter(Boolean);
          for (const user of found) assigneeMap.set(user.id, user);
          if (assigneeMap.size !== ids.length) {
            throw new ApiError(
              422,
              "INVALID_ASSIGNEE",
              "Choose active sales team members only.",
            );
          }
        }

        const roundRobinPool =
          assignmentMode === "round-robin"
            ? [...new Set(assigneeIds.filter(Boolean))].map((id) =>
                assigneeMap.get(id),
              )
            : [];

        const existingDuplicates =
          skipDuplicates && repository.findActiveInquiryDuplicatesBatch
            ? await repository.findActiveInquiryDuplicatesBatch(
                {
                  phones: [
                    ...new Set(
                      validRows
                        .map((row) => row.value.phoneNormalized)
                        .filter(Boolean),
                    ),
                  ],
                  emails: [
                    ...new Set(
                      validRows.map((row) => row.value.email).filter(Boolean),
                    ),
                  ],
                },
                { transaction },
              )
            : { phones: new Set(), emails: new Set() };

        const seenPhones = new Set(existingDuplicates.phones);
        const seenEmails = new Set(existingDuplicates.emails);
        const createdViews = [];
        const assignedCountsByUser = new Map();
        let skippedDuplicatesCount = 0;
        let roundRobinIndex = 0;
        const baseTimestamp = now();

        for (const row of validRows) {
          const { value, rowAssigneeId } = row;
          if (skipDuplicates) {
            const duplicatePhone =
              value.phoneNormalized && seenPhones.has(value.phoneNormalized);
            const duplicateEmail = value.email && seenEmails.has(value.email);
            if (duplicatePhone || duplicateEmail) {
              skippedDuplicatesCount += 1;
              continue;
            }
          }
          if (value.phoneNormalized) seenPhones.add(value.phoneNormalized);
          if (value.email) seenEmails.add(value.email);

          let assignee = null;
          if (rowAssigneeId) {
            assignee = assigneeMap.get(rowAssigneeId);
          } else if (assignmentMode === "single" && assigneeId) {
            assignee = assigneeMap.get(assigneeId);
          } else if (assignmentMode === "round-robin" && roundRobinPool.length) {
            assignee = roundRobinPool[roundRobinIndex % roundRobinPool.length];
            roundRobinIndex += 1;
          }

          const inquiryId = randomUUID();
          const inquiry = await repository.createInquiry(
            {
              id: inquiryId,
              draftId: null,
              wizardVersion: null,
              locale: value.locale,
              projectId: null,
              customerId: null,
              ownerId: assignee?.id || null,
              createdByUserId: actor.id,
              recordType: value.recordType,
              entrySource: "bulk-import",
              salesStatus: assignee ? "assigned" : "unassigned",
              firstRespondedAt: assignee ? baseTimestamp : null,
              contactName: value.contactName,
              email: value.email,
              phone: value.phone,
              phoneNormalized: value.phoneNormalized,
              company: value.company,
              projectType: value.projectType,
              summary: value.summary,
              budgetRange: null,
              timeline: value.timeline,
              preferredContact: value.preferredContact,
              consent: false,
              marketingConsent: false,
              answers: value.otherProjectType
                ? { otherProjectType: value.otherProjectType }
                : {},
              sourcePath: null,
              referrer: null,
              utmSource: null,
              utmMedium: null,
              utmCampaign: null,
              utmContent: null,
              utmTerm: null,
              duplicateOfInquiryId: null,
              duplicateScore: 0,
              spamSignals: [],
              reviewStatus: "new",
              submittedAt: baseTimestamp,
              archivedAt: null,
            },
            { transaction },
          );

          let customer = null;
          if (assignee) {
            customer = await resolveOrCreateCustomer(
              {
                inquiryId: inquiry.id,
                name: value.contactName,
                email: value.email,
                phone: value.phone,
                phoneNormalized: value.phoneNormalized,
                company: value.company,
                locale: value.locale,
              },
              assignee.id,
              transaction,
            );
            await repository.updateInquiry(
              inquiry,
              { customerId: customer.id },
              { transaction },
            );
            await repository.createAssignment(
              {
                id: randomUUID(),
                inquiryId: inquiry.id,
                previousAssigneeId: null,
                assigneeId: assignee.id,
                assignedByUserId: actor.id,
              },
              { transaction },
            );
            assignedCountsByUser.set(
              assignee.id,
              (assignedCountsByUser.get(assignee.id) || 0) + 1,
            );
          }

          inquiry.owner = assignee;
          inquiry.customer = customer;
          inquiry.createdBy = actor;
          createdViews.push(inquiryListView(inquiry));
        }

        await audit(
          actor,
          "lead.bulk-imported",
          "inquiry-batch",
          randomUUID(),
          {
            createdCount: createdViews.length,
            skippedDuplicatesCount,
            invalidCount: invalidRows.length,
            assignmentMode,
            defaultRecordType,
          },
          context,
          transaction,
        );

        return {
          createdCount: createdViews.length,
          skippedDuplicatesCount,
          invalidCount: invalidRows.length,
          invalidRows: invalidRows.slice(0, 50),
          items: createdViews,
          assignedCountsByUser,
        };
      });

      for (const [targetAssigneeId, count] of result.assignedCountsByUser.entries()) {
        dispatchBulkAssignmentPush(count, targetAssigneeId, actor);
      }

      return {
        createdCount: result.createdCount,
        skippedDuplicatesCount: result.skippedDuplicatesCount,
        invalidCount: result.invalidCount,
        invalidRows: result.invalidRows,
        items: result.items,
      };
    },
    async updateLead(actor, id, input, context = {}) {
      return repository.transaction(async (transaction) => {
        const inquiry = await accessibleInquiry(actor, id, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        const merged = {
          contactName:
            input.contactName !== undefined
              ? input.contactName
              : inquiry.contactName,
          phone: input.phone !== undefined ? input.phone : inquiry.phone || "",
          email: input.email !== undefined ? input.email : inquiry.email || "",
          company:
            input.company !== undefined ? input.company : inquiry.company || "",
          recordType:
            input.recordType !== undefined
              ? input.recordType
              : inquiry.recordType || "lead",
          projectType:
            input.projectType !== undefined
              ? input.projectType
              : inquiry.projectType || "",
          otherProjectType:
            input.otherProjectType !== undefined
              ? input.otherProjectType
              : inquiry.answers?.otherProjectType || "",
          summary:
            input.summary !== undefined ? input.summary : inquiry.summary || "",
          timeline:
            input.timeline !== undefined
              ? input.timeline
              : inquiry.timeline || "",
          preferredContact:
            input.preferredContact !== undefined
              ? input.preferredContact
              : inquiry.preferredContact || "",
          locale: inquiry.locale || "en",
        };
        const { issues, value } = normalizeLeadFields(merged, {
          defaultRecordType: inquiry.recordType || "lead",
          defaultLocale: inquiry.locale || "en",
        });
        // Preserve legacy inquiries that had no phone yet when phone was not modified
        const filteredIssues =
          input.phone === undefined && !inquiry.phone
            ? issues.filter((issue) => issue.path !== "phone")
            : issues;
        if (filteredIssues.length) {
          const error = new ApiError(
            422,
            "VALIDATION_ERROR",
            "Complete the required customer or lead fields.",
          );
          error.issues = filteredIssues;
          throw error;
        }

        const nextAnswers = { ...(inquiry.answers || {}) };
        if (value.projectType === "other" && value.otherProjectType) {
          nextAnswers.otherProjectType = value.otherProjectType;
        } else {
          delete nextAnswers.otherProjectType;
        }

        const finalPhone =
          input.phone === undefined && !inquiry.phone ? null : value.phone;
        const finalPhoneNormalized = finalPhone ? value.phoneNormalized : null;

        if (inquiry.customer) {
          if (
            value.email &&
            value.email !== (inquiry.customer.email || "").toLowerCase()
          ) {
            const conflicting = await repository.findActiveCustomerByEmail(
              value.email,
              { transaction },
            );
            if (conflicting && conflicting.id !== inquiry.customer.id) {
              throw new ApiError(
                409,
                "CUSTOMER_EMAIL_EXISTS",
                "Another active customer already uses this email address.",
              );
            }
          }
          await repository.updateCustomer(
            inquiry.customer,
            {
              name: value.contactName,
              email: value.email,
              phone: finalPhone,
              phoneNormalized: finalPhoneNormalized,
              company: value.company,
            },
            { transaction },
          );
        }

        await repository.updateInquiry(
          inquiry,
          {
            contactName: value.contactName,
            phone: finalPhone,
            phoneNormalized: finalPhoneNormalized,
            email: value.email,
            company: value.company,
            recordType: value.recordType,
            projectType: value.projectType,
            summary: value.summary,
            timeline: value.timeline,
            preferredContact: value.preferredContact,
            answers: nextAnswers,
          },
          { transaction },
        );

        await audit(
          actor,
          "inquiry.updated",
          "inquiry",
          inquiry.id,
          { recordType: value.recordType },
          context,
          transaction,
        );

        return inquiryDetailView(inquiry);
      });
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
        const customer = await resolveOrCreateCustomer(
          {
            existingCustomer: inquiry.customer,
            inquiryId: inquiry.id,
            name: inquiry.contactName,
            email: inquiry.email,
            phone: inquiry.phone,
            phoneNormalized: inquiry.phoneNormalized,
            company: inquiry.company,
            locale: inquiry.locale,
          },
          assignee.id,
          transaction,
        );
        const timestamp = now();
        await repository.updateInquiry(
          inquiry,
          {
            ownerId: assignee.id,
            customerId: customer.id,
            salesStatus:
              inquiry.salesStatus === "unassigned"
                ? "assigned"
                : inquiry.salesStatus,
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
      dispatchAssignmentPush(assigned.inquiry, assigned.assigneeId, actor);
      return { inquiry: assigned.inquiry };
    },
    async bulkAssign(actor, { inquiryIds = [], assigneeId }, context = {}) {
      assertManager(actor);
      const uniqueIds = [...new Set(inquiryIds.filter(Boolean))];
      if (!uniqueIds.length || uniqueIds.length > 200) {
        throw new ApiError(
          422,
          "VALIDATION_ERROR",
          "Choose between 1 and 200 records to assign.",
        );
      }

      const assigned = await repository.transaction(async (transaction) => {
        const assignee = await repository.findAssignee(assigneeId, {
          transaction,
        });
        if (!assignee) {
          throw new ApiError(
            422,
            "INVALID_ASSIGNEE",
            "Choose an active sales team member.",
          );
        }
        const records = repository.findInquiriesByIds
          ? await repository.findInquiriesByIds(uniqueIds, {
              transaction,
              lock: transaction.LOCK?.UPDATE,
            })
          : (
              await Promise.all(
                uniqueIds.map((id) =>
                  repository.findInquiry(id, {
                    transaction,
                    lock: transaction.LOCK?.UPDATE,
                  }),
                ),
              )
            ).filter(Boolean);

        const activeRecords = records.filter((item) => !item.archivedAt);
        if (!activeRecords.length) {
          throw new ApiError(
            404,
            "SALES_RECORD_NOT_FOUND",
            "No active records were found to assign.",
          );
        }

        const timestamp = now();
        for (const inquiry of activeRecords) {
          const previousAssigneeId = inquiry.ownerId;
          const customer = await resolveOrCreateCustomer(
            {
              existingCustomer: inquiry.customer,
              inquiryId: inquiry.id,
              name: inquiry.contactName,
              email: inquiry.email,
              phone: inquiry.phone,
              phoneNormalized: inquiry.phoneNormalized,
              company: inquiry.company,
              locale: inquiry.locale,
            },
            assignee.id,
            transaction,
          );
          await repository.updateInquiry(
            inquiry,
            {
              ownerId: assignee.id,
              customerId: customer.id,
              salesStatus:
                inquiry.salesStatus === "unassigned"
                  ? "assigned"
                  : inquiry.salesStatus,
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
          inquiry.owner = assignee;
          inquiry.customer = customer;
        }

        await audit(
          actor,
          "inquiry.bulk-assigned",
          "inquiry-batch",
          randomUUID(),
          {
            assigneeId: assignee.id,
            assignedCount: activeRecords.length,
          },
          context,
          transaction,
        );

        return {
          assignedCount: activeRecords.length,
          skippedCount: uniqueIds.length - activeRecords.length,
          assigneeId: assignee.id,
          inquiries: activeRecords.map(inquiryListView),
        };
      });

      dispatchBulkAssignmentPush(assigned.assignedCount, assigned.assigneeId, actor);
      return {
        assignedCount: assigned.assignedCount,
        skippedCount: assigned.skippedCount,
        inquiries: assigned.inquiries,
      };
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
