import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globalSetup: "./tests/preparar-banco.ts",
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/tutti_test",
      SITE_URL: "https://loja.teste",
      MP_ACCESS_TOKEN: "token-de-teste",
      MP_WEBHOOK_SECRET: "segredo-de-teste",
    },
    // Todos os testes usam o mesmo banco.
    fileParallelism: false,
  },
});
