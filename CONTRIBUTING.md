# Contributing to Kagiroi

Kagiroi is a database toolkit for Kotlin/JS and Kotlin/Wasm.

## Setup

```sh
mise trust
mise install --locked java bun node hk rumdl pkl lychee gh zizmor betterleaks \
    github:github/gh-actions-lock github:jdx/jactionlint
mise run setup
```

`mise run setup` installs locked JavaScript dependencies and registers the `hk`
Git hooks.

## Checks

Run commands from a mise-activated shell. Otherwise prefix a command with
`mise exec --`.

| Change | Command |
| --- | --- |
| Formatting, Markdown, links, Actions, and static checks | `hk check --all` |
| The CI-only online checks | `hk check --all --profile ci` |
| All local test lanes | `mise run test` |
| Library unit tests, without a connection target | `mise run test:kotlin` |
| PGlite contracts on Bun | `mise run test:pglite:bun` |
| Positive and negative compiler fixtures | `mise run test:compile` |
| One connection target contract | `mise run test:connection-target <target>` |
| Testcontainers-backed connection-target contracts | `mise run test:containers` |

`mise run test` runs library tests, every README connection target, and compiler fixtures.
It removes external database connection variables before running tests.
`mise run test:containers` starts disposable database containers through Testcontainers
and requires a working container runtime.

PostgreSQL, MySQL, MariaDB, SQL Server, and Oracle tests use Dockerfiles under
`scripts/test-images/` to apply pinned security packages to digest-pinned vendor
images. Package signature checks stay enabled.
The runner builds the image locally when needed. It never publishes or pulls a derived
image from a registry. Local image tags include a hash of the worktree, Dockerfile,
and platform, so different worktrees do not overwrite each other's images.

Prepare the relevant image before acquiring a local environment slot.
Use `postgres`, `mysql`, `mariadb`, `sqlserver`, or `oracle` as the argument.

```sh
mise exec -- node scripts/prepare-test-image.mjs oracle
```

SQL Server uses `linux/amd64`. Other images default to the host's Linux architecture.
To select a supported architecture, set
`DOCKER_DEFAULT_PLATFORM=linux/amd64` or `linux/arm64`
for both preparation and the test command. Refresh the pinned OS packages only
after reviewing their release dates against the three-day cooldown. Remove the
overlay when the pinned vendor base includes those fixes.

Run one connection target with `mise run test:connection-target <target>`:

| Connection target | Test target |
| --- | --- |
| SQLite, in memory | `sqlite-inmemory` |
| SQLite, file-backed | `sqlite-file` |
| Cloudflare D1 | `d1` |
| PostgreSQL, direct | `postgres-direct` |
| PostgreSQL through Cloudflare Hyperdrive | `postgres-hyperdrive` |
| PGlite | `pglite` |
| MySQL, direct | `mysql-direct` |
| MySQL through Cloudflare Hyperdrive | `mysql-hyperdrive` |
| MariaDB, direct | `mariadb-direct` |
| MariaDB through Cloudflare Hyperdrive | `mariadb-hyperdrive` |
| SQL Server, direct | `sqlserver-direct` |
| Oracle Database 23ai+, direct | `oracle-direct` |

`test:containers` runs its eight container-backed targets.

`hk fix --all` applies supported fixes. The pre-commit hook checks staged files
without fixing or staging them.

## Publishing

Every `kagiroi-*` library module and `kagiroi-bom` is published to Maven Central
under `dev.quwac.kagiroi`. Test support, compiler fixtures, and Worker integration
fixtures are not published.

The Publish workflow runs when a `vX.Y.Z` tag is pushed from `main`. It verifies
the tag commit is contained in `main`, runs quality checks and the local test
lanes, verifies `publishToMavenLocal`, then signs and releases the artifacts.
The workflow requires `MAVEN_CENTRAL_USERNAME`, `MAVEN_CENTRAL_PASSWORD`,
`SIGNING_KEY`, and `SIGNING_PASSWORD` repository secrets.

Create a release tag only from a clean local `main` that exactly matches
`origin/main`:

```sh
mise run release 0.1.0
```

## Local Hyperdrive Worker contracts

The `postgres-hyperdrive`, `mysql-hyperdrive`, and `mariadb-hyperdrive` targets
start generated JS and Wasm Workers with Wrangler's local Miniflare runtime. The runner supplies the
Testcontainers connection string through
`CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE`; no Cloudflare account,
Hyperdrive ID, or remote database is used. This does not test Hyperdrive pooling or
query caching.

## Dependencies and GitHub Actions

Keep versions, lockfiles, and SHA-256 verification metadata consistent. Normal
Gradle builds must verify dependencies without regenerating expected hashes.

After changing workflow or action dependencies, regenerate
`.github/workflows/actions.lock` with `gh-actions-lock --no-narrow`, then run
`gh-actions-lock --verify`. Do not edit the lockfile by hand. Workflow `uses`
references are pinned to full commit SHAs with version comments.

The dependency-update cooldown is three days. It applies to mise range
resolution, Bun resolutions, and Dependabot version updates for Actions,
Gradle, and Bun. GitHub does not apply its cooldown to security updates;
review release dates against the same three-day requirement before accepting
those updates or regenerating npm locks.

### Kotlin npm manifests and locks

Gradle declarations are the source of npm dependencies and JS/Wasm overrides.
`kotlin-js-store/` and `kotlin-js-store/wasm/` contain the generated manifest
snapshots that Dependabot reads alongside their npm locks. Do not edit these
snapshots or locks as an alternative to changing the Gradle declarations.

After reviewing dependency release dates against the three-day cooldown and
updating the owning Gradle declaration, run:

```sh
mise run deps:npm:sync
mise run deps:npm:check
```

Synchronization runs `kotlinUpgradePackageLock` and
`kotlinWasmUpgradePackageLock`, then copies the official root, workspace, and
imported-package manifests. It formats JSON with the repository's existing
formatter without changing manifest data and removes obsolete manifest
snapshots. It does not construct dependency declarations or edit lock contents.

The check regenerates manifests in `build/`, compares their formatted contents
with the snapshots, and compares the locks produced by `kotlinNpmInstall` and
`kotlinWasmNpmInstall` with the tracked locks. It does not invoke Upgrade or Store
tasks and does not update tracked manifests or locks. It is included in `hk` and
the existing CI quality job. It can download the locked npm dependencies into
the ignored build directory.

For cached-only validation, use
`node scripts/sync-npm-manifests.mjs --check --offline` in a mise-activated shell.
This enables Gradle and npm offline mode and fails when required inputs are not
cached. `--write --offline` uses the same restriction for regeneration.

For a Dependabot proposal that changes a generated manifest, first review and
apply the corresponding dependency change to its Gradle source, then run the
commands above and review both targets. The check rejects a manifest-only
change that Gradle would overwrite. A lock-only proposal can remain when the
official resolution reproduces it without a declaration change. The check
does not prove compatibility, release age, or absence of vulnerabilities; run
the affected JS/Wasm tests and retain the existing security review.

Official lock regeneration also uses the tracked lock as an input. Valid
dependency selections and package placements can survive regeneration. Review
the resulting lock diff together with the Gradle declarations and manifests.

This flow does not grant GitHub write permissions or automatically translate
arbitrary generated-manifest changes back into Gradle code. Dependabot alerts
and update settings remain enabled. A local updater experiment is not proof
that GitHub's managed update job succeeds after the snapshots reach `main`.
