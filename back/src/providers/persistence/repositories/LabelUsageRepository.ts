import { LabelUsage } from "../../../core/models/label-suggestion/LabelSuggestions.js";
import LabelUsageRepository from "../../../core/ports/repositories/LabelUsageRepository.js";
import typeormConfig from "../typeormConfig.js";

/**
 * Une ligne cochée vit à la fois dans sa table et dans le journal :
 * le journal ne compte que les lignes dont la source a disparu.
 */
const LABEL_USAGES_QUERY = `
  SELECT label, COUNT(*)::int AS count, MAX(used_at) AS "lastUsedAt"
  FROM (
    SELECT o.label, COALESCE(o.checked_at, m.date) AS used_at
    FROM outflows o
    JOIN months m ON m.account_id = o.account_id
    UNION ALL
    SELECT e.label, e.created_at FROM weekly_expenses e
    UNION ALL
    SELECT t.label, t.occurred_at FROM tracked_spendings t
    WHERE NOT EXISTS (
      SELECT 1 FROM outflows o WHERE t.kind = 'outflow' AND o.id = t.source_id
    )
    AND NOT EXISTS (
      SELECT 1 FROM weekly_expenses e WHERE t.kind = 'expense' AND e.id = t.source_id
    )
    UNION ALL
    SELECT label, NULL FROM monthly_outflow_templates
    UNION ALL
    SELECT label, NULL FROM yearly_outflows WHERE type = 'outflow'
  ) AS usages
  GROUP BY label
`;

export default class TypeormLabelUsageRepository implements LabelUsageRepository {
  async findAll(): Promise<LabelUsage[]> {
    const rows: { label: string; count: number; lastUsedAt: Date | null }[] =
      await typeormConfig.query(LABEL_USAGES_QUERY);
    return rows.map((row) => ({
      label: row.label,
      count: row.count,
      lastUsedAt: row.lastUsedAt === null ? null : new Date(row.lastUsedAt),
    }));
  }
}
