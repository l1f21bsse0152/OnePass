import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";

const originalNodeEnv = process.env.NODE_ENV;
const originalJwtSecret = process.env.JWT_SECRET;
const jwtSecret = "demo-pass-cancellation-test-secret";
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

describe("demo pass cancellation API", () => {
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
  });

  it("requires authentication", async () => {
    const response = await fetch(
      `${baseUrl}/api/passes/507f1f77bcf86cd799439012/cancel`,
      { method: "POST" }
    );

    assert.equal(response.status, 401);
  });

  it("allows travelers only", async () => {
    const response = await fetch(
      `${baseUrl}/api/passes/507f1f77bcf86cd799439012/cancel`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${makeToken("admin")}` }
      }
    );

    assert.equal(response.status, 403);
  });

  it("hides cancellation outside development", async () => {
    process.env.NODE_ENV = "production";

    const response = await fetch(
      `${baseUrl}/api/passes/507f1f77bcf86cd799439012/cancel`,
      { method: "POST" }
    );

    assert.equal(response.status, 404);
  });
});
