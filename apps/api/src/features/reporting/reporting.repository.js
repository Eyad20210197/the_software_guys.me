import { Op, QueryTypes } from "sequelize";

export function createReportingRepository(database, { AnalyticsEvent }) {
  async function select(sql, replacements) {
    return database.query(sql, { replacements, type: QueryTypes.SELECT });
  }
  function ownerClause(ownerId, alias = "") {
    return ownerId ? ` AND ${alias}owner_id = :ownerId` : "";
  }
  return {
    createEvent(value) { return AnalyticsEvent.create(value); },
    pruneEvents(before) { return AnalyticsEvent.destroy({ where: { occurredAt: { [Op.lt]: before } } }); },
    async visitorSummary(from, to) {
      return select(`SELECT event_name AS "eventName", COUNT(*)::int AS count,
        COUNT(DISTINCT anonymous_id_hash)::int AS "uniqueVisitors"
        FROM analytics_events WHERE occurred_at >= :from AND occurred_at < :to
        GROUP BY event_name ORDER BY event_name`, { from, to });
    },
    async inquirySummary(from, to, ownerId) {
      const rows = await select(`SELECT COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE first_responded_at IS NOT NULL)::int AS responded,
        COALESCE(AVG(EXTRACT(EPOCH FROM (first_responded_at - submitted_at)) / 3600)
          FILTER (WHERE first_responded_at IS NOT NULL), 0)::float AS "averageResponseHours"
        FROM inquiries WHERE submitted_at >= :from AND submitted_at < :to${ownerClause(ownerId)}`,
      { from, to, ownerId });
      return rows[0];
    },
    sourceSummary(from, to, ownerId) {
      return select(`SELECT COALESCE(NULLIF(utm_source, ''), CASE WHEN entry_source = 'website' THEN 'direct' ELSE entry_source END) AS source,
        COUNT(*)::int AS count FROM inquiries
        WHERE submitted_at >= :from AND submitted_at < :to${ownerClause(ownerId)}
        GROUP BY source ORDER BY count DESC, source`, { from, to, ownerId });
    },
    followUpSummary(from, to, ownerId) {
      return select(`SELECT status, COUNT(*)::int AS count FROM follow_ups
        WHERE created_at >= :from AND created_at < :to${ownerClause(ownerId)}
        GROUP BY status ORDER BY status`, { from, to, ownerId });
    },
    dealSummary(from, to, ownerId) {
      return select(`SELECT stage, currency, COUNT(*)::int AS count,
        COALESCE(SUM(value_amount), 0)::float AS value FROM deals
        WHERE created_at >= :from AND created_at < :to${ownerClause(ownerId)}
        GROUP BY stage, currency ORDER BY stage, currency`, { from, to, ownerId });
    },
  };
}

