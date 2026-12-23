import { Op } from "sequelize";

const userAttributes = ["id", "displayName", "email", "role"];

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
  const customerInclude = () => ({ model: Customer, as: "customer" });
  return {
    transaction: (callback) => database.transaction(callback),
    listAssignees() {
      return User.findAll({
        attributes: userAttributes,
        where: {
          role: { [Op.in]: ["sales-manager", "sales-employee"] },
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
          role: { [Op.in]: ["sales-manager", "sales-employee"] },
          isActive: true,
        },
        ...options,
      });
    },
    listInquiries({ ownerId, status, search, archived, page, pageSize }) {
      const where = {
        ...(ownerId ? { ownerId } : {}),
        ...(status ? { salesStatus: status } : {}),
        archivedAt: archived ? { [Op.ne]: null } : null,
        ...(search
          ? {
              [Op.or]: [
                { contactName: { [Op.iLike]: `%${search}%` } },
                { email: { [Op.iLike]: `%${search}%` } },
                { company: { [Op.iLike]: `%${search}%` } },
                { summary: { [Op.iLike]: `%${search}%` } },
              ],
            }
          : {}),
      };
      return Inquiry.findAndCountAll({
        where,
        include: [ownerInclude(), customerInclude()],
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
    updateInquiry(inquiry, values, options = {}) {
      return inquiry.update(values, options);
    },
    findActiveCustomerByEmail(email, options = {}) {
      return Customer.findOne({
        where: { email, archivedAt: null },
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
