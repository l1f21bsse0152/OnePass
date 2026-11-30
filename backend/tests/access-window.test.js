import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { getActiveAccessWindowEnd } from "../src/utils/access-window.js";

describe("facility access extension windows", () => {
  const now = new Date("2026-11-25T12:00:00.000Z");

  it("appends contiguous hours after the current access window", () => {
    const end = getActiveAccessWindowEnd(
      [
        {
          accessedAt: new Date("2026-11-25T10:00:00.000Z"),
          hoursUsed: 3
        },
        {
          accessedAt: new Date("2026-11-25T11:00:00.000Z"),
          accessStartsAt: new Date("2026-11-25T13:00:00.000Z"),
          accessEndsAt: new Date("2026-11-25T16:00:00.000Z"),
          hoursUsed: 3
        }
      ],
      now
    );

    assert.equal(end?.toISOString(), "2026-11-25T16:00:00.000Z");
  });

  it("preserves overlapping hours recorded before sequential scheduling", () => {
    const end = getActiveAccessWindowEnd(
      [
        {
          accessedAt: new Date("2026-11-25T10:00:00.000Z"),
          hoursUsed: 3
        },
        {
          accessedAt: new Date("2026-11-25T11:00:00.000Z"),
          hoursUsed: 3
        }
      ],
      now
    );

    assert.equal(end?.toISOString(), "2026-11-25T16:00:00.000Z");
  });

  it("does not append a disconnected future access window", () => {
    const end = getActiveAccessWindowEnd(
      [
        {
          accessedAt: new Date("2026-11-25T10:00:00.000Z"),
          hoursUsed: 3
        },
        {
          accessedAt: new Date("2026-11-25T11:00:00.000Z"),
          accessStartsAt: new Date("2026-11-25T14:00:00.000Z"),
          accessEndsAt: new Date("2026-11-25T17:00:00.000Z"),
          hoursUsed: 3
        }
      ],
      now
    );

    assert.equal(end?.toISOString(), "2026-11-25T13:00:00.000Z");
  });

  it("does not treat a future reservation as an active access", () => {
    const end = getActiveAccessWindowEnd(
      [
        {
          accessedAt: new Date("2026-11-25T11:00:00.000Z"),
          accessStartsAt: new Date("2026-11-25T13:00:00.000Z"),
          accessEndsAt: new Date("2026-11-25T16:00:00.000Z"),
          hoursUsed: 3
        }
      ],
      now
    );

    assert.equal(end, null);
  });
});
