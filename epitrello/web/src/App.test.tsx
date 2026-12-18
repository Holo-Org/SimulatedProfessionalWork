import { render } from "@solidjs/testing-library";
import { afterEach, expect, test, vi } from "vitest";
import App from "./App";

afterEach(() => {
	vi.unstubAllGlobals();
});

test("the root path shows the home page inside the main landmark", async () => {
	vi.stubGlobal(
		"fetch",
		vi.fn(async () => Response.json({ status: "ok" })),
	);
	const { findByRole } = render(() => <App />);
	const main = await findByRole("main");
	expect(main).toContainElement(
		await findByRole("heading", { level: 1, name: "EpiTrello" }),
	);
});
