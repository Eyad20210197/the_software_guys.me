import { DataTypes } from 'sequelize';

export async function up({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async transaction => {
    await queryInterface.addColumn('projects', 'services', {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
    }, { transaction });
    await queryInterface.addColumn('projects', 'technologies', {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
    }, { transaction });
  });
}

export async function down({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async transaction => {
    await queryInterface.removeColumn('projects', 'technologies', { transaction });
    await queryInterface.removeColumn('projects', 'services', { transaction });
  });
}
