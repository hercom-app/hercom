import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
  "expire stale pending services",
  { minutes: 15 },
  internal.services.expireStalePending,
);

crons.interval(
  "advance payment deadline",
  { minutes: 1 },
  internal.services.sweepUnpaidAdvances,
);

crons.interval(
  "pickup reminders",
  { minutes: 1 },
  internal.services.sweepPickupReminders,
);

crons.interval(
  "expire unanswered trip calls",
  { minutes: 1 },
  internal.tripCalls.sweepStaleCalls,
);

crons.daily(
  "purge expired route archives",
  { hourUTC: 9, minuteUTC: 0 },
  internal.serviceRouteArchives.purgeExpired,
);

export default crons;
