import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";

import FacilityPackageSubscription from "../src/models/facility-package-subscription.model.js";

const originalNodeEnv = process.env.NODE_ENV;
const originalJwtSecret = process.env.JWT_SECRET;
const originalFind = FacilityPackageSubscription.find;
const jwtSecret = "facility-package-list-test-secret";
const travelerId = "507f1f77bcf86cd799439011";
let server;
let baseUrl;
let app;

process.env.NODE_ENV = "development";
process.env.JWT_SECRET = jwtSecret;
({ default: app } = await import("../src/app.js"));

const makeToken = (role) =>
  jwt.sign({ role }, jwtSecret, {
    subject: travelerId,
    expiresIn: "1h"
  });

describe("facility package history API", () => {
  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }

    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
    if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalJwtSecret;
    FacilityPackageSubscription.find = originalFind;
  });

  it("requires authentication to read package history", async () => {
    const response = await fetch(`${baseUrl}/api/facilities/my-packages`);

    assert.equal(response.status, 401);
  });

  it("allows traveler accounts to access package history", async () => {
    const packages = [];
    const query = {
      populate() {
        return this;
      },
      sort() {
        return this;
      },
      lean: async () => packages
    };
    FacilityPackageSubscription.find = (filter) => {
      assert.deepEqual(filter, { traveler: travelerId });
      return query;
    };

    const response = await fetch(`${baseUrl}/api/facilities/my-packages`, {
      headers: { Authorization: `Bearer ${makeToken("traveler")}` }
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body.data.packages, packages);
  });

  it("denies non-traveler accounts", async () => {
    const response = await fetch(`${baseUrl}/api/facilities/my-packages`, {
      headers: { Authorization: `Bearer ${makeToken("admin")}` }
    });

    assert.equal(response.status, 403);
  });

  it("requires authentication to cancel a facility package", async () => {
    const response = await fetch(
      `${baseUrl}/api/facilities/my-packages/507f1f77bcf86cd799439012/cancel`,
      { method: "POST" }
    );

    assert.equal(response.status, 401);
  });

  it("allows travelers only to cancel facility packages", async () => {
    const response = await fetch(
      `${baseUrl}/api/facilities/my-packages/507f1f77bcf86cd799439012/cancel`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${makeToken("admin")}` }
      }
    );

    assert.equal(response.status, 403);
  });

  it("hides package cancellation outside development", async () => {
    process.env.NODE_ENV = "production";

    const response = await fetch(
      `${baseUrl}/api/facilities/my-packages/507f1f77bcf86cd799439012/cancel`,
      { method: "POST" }
    );

    process.env.NODE_ENV = "development";
    assert.equal(response.status, 404);
  });
});
