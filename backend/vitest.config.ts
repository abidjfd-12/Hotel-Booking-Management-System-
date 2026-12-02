import {defineConfig} from "vitest/config";
export default defineConfig({
  css:{postcss:{plugins:[]}},
  test:{environment:"node",include:["src/tests/**/*.test.ts"],testTimeout:20000,hookTimeout:20000}
});
