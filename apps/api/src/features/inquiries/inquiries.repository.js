import { Op } from "sequelize";

export function createInquiriesRepository(database, models) {
  const { WizardDefinition, InquiryDraft, Inquiry } = models;
  return {
    transaction: (callback) => database.transaction(callback),
    getActiveDefinition() {
      return WizardDefinition.findOne({
        where: { status: "active" },
        order: [["version", "DESC"]],
      });
    },
    createDraft(values, options = {}) {
      return InquiryDraft.create(values, options);
    },
    findDraft(id, options = {}) {
      return InquiryDraft.findByPk(id, options);
    },
    updateDraft(draft, values, options = {}) {
      return draft.update(values, options);
    },
    countRecentSubmissions(ipHash, since, options = {}) {
      return Inquiry.count({
        where: { submittedAt: { [Op.gte]: since }, "$draft.ip_hash$": ipHash },
        include: [
          { model: InquiryDraft, as: "draft", attributes: [], required: true },
        ],
        ...options,
      });
    },
    findRecentByEmail(email, since, options = {}) {
      if (!email) return null;
      return Inquiry.findOne({
        where: { email, submittedAt: { [Op.gte]: since } },
        order: [["submittedAt", "DESC"]],
        ...options,
      });
    },
    findRecentDuplicate({ phoneNormalized, email, since }, options = {}) {
      const matchers = [];
      if (phoneNormalized) matchers.push({ phoneNormalized });
      if (email) matchers.push({ email });
      if (!matchers.length) return null;
      return Inquiry.findOne({
        where: {
          submittedAt: { [Op.gte]: since },
          [Op.or]: matchers,
        },
        order: [["submittedAt", "DESC"]],
        ...options,
      });
    },
    createInquiry(values, options = {}) {
      return Inquiry.create(values, options);
    },
    listInquiries(limit = 100) {
      return Inquiry.findAll({
        where: { archivedAt: null },
        order: [["submittedAt", "DESC"]],
        limit,
      });
    },
  };
}
