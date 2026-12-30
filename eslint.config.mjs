import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  ...next,
  ...ts,
  {
    // Fotos vêm do banco já reduzidas (/foto/[id]); o otimizador do Next não ajudaria.
    rules: { "@next/next/no-img-element": "off" },
  },
  {
    // Componentes de tela não falam com o banco: isso fica em src/lib.
    files: ["src/components/**"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ group: ["**/lib/db*", "postgres"], message: "Acesse o banco por um módulo de src/lib." }] }],
    },
  },
  { ignores: [".next/**", "next-env.d.ts"] },
];
export default config;
