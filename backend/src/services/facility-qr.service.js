
import mongoose from "mongoose";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes
} from "crypto";

import Facility from "../models/facility.model.js";
import FacilityQR from "../models/facility-qr.model.js";

class FacilityQRError extends Error {
  constructor(message, statusCode = 400, options) {
    super(message, options);
    this.name = "FacilityQRError";
    this.statusCode = statusCode;
  }
}

// Hash the raw token before saving it to MongoDB.
const hashQRToken = (token) => {
  return createHash("sha256")
    .update(token)
    .digest("hex");
};

const getEncryptionKey = () => {
  const configuredKey = process.env.FACILITY_QR_ENCRYPTION_KEY;
  if (!/^[\da-f]{64}$/i.test(configuredKey || "")) {
    throw new FacilityQRError(
      "FACILITY_QR_ENCRYPTION_KEY must be configured as 64 hexadecimal characters.",
      500
    );
  }
  return Buffer.from(configuredKey, "hex");
};

export const encryptFacilityQRToken = (token) => {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  cipher.setAAD(Buffer.from("onepass-facility-qr:v1"));
  const ciphertext = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final()
  ]);
  return [
    "v1",
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    ciphertext.toString("base64url")
  ].join(":");
};

export const decryptFacilityQRToken = (encryptedToken) => {
  const key = getEncryptionKey();
  const [version, encodedIv, encodedTag, encodedCiphertext, ...extra] =
    encryptedToken.split(":");
  if (version !== "v1" || !encodedIv || !encodedTag || !encodedCiphertext || extra.length) {
    throw new FacilityQRError("Stored facility QR token has an invalid format.", 500);
  }

  const iv = Buffer.from(encodedIv, "base64url");
  const authTag = Buffer.from(encodedTag, "base64url");
  const ciphertext = Buffer.from(encodedCiphertext, "base64url");
  if (iv.length !== 12 || authTag.length !== 16 || ciphertext.length === 0) {
    throw new FacilityQRError("Stored facility QR token has invalid ciphertext.", 500);
  }

  try {
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAAD(Buffer.from("onepass-facility-qr:v1"));
    decipher.setAuthTag(authTag);
    return Buffer.concat([
      decipher.update(ciphertext),
      decipher.final()
    ]).toString("utf8");
  } catch (error) {
    throw new FacilityQRError(
      "Stored facility QR token could not be decrypted.",
      500,
      { cause: error }
    );
  }
};

export const getFacilityQRHistory = async ({
  facilityId,
  ownerId,
  page = 1,
  limit = 10
}) => {
  if (!mongoose.isValidObjectId(facilityId)) {
    throw new FacilityQRError("Invalid facility ID.", 400);
  }

  if (!mongoose.isValidObjectId(ownerId)) {
    throw new FacilityQRError("Invalid facility owner ID.", 400);
  }

  const facility = await Facility.findOne({
    _id: facilityId,
    owner: ownerId
  }).select("_id");

  if (!facility) {
    throw new FacilityQRError(
      "Facility not found or you do not have permission to manage it.",
      404
    );
  }

  const normalizedPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const normalizedLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 10));
  const filter = { facility: facility._id };
  const [total, records, currentRecord] = await Promise.all([
    FacilityQR.countDocuments(filter),
    FacilityQR.find(filter)
      .select("status createdAt expiresAt")
      .sort({ createdAt: -1 })
      .skip((normalizedPage - 1) * normalizedLimit)
      .limit(normalizedLimit)
      .lean(),
    FacilityQR.findOne({ ...filter, status: "active" })
      .select("+tokenEncrypted status createdAt expiresAt")
      .sort({ createdAt: -1 })
      .lean()
  ]);

  return {
    activeQr: currentRecord
      ? {
          id: String(currentRecord._id),
          status: currentRecord.status,
          createdAt: currentRecord.createdAt,
          expiresAt: currentRecord.expiresAt,
          token: currentRecord.tokenEncrypted
            ? decryptFacilityQRToken(currentRecord.tokenEncrypted)
            : null
        }
      : null,
    history: {
      items: records.map((record) => ({
        id: String(record._id),
        status: record.status,
        createdAt: record.createdAt,
        expiresAt: record.expiresAt
      })),
      pagination: {
        page: normalizedPage,
        limit: normalizedLimit,
        total,
        totalPages: Math.ceil(total / normalizedLimit)
      }
    }
  };
};

// Generate a permanent QR code for a facility.
export const generateFacilityQR = async ({
  facilityId,
  ownerId
}) => {
  if (!mongoose.isValidObjectId(facilityId)) {
    throw new FacilityQRError("Invalid facility ID.", 400);
  }

  if (!mongoose.isValidObjectId(ownerId)) {
    throw new FacilityQRError("Invalid facility owner ID.", 400);
  }

  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      // Verify that the facility belongs to this owner.
      const facility = await Facility.findOne({
        _id: facilityId,
        owner: ownerId
      }).session(session);

      if (!facility) {
        throw new FacilityQRError(
          "Facility not found or you do not have permission to manage it.",
          404
        );
      }

      if (facility.isTestData) {
        throw new FacilityQRError(
          "Test facilities cannot generate access QR codes.",
          403
        );
      }

      if (facility.status !== "active") {
        throw new FacilityQRError(
          "Only active facilities can generate QR codes.",
          403
        );
      }

      if (facility.accessEnabled === false) {
        throw new FacilityQRError(
          "Directory listings cannot generate access QR codes.",
          403
        );
      }

      // Generate a secure, random, permanent QR token.
      const rawToken = randomBytes(32).toString("base64url");
      const tokenHash = hashQRToken(rawToken);
      const tokenEncrypted = encryptFacilityQRToken(rawToken);

      // Revoke any previously active QR codes for this facility.
      await FacilityQR.updateMany(
        {
          facility: facility._id,
          status: "active"
        },
        {
          $set: {
            status: "revoked"
          },
          $unset: {
            tokenEncrypted: ""
          }
        },
        {
          session
        }
      );

      // Create the new permanent QR record.
      const [qrRecord] = await FacilityQR.create(
        [
          {
            facility: facility._id,
            tokenHash,
            tokenEncrypted,
            expiresAt: null,
            status: "active"
          }
        ],
        {
          session
        }
      );

      // Return the raw token for the current access QR; replace removes the
      // previous encrypted value and leaves only its irreversible hash.
      result = {
        qr: {
          id: qrRecord._id,
          facility: facility._id,
          facilityName: facility.name,
          status: qrRecord.status,
          expiresAt: null,
          createdAt: qrRecord.createdAt
        },
        token: rawToken
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
};

export { FacilityQRError };
