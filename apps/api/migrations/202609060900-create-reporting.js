import { DataTypes } from "sequelize";

export async function up({ context: queryInterface }) {
  await queryInterface.createTable("analytics_events", {
    id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    event_name: { type: DataTypes.STRING(40), allowNull: false },
    locale: { type: DataTypes.STRING(2), allowNull: false },
    path: { type: DataTypes.STRING(500), allowNull: false },
    referrer_host: { type: DataTypes.STRING(255), allowNull: true },
    utm_source: { type: DataTypes.STRING(200), allowNull: true },
    utm_medium: { type: DataTypes.STRING(200), allowNull: true },
    utm_campaign: { type: DataTypes.STRING(200), allowNull: true },
    anonymous_id_hash: { type: DataTypes.STRING(64), allowNull: false },
    occurred_at: { type: DataTypes.DATE, allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  });
  await queryInterface.addIndex("analytics_events", ["occurred_at", "event_name"], {
    name: "analytics_events_occurred_name",
  });
  await queryInterface.addIndex("analytics_events", ["anonymous_id_hash", "occurred_at"], {
    name: "analytics_events_visitor_occurred",
  });
  await queryInterface.addIndex("inquiries", ["submitted_at", "owner_id"], {
    name: "inquiries_reporting_submitted_owner",
  });
  await queryInterface.addIndex("deals", ["created_at", "owner_id", "stage"], {
    name: "deals_reporting_created_owner_stage",
  });
  await queryInterface.addIndex("follow_ups", ["created_at", "owner_id", "status"], {
    name: "follow_ups_reporting_created_owner_status",
  });
}

export async function down({ context: queryInterface }) {
  await queryInterface.removeIndex("follow_ups", "follow_ups_reporting_created_owner_status");
  await queryInterface.removeIndex("deals", "deals_reporting_created_owner_stage");
  await queryInterface.removeIndex("inquiries", "inquiries_reporting_submitted_owner");
  await queryInterface.dropTable("analytics_events");
}

