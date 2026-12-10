import TrackedSpendingRepository from "../../ports/repositories/TrackedSpendingRepository.js";
import GetSpendingTrackerCommand, {
  MAX_TRACKER_BUCKETS,
} from "../../commands/GetSpendingTrackerCommand.js";
import SpendingTracker from "../../models/spending-tracker/SpendingTracker.js";
import ParisCalendar from "../../models/spending-tracker/ParisCalendar.js";
import {
  SpendingTrackerRangeError,
  SpendingTrackerRangeTooLongError,
} from "../../errors/SpendingTrackerErrors.js";

export default class GetSpendingTracker {
  constructor(
    public readonly trackedSpendingRepository: TrackedSpendingRepository
  ) {}

  async execute(command: GetSpendingTrackerCommand): Promise<SpendingTracker> {
    if (command.from > command.to) {
      throw new SpendingTrackerRangeError();
    }
    if (
      ParisCalendar.countBuckets(command.from, command.to, command.granularity) >
      MAX_TRACKER_BUCKETS
    ) {
      throw new SpendingTrackerRangeTooLongError();
    }

    const entries = await this.trackedSpendingRepository.findBetween(
      ParisCalendar.parisMidnight(command.from),
      ParisCalendar.parisMidnight(ParisCalendar.addDays(command.to, 1))
    );

    return new SpendingTracker({
      granularity: command.granularity,
      from: command.from,
      to: command.to,
      entries,
    });
  }
}
