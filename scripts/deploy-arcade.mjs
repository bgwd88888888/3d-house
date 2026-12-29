import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = fileURLToPath(new URL("../", import.meta.url));
const profile = "carry-games";
const { values: { login } } = parseArgs({ options: { login: { type: "boolean" } } });

function runNode(...args) {
  execFileSync(process.execPath, args, { cwd: root, stdio: "inherit" });
}

function wrangler(...args) {
  execFileSync("npm", [
    "exec", "--yes", "--prefer-offline", "--cache=out/arcade-npm",
    "--registry=https://registry.npmjs.org", "--package=wrangler@4.177.0", "--", "wrangler", ...args,
  ], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, WRANGLER_HIDE_BANNER: "true", WRANGLER_SEND_METRICS: "false" },
  });
}

function publish(project, message) {
  // Both Pages projects use main for production regardless of the local Git branch.
  wrangler("pages", "deploy", `out/${project}`, "--profile", profile,
    "--project-name", project, "--branch", "main", "--commit-message", message);
}

if (login) {
  wrangler("auth", "create", profile, "--scopes", "account:read", "pages:write");
} else {
  runNode("--test", "tests/arcade/*.test.mjs");
  runNode("scripts/pack-arcade.mjs", "--no-zip");
  publish("carry-games", "Carry Arcade");
  publish("qqcar", "VOLT KART");
  runNode("scripts/arcade/verify.mjs", "--quick");
  runNode("scripts/arcade/verify.mjs", "--quick", "--qqcar");
}
