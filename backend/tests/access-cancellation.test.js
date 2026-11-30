import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { planAccessWindowCancellation } from "../src/utils/access-window.js";

describe("active facility access cancellation planning", () => {
  const now = new Date("2026-11-25T11:10:00.000Z");
  const accesses = [
    {
      _id: "previous",
      accessedAt: new Date("2026-11-25T09:00:00.000Z"),
      accessStartsAt: new Date("2026-11-25T09:00:00.000Z"),
      accessEndsAt: new Date("2026-11-25T10:00:00.000Z"),
      hoursUsed: 1
    },
    {
      _id: "active",
      accessedAt: new Date("2026-11-25T10:00:00.000Z"),
      accessStartsAt: new Date("2026-11-25T10:00:00.000Z"),
      accessEndsAt: new Date("2026-11-25T13:00:00.000Z"),
      hoursUsed: 3
    },
    {
      _id: "queued",
      accessedAt: new Date("2026-11-25T11:00:00.000Z"),
      accessStartsAt: new Date("2026-11-25T13:00:00.000Z"),
      accessEndsAt: new Date("2026-11-25T15:00:00.000Z"),
      hoursUsed: 2
    },
    {
      _id: "disconnected",
      accessedAt: new Date("2026-11-25T16:00:00.000Z"),
      accessStartsAt: new Date("2026-11-25T16:00:00.000Z"),
      accessEndsAt: new Date("2026-11-25T17:00:00.000Z"),
      hoursUsed: 1
    }
  ];

  it("plans refunds for active and queued contiguous hours only", () => {
    const plan = planAccessWindowCancellation(accesses, "previous", now);

    assert.deepEqual(
      plan
        ?.map(({ accessId, refundHours }) => [accessId, refundHours])
        .sort(([first], [second]) => first.localeCompare(second)),
      [
        ["active", 1],
        ["previous", 0],
        ["queued", 2]
      ]
    );
  });

  it("does not allow canceling a disconnected or inactive access", () => {
    assert.equal(
      planAccessWindowCancellation(accesses, "disconnected", now),
      null
    );
  });

  it("refunds all hours when cancellation happens exactly at the start", () => {
    const access = {
      _id: "just-started",
      accessedAt: new Date("2026-11-25T12:00:00.000Z"),
      accessStartsAt: new Date("2026-11-25T12:00:00.000Z"),
      accessEndsAt: new Date("2026-11-25T14:00:00.000Z"),
      hoursUsed: 2
    };

    const plan = planAccessWindowCancellation(
      [access],
      "just-started",
      new Date("2026-11-25T12:00:00.000Z")
    );

    assert.equal(plan?.[0].refundHours, 2);
  });
});
