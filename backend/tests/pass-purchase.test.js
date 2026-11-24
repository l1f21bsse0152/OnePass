import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import OnePassSubscription from "../src/models/onepass-subscription.model.js";
import PassPlan from "../src/models/pass-plan.model.js";
import { purchaseDemoPass } from "../src/services/pass.service.js";

const travelerId = "507f1f77bcf86cd799439011";
const planId = "507f1f77bcf86cd799439012";
const idempotencyKey = "demo-pass-purchase-001";
const originalNodeEnv = process.env.NODE_ENV;
const originals = {
  startSession: mongoose.startSession,
  subscriptionFindOne: OnePassSubscription.findOne,
  subscriptionCreate: OnePassSubscription.create,
  planFindOne: PassPlan.findOne
};

const session = {
  inTransaction: () => true,
  withTransaction: async (callback) => callback(),
  endSession: async () => {}
};

let existingSubscription;
let createdSubscription;
let selectedPlan;

const resetModels = () => {
  existingSubscription = null;
  createdSubscription = null;
  selectedPlan = {
    _id: planId,
    active: true,
    demoOnly: true,
    durationDays: 7,
    includedPoints: 3000,
    bonusPoints: 300
  };

  mongoose.startSession = async () => session;
  OnePassSubscription.findOne = (query) => ({
    session: async (activeSession) => {
      assert.equal(activeSession, session);
      assert.equal(query.traveler, travelerId);
      assert.equal(query.idempotencyKey, idempotencyKey);
      return existingSubscription;
    }
  });
  PassPlan.findOne = (query) => ({
    session: async (activeSession) => {
      assert.equal(activeSession, session);
      assert.deepEqual(query, {
        _id: planId,
        active: true,
        demoOnly: true
      });
      return selectedPlan;
    }
  });
  OnePassSubscription.create = async (documents, options) => {
    assert.equal(options.session, session);
    createdSubscription = documents[0];
    return [createdSubscription];
  };
};

describe("development OnePass pass purchase", () => {
  before(() => {
    process.env.NODE_ENV = "development";
    resetModels();
  });

  after(() => {
    mongoose.startSession = originals.startSession;
    OnePassSubscription.findOne = originals.subscriptionFindOne;
    OnePassSubscription.create = originals.subscriptionCreate;
    PassPlan.findOne = originals.planFindOne;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  });

  it("creates an active demo subscription with included and bonus points", async () => {
    resetModels();

    const result = await purchaseDemoPass({
      travelerId,
      planId,
      idempotencyKey
    });

    assert.equal(result.duplicate, false);
    assert.equal(createdSubscription.traveler, travelerId);
    assert.equal(createdSubscription.plan, planId);
    assert.equal(createdSubscription.status, "active");
    assert.equal(createdSubscription.pointsRemaining, 3300);
    assert.equal(createdSubscription.idempotencyKey, idempotencyKey);
    assert.equal(
      createdSubscription.expiresAt - createdSubscription.startsAt,
      7 * 24 * 60 * 60 * 1000
    );
  });

  it("returns the original subscription for an idempotent retry", async () => {
    resetModels();
    existingSubscription = { _id: "existing", plan: planId };

    const result = await purchaseDemoPass({
      travelerId,
      planId,
      idempotencyKey
    });

    assert.equal(result.subscription, existingSubscription);
    assert.equal(result.duplicate, true);
    assert.equal(createdSubscription, null);
  });

  it("rejects reusing a purchase key for a different plan", async () => {
    resetModels();
    existingSubscription = {
      _id: "existing",
      plan: "507f1f77bcf86cd799439013"
    };

    await assert.rejects(
      purchaseDemoPass({ travelerId, planId, idempotencyKey }),
      (error) => error.statusCode === 409
    );
  });

  it("rejects invalid IDs and missing idempotency keys before opening a session", async () => {
    resetModels();

    await assert.rejects(
      purchaseDemoPass({ travelerId: "invalid", planId, idempotencyKey }),
      (error) => error.statusCode === 400
    );
    await assert.rejects(
      purchaseDemoPass({ travelerId, planId, idempotencyKey: "" }),
      (error) => error.statusCode === 400
    );
  });

  it("does not allow zero-charge demo purchases outside development", async () => {
    resetModels();
    process.env.NODE_ENV = "production";

    await assert.rejects(
      purchaseDemoPass({ travelerId, planId, idempotencyKey }),
      (error) => error.statusCode === 404
    );
  });
});
