import { createStore, For, onSettled, createEffect, snapshot } from "solid-js";
import { render } from "@solidjs/web";
import {
	DragDropManager,
	Droppable,
	Feedback,
	KeyboardSensor,
	PointerActivationConstraints,
	PointerSensor,
} from "@dnd-kit/dom";
import { isSortable, Sortable } from "@dnd-kit/dom/sortable";

const LISTS = [
	{ id: "l1", title: "To do" },
	{ id: "l2", title: "Doing" },
	{ id: "l3", title: "Done" },
];

const [store, setStore] = createStore<Record<string, string[]>>({
	l1: ["A1", "A2", "A3"],
	l2: ["B1", "B2"],
	l3: ["C1", "C2", "C3"],
});

// One manager for the board. Mouse/pen: 5px distance. Touch: 250ms press-and-hold.
const manager = new DragDropManager({
	sensors: [
		PointerSensor.configure({
			activationConstraints: (event) =>
				event.pointerType === "touch"
					? [new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 })]
					: [new PointerActivationConstraints.Distance({ value: 5 })],
		}),
		KeyboardSensor,
	],
});

// Where dnd-kit's optimistic sorting found the element before the drag.
let origin: { parent: Node; next: Node | null; el: Element } | undefined;

manager.monitor.addEventListener("dragstart", (e) => {
	const el = e.operation.source?.element;
	if (el?.parentNode) origin = { parent: el.parentNode, next: el.nextSibling, el };
});

manager.monitor.addEventListener("dragend", async (e) => {
	const { source, target } = e.operation;
	const o = origin;
	origin = undefined;
	// Read everything now: dnd-kit resets these once the drag settles.
	const canceled = e.canceled;
	const sortableSource = source && isSortable(source) ? source : undefined;
	let { initialIndex: from = 0, index: to = 0, initialGroup: fromList, group: toList } = sortableSource ?? {};
	// Dropped on an (empty) list rather than on a card: append.
	if (target && !isSortable(target) && String(target.id) in store) {
		toList = target.id; to = store[String(target.id)]!.length - (fromList === toList ? 1 : 0);
	}
	// dnd-kit's Feedback plugin swaps a placeholder clone for the element when the
	// drop settles, and its optimistic sorting moved the element itself: wait for it
	// to finish, then put the element back where Solid left it, so that <For>
	// reconciles against a DOM it recognises.
	await manager.renderer.rendering;
	for (let i = 0; i < 60 && document.querySelector("[data-dnd-placeholder]"); i++)
		await new Promise((r) => requestAnimationFrame(r));
	await new Promise((r) => setTimeout(r, 0)); // after cancel's async revert too
	if (!new URLSearchParams(location.search).has("norestore") && o && (o.el.parentNode !== o.parent || o.el.nextSibling !== o.next))
		o.parent.insertBefore(o.el, o.next);
	if (canceled || !sortableSource || fromList == null || toList == null) return;
	if (fromList === toList && from === to) return;
	setStore((s) => {
		const [id] = s[String(fromList)]!.splice(from, 1);
		s[String(toList)]!.splice(to, 0, id!);
	});
});

function Card(props: { id: string; list: string; index: number }) {
	let el!: HTMLLIElement;
	let sortable: Sortable | undefined;
	onSettled(() => {
		sortable = new Sortable(
			{
				id: props.id, index: props.index, group: props.list, element: el,
				// No placeholder clone: dnd-kit keeps placeholder and element adjacent
				// with a MutationObserver, which fights Solid's own DOM updates.
				plugins: (defaults) => [...defaults, Feedback.configure(new URLSearchParams(location.search).has("fbmove") ? { feedback: "move", dropAnimation: null } : { dropAnimation: null })],
			},
			manager,
		);
		return () => sortable?.destroy();
	});
	// Keep dnd-kit's idea of index/group in step with the store.
	createEffect(
		() => [props.index, props.list] as const,
		([index, group]) => {
			if (sortable) { sortable.index = index; sortable.group = group; }
		},
	);
	return (
		<li ref={el} class="card" data-card={props.id} data-testid={`card-${props.id}`}>
			{props.id}
		</li>
	);
}

function List(props: { id: string; title: string }) {
	let ul!: HTMLUListElement;
	let drop: Droppable | undefined;
	onSettled(() => {
		drop = new Droppable({ id: props.id, element: ul, collisionPriority: 3, accept: () => store[props.id]!.length === 0 }, manager);
		drop.disabled = store[props.id]!.length > 0;
		return () => drop?.destroy();
	});
	// Only a target while empty: otherwise it pollutes the keyboard sensor's
	// "closest droppable below/above" search.
	createEffect(
		() => store[props.id]!.length === 0,
		(empty) => { if (drop) drop.disabled = !empty; },
	);
	return (
		<section class="list" data-testid={`list-${props.id}`}>
			<h2>{props.title}</h2>
			<ul ref={ul} data-list={props.id}>
				<For each={store[props.id]}>
					{(id, i) => <Card id={id} list={props.id} index={i()} />}
				</For>
			</ul>
		</section>
	);
}

function App() {
	return (
		<>
			<div class="board">
				<For each={LISTS}>{(l) => <List id={l.id} title={l.title} />}</For>
			</div>
			<pre id="state">{JSON.stringify(store)}</pre>
			<style>{`
				body{font:14px sans-serif;margin:16px}
				.board{display:flex;gap:16px}
				.list{width:200px;background:#eee;padding:8px;border-radius:6px}
				.list ul{list-style:none;margin:0;padding:0;min-height:60px}
				.card{background:#fff;border:1px solid #999;padding:10px;margin:6px 0;border-radius:4px;touch-action:manipulation;user-select:none}
				.card:focus-visible{outline:3px solid #36f}
			`}</style>
		</>
	);
}

render(() => <App />, document.getElementById("root")!);
