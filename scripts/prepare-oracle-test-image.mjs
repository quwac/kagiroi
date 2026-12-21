import { pathToFileURL } from "node:url";

import { testImage, testPlatform } from "./prepare-test-image.mjs";

export function oracleTestImage() {
  return testImage("oracle");
}

export function oracleTestPlatform() {
  return testPlatform("oracle");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 2) {
    throw new Error("Usage: node scripts/prepare-oracle-test-image.mjs");
  }
  console.log(oracleTestImage());
}
