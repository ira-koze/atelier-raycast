import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

test("Raycast Store package.json manifest, icon, MIT license, README, and CHANGELOG are valid", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "package.json"), "utf8"));
  assert.equal(pkg.$schema, "https://www.raycast.com/schemas/extension.json");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.icon, "command-icon.png");
  assert.ok(Array.isArray(pkg.commands) && pkg.commands.length === 10);

  // Verify standalone git repository
  assert.ok(fs.existsSync(path.join(REPO_ROOT, ".git")), "atelier-raycast must be its own git repo");

  // Verify valid PNG icon
  const iconBuf = fs.readFileSync(path.join(REPO_ROOT, "assets", pkg.icon));
  assert.deepEqual(Array.from(iconBuf.subarray(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10]);

  // Verify every command entry maps to an existing src/<name>.tsx with a default export
  for (const cmd of pkg.commands) {
    const file = path.join(REPO_ROOT, "src", `${cmd.name}.tsx`);
    assert.ok(fs.existsSync(file), `missing command source file src/${cmd.name}.tsx`);
    const content = fs.readFileSync(file, "utf8");
    assert.ok(/export\s+default\s+function\b/.test(content), `src/${cmd.name}.tsx missing default export`);
  }

  // Verify required Raycast Store documentation & MIT license
  const license = fs.readFileSync(path.join(REPO_ROOT, "LICENSE"), "utf8");
  assert.ok(license.includes("MIT License"));
  const changelog = fs.readFileSync(path.join(REPO_ROOT, "CHANGELOG.md"), "utf8");
  assert.ok(changelog.includes("{PR_MERGE_DATE}"));
  const readme = fs.readFileSync(path.join(REPO_ROOT, "README.md"), "utf8");
  assert.ok(readme.includes("atelier.irakozehornet.com"));
});

test("Public MIT repo contains ZERO proprietary engines, ZERO eval, ZERO personal leaks, and ZERO internal imports", () => {
  const forbiddenPatterns = [
    { name: "eval", regex: /\beval\s*\(/ },
    { name: "new Function", regex: /\bnew\s+Function\s*\(/ },
    { name: "child_process", regex: /\bchild_process\b/ },
    { name: "Ed25519 signing/verification", regex: /\bed25519\b/i },
    { name: "PEM private key", regex: /BEGIN\s+(?:RSA\s+|EC\s+|OPENSSH\s+)?PRIVATE\s+KEY/ },
    { name: "atelier-os cross-repo import", regex: /@atelier-os\/|\.\.\/atelier-os/ },
    { name: "EPUB/ZIP proprietary parser", regex: /\bDecompressionStream\b|\bEPUB_CORE\b/ },
    { name: "relational CSS selector", regex: new RegExp(":" + "has\\(") },
  ];

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === ".git" || entry.name === "node_modules") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      assert.notEqual(entry.name, ".env", "forbidden .env file in public repo");
      assert.notEqual(entry.name, "data.json", "forbidden data.json file in public repo");
      if (!/\.(ts|tsx|js|mjs|json|md)$/.test(entry.name)) continue;
      if (full === fileURLToPath(import.meta.url)) continue;

      const rel = path.relative(REPO_ROOT, full);
      const text = fs.readFileSync(full, "utf8");
      for (const rule of forbiddenPatterns) {
        assert.equal(rule.regex.test(text), false, `${rel}: matched forbidden ${rule.name}`);
      }
    }
  };

  walk(REPO_ROOT);
});
