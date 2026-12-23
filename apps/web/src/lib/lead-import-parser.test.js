import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCsvTemplate,
  parseLeadsText,
} from "./lead-import-parser.js";

test("parses English CSV with BOM, quoted commas, and optional fields", () => {
  const input =
    '\uFEFFName,Phone,Email,Company,Type,What they want\r\n' +
    'Ahmed Hassan,01012345678,ahmed@example.com,Nile Co,lead,"Needs website, store, and app"\r\n' +
    'Sara Ali,+201198765432,,,customer,\r\n';
  const { hasHeader, rows } = parseLeadsText(input);
  assert.equal(hasHeader, true);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].valid, true);
  assert.equal(rows[0].summary, "Needs website, store, and app");
  assert.equal(rows[0].recordType, "lead");
  assert.equal(rows[1].valid, true);
  assert.equal(rows[1].email, "");
  assert.equal(rows[1].summary, "");
  assert.equal(rows[1].recordType, "customer");
});

test("parses Arabic semicolon CSV with Arabic-Indic digits", () => {
  const input = [
    "الاسم;رقم الهاتف;الشركة;النوع;المطلوب",
    "محمد علي;٠١٠١٢٣٤٥٦٧٨;النور;عميل;نظام حجوزات",
  ].join("\n");
  const { hasHeader, rows } = parseLeadsText(input);
  assert.equal(hasHeader, true);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].valid, true);
  assert.equal(rows[0].phone, "01012345678");
  assert.equal(rows[0].recordType, "customer");
  assert.equal(rows[0].summary, "نظام حجوزات");
});

test("parses headerless tab-separated Excel paste and flags invalid rows", () => {
  const input = [
    "Mona Samir\t01234567890\tAtlas\tNeeds mobile app",
    "Broken Row\t123",
  ].join("\n");
  const { hasHeader, rows } = parseLeadsText(input);
  assert.equal(hasHeader, false);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].valid, true);
  assert.equal(rows[0].company, "Atlas");
  assert.equal(rows[0].summary, "Needs mobile app");
  assert.equal(rows[1].valid, false);
  assert.deepEqual(rows[1].issues, ["phone"]);
});

test("CSV templates parse back into valid rows in both locales", () => {
  for (const locale of ["en", "ar"]) {
    const { hasHeader, rows } = parseLeadsText(buildCsvTemplate(locale));
    assert.equal(hasHeader, true);
    assert.equal(rows.length, 2);
    assert.equal(
      rows.every((row) => row.valid),
      true,
    );
  }
});

test("strips invisible iOS/WhatsApp directional marks and unicode dashes from phone numbers", () => {
  const input = [
    "Name,Phone",
    "Karim Adel,\u202A+20 100–123—4567\u202C",
    "Maha Nabil,\u200E011 9876 5432\u200F",
  ].join("\n");
  const { rows } = parseLeadsText(input);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].valid, true);
  assert.equal(rows[0].phone, "+20 100-123-4567");
  assert.equal(rows[1].valid, true);
  assert.equal(rows[1].phone, "011 9876 5432");
});
