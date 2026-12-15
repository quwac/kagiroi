import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const context = fileURLToPath(new URL("./test-images/oracle/", import.meta.url));
const owner = createHash("sha256").update(context).digest("hex");

export function oracleTestPlatform() {
  const nativeArchitecture = { arm64: "arm64", x64: "amd64" }[process.arch];
  const platform = process.env.DOCKER_DEFAULT_PLATFORM ?? `linux/${nativeArchitecture}`;
  if (!["linux/arm64", "linux/amd64"].includes(platform)) {
    throw new Error(`Unsupported Oracle test image platform: ${platform}`);
  }
  return platform;
}

export function oracleTestImage() {
  const platform = oracleTestPlatform();
  const source = createHash("sha256")
    .update(readFileSync(new URL("./test-images/oracle/Dockerfile", import.meta.url)))
    .digest("hex");
  const key = createHash("sha256").update(`${owner}:${platform}:${source}`).digest("hex");
  const image = `kagiroi-oracle-tests:${key}`;
  const inspect = () => {
    const result = spawnSync("docker", ["image", "inspect", image], { encoding: "utf8" });
    if (result.error) throw result.error;
    return result.status === 0 ? JSON.parse(result.stdout)[0] : undefined;
  };
  let metadata = inspect();
  if (!metadata) {
    const result = spawnSync(
      "docker",
      [
        "build",
        "--platform",
        platform,
        "--label",
        `dev.quwac.kagiroi.test-image.owner=${owner}`,
        "--label",
        `dev.quwac.kagiroi.test-image.source=${source}`,
        "--tag",
        image,
        context,
      ],
      { stdio: "inherit" },
    );
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error("Could not build the Oracle test image.");
    metadata = inspect();
  }
  if (
    metadata?.Architecture !== platform.split("/")[1] ||
    metadata?.Config?.Labels?.["dev.quwac.kagiroi.test-image.owner"] !== owner ||
    metadata?.Config?.Labels?.["dev.quwac.kagiroi.test-image.source"] !== source
  ) {
    throw new Error(
      "Prepared Oracle test image does not match this worktree, source, or platform.",
    );
  }
  return image;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 2) {
    throw new Error("Usage: node scripts/prepare-oracle-test-image.mjs");
  }
  console.log(oracleTestImage());
}
