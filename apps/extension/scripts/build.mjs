import { build } from "vite";
import react from "@vitejs/plugin-react";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { cpSync, mkdirSync, readFileSync, writeFileSync, watch as fsWatch } from "node:fs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(root, "dist");
const watch = process.argv.includes("--watch");
const repoRoot = resolve(root, "../..");

const workspaceAlias = {
  "@understudy/domain": resolve(repoRoot, "packages/domain/src/index.ts"),
  "@understudy/shared": resolve(repoRoot, "packages/shared/src/index.ts"),
};

async function buildExtension() {
  mkdirSync(outDir, { recursive: true });

  await build({
    configFile: false,
    root,
    base: "./",
    plugins: [react()],
    resolve: { alias: workspaceAlias },
    build: {
      outDir,
      emptyOutDir: true,
      sourcemap: true,
      rollupOptions: {
        input: resolve(root, "src/popup/index.html"),
      },
    },
  });

  await build({
    configFile: false,
    root,
    resolve: { alias: workspaceAlias },
    build: {
      outDir,
      emptyOutDir: false,
      sourcemap: true,
      lib: {
        entry: resolve(root, "src/background/index.ts"),
        formats: ["es"],
        fileName: () => "background.js",
      },
      rollupOptions: {
        external: [],
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });

  await build({
    configFile: false,
    root,
    resolve: { alias: workspaceAlias },
    build: {
      outDir,
      emptyOutDir: false,
      sourcemap: true,
      lib: {
        entry: resolve(root, "src/content/index.ts"),
        name: "UnderstudyContent",
        formats: ["iife"],
        fileName: () => "content.js",
      },
      rollupOptions: {
        external: [],
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });

  const manifest = JSON.parse(
    readFileSync(resolve(root, "manifest.json"), "utf8"),
  );
  manifest.action.default_popup = "src/popup/index.html";
  writeFileSync(
    resolve(outDir, "manifest.json"),
    JSON.stringify(manifest, null, 2),
  );
  mkdirSync(resolve(outDir, "icons"), { recursive: true });
  cpSync(resolve(root, "public/icons"), resolve(outDir, "icons"), {
    recursive: true,
  });
}

let building = false;
let queued = false;

async function run() {
  if (building) {
    queued = true;
    return;
  }
  building = true;
  try {
    console.log("[extension] building…");
    await buildExtension();
    console.log(
      "[extension] dist ready — load apps/extension/dist in chrome://extensions",
    );
  } catch (error) {
    console.error(error);
    if (!watch) process.exit(1);
  } finally {
    building = false;
    if (queued) {
      queued = false;
      await run();
    }
  }
}

await run();

if (watch) {
  fsWatch(resolve(root, "src"), { recursive: true }, () => {
    void run();
  });
  fsWatch(resolve(root, "manifest.json"), () => {
    void run();
  });
  console.log("[extension] watching src/ …");
}
