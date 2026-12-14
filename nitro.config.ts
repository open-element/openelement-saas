import { fileURLToPath } from "node:url";

// Both build scripts verify this snapshot with the installed oe CLI first.
const publicDir = fileURLToPath(new URL("./dist-public", import.meta.url));

export default defineNitroConfig({
  serverDir: "server",
  publicAssets: [{ dir: publicDir }],
  modules: [
    ({ options }) => {
      // Nitro also discovers source public/ directories. Package only the verified build.
      options.publicAssets = options.publicAssets.filter(({ dir }) => dir === publicDir);
    },
  ],
  output: {
    dir: process.env.SAAS_OUTPUT === "workers" ? ".output-workers" : ".output-node",
  },
  compatibilityDate: "2026-08-31",
  cloudflare: {
    nodeCompat: true,
  },
});
