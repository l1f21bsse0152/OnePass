import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import FacilityPackageSubscription from "../src/models/facility-package-subscription.model.js";
import { cancelFacilityPackage } from "../src/services/facility-package.service.js";

const travelerId = "507f1f77bcf86cd799439011";
const subscriptionId = "507f1f77bcf86cd799439012";
const originalNodeEnv = process.env.NODE_ENV;
const originalFindOneAndUpdate =
  FacilityPackageSubscription.findOneAndUpdate;
const originalFindOne = FacilityPackageSubscription.findOne;

describe("development facility package cancellation", () => {
  before(() => {
    process.env.NODE_ENV = "development";
  });

  after(() => {
    FacilityPackageSubscription.findOneAndUpdate =
      originalFindOneAndUpdate;
    FacilityPackageSubscription.findOne = originalFindOne;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  });

  it("revokes an active package without refunding points", async () => {
    const revoked = { _id: subscriptionId, status: "revoked" };
    FacilityPackageSubscription.findOneAndUpdate = async (
      filter,
      update,
      options
    ) => {
      assert.equal(filter._id, subscriptionId);
      assert.equal(filter.traveler, travelerId);
      assert.equal(filter.status, "active");
      assert.deepEqual(filter.hoursRemaining, { $gt: 0 });
      assert.ok(filter.expiresAt.$gt instanceof Date);
      assert.deepEqual(update, { $set: { status: "revoked" } });
      assert.deepEqual(options, { new: true });
      return revoked;
    };

    const result = await cancelFacilityPackage({
      travelerId,
      subscriptionId
    });

    assert.equal(result.subscription, revoked);
    assert.equal(result.duplicate, false);
  });

  it("treats a repeated cancellation as an idempotent success", async () => {
    const revoked = { _id: subscriptionId, status: "revoked" };
    FacilityPackageSubscription.findOneAndUpdate = async () => null;
    FacilityPackageSubscription.findOne = async (filter) => {
      assert.deepEqual(filter, { _id: subscriptionId, traveler: travelerId });
      return revoked;
    };

    const result = await cancelFacilityPackage({
      travelerId,
      subscriptionId
    });

    assert.equal(result.subscription, revoked);
    assert.equal(result.duplicate, true);
  });

  it("does not cancel another traveler's package", async () => {
    FacilityPackageSubscription.findOneAndUpdate = async () => null;
    FacilityPackageSubscription.findOne = async () => null;

    await assert.rejects(
      cancelFacilityPackage({ travelerId, subscriptionId }),
      (error) => error.statusCode === 404
    );
  });

  it("does not allow cancellation outside development", async () => {
    process.env.NODE_ENV = "production";

    await assert.rejects(
      cancelFacilityPackage({ travelerId, subscriptionId }),
      (error) => error.statusCode === 404
    );

    process.env.NODE_ENV = "development";
  });
});
