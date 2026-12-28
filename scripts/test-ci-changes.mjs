import assert from "node:assert/strict";

import { CONNECTION_TARGETS, ciTaskPlan } from "./ci-changes.mjs";

assert.deepEqual(ciTaskPlan(["README.md"]), {
  library: false,
  compile: false,
  connectionTargets: [],
});

assert.deepEqual(ciTaskPlan(["kagiroi-core/src/commonMain/kotlin/Database.kt"]), {
  library: true,
  compile: true,
  connectionTargets: CONNECTION_TARGETS,
});

assert.deepEqual(ciTaskPlan(["kagiroi-postgres-node-driver/src/jsMain/kotlin/PostgresJs.kt"]), {
  library: true,
  compile: true,
  connectionTargets: ["postgres-direct"],
});

assert.deepEqual(
  ciTaskPlan(["kagiroi-mysql-hyperdrive-driver/src/jsMain/kotlin/MySqlHyperdriveJs.kt"]),
  {
    library: true,
    compile: true,
    connectionTargets: ["mysql-hyperdrive", "mariadb-hyperdrive"],
  },
);

assert.deepEqual(ciTaskPlan(["scripts/test-database-containers.mjs"]), {
  library: true,
  compile: true,
  connectionTargets: CONNECTION_TARGETS,
});

assert.deepEqual(
  ciTaskPlan(["scripts/prepare-test-image.mjs"]).connectionTargets,
  CONNECTION_TARGETS,
);
for (const [database, targets] of [
  ["postgres", ["postgres-direct", "postgres-hyperdrive"]],
  ["mysql", ["mysql-direct", "mysql-hyperdrive"]],
  ["mariadb", ["mariadb-direct", "mariadb-hyperdrive"]],
  ["sqlserver", ["sqlserver-direct"]],
]) {
  assert.deepEqual(ciTaskPlan([`scripts/test-images/${database}/Dockerfile`]), {
    library: false,
    compile: false,
    connectionTargets: targets,
  });
}

for (const file of [
  "scripts/test-images/oracle/Dockerfile",
  "scripts/prepare-oracle-test-image.mjs",
]) {
  assert.deepEqual(ciTaskPlan([file]), {
    library: false,
    compile: false,
    connectionTargets: ["oracle-direct"],
  });
}

console.log("CI change routing passed");
