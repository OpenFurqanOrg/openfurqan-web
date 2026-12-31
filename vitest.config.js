const config = {
  // Next.js provides this one itself.
  resolve: { alias: { "server-only": "next/dist/compiled/server-only/empty.js" } },
  test: {
    environment: "jsdom",
    include: ["app/**/*.test.{js,ts,tsx}", "scripts/**/*.test.mjs"],
    setupFiles: ["./vitest.setup.ts"]
  }
};

export default config;
