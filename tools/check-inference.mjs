import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stdin } from "node:process";
import { predict, transform } from "../site/inference.mjs";

let input = "";
for await (const chunk of stdin) input += chunk;
const fixture = JSON.parse(input);
const load = async name => JSON.parse(await readFile(new URL(`../site/data/${name}.json`, import.meta.url), "utf8"));
const config = await load("preprocess");
const features = fixture.profiles.map((profile, index) => {
  const values = transform(profile, config);
  assert.deepEqual(Array.from(values), fixture.matrix[index]);
  return values;
});

for (const [name, expected] of Object.entries(fixture.expected)) {
  const model = await load(name);
  const error = Math.max(...features.map((row, index) => Math.abs(predict(model, row) - expected[index])));
  assert.ok(error < 0.000002, `${name} maximum error ${error}`);
  console.log(`${name}: ${features.length} cases, max absolute score error ${error.toExponential(3)}`);
}
