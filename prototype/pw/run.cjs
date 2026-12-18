const { chromium } = require("playwright");
const URL = "http://127.0.0.1:64417/";
const logs = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fresh(browser, { q = "", ...copts } = {}) {
	const ctx = await browser.newContext({ viewport: { width: 900, height: 600 }, ...copts });
	const page = await ctx.newPage();
	page.on("console", (m) => { if (["error", "warning"].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`); });
	page.on("pageerror", (e) => logs.push(`[pageerror] ${e.message}`));
	await page.goto(URL + q);
	await page.waitForSelector('[data-testid="card-A1"]');
	await sleep(300);
	return { ctx, page };
}
const dom = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-list]")].map((u) => [u.dataset.list, [...u.children].map((c) => c.textContent.trim())])));
const json = (page) => page.evaluate(() => JSON.parse(document.getElementById("state").textContent));
async function report(name, page, expect) {
	const d = await dom(page), j = await json(page);
	const agree = JSON.stringify(d) === JSON.stringify(j);
	const ok = expect ? JSON.stringify(j) === JSON.stringify(expect) : null;
	const junk = await page.evaluate(() => [...document.querySelectorAll(".card")].filter((c) => c.getAttribute("style") || [...c.attributes].some((a) => a.name.startsWith("data-dnd"))).map((c) => c.textContent + ":" + c.getAttribute("style") + "|" + [...c.attributes].map(a=>a.name).filter(n=>n.startsWith("data-dnd"))));
	console.log(`${name}\n  store: ${JSON.stringify(j)}\n  dom:   ${JSON.stringify(d)}\n  store==dom: ${agree}  matches expected: ${ok}  leftover dnd styles/attrs: ${JSON.stringify(junk)}`);
	return { agree, ok };
}
async function box(page, id) { return page.locator(`[data-testid="card-${id}"]`).boundingBox(); }

async function mouseDrag(page, fromId, toId, frac = 0.25) {
	const a = await box(page, fromId), b = await box(page, toId);
	const sx = a.x + a.width / 2, sy = a.y + a.height / 2;
	const tx = b.x + b.width / 2, ty = b.y + b.height * frac;
	await page.mouse.move(sx, sy);
	await page.mouse.down();
	const n = 15;
	for (let i = 1; i <= n; i++) { await page.mouse.move(sx + ((tx - sx) * i) / n, sy + ((ty - sy) * i) / n); await sleep(20); }
	await sleep(200);
	await page.mouse.up();
	await sleep(700);
}

async function touchDrag(page, cdp, fromId, toId, frac, holdMs, stepMs) {
	const a = await box(page, fromId), b = await box(page, toId);
	const sx = a.x + a.width / 2, sy = a.y + a.height / 2;
	const tx = b.x + b.width / 2, ty = b.y + b.height * frac;
	const pt = (x, y) => [{ x, y, id: 1 }];
	await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pt(sx, sy) });
	await sleep(holdMs);
	const n = 15;
	for (let i = 1; i <= n; i++) {
		await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pt(sx + ((tx - sx) * i) / n, sy + ((ty - sy) * i) / n) });
		await sleep(stepMs);
	}
	await sleep(200);
	await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
	await sleep(700);
}

const live = (page) => page.evaluate(() => [...document.querySelectorAll("[aria-live]")].map((e) => ({ role: e.getAttribute("role"), live: e.getAttribute("aria-live"), id: e.id, text: e.textContent })));

(async () => {
	const browser = await chromium.launch();
	const R = {};
	const init = { l1: ["A1", "A2", "A3"], l2: ["B1", "B2"], l3: ["C1", "C2", "C3"] };

	for (const [label, q] of [["restore on (default)", ""], ["restore OFF (?norestore)", "?norestore"]]) {
		console.log(`\n===== ${label} =====`);
		const { ctx, page } = await fresh(browser, { q });
		await mouseDrag(page, "A1", "B2", 0.25);
		R["1 " + label] = await report("1 mouse A1 -> list2 pos2", page, { l1: ["A2", "A3"], l2: ["B1", "A1", "B2"], l3: init.l3 });
		await mouseDrag(page, "C1", "C3", 0.8);
		R["2 " + label] = await report("2 mouse reorder C1 -> after C3", page, { l1: ["A2", "A3"], l2: ["B1", "A1", "B2"], l3: ["C2", "C3", "C1"] });
		// extras: move into an empty list, then back
		await mouseDrag(page, "B1", "A2", 0.8);
		await report("2b mouse B1 -> lower half of A2 (list 1)", page, undefined);
		if (!q) {
			// empty list: move B2 then A1 (l2 = [A1,B2]) out to list 3, then drop onto the empty list 2
			await mouseDrag(page, "B2", "C3", 0.25);
			await mouseDrag(page, "A1", "C3", 0.25);
			await report("2c l2 emptied (expect l2 = [])", page);
			await mouseDrag(page, "C3", "A2", 0.5);
			const lb = await page.locator('[data-list="l2"]').boundingBox();
			await report("2d C3 -> A2 first (sanity)", page);
			// now drop a card onto the empty list 2
			const a = await box(page, "A2"); const sx = a.x + a.width/2, sy = a.y + a.height/2;
			await page.mouse.move(sx, sy); await page.mouse.down();
			for (let i = 1; i <= 15; i++) { await page.mouse.move(sx + ((lb.x + lb.width/2 - sx) * i)/15, sy + ((lb.y + 20 - sy) * i)/15); await sleep(20); }
			await sleep(200); await page.mouse.up(); await sleep(700);
			R["2e empty-list drop"] = await report("2e drag A2 onto the empty list 2", page);
		}
		await ctx.close();
	}

	console.log("\n===== 3 touch (CDP Input.dispatchTouchEvent, hasTouch context) =====");
	{
		const { ctx, page } = await fresh(browser, { hasTouch: true });
		const cdp = await ctx.newCDPSession(page);
		const types = [];
		await page.exposeFunction("__pt", (t) => types.push(t));
		await page.evaluate(() => document.addEventListener("pointerdown", (e) => window.__pt(e.pointerType), true));
		await touchDrag(page, cdp, "A1", "B2", 0.25, 0, 15); // quick: no hold, moves immediately
		R["3a quick touch drag"] = await report("3a quick drag (no hold) A1 -> B2 (expect unchanged)", page, init);
		await touchDrag(page, cdp, "A1", "B2", 0.25, 450, 15); // hold 450ms then drag
		R["3b hold touch drag"] = await report("3b hold 450ms then drag A1 -> list2 pos2", page, { l1: ["A2", "A3"], l2: ["B1", "A1", "B2"], l3: init.l3 });
		console.log("  pointerTypes seen on pointerdown:", JSON.stringify(types));
		await ctx.close();
	}

	console.log("\n===== 4 keyboard =====");
	{
		const { ctx, page } = await fresh(browser);
		const attrs = await page.evaluate(() => { const c = document.querySelector('[data-testid="card-A1"]'); return [...c.attributes].map((a) => `${a.name}=${a.value}`).join(" "); });
		console.log("  card attrs:", attrs);
		console.log("  live regions before:", JSON.stringify(await live(page)));
		await page.locator('[data-testid="card-A1"]').focus();
		await page.keyboard.press("Space"); await sleep(400);
		console.log("  live after pickup:", JSON.stringify(await live(page)));
		const snap = async (label) => { await sleep(350); console.log(`  ${label}: dom=${JSON.stringify(await dom(page))}`); };
		await page.keyboard.press("ArrowRight"); await snap("after ArrowRight");
		console.log("  live after ArrowRight:", JSON.stringify(await live(page)));
		await page.keyboard.press("ArrowUp"); await snap("after ArrowUp");
		await page.keyboard.press("ArrowRight"); await snap("after ArrowRight #2");
		console.log("  live after ArrowUp:", JSON.stringify(await live(page)));
		await page.keyboard.press("Space"); await sleep(700);
		console.log("  live after drop:", JSON.stringify(await live(page)));
		R["4 keyboard"] = await report("4 keyboard A1: Space, Right, Up, Right, Space (expect l2 = A1,B1,B2)", page, { l1: ["A2","A3"], l2: ["A1","B1","B2"], l3: init.l3 });
		// reorder within list via keyboard
		await page.locator('[data-testid="card-C1"]').focus();
		await page.keyboard.press("Enter"); await sleep(300);
		await page.keyboard.press("ArrowDown"); await sleep(400);
		await page.keyboard.press("Enter"); await sleep(700);
		await report("4b keyboard C1: Enter, Down, Enter (expect l3 = C2,C1,C3)", page, { l1: ["A2","A3"], l2: ["A1","B1","B2"], l3: ["C2","C1","C3"] });
		// cancel
		await page.locator('[data-testid="card-C2"]').focus();
		await page.keyboard.press("Space"); await sleep(300);
		await page.keyboard.press("ArrowLeft"); await sleep(400);
		await page.keyboard.press("Escape"); await sleep(700);
		await report("4c keyboard C2: Space, Left, Escape (expect unchanged vs 4b)", page, { l1: ["A2","A3"], l2: ["A1","B1","B2"], l3: ["C2","C1","C3"] });
		console.log("  live after cancel:", JSON.stringify(await live(page)));
		await ctx.close();
	}

	console.log("\nCONSOLE errors/warnings:\n" + (logs.join("\n") || "(none)"));
	await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
