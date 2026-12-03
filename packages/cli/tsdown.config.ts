import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: "esm",
  platform: "node",
  target: "node24",
  dts: false,
  clean: true,
  // Templates and workflows are read at runtime from dist/assets.
  copy: ["workflows", "templates/es", "templates/en"].map((dir) => ({
    from: `../core/assets/${dir}/*.md`,
    to: `dist/assets/${dir}`,
  })),
});
