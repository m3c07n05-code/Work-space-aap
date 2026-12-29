import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const ignoredDirectories = new Set([".git", "node_modules", "dist", "coverage", ".next"]);
const safeEnvTemplates = new Set([".env.example", ".env.sample", ".env.template"]);
const violations = new Map();

const patterns = [
  ["credential token", /\b(?:gh[pousr]_[A-Za-z0-9_]{30,}|github_pat_[A-Za-z0-9_]{20,}|A(?:KIA|SIA)[A-Z0-9]{16}|AIza[0-9A-Za-z_-]{35}|xox[baprs]-[A-Za-z0-9-]{20,}|(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}|sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{24,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b/],
  ["private-key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
];
const secretAssignment = /\b(?<key>[A-Z0-9_-]*(?:API[_-]?KEY|ACCESS[_-]?TOKEN|AUTH[_-]?TOKEN|CLIENT[_-]?SECRET|CHANNEL[_-]?SECRET|PRIVATE[_-]?KEY|PASSWORD|PASSWD|SECRET|TOKEN))\b\s*[:=]\s*(?:(?<quote>["'`])(?<quoted>[^"'`\r\n]{16,})\k<quote>|(?<bare>[A-Za-z0-9_+/=-]{24,}))/gi;
const placeholderValue = /(?:YOUR_|CHANGEME|REPLACE|EXAMPLE|PLACEHOLDER|DUMMY|MOCK|FAKE|SAMPLE|TEST|LOCAL|NOT[_-]?A[_-]?SECRET)/i;

function isApprovedLocalHelperToken(file, text, match) {
  const normalizedFile = file.replaceAll("\\", "/");
  if (normalizedFile !== ".agent/skills/impeccable/scripts/live-browser.js" || match.groups.key.toLowerCase() !== "token") {
    return false;
  }
  const lineStart = text.lastIndexOf("\n", match.index) + 1;
  const prefix = text.slice(lineStart, match.index);
  return prefix.includes("http://localhost:") && /\/(?:manual-edit-[a-z-]+|status)\?$/i.test(prefix);
}

function highEntropyCredential(value) {
  if (value.length < 20 || placeholderValue.test(value)) return false;
  const counts = new Map();
  for (const character of value) counts.set(character, (counts.get(character) ?? 0) + 1);
  const entropy = [...counts.values()].reduce((sum, count) => {
    const probability = count / value.length;
    return sum - probability * Math.log2(probability);
  }, 0);
  return entropy >= 4;
}

async function scanDirectory(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    const relativePath = path.relative(process.cwd(), fullPath);

    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) await scanDirectory(fullPath);
      continue;
    }

    if (entry.isSymbolicLink()) continue;
    if (entry.isFile() && entry.name.startsWith(".env") && !safeEnvTemplates.has(entry.name)) {
      violations.set(relativePath, "environment file");
    }
    if (!entry.isFile()) continue;

    const content = await readFile(fullPath);
    if (content.includes(0)) continue;
    const text = content.toString("utf8");
    for (const [label, pattern] of patterns) {
      if (pattern.test(text)) {
        violations.set(relativePath, label);
      }
    }
    if ([...text.matchAll(secretAssignment)].some((match) => {
      if (isApprovedLocalHelperToken(relativePath, text, match)) return false;
      const value = match.groups.quoted ?? match.groups.bare;
      if (match.groups.bare && (value.length < 32 || !/\d/.test(value))) return false;
      return highEntropyCredential(value);
    })) {
      violations.set(relativePath, "hardcoded secret or API key");
    }
  }
}

await scanDirectory(process.cwd());

if (violations.size > 0) {
  for (const [file, category] of violations) {
    console.error(`${file}: possible ${category} detected`);
  }
  process.exitCode = 1;
} else {
  console.log("No disallowed .env files, recognizable secrets, tokens, or API keys found.");
}
