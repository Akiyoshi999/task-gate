import { defineConfig } from "orval";

export default defineConfig({
  taskGate: {
    input: {
      target: "../openapi/openapi.yaml"
    },
    output: {
      mode: "single",
      target: "./src/generated/client.ts",
      schemas: "./src/generated/model",
      client: "fetch",
      clean: true,
      override: {
        mutator: {
          path: "./src/mutator.ts",
          name: "customFetch"
        }
      }
    }
  }
});

