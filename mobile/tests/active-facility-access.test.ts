import { describe, expect, it } from 'vitest';

import {
  findActiveFacilityAccess,
  formatFacilityTimeRemaining,
  getFacilityAccessEndTime,
} from '../src/utils/activeFacilityAccess';

describe('active facility access window', () => {
  const visit = {
    accessedAt: '2026-11-25T10:00:00.000Z',
    hoursUsed: 2,
  };
  const startedAt = Date.parse(visit.accessedAt);

  it('is active until the selected duration ends', () => {
    expect(findActiveFacilityAccess([visit], startedAt)).toMatchObject(visit);
    expect(
      findActiveFacilityAccess([visit], startedAt + 2 * 60 * 60 * 1000 - 1)
    ).toMatchObject(visit);
    expect(findActiveFacilityAccess([visit], startedAt + 2 * 60 * 60 * 1000)).toBeNull();
  });

  it('does not treat future or invalid visits as active', () => {
    expect(findActiveFacilityAccess([visit], startedAt - 1)).toBeNull();
    expect(
      findActiveFacilityAccess(
        [{ accessedAt: 'invalid', hoursUsed: 2 }],
        startedAt
      )
    ).toBeNull();
  });

  it('combines contiguous repeat scans into one active window', () => {
    const firstAccess = {
      _id: 'first',
      facility: { _id: 'fitness' },
      accessedAt: '2026-11-25T10:00:00.000Z',
      hoursUsed: 3,
      pointsCharged: 240,
      accessMethod: 'wallet_points' as const,
    };
    const extension = {
      _id: 'extension',
      facility: { _id: 'fitness' },
      accessedAt: '2026-11-25T11:00:00.000Z',
      accessStartsAt: '2026-11-25T13:00:00.000Z',
      accessEndsAt: '2026-11-25T16:00:00.000Z',
      hoursUsed: 3,
      pointsCharged: 240,
      accessMethod: 'wallet_points' as const,
    };
    const activeWindow = findActiveFacilityAccess(
      [extension, firstAccess],
      Date.parse('2026-11-25T12:00:00.000Z')
    );

    expect(activeWindow).toMatchObject({
      _id: 'first',
      activeWindow: {
        startsAt: Date.parse('2026-11-25T10:00:00.000Z'),
        endsAt: Date.parse('2026-11-25T16:00:00.000Z'),
        hoursUsed: 6,
        pointsCharged: 480,
        accessMethods: ['wallet_points'],
      },
    });
    expect(activeWindow && getFacilityAccessEndTime(activeWindow)).toBe(
      Date.parse('2026-11-25T16:00:00.000Z')
    );
    const activeDuringExtension = findActiveFacilityAccess(
      [extension, firstAccess],
      Date.parse('2026-11-25T14:00:00.000Z')
    );
    expect(activeDuringExtension?.activeWindow).toMatchObject({
      startsAt: Date.parse('2026-11-25T10:00:00.000Z'),
      endsAt: Date.parse('2026-11-25T16:00:00.000Z'),
      hoursUsed: 6,
    });
  });

  it('preserves previously overlapping hours as a sequential visit', () => {
    const firstAccess = {
      _id: 'first',
      facility: { _id: 'fitness' },
      accessedAt: '2026-11-25T10:00:00.000Z',
      hoursUsed: 3,
      pointsCharged: 240,
      accessMethod: 'wallet_points' as const,
    };
    const previousRescan = {
      _id: 'previous-rescan',
      facility: { _id: 'fitness' },
      accessedAt: '2026-11-25T11:00:00.000Z',
      hoursUsed: 3,
      pointsCharged: 240,
      accessMethod: 'wallet_points' as const,
    };
    const activeWindow = findActiveFacilityAccess(
      [firstAccess, previousRescan],
      Date.parse('2026-11-25T12:00:00.000Z')
    );

    expect(activeWindow?.activeWindow).toMatchObject({
      endsAt: Date.parse('2026-11-25T16:00:00.000Z'),
      hoursUsed: 6,
      pointsCharged: 480,
    });
  });

  it('does not combine another facility or a visit after a gap', () => {
    const active = {
      facility: { _id: 'fitness' },
      accessedAt: '2026-11-25T10:00:00.000Z',
      hoursUsed: 3,
    };
    const otherFacility = {
      facility: { _id: 'pool' },
      accessedAt: '2026-11-25T11:00:00.000Z',
      accessStartsAt: '2026-11-25T13:00:00.000Z',
      hoursUsed: 3,
    };
    const afterGap = {
      facility: { _id: 'fitness' },
      accessedAt: '2026-11-25T11:00:00.000Z',
      accessStartsAt: '2026-11-25T14:00:00.000Z',
      hoursUsed: 3,
    };

    expect(
      findActiveFacilityAccess(
        [active, otherFacility, afterGap],
        Date.parse('2026-11-25T12:00:00.000Z')
      )?.activeWindow.endsAt
    ).toBe(Date.parse('2026-11-25T13:00:00.000Z'));
  });

  it('formats the remaining duration from the access end time', () => {
    const endsAt = getFacilityAccessEndTime(visit);
    expect(formatFacilityTimeRemaining(endsAt, startedAt + 30 * 60 * 1000)).toBe(
      '1h 30m remaining'
    );
    expect(formatFacilityTimeRemaining(endsAt, endsAt)).toBe('0m remaining');
  });
});
