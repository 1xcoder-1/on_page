#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export type Framework =
  | "astro"
  | "content-collections"
  | "fumadocs"
  | "next"
  | "velite"
  | "vite";

export interface InitOptions {
  dryRun?: boolean;
  framework?: Framework;
}

export interface InitChange {
  action: "created" | "skipped" | "updated";
  file: string;
  note: string;
}

export interface InitResult {
  changes: InitChange[];
  framework: Framework;
  nextSteps: string[];
}

const FRAMEWORKS: ReadonlySet<string> = new Set([
  "astro",
  "content-collections",
  "fumadocs",
  "next",
  "velite",
  "vite",
]);

function readJson(file: string): Record<string, unknown> | null {
  if (!existsSync(file)) {
    return null;
  }
  try {
    return JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function hasDep(pkg: Record<string, unknown> | null, prefix: string): boolean {
  if (!pkg) {
    return false;
  }
  for (const field of ["dependencies", "devDependencies", "peerDependencies"]) {
    const group = pkg[field] as Record<string, unknown> | undefined;
    if (group && Object.keys(group).some((key) => key.startsWith(prefix))) {
      return true;
    }
  }
  return false;
}

function findFile(root: string, candidates: string[]): string | null {
  for (const name of candidates) {
    if (existsSync(path.join(root, name))) {
      return name;
    }
  }
  return null;
}

export function detectFramework(root: string): Framework | null {
  const pkg = readJson(path.join(root, "package.json"));
  if (
    findFile(root, ["source.config.ts", "source.config.mjs"]) ||
    hasDep(pkg, "fumadocs-")
  ) {
    return "fumadocs";
  }
  if (
    findFile(root, ["content-collections.ts", "content-collections.mjs"]) ||
    hasDep(pkg, "@content-collections/")
  ) {
    return "content-collections";
  }
  if (
    findFile(root, [
      "velite.config.ts",
      "velite.config.js",
      "velite.config.mjs",
    ]) ||
    hasDep(pkg, "velite")
  ) {
    return "velite";
  }
  if (
    findFile(root, [
      "astro.config.mjs",
      "astro.config.ts",
      "astro.config.js",
    ]) ||
    hasDep(pkg, "astro")
  ) {
    return "astro";
  }
  if (
    findFile(root, ["next.config.ts", "next.config.mjs", "next.config.js"]) ||
    hasDep(pkg, "next")
  ) {
    return "next";
  }
  if (
    findFile(root, ["vite.config.ts", "vite.config.mjs", "vite.config.js"]) ||
    hasDep(pkg, "vite")
  ) {
    return "vite";
  }
  return null;
}

function patchRemarkConfig(
  root: string,
  file: string,
  dryRun: boolean
): InitChange {
  const full = path.join(root, file);
  const current = readFileSync(full, "utf8");
  if (current.includes("@onppage/onpage/remark")) {
    return { action: "skipped", file, note: "Already imports @onppage/onpage/remark." };
  }
  const importLine = 'import remarkOnpage from "@onppage/onpage/remark";\n';
  let updated = importLine + current;
  if (/remarkPlugins\s*:\s*\[/.test(updated)) {
    updated = updated.replace(
      /remarkPlugins\s*:\s*\[/,
      "remarkPlugins: [remarkOnpage, "
    );
  }
  if (!dryRun) {
    writeFileSync(full, updated);
  }
  return {
    action: "updated",
    file,
    note: "Added @onppage/onpage/remark import and plugin.",
  };
}

function patchAstroConfig(
  root: string,
  file: string,
  dryRun: boolean
): InitChange {
  const full = path.join(root, file);
  const current = readFileSync(full, "utf8");
  if (current.includes("@onppage/onpage/astro")) {
    return { action: "skipped", file, note: "Already imports @onppage/onpage/astro." };
  }
  let updated = `import onpage from "@onppage/onpage/astro";\n${current}`;
  if (/integrations\s*:\s*\[/.test(updated)) {
    updated = updated.replace(
      /integrations\s*:\s*\[/,
      "integrations: [onpage(), "
    );
  }
  if (!dryRun) {
    writeFileSync(full, updated);
  }
  return { action: "updated", file, note: "Added @onppage/onpage/astro integration." };
}

function patchViteConfig(
  root: string,
  file: string,
  dryRun: boolean
): InitChange {
  const full = path.join(root, file);
  const current = readFileSync(full, "utf8");
  if (current.includes("@onppage/onpage/vite")) {
    return { action: "skipped", file, note: "Already imports @onppage/onpage/vite." };
  }
  let updated = `import onpage from "@onppage/onpage/vite";\n${current}`;
  if (/plugins\s*:\s*\[/.test(updated)) {
    updated = updated.replace(/plugins\s*:\s*\[/, "plugins: [onpage(), ");
  }
  if (!dryRun) {
    writeFileSync(full, updated);
  }
  return { action: "updated", file, note: "Added @onppage/onpage/vite plugin." };
}

function patchNextConfig(
  root: string,
  file: string,
  dryRun: boolean
): InitChange {
  const full = path.join(root, file);
  const current = readFileSync(full, "utf8");
  if (current.includes("@onppage/onpage/next")) {
    return { action: "skipped", file, note: "Already imports @onppage/onpage/next." };
  }
  const updated = `import { withOnpage } from "@onppage/onpage/next";\n${current.replace(
    /export default\s+([^;\n]+)/,
    "export default withOnpage($1)"
  )}`;
  if (!dryRun) {
    writeFileSync(full, updated);
  }
  return { action: "updated", file, note: "Wrapped export with withOnpage()." };
}

export function initProject(
  root: string,
  options: InitOptions = {}
): InitResult {
  const framework = options.framework ?? detectFramework(root);
  if (!framework) {
    throw new Error(
      "Could not detect Next, Astro, Vite, Fumadocs, Content Collections, or Velite."
    );
  }
  const dryRun = Boolean(options.dryRun);
  const changes: InitChange[] = [];
  const nextSteps: string[] = [];

  if (framework === "next") {
    const file = findFile(root, [
      "next.config.ts",
      "next.config.mjs",
      "next.config.js",
    ]);
    if (file) {
      changes.push(patchNextConfig(root, file, dryRun));
    }
    nextSteps.push(
      'Mount <Onpage /> from "@onppage/onpage" in your root layout in dev.'
    );
  } else if (framework === "astro") {
    const file = findFile(root, [
      "astro.config.mjs",
      "astro.config.ts",
      "astro.config.js",
    ]);
    if (file) {
      changes.push(patchAstroConfig(root, file, dryRun));
    }
    nextSteps.push("@onppage/onpage/astro injects the dev toolbar automatically.");
  } else if (framework === "vite") {
    const file = findFile(root, [
      "vite.config.ts",
      "vite.config.mjs",
      "vite.config.js",
    ]);
    if (file) {
      changes.push(patchViteConfig(root, file, dryRun));
    }
    nextSteps.push(
      'Add remarkOnpage from "@onppage/onpage/remark" to your MDX pipeline.'
    );
  } else if (framework === "fumadocs") {
    const file = findFile(root, ["source.config.ts", "source.config.mjs"]);
    if (file) {
      changes.push(patchRemarkConfig(root, file, dryRun));
    }
    const nextFile = findFile(root, [
      "next.config.ts",
      "next.config.mjs",
      "next.config.js",
    ]);
    if (nextFile) {
      changes.push(patchNextConfig(root, nextFile, dryRun));
    }
    nextSteps.push("Mount <Onpage /> in your Fumadocs RootLayout in dev.");
  } else if (framework === "content-collections") {
    const file = findFile(root, [
      "content-collections.ts",
      "content-collections.mjs",
    ]);
    if (file) {
      changes.push(patchRemarkConfig(root, file, dryRun));
    }
    nextSteps.push(
      "Mount <Onpage /> and wire the dev sidecar for your framework."
    );
  } else if (framework === "velite") {
    const file = findFile(root, [
      "velite.config.ts",
      "velite.config.js",
      "velite.config.mjs",
    ]);
    if (file) {
      changes.push(patchRemarkConfig(root, file, dryRun));
    }
    nextSteps.push(
      "Mount <Onpage /> and wire the dev sidecar for your framework."
    );
  }

  return { changes, framework, nextSteps };
}

export function runCli(argv: string[]): number {
  const args = argv.slice(2);
  const command = args[0];
  if (!command || command === "--help" || command === "-h") {
    console.log(
      "Usage: onpage init [--framework <next|astro|vite|fumadocs|content-collections|velite>] [--dry-run] [--cwd <dir>]"
    );
    return 0;
  }
  if (command !== "init") {
    console.error(`Unknown command: ${command}`);
    return 1;
  }
  let dryRun = false;
  let cwd = process.cwd();
  let framework: Framework | undefined;
  for (let i = 1; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--cwd" && args[i + 1]) {
      cwd = path.resolve(args[++i] ?? cwd);
    } else if (arg === "--framework" && args[i + 1]) {
      const val = args[++i] ?? "";
      if (!FRAMEWORKS.has(val)) {
        console.error(`Unsupported framework: ${val}`);
        return 1;
      }
      framework = val as Framework;
    }
  }
  const result = initProject(cwd, { dryRun, framework });
  console.log(`onpage init (${result.framework})${dryRun ? " [dry-run]" : ""}`);
  for (const change of result.changes) {
    console.log(`  ${change.action}: ${change.file} — ${change.note}`);
  }
  for (const step of result.nextSteps) {
    console.log(`  next: ${step}`);
  }
  return 0;
}

if (
  typeof process !== "undefined" &&
  process.argv[1] &&
  /cli\.[cm]?[jt]s$/.test(process.argv[1])
) {
  process.exitCode = runCli(process.argv);
}
