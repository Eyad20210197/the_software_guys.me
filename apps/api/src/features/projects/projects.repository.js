export function createProjectsRepository(database, models) {
  const { Project, ProjectTranslation, ProjectMedia } = models;
  const includes = [
    { model: ProjectTranslation, as: 'translations' },
    { model: ProjectMedia, as: 'media', where: { isArchived: false }, required: false },
  ];
  return {
    transaction: callback => database.transaction(callback),
    createProject(values, options = {}) { return Project.create(values, options); },
    createTranslation(values, options = {}) { return ProjectTranslation.create(values, options); },
    createMedia(values, options = {}) { return ProjectMedia.create(values, options); },
    findProjectById(id, options = {}) {
      const queryOptions = { include: includes, ...options };
      if (options.lock) queryOptions.lock = { level: options.lock, of: Project };
      return Project.findByPk(id, queryOptions);
    },
    findProjectBySlug(slug, options = {}) { return Project.findOne({ where: { slug }, include: includes, ...options }); },
    findPublishedProjectReference(slug) { return Project.findOne({ attributes: ['id', 'slug'], where: { slug, publicationStatus: 'published' } }); },
    listProjects() { return Project.findAll({ include: includes, order: [['createdAt', 'DESC']] }); },
    listPublishedProjects(locale) {
      return Project.findAll({
        where: { publicationStatus: 'published' },
        include: [
          { model: ProjectTranslation, as: 'translations', where: { locale }, required: true },
          { model: ProjectMedia, as: 'media', where: { isArchived: false }, required: false },
        ],
        order: [['isFeatured', 'DESC'], ['publishedAt', 'DESC']],
      });
    },
    findPublishedProject(slug, locale) {
      return Project.findOne({
        where: { slug, publicationStatus: 'published' },
        include: [
          { model: ProjectTranslation, as: 'translations', where: { locale }, required: true },
          { model: ProjectMedia, as: 'media', where: { isArchived: false }, required: false },
        ],
      });
    },
    updateProject(project, values, options = {}) { return project.update(values, options); },
    async upsertTranslation(projectId, locale, values, options = {}) {
      const existing = await ProjectTranslation.findOne({ where: { projectId, locale }, ...options });
      return existing ? existing.update(values, options) : ProjectTranslation.create({ ...values, projectId, locale }, options);
    },
    async nextMediaPosition(projectId, options = {}) {
      const maximum = await ProjectMedia.max('position', { where: { projectId }, ...options });
      return Number.isFinite(maximum) ? maximum + 1 : 0;
    },
    findMediaById(id, options = {}) { return ProjectMedia.findByPk(id, options); },
    updateMedia(media, values, options = {}) { return media.update(values, options); },
  };
}
