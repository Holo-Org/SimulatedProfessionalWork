# Does `@dnd-kit/dom` move cards in a Solid 2 web app?

Research date: 2026-12-18. For EpiTrello's [How does a card move from list to list?](https://github.com/Holo-Org/SimulatedProfessionalWork/issues/54).

## Verdict

**Yes, by mouse, by a touch press-and-hold and by keyboard, once the moved element is put back
where Solid left it before the store is written.** No drag-and-drop library written for Solid
works on Solid 2.0.4, so `@dnd-kit/dom`, dnd-kit's layer with no framework, is used directly
through Solid 2's refs. In a prototype driven by Playwright in headless Chromium, every scenario
below kept the Solid store and the DOM in agreement, with no console error or warning, Solid 2's
development diagnostics included.

`@dnd-kit/dom` is pre-1.0: 0.5.4 was published on 2026-12-12 and a 0.6.0 beta on 2026-12-17
(`sources/npm/dnd-kit_dom.times.json`).

## Sources

Everything cited is archived under `sources/`:

- `sources/dnd-kit/`: dnd-kit's documentation, from `apps/docs/docs/` of
  [clauderic/dnd-kit](https://github.com/clauderic/dnd-kit) (MIT), at the commit in
  `sources/COMMITS`.
- `sources/pragmatic-drag-and-drop/`: the README and two documentation pages of
  [atlassian/pragmatic-drag-and-drop](https://github.com/atlassian/pragmatic-drag-and-drop)
  (Apache 2.0), at the commit in `sources/COMMITS`. The accessibility page is the source of
  [the published guidelines](https://atlassian.design/components/pragmatic-drag-and-drop/accessibility-guidelines).
- `sources/npm/`: each package's metadata, as the npm registry serves it.
- `sources/solid-js-2.0.4/`: Solid 2.0.4's `CHEATSHEET.md`, its `package.json` and the root of its
  types, as installed in EpiTrello's web app.

`measure/adapters.sh` fetched the npm metadata and listed what each Solid library imports, into
`measure/adapters.out`. `prototype/` is the prototype, and `measure/prototype-run.out` the output of
its Playwright suite.

## Libraries written for Solid

Each declares Solid 1 as its peer (`measure/adapters.out`). Solid 2 moved `solid-js/web` to
`@solidjs/web` and `solid-js/store` into `solid-js`, replaced `mergeProps`, `splitProps` and
`onMount` with `merge`, `omit` and `onSettled`, and dropped `batch` and the `on` helper
(`sources/solid-js-2.0.4/CHEATSHEET.md`, "What changed from 1.x"):

- `@dnd-kit/solid` 0.5.4, and its 0.6.0 beta: peer `solid-js ^1.8.0`. It imports `solid-js/web`,
  `splitProps`, `on` and `batch`. Its quick start says it "requires SolidJS 1.8 or later"
  (`sources/dnd-kit/solid_quickstart.mdx`) and says nothing of Solid 2.
- `@thisbeyond/solid-dnd` 0.7.5, last published in November 2023: peer `solid-js ^1.5`. It imports
  `solid-js/store`, `solid-js/web`, `mergeProps`, `onMount` and `batch`.
- `solid-sortablejs` 2.1.8: peer `^1.6.0`. It imports `solid-js/web`, `splitProps` and `onMount`.
- `solid-dnd-directive` 0.2.0: peer `^1.0.0`. It imports `onMount`.
- `@neodrag/solid` 2.3.1: peer `^1.0.0`. It imports only `onCleanup` and `createEffect`, which
  Solid 2 still exports, but calls `createEffect` with one function, where Solid 2 takes a compute
  and an apply function. It makes an element draggable, and neither its README nor its types
  mention drop targets, sorting or the keyboard.

## Libraries with no framework

- **`@dnd-kit/dom` 0.5.4** depends only on dnd-kit's other packages, and `@dnd-kit/state` on
  `@preact/signals-core` (`sources/npm/`). Its quick start builds with "plain JavaScript"
  (`sources/dnd-kit/quickstart.mdx`). Its pointer sensor "handles mouse, touch, and pen input with
  configurable activation constraints", beside a keyboard sensor
  (`sources/dnd-kit/extend_sensors.mdx`). Its `Accessibility` plugin manages ARIA attributes and
  announces each step in a live region (`sources/dnd-kit/extend_plugins_accessibility.mdx`), and
  `Sortable` reorders elements "in a list or across multiple lists", each list being a group
  (`sources/dnd-kit/concepts_sortable.mdx`).
- **Pragmatic drag and drop 4.0.1**, by Atlassian, is a vanilla JavaScript core
  (`sources/pragmatic-drag-and-drop/05-core-package_index.mdx`) built on the browser's native drag
  and drop, claiming full support on iOS and Android (`README.md`). It does not enable accessible
  controls automatically. Its guidelines ask for buttons and menus as the alternative to dragging,
  and recommend against arrow keys
  (`sources/pragmatic-drag-and-drop/09-accessibility-guidelines_index.mdx`, "Avoid directional
  controls"). Its accessible drag handle, `@atlaskit/pragmatic-drag-and-drop-react-accessibility`,
  is for React.
- **SortableJS 1.15.7** has no keyboard support. This was not checked against its own sources.

## What was run

`prototype/` is a Vite app: `solid-js` and `@solidjs/web` 2.0.4, `@solidjs/vite-plugin` 3.0.1, Vite
8.4.4 and `@dnd-kit/dom` 0.5.4, its other `@dnd-kit/*` packages resolving to 0.5.4
(`prototype/bun.lock`). Three lists of cards are held in a Solid store mapping each list to its
ordered card ids, rendered with `<For>`, with the store printed as JSON beside them. Playwright
1.64.1 from nixpkgs drove headless Chromium (`prototype/pw/run.cjs`, run by `prototype/pw/go.sh`).
Touch was emulated with the DevTools protocol's `Input.dispatchTouchEvent` in a context with touch,
which reached the page as `pointerType: "touch"`. `prototype/control.html` is the same board with
dnd-kit and no Solid.

From `measure/prototype-run.out`:

| Scenario | Result |
| --- | --- |
| Mouse: a card to the second position of another list | Store and DOM agree |
| Mouse: a card lower in its own list | Store and DOM agree |
| Mouse: a card onto an empty list | Store and DOM agree, once the list is a droppable of its own |
| Touch: a quick swipe with no hold | The card stays where it was |
| Touch: held 450 ms, then dragged to another list | Store and DOM agree |
| Keyboard: Space, arrows, Space, across lists | Store and DOM agree |
| Keyboard: Enter, Down, Enter, within a list | Store and DOM agree |
| Keyboard: Space, Left, Escape | Nothing moves |
| Console | No error or warning |

With the keyboard, dnd-kit gives each card `tabindex=0`, `role=button` and
`aria-roledescription=draggable`, and announces each step in a polite live region: "Picked up
draggable item A1.", "Draggable item A1 was dropped over droppable target A1", "Dragging was
cancelled. …". The default announcements name element ids; the plugin's `announcements` option
replaces them.

The first arrow key after a pickup sometimes moved the card one place down whatever its
direction. `control.html`, with no Solid, did the same, so it is dnd-kit's behaviour.

## The friction with Solid

During a drag, dnd-kit's sortable plugin moves the real card elements to show where they would
land, and swaps in a placeholder clone. Solid's `<For>` does not know the elements moved. With the
store written straight after a move across lists (`?norestore`), the DOM read `[B1, A1, A1, B2]`
while the store read `[B1, A1, B2]`.

What worked was to wait until dnd-kit has finished, put the element back where it was when the
drag started, and only then write the store (`prototype/src/main.tsx`):

```ts
manager.monitor.addEventListener("dragstart", (e) => {
	const el = e.operation.source?.element;
	if (el?.parentNode) origin = { parent: el.parentNode, next: el.nextSibling, el };
});

manager.monitor.addEventListener("dragend", async (e) => {
	// Read the source's initialIndex, index, initialGroup and group now:
	// dnd-kit resets them once the drop settles.
	await manager.renderer.rendering;
	while (document.querySelector("[data-dnd-placeholder]"))
		await new Promise((r) => requestAnimationFrame(r));
	await new Promise((r) => setTimeout(r, 0)); // after a cancel's revert too
	origin.parent.insertBefore(origin.el, origin.next);
	if (e.canceled) return;
	setStore((s) => {
		const [id] = s[fromList].splice(from, 1);
		s[toList].splice(to, 0, id);
	});
});
```

The rest of the glue:

- One `DragDropManager` per board, with `PointerSensor.configure` giving touch a
  `PointerActivationConstraints.Delay` (250 ms, 5 px of tolerance) and other pointers a 5 px
  `Distance`, and `KeyboardSensor`.
- Each card creates its `Sortable` (its group being its list) in `onSettled` and destroys it in the
  cleanup `onSettled` returns; a two-argument `createEffect` keeps the sortable's `index` and
  `group` in step with the store.
- Each list's `<ul>` is a `Droppable` with a higher `collisionPriority`, enabled only while the list
  is empty: otherwise the keyboard sensor's search for the nearest target finds it.
- The `Feedback` plugin keeps its placeholder, with `dropAnimation: null`. Its `feedback: "move"`
  mode, which has no placeholder, made keyboard moves erratic (`?fbmove`).

## Not verified

- Real touch hardware, and scrolling a list or the board while dragging.
- What a screen reader says, beyond the live region's text.
- Browsers other than Chromium.
- Long lists and auto-scroll.
- Drop animations, which were off.
- How `@dnd-kit/solid` handles the moved elements on Solid 1.
