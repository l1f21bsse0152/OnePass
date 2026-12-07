import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  extractFacilityDraftFromPdf,
  extractFacilityFieldsFromText
} from "../src/services/facility-kyc.service.js";

const createPdf = (lines) => {
  const content = [
    "BT",
    "/F1 12 Tf",
    "72 720 Td",
    ...lines.flatMap((line, index) => [
      index ? "0 -18 Td" : "",
      `(${line.replace(/[\\()]/g, "\\$&")}) Tj`
    ]),
    "ET"
  ].filter(Boolean).join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const [index, object] of objects.entries()) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf);
};

describe("facility KYC PDF extraction", () => {
  it("extracts labeled facility fields and ignores unrelated KYC details", () => {
    const fields = extractFacilityFieldsFromText([
      "Business Name: Riverfront Fitness",
      "Facility Category: Fitness",
      "Facility Address: 12 Canal Road",
      "City: Multan",
      "Description: Training and wellness",
      "Amenities: Lockers, showers",
      "Owner Name: Private Person",
      "Registration Number: 12345"
    ].join("\n"));

    assert.deepEqual(fields, {
      name: "Riverfront Fitness",
      category: "Fitness",
      address: "12 Canal Road",
      city: "Multan",
      description: "Training and wellness",
      amenities: ["Lockers", "showers"]
    });
  });

  it("supports labeled values on the following line", () => {
    const fields = extractFacilityFieldsFromText([
      "Facility Name",
      "North Star Gym",
      "Facility City",
      "Islamabad"
    ].join("\n"));

    assert.deepEqual(fields, {
      name: "North Star Gym",
      city: "Islamabad"
    });
  });

  it("supports values separated from labels by multiple spaces", () => {
    const fields = extractFacilityFieldsFromText("Facility Name    North Star Gym");

    assert.deepEqual(fields, { name: "North Star Gym" });
  });

  it("does not mistake the next labeled field for an unlabeled facility value", () => {
    const fields = extractFacilityFieldsFromText([
      "Facility Name",
      "City: Islamabad"
    ].join("\n"));

    assert.deepEqual(fields, { city: "Islamabad" });
  });

  it("reads a searchable PDF and returns fields without retaining the file", async () => {
    const result = await extractFacilityDraftFromPdf(createPdf([
      "Facility Name: Riverfront Fitness",
      "Facility Address: 12 Canal Road",
      "City: Multan"
    ]));

    assert.deepEqual(result.fields, {
      name: "Riverfront Fitness",
      address: "12 Canal Road",
      city: "Multan"
    });
  });

  it("rejects a PDF with no labeled facility details", async () => {
    await assert.rejects(
      extractFacilityDraftFromPdf(createPdf(["A general document without facility fields."])),
      /No labeled facility details were found/
    );
  });
});
