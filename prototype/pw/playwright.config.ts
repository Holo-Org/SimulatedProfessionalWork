import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
	testDir: "tests",
	reporter: "list",
	use: { baseURL: "http://127.0.0.1:64418" },
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: "bunx vite --host 127.0.0.1 --port 64418 --strictPort",
		url: "http://127.0.0.1:64418",
		reuseExistingServer: false,
	},
});
