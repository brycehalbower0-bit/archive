import { build as esbuild } from "esbuild";
import { build as viteBuild } from "vite";
import { cp, rm, readFile } from "fs/promises";

// server deps to bundle to reduce openat(2) syscalls
// which helps cold start times
const allowlist = [
  "date-fns",
  "express",
  "express-session",
  "memorystore",
  "nanoid",
  "ws",
  "zod",
];
// Note: bcryptjs is intentionally NOT in allowlist so it's external and available via require() in production

async function buildAll() {
  await rm("dist", { recursive: true, force: true });

  console.log("building client...");
  await viteBuild();

  await cp("client/susan_site", "dist/client/susan_site", { recursive: true });
  await cp("client/misfit_games", "dist/client/misfit_games", { recursive: true });

  console.log("building server...");
  const pkg = JSON.parse(await readFile("package.json", "utf-8"));
  const allDeps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ];
  const externals = allDeps.filter((dep) => !allowlist.includes(dep));

  await esbuild({
    entryPoints: ["server/index.ts"],
    platform: "node",
    bundle: true,
    format: "cjs",
    outfile: "dist/index.cjs",
    define: {
      "process.env.NODE_ENV": '"production"',
    },
    minify: true,
    external: [...externals, "bcryptjs", "ws"], // Ensure bcryptjs and ws are external (ws has optional native deps)
    logLevel: "info",
    // Exclude vite-related code from production build since it's only used in development
    // The conditional import in server/index.ts already handles this, but explicit exclusion helps
  });
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
