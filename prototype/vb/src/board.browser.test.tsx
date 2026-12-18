import { render } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Board } from "./board";

const lists = () =>
	Object.fromEntries(
		[...document.querySelectorAll<HTMLElement>("[data-list]")].map((u) => [
			u.dataset.list,
			[...u.children].map((c) => c.textContent!.trim()),
		]),
	);

test("a card dragged by mouse to another list moves in the store and the DOM", async () => {
	const errors: unknown[] = [];
	const onError = (e: ErrorEvent) => errors.push(e.message);
	window.addEventListener("error", onError);
	if (import.meta.env.VITE_NORESTORE) (globalThis as { NORESTORE?: boolean }).NORESTORE = true;
	render(() => <Board />);

	const steps = Number(import.meta.env.VITE_DRAG_STEPS ?? 15);
	await userEvent.dragAndDrop(page.getByTestId("card-A1"), page.getByTestId("card-B2"), {
		targetPosition: { x: 20, y: 8 },
		steps,
	});

	const expected = { l1: ["A2", "A3"], l2: ["B1", "A1", "B2"], l3: ["C1", "C2", "C3"] };
	await expect.poll(() => JSON.parse(page.getByTestId("state").element().textContent!)).toEqual(expected);
	expect(lists()).toEqual(expected);
	expect(errors).toEqual([]);

	// The user guide's screenshot, from the same run.
	const shot = await page.getByTestId("list-l2").screenshot({ path: "../screenshots/list-doing.png" });
	console.log("screenshot:", shot);
	await page.screenshot({ path: "../screenshots/board.png" });
	window.removeEventListener("error", onError);
});
