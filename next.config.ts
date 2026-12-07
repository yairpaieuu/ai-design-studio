import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Hostinger build containers block loopback 127.0.0.1 child-process TCP sockets
    // and enforce strict NPROC limits; run Turbopack loaders & build workers in-process via worker_threads.
    turbopackPluginRuntimeStrategy: "workerThreads",
    workerThreads: true,
    cpus: 2,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
