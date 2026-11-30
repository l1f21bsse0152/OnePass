import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";

import app from "../src/app.js";

describe("facility access QR APIs", () => {
  let server;
  let baseUrl;
  const originalJwtSecret = process.env.JWT_SECRET;
  const jwtSecret = "facility-qr-api-test-secret";

  before(async () => {
    process.env.JWT_SECRET = jwtSecret;
    server = http.createServer(app);
    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalJwtSecret;
  });

  it("requires a facility account before reading facility QR records", async () => {
    const url = `${baseUrl}/api/facility-qr/invalid-id`;
    const anonymousResponse = await fetch(url);
    const adminToken = jwt.sign(
      { role: "admin" },
      jwtSecret,
      { subject: "64b000000000000000000001" }
    );
    const adminResponse = await fetch(url, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert.equal(anonymousResponse.status, 401);
    assert.equal(adminResponse.status, 403);
  });

  it("validates the facility ID after role authorization", async () => {
    const facilityToken = jwt.sign(
      { role: "facility" },
      jwtSecret,
      { subject: "64b000000000000000000002" }
    );
    const response = await fetch(`${baseUrl}/api/facility-qr/invalid-id`, {
      headers: { Authorization: `Bearer ${facilityToken}` }
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.message, "Invalid facility ID.");
  });

  it("replaces a demo access QR and locks the previous code in history", async () => {
    const facilityId = "demo-facility-001";
    const generate = async () => {
      const response = await fetch(`${baseUrl}/api/demo/facility-qr/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ facilityId })
      });
      assert.equal(response.status, 200);
      return (await response.json()).data;
    };

    const first = await generate();
    const firstHistoryResponse = await fetch(`${baseUrl}/api/demo/facility-qr/${facilityId}`);
    const firstHistory = (await firstHistoryResponse.json()).data;
    assert.equal(firstHistory.activeQr.token, first.token);

    const replacement = await generate();
    const historyResponse = await fetch(`${baseUrl}/api/demo/facility-qr/${facilityId}`);
    const history = (await historyResponse.json()).data;

    assert.notEqual(replacement.token, first.token);
    assert.equal(history.activeQr.token, replacement.token);
    assert.equal(
      history.history.items.find((record) => record.id === first.qr.id)?.status,
      "revoked"
    );
    assert.equal(
      Object.hasOwn(history.history.items.find((record) => record.id === first.qr.id), "token"),
      false
    );
  });
});
