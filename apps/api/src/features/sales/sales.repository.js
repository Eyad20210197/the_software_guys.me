import { Op } from "sequelize";
import { normalizePhone } from "../inquiries/phone.js";

const userAttributes = ["id", "displayName", "email", "role"];
const assignableRoles = ["platform-admin", "sales-manager", "sales-employee"];

export function createSalesRepository(database, models) {
  const {
    User,
    Inquiry,
    Customer,
    InquiryAssignment,
    InquiryNote,
    Deal,
    DealStageHistory,
    FollowUp,
  } = models;
  const ownerInclude = () => ({
    model: User,
    as: "owner",
    attributes: userAttributes,
  });
  const createdByInclude = () => ({
    model: User,
    as: "createdBy",
    attributes: userAttributes,
  });
  const customerInclude = () => ({ model: Customer, as: "customer" });
  return {
    transaction: (callback) => database.transaction(callback),
    listAssignees() {
      return User.findAll({
        attributes: userAttributes,
        where: {
          role: { [Op.in]: assignableRoles },
          isActive: true,
        },
        order: [["displayName", "ASC"]],
      });
    },
    findAssignee(id, options = {}) {
      return User.findOne({
        attributes: userAttributes,
        where: {
          id,
          role: { [Op.in]: assignableRoles },
          isActive: true,
        },
        ...options,
      });
    },
    findAssigneesByIds(ids, options = {}) {
      if (!ids?.length) return Promise.resolve([]);
      return User.findAll({
        attributes: userAttributes,
        where: {
          id: { [Op.in]: ids },
          role: { [Op.in]: assignableRoles },
          isActive: true,
        },
        ...options,
      });
    },
    listInquiries({
      ownerId,
      status,
      recordType,
      entrySource,
      search,
      archived,
      page,
      pageSize,
    }) {
      const normalizedSearchPhone = search ? normalizePhone(search) : null;
      const where = {
        ...(ownerId ? { ownerId } : {}),
        ...(status ? { salesStatus: status } : {}),
        ...(recordType ? { recordType } : {}),
        ...(entrySource ? { entrySource } : {}),
        archivedAt: archived ? { [Op.ne]: null } : null,
        ...(search
          ? {
              [Op.or]: [
                { contactName: { [Op.iLike]: `%${search}%` } },
                { phone: { [Op.iLike]: `%${search}%` } },
                ...(normalizedSearchPhone
                  ? [{ phoneNormalized: { [Op.iLike]: `%${normalizedSearchPhone}%` } }]
                  : []),
                { email: { [Op.iLike]: `%${search}%` } },
                { company: { [Op.iLike]: `%${search}%` } },
                { summary: { [Op.iLike]: `%${search}%` } },
              ],
            }
          : {}),
      };
      return Inquiry.findAndCountAll({
        where,
        include: [ownerInclude(), customerInclude(), createdByInclude()],
        distinct: true,
        order: [["submittedAt", "DESC"]],
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
    },
    findInquiry(id, options = {}) {
      const queryOptions = options.lock
        ? { ...options, lock: { level: options.lock, of: Inquiry } }
        : options;
      return Inquiry.findByPk(id, {
        include: [
          ownerInclude(),
          createdByInclude(),
          customerInclude(),
          {
            model: InquiryAssignment,
            as: "assignments",
            include: [
              { model: User, as: "assignee", attributes: userAttributes },
              {
                model: User,
                as: "previousAssignee",
                attributes: userAttributes,
              },
              { model: User, as: "assignedBy", attributes: userAttributes },
            ],
          },
          {
            model: InquiryNote,
            as: "notes",
            include: [
              { model: User, as: "author", attributes: userAttributes },
            ],
          },
          { model: FollowUp, as: "followUps", include: [ownerInclude()] },
          {
            model: Deal,
            as: "deal",
            include: [
              ownerInclude(),
              {
                model: DealStageHistory,
                as: "stageHistory",
                include: [
                  { model: User, as: "changedBy", attributes: userAttributes },
                ],
              },
            ],
          },
        ],
        ...queryOptions,
      });
    },
    findInquiriesByIds(ids, options = {}) {
      if (!ids?.length) return Promise.resolve([]);
      const queryOptions = options.lock
        ? { ...options, lock: { level: options.lock, of: Inquiry } }
        : options;
      return Inquiry.findAll({
        where: { id: { [Op.in]: ids } },
        include: [ownerInclude(), customerInclude(), createdByInclude()],
        ...queryOptions,
      });
    },
    createInquiry(values, options = {}) {
      return Inquiry.create(values, options);
    },
    findActiveInquiryDuplicate({ phoneNormalized, email }, options = {}) {
      const matchers = [];
      if (phoneNormalized) matchers.push({ phoneNormalized });
      if (email) {
        matchers.push(
          database.where(
            database.fn("lower", database.col("email")),
            email.toLowerCase(),
          ),
        );
      }
      if (!matchers.length) return Promise.resolve(null);
      return Inquiry.findOne({
        where: {
          archivedAt: null,
          [Op.or]: matchers,
        },
        order: [["submittedAt", "DESC"]],
        ...options,
      });
    },
    async findActiveInquiryDuplicatesBatch({ phones = [], emails = [] }, options = {}) {
      const matchers = [];
      if (phones.length) matchers.push({ phoneNormalized: { [Op.in]: phones } });
      if (emails.length) {
        matchers.push(
          database.where(database.fn("lower", database.col("email")), {
            [Op.in]: emails.map((item) => item.toLowerCase()),
          }),
        );
      }
      if (!matchers.length) {
        return { phones: new Set(), emails: new Set() };
      }
      const existing = await Inquiry.findAll({
        attributes: ["phoneNormalized", "email"],
        where: {
          archivedAt: null,
          [Op.or]: matchers,
        },
        ...options,
      });
      return {
        phones: new Set(existing.map((item) => item.phoneNormalized).filter(Boolean)),
        emails: new Set(
          existing
            .map((item) => item.email?.toLowerCase())
            .filter(Boolean),
        ),
      };
    },
    updateInquiry(inquiry, values, options = {}) {
      return inquiry.update(values, options);
    },
    findActiveCustomerByEmail(email, options = {}) {
      if (!email) return Promise.resolve(null);
      return Customer.findOne({
        where: {
          archivedAt: null,
          [Op.and]: [
            database.where(
              database.fn("lower", database.col("email")),
              email.toLowerCase(),
            ),
          ],
        },
        ...options,
      });
    },
    findActiveCustomerByPhone(phoneNormalized, options = {}) {
      if (!phoneNormalized) return Promise.resolve(null);
      return Customer.findOne({
        where: { phoneNormalized, archivedAt: null },
        ...options,
      });
    },
    findCustomer(id, options = {}) {
      return Customer.findByPk(id, options);
    },
    createCustomer(values, options = {}) {
      return Customer.create(values, options);
    },
    updateCustomer(customer, values, options = {}) {
      return customer.update(values, options);
    },
    reassignInquiryWork(inquiryId, ownerId, options = {}) {
      return Promise.all([
        Deal.update({ ownerId }, { where: { inquiryId }, ...options }),
        FollowUp.update(
          { ownerId },
          { where: { inquiryId, status: "pending" }, ...options },
        ),
      ]);
    },
    createAssignment(values, options = {}) {
      return InquiryAssignment.create(values, options);
    },
    createNote(values, options = {}) {
      return InquiryNote.create(values, options);
    },
    createFollowUp(values, options = {}) {
      return FollowUp.create(values, options);
    },
    findFollowUp(id, options = {}) {
      return FollowUp.findByPk(id, options);
    },
    updateFollowUp(followUp, values, options = {}) {
      return followUp.update(values, options);
    },
    createDeal(values, options = {}) {
      return Deal.create(values, options);
    },
    findDeal(id, options = {}) {
      const queryOptions = options.lock
        ? { ...options, lock: { level: options.lock, of: Deal } }
        : options;
      return Deal.findByPk(id, {
        include: [
          {
            model: DealStageHistory,
            as: "stageHistory",
            include: [
              { model: User, as: "changedBy", attributes: userAttributes },
            ],
          },
        ],
        ...queryOptions,
      });
    },
    updateDeal(deal, values, options = {}) {
      return deal.update(values, options);
    },
    setInquirySalesStatus(inquiryId, salesStatus, options = {}) {
      return Inquiry.update(
        { salesStatus },
        { where: { id: inquiryId }, ...options },
      );
    },
    createStageHistory(values, options = {}) {
      return DealStageHistory.create(values, options);
    },
    listCustomers({ ownerId, archived }) {
      return Customer.findAll({
        where: {
          ...(ownerId ? { ownerId } : {}),
          archivedAt: archived ? { [Op.ne]: null } : null,
        },
        include: [ownerInclude()],
        order: [["createdAt", "DESC"]],
        limit: 200,
      });
    },
    listFollowUps({ ownerId, status }) {
      return FollowUp.findAll({
        where: {
          ...(ownerId ? { ownerId } : {}),
          ...(status ? { status } : {}),
        },
        include: [ownerInclude(), customerInclude()],
        order: [["dueAt", "ASC"]],
        limit: 200,
      });
    },
    listDeals({ ownerId, stage, archived }) {
      return Deal.findAll({
        where: {
          ...(ownerId ? { ownerId } : {}),
          ...(stage ? { stage } : {}),
          archivedAt: archived ? { [Op.ne]: null } : null,
        },
        include: [ownerInclude(), customerInclude()],
        order: [["createdAt", "DESC"]],
        limit: 200,
      });
    },
    claimDueFollowUpReminders({ dueBefore, dueAfter, claimedAt, limit = 50 }) {
      return database.transaction(async (transaction) => {
        const due = await FollowUp.findAll({
          where: {
            status: "pending",
            reminderSentAt: null,
            dueAt: {
              [Op.lte]: dueBefore,
              [Op.gte]: dueAfter,
            },
          },
          order: [["dueAt", "ASC"]],
          limit,
          transaction,
          lock: transaction.LOCK?.UPDATE,
          skipLocked: true,
        });
        if (!due.length) return [];
        await FollowUp.update(
          { reminderSentAt: claimedAt },
          {
            where: { id: { [Op.in]: due.map((item) => item.id) } },
            transaction,
          },
        );
        return due.map((item) => ({
          id: item.id,
          inquiryId: item.inquiryId,
          ownerId: item.ownerId,
          kind: item.kind,
          dueAt: item.dueAt,
        }));
      });
    },
  };
}
