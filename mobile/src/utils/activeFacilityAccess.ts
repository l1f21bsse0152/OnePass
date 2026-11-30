const millisecondsPerHour = 60 * 60 * 1000;

export interface TimedFacilityAccess {
  accessedAt: string;
  accessStartsAt?: string | null;
  accessEndsAt?: string | null;
  hoursUsed: number;
  pointsCharged?: number;
  accessMethod?: FacilityAccessMethod;
  facility?: { _id?: string };
  activeWindow?: ActiveFacilityWindow;
}

export type FacilityAccessMethod =
  | 'wallet_points'
  | 'onepass_pass'
  | 'facility_package';

export interface ActiveFacilityWindow {
  startsAt: number;
  endsAt: number;
  hoursUsed: number;
  pointsCharged: number;
  accessMethods: FacilityAccessMethod[];
}

export type ActiveFacilityAccess<T extends TimedFacilityAccess> = T & {
  accessStartsAt: string;
  accessEndsAt: string;
  activeWindow: ActiveFacilityWindow;
};

interface AccessInterval<T extends TimedFacilityAccess> {
  visit: T;
  startsAt: number;
  endsAt: number;
}

const getFacilityKey = (visit: TimedFacilityAccess) =>
  visit.facility?._id ?? '__single-facility';

export function getFacilityAccessStartTime(
  access: TimedFacilityAccess
): number {
  if (access.activeWindow) return access.activeWindow.startsAt;
  return Date.parse(access.accessStartsAt ?? access.accessedAt);
}

export function getFacilityAccessEndTime(
  access: TimedFacilityAccess
): number {
  if (access.activeWindow) return access.activeWindow.endsAt;
  if (access.accessEndsAt) return Date.parse(access.accessEndsAt);
  return getFacilityAccessStartTime(access) + access.hoursUsed * millisecondsPerHour;
}

export function findActiveFacilityAccess<T extends TimedFacilityAccess>(
  visits: readonly T[],
  now = Date.now()
): ActiveFacilityAccess<T> | null {
  const groupedVisits = new Map<string, T[]>();
  for (const visit of visits) {
    const key = getFacilityKey(visit);
    const facilityVisits = groupedVisits.get(key);
    if (facilityVisits) facilityVisits.push(visit);
    else groupedVisits.set(key, [visit]);
  }

  const intervals: AccessInterval<T>[] = [];
  for (const facilityVisits of groupedVisits.values()) {
    let legacyWindowEnd: number | null = null;
    const sortedVisits = [...facilityVisits].sort(
      (first, second) =>
        Date.parse(first.accessedAt) - Date.parse(second.accessedAt)
    );

    for (const visit of sortedVisits) {
      const accessedAt = Date.parse(visit.accessedAt);
      if (!Number.isSafeInteger(visit.hoursUsed) || visit.hoursUsed < 1) {
        continue;
      }

      const hasScheduledWindow =
        visit.accessStartsAt != null || visit.accessEndsAt != null;
      let startsAt = Date.parse(visit.accessStartsAt ?? visit.accessedAt);
      if (
        !hasScheduledWindow &&
        Number.isFinite(accessedAt) &&
        legacyWindowEnd !== null &&
        accessedAt <= legacyWindowEnd
      ) {
        startsAt = legacyWindowEnd;
      }
      const endsAt = visit.accessEndsAt
        ? Date.parse(visit.accessEndsAt)
        : startsAt + visit.hoursUsed * millisecondsPerHour;

      if (
        !Number.isFinite(startsAt) ||
        !Number.isFinite(endsAt) ||
        endsAt <= startsAt
      ) {
        continue;
      }

      if (!hasScheduledWindow) legacyWindowEnd = endsAt;
      intervals.push({ visit, startsAt, endsAt });
    }
  }
  const activeIntervals = intervals.filter(
    ({ startsAt, endsAt }) => startsAt <= now && now < endsAt
  );
  if (!activeIntervals.length) return null;

  const mostRecentlyAccessed = activeIntervals.reduce((latest, interval) =>
    Date.parse(interval.visit.accessedAt) >
    Date.parse(latest.visit.accessedAt)
      ? interval
      : latest
  );
  const facilityKey = getFacilityKey(mostRecentlyAccessed.visit);
  const facilityIntervals = intervals
    .filter(({ visit }) => getFacilityKey(visit) === facilityKey)
    .sort((first, second) => first.startsAt - second.startsAt);
  const connectedIntervals = new Set(
    activeIntervals
      .filter(({ visit }) => getFacilityKey(visit) === facilityKey)
      .map(({ visit }) => visit)
  );
  let startsAt = Math.min(
    ...facilityIntervals
      .filter((interval) => connectedIntervals.has(interval.visit))
      .map((interval) => interval.startsAt)
  );
  let endsAt = Math.max(
    ...facilityIntervals
      .filter((interval) => connectedIntervals.has(interval.visit))
      .map((interval) => interval.endsAt)
  );
  let extended = true;

  while (extended) {
    extended = false;
    for (const interval of facilityIntervals) {
      if (
        !connectedIntervals.has(interval.visit) &&
        interval.startsAt <= endsAt &&
        interval.endsAt >= startsAt
      ) {
        connectedIntervals.add(interval.visit);
        if (interval.startsAt < startsAt) {
          startsAt = interval.startsAt;
          extended = true;
        }
        if (interval.endsAt > endsAt) {
          endsAt = interval.endsAt;
          extended = true;
        }
      }
    }
  }

  const connected = facilityIntervals.filter(({ visit }) =>
    connectedIntervals.has(visit)
  );
  const firstAccess = connected.reduce((first, interval) =>
    Date.parse(interval.visit.accessedAt) <
    Date.parse(first.visit.accessedAt)
      ? interval
      : first
  );
  const accessMethods = [
    ...new Set(
      connected
        .map(({ visit }) => visit.accessMethod)
        .filter(
          (method): method is FacilityAccessMethod => Boolean(method)
        )
    ),
  ];

  return {
    ...firstAccess.visit,
    accessStartsAt: new Date(startsAt).toISOString(),
    accessEndsAt: new Date(endsAt).toISOString(),
    activeWindow: {
      startsAt,
      endsAt,
      hoursUsed: Math.round((endsAt - startsAt) / millisecondsPerHour),
      pointsCharged: connected.reduce(
        (total, { visit }) => total + (visit.pointsCharged ?? 0),
        0
      ),
      accessMethods,
    },
  };
}

export function formatFacilityTimeRemaining(endsAt: number, now: number): string {
  const totalMinutes = Math.ceil(Math.max(0, endsAt - now) / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return hours > 0
    ? `${hours}h ${minutes}m remaining`
    : `${minutes}m remaining`;
}
