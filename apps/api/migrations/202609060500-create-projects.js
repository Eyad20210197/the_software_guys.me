import { DataTypes } from 'sequelize';

export async function up({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async transaction => {
    await queryInterface.createTable('projects', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      slug: { type: DataTypes.STRING(120), allowNull: false, unique: true },
      development_status: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'planning' },
      publication_status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'draft' },
      is_featured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      published_at: { type: DataTypes.DATE, allowNull: true },
      created_by_user_id: { type: DataTypes.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      updated_by_user_id: { type: DataTypes.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    }, { transaction });
    await queryInterface.addConstraint('projects', { fields: ['development_status'], type: 'check', name: 'projects_development_status_check', where: { development_status: ['planning', 'in-development', 'completed', 'on-hold'] }, transaction });
    await queryInterface.addConstraint('projects', { fields: ['publication_status'], type: 'check', name: 'projects_publication_status_check', where: { publication_status: ['draft', 'published', 'archived'] }, transaction });
    await queryInterface.addIndex('projects', ['publication_status', 'published_at'], { name: 'projects_publication_published_at', transaction });

    await queryInterface.createTable('project_translations', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      project_id: { type: DataTypes.UUID, allowNull: false, references: { model: 'projects', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      locale: { type: DataTypes.STRING(2), allowNull: false },
      title: { type: DataTypes.STRING(160), allowNull: false, defaultValue: '' },
      summary: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
      challenge: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
      solution: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
      outcome: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
      seo_title: { type: DataTypes.STRING(70), allowNull: false, defaultValue: '' },
      seo_description: { type: DataTypes.STRING(170), allowNull: false, defaultValue: '' },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    }, { transaction });
    await queryInterface.addConstraint('project_translations', { fields: ['locale'], type: 'check', name: 'project_translations_locale_check', where: { locale: ['ar', 'en'] }, transaction });
    await queryInterface.addConstraint('project_translations', { fields: ['project_id', 'locale'], type: 'unique', name: 'project_translations_project_locale_unique', transaction });

    await queryInterface.createTable('project_media', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      project_id: { type: DataTypes.UUID, allowNull: false, references: { model: 'projects', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      storage_key: { type: DataTypes.STRING(200), allowNull: false, unique: true },
      mime_type: { type: DataTypes.STRING(80), allowNull: false },
      byte_size: { type: DataTypes.INTEGER, allowNull: false },
      alt_ar: { type: DataTypes.STRING(240), allowNull: false, defaultValue: '' },
      alt_en: { type: DataTypes.STRING(240), allowNull: false, defaultValue: '' },
      caption_ar: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '' },
      caption_en: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '' },
      attribution: { type: DataTypes.STRING(300), allowNull: false, defaultValue: '' },
      position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      is_archived: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    }, { transaction });
    await queryInterface.addIndex('project_media', ['project_id', 'is_archived', 'position'], { name: 'project_media_project_position', transaction });
  });
}

export async function down({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async transaction => {
    await queryInterface.dropTable('project_media', { transaction });
    await queryInterface.dropTable('project_translations', { transaction });
    await queryInterface.dropTable('projects', { transaction });
  });
}
