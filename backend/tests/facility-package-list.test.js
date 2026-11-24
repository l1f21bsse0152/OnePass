import { after, describe, it } from "node:test";
import assert from "node:assert/strict";

import FacilityPackageSubscription from "../src/models/facility-package-subscription.model.js";
import { getTravelerFacilityPackages } from "../src/services/facility-package.service.js";

const travelerId = "507f1f77bcf86cd799439011";
const originalFind = FacilityPackageSubscription.find;

describe("traveler facility package history", () => {
  after(() => {
    FacilityPackageSubscription.find = originalFind;
  });

  it("returns only the traveler's packages with facility details newest first", async () => {
    const expected = [{ _id: "subscription-1" }];
    const query = {
      populate: (path, fields) => {
        assert.equal(path, "facility");
        assert.equal(fields, "name category city");
        return query;
      },
      sort: (sortOrder) => {
        assert.deepEqual(sortOrder, { createdAt: -1 });
        return query;
      },
      lean: async () => expected
    };
    FacilityPackageSubscription.find = (filter) => {
      assert.deepEqual(filter, { traveler: travelerId });
      return query;
    };

    assert.equal(
      await getTravelerFacilityPackages(travelerId),
      expected
    );
  });

  it("rejects invalid traveler IDs without querying packages", async () => {
    FacilityPackageSubscription.find = () => {
      assert.fail("Should not query with an invalid traveler ID.");
    };

    await assert.rejects(
      getTravelerFacilityPackages("invalid"),
      (error) => error.statusCode === 400
    );
  });
});
