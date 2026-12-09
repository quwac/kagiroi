import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  generatedManifests,
  lockDifferences,
  manifestDifferences,
  writeManifests,
} from "./sync-npm-manifests.mjs";

const root = mkdtempSync(path.join(tmpdir(), "kagiroi-manifest-fixture-"));
function put(name, value) {
  const destination = path.join(root, name);
  mkdirSync(path.dirname(destination), { recursive: true });
  writeFileSync(destination, `${JSON.stringify(value, null, 2)}\n`);
}

// Isolated data exercises synchronization; production manifests come only from Gradle.
function generateFixture(version) {
  for (const target of ["js", "wasm"]) {
    put(`build/${target}/package.json`, {
      private: true,
      workspaces: ["packages/fixture", "packages_imported/imported/1"],
    });
    put(`build/${target}/packages/fixture/package.json`, {
      name: "fixture",
      dependencies: { "fixture-dependency": version },
    });
    put(`build/${target}/packages_imported/imported/1/package.json`, {
      name: "imported",
      dependencies: {},
    });
    put(`build/${target}/package-lock.json`, {
      lockfileVersion: 3,
      packages: { "node_modules/fixture-dependency": { version } },
    });
  }
}

try {
  generateFixture("1.0.0");
  let expected = generatedManifests(root);
  assert.equal(expected.size, 6, "both roots, workspaces and imported manifests are included");
  assert.equal(manifestDifferences(root, expected).length, 6);
  writeManifests(root, expected);
  assert.deepEqual(manifestDifferences(root, expected), []);
  writeManifests(root, expected);
  assert.deepEqual(manifestDifferences(root, expected), [], "repeat synchronization is stable");

  put("kotlin-js-store/packages/fixture/package.json", { dependencies: {} });
  const changed = readFileSync(path.join(root, "kotlin-js-store/packages/fixture/package.json"));
  assert.deepEqual(manifestDifferences(root, expected), [
    "changed: kotlin-js-store/packages/fixture/package.json",
  ]);
  assert.deepEqual(
    readFileSync(path.join(root, "kotlin-js-store/packages/fixture/package.json")),
    changed,
    "verification does not repair a changed snapshot",
  );
  writeManifests(root, expected);

  put("kotlin-js-store/packages/removed/package.json", { name: "removed" });
  assert.deepEqual(manifestDifferences(root, expected), [
    "stale: kotlin-js-store/packages/removed/package.json",
  ]);
  put("kotlin-js-store/package-lock.json", { lockfileVersion: 3 });
  put("kotlin-js-store/wasm/package-lock.json", { lockfileVersion: 3 });
  const lockBefore = readFileSync(path.join(root, "kotlin-js-store/package-lock.json"));
  writeManifests(root, expected);
  assert.deepEqual(readFileSync(path.join(root, "kotlin-js-store/package-lock.json")), lockBefore);
  assert.equal(lockDifferences(root).length, 2, "inconsistent locks are detected on both targets");

  for (const [generated, stored] of [
    ["build/js", "kotlin-js-store"],
    ["build/wasm", "kotlin-js-store/wasm"],
  ]) {
    writeFileSync(
      path.join(root, stored, "package-lock.json"),
      readFileSync(path.join(root, generated, "package-lock.json")),
    );
  }
  assert.deepEqual(lockDifferences(root), []);

  generateFixture("1.1.0");
  expected = generatedManifests(root);
  assert.equal(
    manifestDifferences(root, expected).length,
    2,
    "source changes invalidate both exports",
  );
  writeManifests(root, expected);
  assert.deepEqual(manifestDifferences(root, expected), []);
  assert.equal(lockDifferences(root).length, 2, "source changes also require lock regeneration");
  writeManifests(root, generatedManifests(root));
  assert.equal(
    JSON.parse(readFileSync(path.join(root, "kotlin-js-store/packages/fixture/package.json")))
      .dependencies["fixture-dependency"],
    "1.1.0",
    "regeneration retains an update from its declaration",
  );

  put("build/js/package.json", { workspaces: ["../../outside"] });
  assert.throws(() => generatedManifests(root), /Unsupported generated workspace path/u);
  console.log("npm manifest synchronization fixtures passed");
} finally {
  rmSync(root, { recursive: true, force: true });
}
