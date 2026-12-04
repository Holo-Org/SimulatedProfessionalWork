import { render } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import Home from "./Home";

test("the home page names the application", () => {
	const { getByRole } = render(() => <Home />);
	expect(getByRole("heading", { level: 1 })).toHaveTextContent("EpiTrello");
});
