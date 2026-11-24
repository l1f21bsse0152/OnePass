import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import OnePassSubscription from "../src/models/onepass-subscription.model.js";
import { cancelDemoPass } from "../src/services/pass.service.js";

const travelerId = "507f1f77bcf86cd799439011";
const subscriptionId = "507f1f77bcf86cd799439012";
const originalNodeEnv = process.env.NODE_ENV;
const originalFindOneAndUpdate = OnePassSubscription.findOneAndUpdate;
const originalFindOne = OnePassSubscription.findOne;

let updateResult;
let existingSubscription;

describe("development OnePass pass cancellation", () => {
  before(() => {
    process.env.NODE_ENV = "development";
  });

  after(() => {
    OnePassSubscription.findOneAndUpdate = originalFindOneAndUpdate;
    OnePassSubscription.findOne = originalFindOne;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  });

  it("revokes the traveler's active pass immediately", async () => {
    const revoked = { _id: subscriptionId, status: "revoked" };
    OnePassSubscription.findOneAndUpdate = async (filter, update, options) => {
      assert.deepEqual(filter, {
        _id: subscriptionId,
        traveler: travelerId,
        status: "active"
      });
      assert.deepEqual(update, { $set: { status: "revoked" } });
      assert.deepEqual(options, { new: true });
      return revoked;
    };

    const result = await cancelDemoPass({ travelerId, subscriptionId });

    assert.equal(result.subscription, revoked);
    assert.equal(result.duplicate, false);
  });

  it("treats a repeated cancellation as an idempotent success", async () => {
    updateResult = null;
    existingSubscription = { _id: subscriptionId, status: "revoked" };
    OnePassSubscription.findOneAndUpdate = async () => updateResult;
    OnePassSubscription.findOne = async (filter) => {
      assert.deepEqual(filter, { _id: subscriptionId, traveler: travelerId });
      return existingSubscription;
    };

    const result = await cancelDemoPass({ travelerId, subscriptionId });

    assert.equal(result.subscription, existingSubscription);
    assert.equal(result.duplicate, true);
  });

  it("does not cancel another traveler's pass", async () => {
    updateResult = null;
    existingSubscription = null;
    OnePassSubscription.findOneAndUpdate = async () => updateResult;
    OnePassSubscription.findOne = async () => existingSubscription;

    await assert.rejects(
      cancelDemoPass({ travelerId, subscriptionId }),
      (error) => error.statusCode === 404
    );
  });

  it("does not allow cancellation outside development", async () => {
    process.env.NODE_ENV = "production";

    await assert.rejects(
      cancelDemoPass({ travelerId, subscriptionId }),
      (error) => error.statusCode === 404
    );

    process.env.NODE_ENV = "development";
  });
});
