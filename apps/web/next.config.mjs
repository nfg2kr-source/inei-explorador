import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const nextConfig = {
  experimental: {},
  turbopack: {
    root: resolve(__dirname, "../.."),
  },
};

export default nextConfig;
