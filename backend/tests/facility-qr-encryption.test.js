import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  decryptFacilityQRToken,
  encryptFacilityQRToken
} from "../src/services/facility-qr.service.js";

const originalKey = process.env.FACILITY_QR_ENCRYPTION_KEY;

afterEach(() => {
  if (originalKey === undefined) delete process.env.FACILITY_QR_ENCRYPTION_KEY;
  else process.env.FACILITY_QR_ENCRYPTION_KEY = originalKey;
});

describe("facility QR token encryption", () => {
  it("round-trips tokens with authenticated encryption and distinct IVs", () => {
    process.env.FACILITY_QR_ENCRYPTION_KEY = "a".repeat(64);
    const token = "random-facility-access-token";

    const first = encryptFacilityQRToken(token);
    const second = encryptFacilityQRToken(token);

    assert.equal(decryptFacilityQRToken(first), token);
    assert.notEqual(first, second);
    assert.doesNotMatch(first, new RegExp(token));
  });

  it("rejects tampered encrypted tokens", () => {
    process.env.FACILITY_QR_ENCRYPTION_KEY = "b".repeat(64);
    const encrypted = encryptFacilityQRToken("access-token");
    const [version, iv, tag, ciphertext] = encrypted.split(":");
    const tampered = [version, iv, `${tag[0] === "A" ? "B" : "A"}${tag.slice(1)}`, ciphertext].join(":");

    assert.throws(
      () => decryptFacilityQRToken(tampered),
      /could not be decrypted/
    );
  });

  it("fails explicitly when the encryption key is missing or malformed", () => {
    delete process.env.FACILITY_QR_ENCRYPTION_KEY;
    assert.throws(() => encryptFacilityQRToken("access-token"), /FACILITY_QR_ENCRYPTION_KEY/);

    process.env.FACILITY_QR_ENCRYPTION_KEY = "too-short";
    assert.throws(() => encryptFacilityQRToken("access-token"), /64 hexadecimal characters/);
  });
});
