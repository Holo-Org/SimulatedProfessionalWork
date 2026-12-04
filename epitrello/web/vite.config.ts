import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [solid({ start: true })],
	test: {
		environment: "jsdom",
		setupFiles: ["./vitest-setup.ts"],
	},
});
