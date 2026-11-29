import assert from "node:assert/strict";
import { parseCSV, coerce } from "./csv-to-json.ts";

// Quoted commas and newlines
const csv = 'name,note,count,active\n"Smith, Jane","line1\nline2",42,true\n"Empty","",,\n';
const parsed = parseCSV(csv);
assert.equal(parsed.length, 2);
assert.equal(parsed[0].name, "Smith, Jane");
assert.equal(parsed[0].note, "line1\nline2");

// Coercion: numeric, boolean, empty-to-null
const coerced = coerce(parsed, {
  view: "test",
  csv: "test.csv",
  out: "test.json",
  numericFields: ["count"],
  booleanFields: ["active"],
});
assert.equal(coerced[0].count, 42);
assert.equal(coerced[0].active, true);
assert.equal(coerced[1].note, null);
assert.equal(coerced[1].count, null);
assert.equal(coerced[1].active, null);

console.log("csv-to-json.test.ts: all assertions passed");
