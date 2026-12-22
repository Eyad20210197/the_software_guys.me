export function createBrandsRepository(database, { Brand }) {
  return {
    transaction: (callback) => database.transaction(callback),
    listPublished() {
      return Brand.findAll({
        where: { isPublished: true },
        order: [
          ["sortOrder", "ASC"],
          ["createdAt", "ASC"],
        ],
      });
    },
    listAll() {
      return Brand.findAll({
        order: [
          ["sortOrder", "ASC"],
          ["createdAt", "ASC"],
        ],
      });
    },
    findById(id, options = {}) {
      return Brand.findByPk(id, options);
    },
    async nextSortOrder(options = {}) {
      const maximum = await Brand.max("sortOrder", options);
      return Number.isFinite(maximum) ? maximum + 1 : 0;
    },
    createBrand(values, options = {}) {
      return Brand.create(values, options);
    },
    updateBrand(brand, values, options = {}) {
      return brand.update(values, options);
    },
    deleteBrand(brand, options = {}) {
      return brand.destroy(options);
    },
  };
}
