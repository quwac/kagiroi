/**
 * Prepares the local Wrangler Worker fixture from compiled PostgreSQL
 * Hyperdrive contract tests.
 *
 * Usage:
 *   node integration-tests/postgres-hyperdrive/scripts/prepare-worker.mjs <target>
 *
 * Arguments:
 *   target  Required. Kotlin compilation target: js or wasm.
 *
 * Prerequisite:
 *   Run the matching compileSync task before this script.
 *
 * Examples:
 *   node integration-tests/postgres-hyperdrive/scripts/prepare-worker.mjs js
 *   node integration-tests/postgres-hyperdrive/scripts/prepare-worker.mjs wasm
 */
import { copyFile, cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const targetName = process.argv[2];
if (targetName !== "js" && targetName !== "wasm") {
  throw new Error("Expected target 'js' or 'wasm'");
}

const LOCAL_HYPERDRIVE_ID = "00000000-0000-0000-0000-000000000000";

const fixture = fileURLToPath(new URL("../", import.meta.url));
const repository = path.resolve(fixture, "../..");
const base = "kagiroi-integration-tests-postgres-hyperdrive";
const source =
  targetName === "js"
    ? path.join(fixture, "build/compileSync/js/main/productionExecutable/kotlin")
    : path.join(fixture, "build/compileSync/wasmJs/main/productionExecutable/optimized");
const target = path.join(fixture, `build/worker-${targetName}`);

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
await copyFile(path.join(fixture, "worker.mjs"), path.join(target, "worker.mjs"));

if (targetName === "js") {
  await prepareJs(source, target, base);
} else {
  await prepareWasm(source, target, base);
}

await writeFile(
  path.join(target, "wrangler.jsonc"),
  `${JSON.stringify(
    {
      name: `kagiroi-hyperdrive-contract-${targetName}`,
      main: "worker.mjs",
      compatibility_date: "2026-10-19",
      compatibility_flags: ["nodejs_compat"],
      alias: {
        pg: path.relative(
          target,
          path.join(
            repository,
            "build",
            targetName === "js" ? "js" : "wasm",
            "node_modules/pg/lib/index.js",
          ),
        ),
        "@js-joda/core": path.relative(
          target,
          path.join(
            repository,
            "build",
            targetName === "js" ? "js" : "wasm",
            "node_modules/@js-joda/core/dist/js-joda.esm.js",
          ),
        ),
        "@js-joda/timezone": path.relative(
          target,
          path.join(
            repository,
            "build",
            targetName === "js" ? "js" : "wasm",
            "node_modules/@js-joda/timezone/dist/js-joda-timezone.esm.js",
          ),
        ),
      },
      hyperdrive: [{ binding: "HYPERDRIVE", id: LOCAL_HYPERDRIVE_ID }],
    },
    null,
    2,
  )}\n`,
);

console.log(`Prepared local Hyperdrive contract Worker for ${targetName}`);

async function prepareJs(sourceDirectory, targetDirectory, moduleBase) {
  const kotlinDirectory = path.join(targetDirectory, "kotlin");
  await mkdir(kotlinDirectory, { recursive: true });
  for (const filename of await readdir(sourceDirectory)) {
    if (filename.endsWith(".mjs")) {
      await cp(path.join(sourceDirectory, filename), path.join(kotlinDirectory, filename));
    }
  }
  await writeFile(
    path.join(targetDirectory, "bridge.mjs"),
    `export { runHyperdrivePostgresContract } from "./kotlin/${moduleBase}.mjs";\n`,
  );
}

async function prepareWasm(sourceDirectory, targetDirectory, moduleBase) {
  await copyFile(
    path.join(sourceDirectory, `${moduleBase}.wasm`),
    path.join(targetDirectory, `${moduleBase}.wasm`),
  );
  await copyFile(
    path.join(sourceDirectory, `${moduleBase}.import-object.mjs`),
    path.join(targetDirectory, `${moduleBase}.import-object.mjs`),
  );

  const builtins = await readFile(
    path.join(sourceDirectory, `${moduleBase}.js-builtins.mjs`),
    "utf8",
  );
  const helper =
    /const (moduleFromCharCodeArray|moduleIntoCharCode) = new WebAssembly\.Module\(new Uint8Array\(\[([\s\S]*?)\]\)\);/gu;
  const matches = [...builtins.matchAll(helper)];
  if (
    matches.length < 1 ||
    matches.length > 2 ||
    new Set(matches.map((match) => match[1])).size !== matches.length
  ) {
    throw new Error("Kotlin JS string glue changed; review the Hyperdrive test bridge");
  }
  for (const [, name, encoded] of matches) {
    const bytes = encoded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map(Number);
    if (bytes.some((byte) => !Number.isInteger(byte) || byte < 0 || byte > 255)) {
      throw new Error("Invalid Kotlin JS string helper bytes");
    }
    await writeFile(path.join(targetDirectory, `${name}.wasm`), new Uint8Array(bytes));
  }
  await writeFile(
    path.join(targetDirectory, `${moduleBase}.js-builtins.mjs`),
    builtins.replace(helper, (_, name) => `import ${name} from "./${name}.wasm";`),
  );
  await writeFile(
    path.join(targetDirectory, "bridge.mjs"),
    `
import wasm from "./${moduleBase}.wasm";
import * as kotlinImports from "./${moduleBase}.import-object.mjs";
const { importObject } = kotlinImports;
const instance = new WebAssembly.Instance(wasm, importObject);
const setWasmExports = Reflect.get(kotlinImports, "setWasmExports");
if (setWasmExports !== undefined) {
  if (typeof setWasmExports !== "function") throw new TypeError("Unexpected Kotlin Wasm export initializer");
  setWasmExports({ memory: importObject.intrinsics.memory });
}
const { runHyperdrivePostgresContract, _start } = instance.exports;
_start();
export { runHyperdrivePostgresContract };
`,
  );
}
