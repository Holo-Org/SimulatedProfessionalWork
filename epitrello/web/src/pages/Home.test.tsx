import { render } from "@solidjs/testing-library";
import { afterEach, expect, test, vi } from "vitest";
import Home from "./Home";

afterEach(() => {
	vi.unstubAllGlobals();
});

function answerHealth(status: number, body: unknown) {
	vi.stubGlobal(
		"fetch",
		vi.fn(async () =>
			Response.json(body, {
				status,
				headers: { "content-type": "application/json" },
			}),
		),
	);
}

test("the home page names the application", () => {
	answerHealth(200, { status: "ok" });
	const { getByRole } = render(() => <Home />);
	expect(getByRole("heading", { level: 1 })).toHaveTextContent("EpiTrello");
});

test("the home page shows what the server answered", async () => {
	answerHealth(200, { status: "ok" });
	const { findByText } = render(() => <Home />);
	expect(await findByText("Server: ok")).toHaveAttribute("role", "status");
	expect(fetch).toHaveBeenCalledWith(
		expect.stringMatching(/\/health$/),
		expect.objectContaining({ method: "GET" }),
	);
});

test("the home page shows the status of a server error", async () => {
	answerHealth(503, { status: "down" });
	const { findByText } = render(() => <Home />);
	expect(await findByText("Server: error 503")).toBeInTheDocument();
});

test("the home page shows a server it cannot reach as unavailable", async () => {
	vi.stubGlobal(
		"fetch",
		vi.fn(async () => {
			throw new TypeError("Failed to fetch");
		}),
	);
	const { findByText } = render(() => <Home />);
	expect(await findByText("Server: error 503")).toBeInTheDocument();
});
