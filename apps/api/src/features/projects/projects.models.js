import { DataTypes } from 'sequelize';

export function initializeProjectModels(database, { User }) {
  const Project = database.define('Project', {
    id: { type: DataTypes.UUID, primaryKey: true },
    slug: { type: DataTypes.STRING(120), allowNull: false },
    developmentStatus: { type: DataTypes.STRING(32), allowNull: false, field: 'development_status' },
    publicationStatus: { type: DataTypes.STRING(20), allowNull: false, field: 'publication_status' },
    isFeatured: { type: DataTypes.BOOLEAN, allowNull: false, field: 'is_featured' },
    services: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    technologies: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    clientName: { type: DataTypes.STRING(160), allowNull: false, defaultValue: '', field: 'client_name' },
    clientIndustry: { type: DataTypes.STRING(120), allowNull: false, defaultValue: '', field: 'client_industry' },
    liveUrl: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '', field: 'live_url' },
    presentationUrl: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '', field: 'presentation_url' },
    heroVideoStorageKey: { type: DataTypes.STRING(260), allowNull: false, defaultValue: '', field: 'hero_video_storage_key' },
    heroVideoMimeType: { type: DataTypes.STRING(80), allowNull: false, defaultValue: '', field: 'hero_video_mime_type' },
    heroVideoByteSize: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'hero_video_byte_size' },
    publishedAt: { type: DataTypes.DATE, allowNull: true, field: 'published_at' },
    createdByUserId: { type: DataTypes.UUID, allowNull: true, field: 'created_by_user_id' },
    updatedByUserId: { type: DataTypes.UUID, allowNull: true, field: 'updated_by_user_id' },
  }, { tableName: 'projects', underscored: true });
  const ProjectTranslation = database.define('ProjectTranslation', {
    id: { type: DataTypes.UUID, primaryKey: true },
    projectId: { type: DataTypes.UUID, allowNull: false, field: 'project_id' },
    locale: { type: DataTypes.STRING(2), allowNull: false },
    title: { type: DataTypes.STRING(160), allowNull: false },
    summary: { type: DataTypes.TEXT, allowNull: false },
    challenge: { type: DataTypes.TEXT, allowNull: false },
    solution: { type: DataTypes.TEXT, allowNull: false },
    outcome: { type: DataTypes.TEXT, allowNull: false },
    seoTitle: { type: DataTypes.STRING(70), allowNull: false, field: 'seo_title' },
    seoDescription: { type: DataTypes.STRING(170), allowNull: false, field: 'seo_description' },
  }, { tableName: 'project_translations', underscored: true });
  const ProjectMedia = database.define('ProjectMedia', {
    id: { type: DataTypes.UUID, primaryKey: true },
    projectId: { type: DataTypes.UUID, allowNull: false, field: 'project_id' },
    storageKey: { type: DataTypes.STRING(200), allowNull: false, field: 'storage_key' },
    mimeType: { type: DataTypes.STRING(80), allowNull: false, field: 'mime_type' },
    byteSize: { type: DataTypes.INTEGER, allowNull: false, field: 'byte_size' },
    altAr: { type: DataTypes.STRING(240), allowNull: false, field: 'alt_ar' },
    altEn: { type: DataTypes.STRING(240), allowNull: false, field: 'alt_en' },
    captionAr: { type: DataTypes.STRING(500), allowNull: false, field: 'caption_ar' },
    captionEn: { type: DataTypes.STRING(500), allowNull: false, field: 'caption_en' },
    attribution: { type: DataTypes.STRING(300), allowNull: false },
    position: { type: DataTypes.INTEGER, allowNull: false },
    isArchived: { type: DataTypes.BOOLEAN, allowNull: false, field: 'is_archived' },
  }, { tableName: 'project_media', underscored: true });
  Project.hasMany(ProjectTranslation, { foreignKey: 'projectId', as: 'translations' });
  ProjectTranslation.belongsTo(Project, { foreignKey: 'projectId', as: 'project' });
  Project.hasMany(ProjectMedia, { foreignKey: 'projectId', as: 'media' });
  ProjectMedia.belongsTo(Project, { foreignKey: 'projectId', as: 'project' });
  Project.belongsTo(User, { foreignKey: 'createdByUserId', as: 'createdBy' });
  return { Project, ProjectTranslation, ProjectMedia };
}
