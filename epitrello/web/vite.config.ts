import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => ({
	plugins: [solid({ start: true })],
	server:
		mode === "test"
			? {
					fs: {
						// Vite's defaults without "**/.git/**": in a git checkout, jj-vet's
						// isolated copies live under .git/.
						deny: [
							".env",
							".env.*",
							"*.{crt,pem,key,p12,pfx,cer,der}",
							".npmrc",
							".yarnrc.yml",
						],
					},
				}
			: {},
	test: {
		environment: "jsdom",
		setupFiles: ["./vitest-setup.ts"],
		coverage: {
			provider: "v8",
			include: ["src/**"],
			reporter: ["text", "lcov"],
		},
	},
}));
