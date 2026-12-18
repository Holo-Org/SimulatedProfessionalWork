import { expect, test } from "@playwright/test";

const lists = (page: import("@playwright/test").Page) =>
	page.evaluate(() =>
		Object.fromEntries(
			[...document.querySelectorAll<HTMLElement>("[data-list]")].map((u) => [
				u.dataset.list,
				[...u.children].map((c) => c.textContent!.trim()),
			]),
		),
	);

test("a card dragged by mouse to another list moves in the store and the DOM", async ({ page }, info) => {
	const errors: string[] = [];
	page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text()); });
	if (process.env.NORESTORE) await page.addInitScript(() => { (globalThis as { NORESTORE?: boolean }).NORESTORE = true; });
	await page.goto("/");
	const a1 = page.getByTestId("card-A1");
	const b2 = page.getByTestId("card-B2");
	const a = (await a1.boundingBox())!;
	const b = (await b2.boundingBox())!;
	await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
	await page.mouse.down();
	await page.mouse.move(b.x + b.width / 2, b.y + b.height * 0.25, { steps: 15 });
	await page.mouse.up();

	const expected = { l1: ["A2", "A3"], l2: ["B1", "A1", "B2"], l3: ["C1", "C2", "C3"] };
	await expect.poll(async () => JSON.parse((await page.getByTestId("state").textContent())!)).toEqual(expected);
	expect(await lists(page)).toEqual(expected);
	expect(errors).toEqual([]);

	// The user guide's screenshot, from the same run.
	await page.screenshot({ path: info.outputPath("board.png") });
	await page.getByTestId("list-l2").screenshot({ path: "screenshots/list-doing.png" });
});
