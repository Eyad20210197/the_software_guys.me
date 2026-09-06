import { DataTypes } from "sequelize";

export function initializeReportingModels(database) {
  const AnalyticsEvent = database.define("AnalyticsEvent", {
    id: { type: DataTypes.UUID, primaryKey: true },
    eventName: { type: DataTypes.STRING(40), allowNull: false, field: "event_name" },
    locale: { type: DataTypes.STRING(2), allowNull: false },
    path: { type: DataTypes.STRING(500), allowNull: false },
    referrerHost: { type: DataTypes.STRING(255), allowNull: true, field: "referrer_host" },
    utmSource: { type: DataTypes.STRING(200), allowNull: true, field: "utm_source" },
    utmMedium: { type: DataTypes.STRING(200), allowNull: true, field: "utm_medium" },
    utmCampaign: { type: DataTypes.STRING(200), allowNull: true, field: "utm_campaign" },
    anonymousIdHash: { type: DataTypes.STRING(64), allowNull: false, field: "anonymous_id_hash" },
    occurredAt: { type: DataTypes.DATE, allowNull: false, field: "occurred_at" },
  }, { tableName: "analytics_events", underscored: true });
  return { AnalyticsEvent };
}

