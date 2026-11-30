const millisecondsPerHour = 60 * 60 * 1000;

export const accessWindowStartExpression = () => ({
  $ifNull: ["$accessStartsAt", "$accessedAt"]
});

export const accessWindowEndExpression = () => ({
  $ifNull: [
    "$accessEndsAt",
    {
      $add: [
        accessWindowStartExpression(),
        { $multiply: ["$hoursUsed", millisecondsPerHour] }
      ]
    }
  ]
});

export const activeAccessWindowExpression = (now) => ({
  $and: [
    { $lte: [accessWindowStartExpression(), now] },
    { $gt: [accessWindowEndExpression(), now] }
  ]
});

const toTimestamp = (value) =>
  value instanceof Date ? value.getTime() : Date.parse(value);

export const planAccessWindowCancellation = (
  accesses,
  targetAccessId,
  now = new Date()
) => {
  const nowTimestamp = toTimestamp(now);
  const windows = calculateAccessWindows(accesses);
  const connected = new Set(
    windows.filter(({ start, end }) => start <= nowTimestamp && nowTimestamp < end)
  );

  if (connected.size === 0) return null;

  let start = Math.min(...[...connected].map((window) => window.start));
  let end = Math.max(...[...connected].map((window) => window.end));
  let extended = true;

  while (extended) {
    extended = false;
    for (const window of windows) {
      if (
        !connected.has(window) &&
        window.start <= end &&
        window.end >= start
      ) {
        connected.add(window);
        if (window.start < start) {
          start = window.start;
          extended = true;
        }
        if (window.end > end) {
          end = window.end;
          extended = true;
        }
      }
    }
  }

  const targetId = String(targetAccessId);
  if (
    ![...connected].some(
      (window) => String(window.accessId) === targetId
    )
  ) {
    return null;
  }

  const accessById = new Map(
    accesses.map((access) => [String(access._id), access])
  );

  return [...connected].map((window) => {
    const access = accessById.get(String(window.accessId));
    const elapsedHours = nowTimestamp <= window.start
      ? 0
      : Math.min(
          access.hoursUsed,
          Math.ceil((nowTimestamp - window.start) / millisecondsPerHour)
        );

    return {
      ...window,
      refundHours: Math.max(0, access.hoursUsed - elapsedHours)
    };
  });
};

export const calculateAccessWindows = (accesses) => {
  let legacyWindowEnd = null;
  return [...accesses]
    .sort(
      (first, second) =>
        toTimestamp(first.accessedAt) - toTimestamp(second.accessedAt)
    )
    .map((access) => {
      const accessedAt = toTimestamp(access.accessedAt);
      const hasScheduledWindow =
        access.accessStartsAt != null || access.accessEndsAt != null;
      let start = toTimestamp(access.accessStartsAt ?? access.accessedAt);

      if (
        !hasScheduledWindow &&
        Number.isFinite(accessedAt) &&
        legacyWindowEnd !== null &&
        accessedAt <= legacyWindowEnd
      ) {
        start = legacyWindowEnd;
      }

      const end = access.accessEndsAt
        ? toTimestamp(access.accessEndsAt)
        : start + access.hoursUsed * millisecondsPerHour;

      if (!hasScheduledWindow && Number.isFinite(end)) {
        legacyWindowEnd = end;
      }

      return {
        accessId: access._id,
        start,
        end,
        legacy: !hasScheduledWindow
      };
    })
    .filter(
      ({ start, end }) =>
        Number.isFinite(start) && Number.isFinite(end) && end > start
    );
};

export const getActiveAccessWindowEnd = (accesses, now = new Date()) => {
  const nowTimestamp = toTimestamp(now);
  const windows = calculateAccessWindows(accesses);
  const activeWindows = windows.filter(
    ({ start, end }) => start <= nowTimestamp && nowTimestamp < end
  );

  if (!activeWindows.length) return null;

  let end = Math.max(...activeWindows.map((window) => window.end));
  let extended = true;

  while (extended) {
    extended = false;
    for (const window of windows) {
      if (window.start <= end && window.end > end) {
        end = window.end;
        extended = true;
      }
    }
  }

  return new Date(end);
};
