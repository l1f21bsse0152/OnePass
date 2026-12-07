import { PDFParse } from "pdf-parse";

const FACILITY_FIELD_LABELS = [
  { field: "name", labels: ["facility name", "name of facility", "business name", "name of business", "organization name", "company name"] },
  { field: "category", labels: ["facility category", "business category", "category", "facility type", "business type"] },
  { field: "address", labels: ["facility address", "business address", "registered office address", "registered address", "site address", "address"] },
  { field: "city", labels: ["facility city", "business city", "city"] },
  { field: "description", labels: ["facility description", "business description", "description"] },
  { field: "pointsPerVisit", labels: ["points per visit"] },
  { field: "pointsPerHour", labels: ["points per hour"] },
  { field: "capacityLimit", labels: ["capacity limit", "maximum capacity"] },
  { field: "latitude", labels: ["latitude"] },
  { field: "longitude", labels: ["longitude"] },
  { field: "amenities", labels: ["amenities", "facilities and amenities"] },
  { field: "timeZone", labels: ["time zone", "timezone"] }
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export class FacilityKycError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = "FacilityKycError";
    this.statusCode = statusCode;
  }
}

const parseValue = (field, value) => {
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  if (["pointsPerVisit", "pointsPerHour", "capacityLimit", "latitude", "longitude"].includes(field)) {
    const numberMatch = trimmed.replace(/,/g, "").match(/^[-+]?\d*\.?\d+/);
    if (!numberMatch) return undefined;
    const number = Number(numberMatch[0]);
    const requiresInteger = ["pointsPerVisit", "pointsPerHour", "capacityLimit"].includes(field);
    return Number.isFinite(number) &&
      (!requiresInteger || Number.isSafeInteger(number))
      ? number
      : undefined;
  }

  if (field === "amenities") {
    return trimmed
      .split(/[,;|]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  const maximumLength = field === "description" ? 1000 : field === "address" ? 300 : 120;
  return trimmed.slice(0, maximumLength);
};

export const extractFacilityFieldsFromText = (text) => {
  const lines = text.split(/\r?\n/).map((line) => line.trim());
  const fields = {};

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].replace(/^[•*-]\s*/, "");
    if (!line) continue;

    for (const { field, labels } of FACILITY_FIELD_LABELS) {
      if (fields[field] !== undefined) continue;

      for (const label of labels) {
        const escapedLabel = escapeRegex(label);
        const valueMatch = line.match(
          new RegExp(`^${escapedLabel}\\s*(?::|=|\\|)\\s*(.*?)\\s*$`, "i")
        );
        const separatedValueMatch = valueMatch || line.match(
          new RegExp(`^${escapedLabel}(?:\\s+-\\s+|\\s{2,})(.+?)\\s*$`, "i")
        );
        let value = separatedValueMatch?.[1];

        if (value === undefined && new RegExp(`^${escapedLabel}$`, "i").test(line)) {
          const nextLine = lines[index + 1];
          if (nextLine && !/[:=|]/.test(nextLine)) {
            value = nextLine;
          }
        }

        if (value !== undefined) {
          const parsed = parseValue(field, value);
          if (parsed !== undefined && (!Array.isArray(parsed) || parsed.length > 0)) {
            fields[field] = parsed;
          }
          break;
        }
      }
    }
  }

  return fields;
};

export const extractFacilityDraftFromPdf = async (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5 || buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    throw new FacilityKycError("Upload a valid PDF document.");
  }

  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText({ first: 15 });
    const text = result.text.trim();
    if (!text) {
      throw new FacilityKycError(
        "No searchable text was found. Scanned or image-only PDFs are not supported."
      );
    }

    const fields = extractFacilityFieldsFromText(text);
    if (!Object.keys(fields).length) {
      throw new FacilityKycError(
        "No labeled facility details were found. Use labels such as Facility Name, Facility Address, and City."
      );
    }

    return { fields };
  } catch (error) {
    if (error instanceof FacilityKycError) throw error;
    throw new FacilityKycError(
      "Unable to read this PDF. Check that it is not damaged or password-protected."
    );
  } finally {
    await parser.destroy();
  }
};
