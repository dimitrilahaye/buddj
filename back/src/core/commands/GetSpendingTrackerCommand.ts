export type SpendingTrackerGranularity = "day" | "week" | "month";

/** Au-delà, une seule requête ferait générer trop de tranches au serveur */
export const MAX_TRACKER_BUCKETS = 400;

export default interface GetSpendingTrackerCommand {
  granularity: SpendingTrackerGranularity;
  /** Jour calendaire de début (inclus), au format YYYY-MM-DD, heure de Paris */
  from: string;
  /** Jour calendaire de fin (inclus), au format YYYY-MM-DD, heure de Paris */
  to: string;
}
