# Moving cards and lists: `@dnd-kit/dom`, a Move control, and whole-number positions

A card is moved by dragging it with `@dnd-kit/dom`, by mouse, by a touch press-and-hold or by
keyboard, or with a Move control in its menu. A list is moved the same ways on its board. The
server keeps each position as a whole number, renumbers in one transaction, and lets the last
move win. The web app shows a move before the server answers.

No drag-and-drop library written for Solid works on Solid 2, and `@dnd-kit/dom` is the one library with no
framework that drags by keyboard as well as by pointer. A prototype on Solid 2.0.4 moved cards by
mouse, touch and keyboard with the store and the DOM in agreement
([research](https://github.com/Holo-Org/SimulatedProfessionalWork/tree/research/dnd-kit-on-solid-2)).

## The rules

- **Dragging**: `@dnd-kit/dom` 0.5.4, pinned exactly, since it is pre-1.0. One module of the web
  app owns a board's drag manager, its sensors, and the step that puts a moved element back where
  Solid left it before the store is written; it reports a move as a card or list, a target and a
  position. Card and list components never import dnd-kit. Each upgrade of dnd-kit is a task of its
  own, checked against the prototype's scenarios.
- **Touch**: a card is dragged after a press of about 200 ms, so that a swipe still scrolls.
- **Keyboard**: dnd-kit's keyboard dragging (Space or Enter to pick up, the arrow keys, Space or
  Enter to drop, Escape to cancel). EpiTrello writes the announcements, naming the card, its list
  and its position, in English until the interface's languages are settled.
- **Move control**: each card's menu moves it to a list of its board, at a position from the first
  to the last, its current list and position preselected; each list's menu moves the list to a
  position on its board. It is the path promised to keyboard, screen-reader and touch users, and
  it does not offer another board.
- **Positions**: a whole number from 0 within a card's list, or within a list's board, with no gap.
  A move renumbers the cards or lists it shifts, in one transaction. A new card goes to the bottom
  of its list and a new list to the right of its board; deleting one closes the gap. There is no
  unique index on a list and a position: SQLite cannot defer one, and a renumbering passes through
  duplicates.
- **A move request** names the target list, for a card, and the position. The server clamps the
  position to the list, applies the move to the order it holds, and answers with the new order of
  the one or two lists the move touched. When two moves race, the last one applied wins: SQLite
  takes one write transaction at a time, so the order stays whole.
- **The server's checks**: the user is signed in and a member of the board; a card's target list is
  on its board. A card, list or board that does not exist or is not the user's answers the same 404.
- **Before the server answers**: the web app shows the move at once, through Solid 2's `action` and
  `createOptimisticStore`, then adopts the order the server returns. When the server refuses, the
  card or list goes back, a message says why, and the board is loaded again.

## Considered options

- **A Solid adapter** (`@dnd-kit/solid` 0.5.4, `@thisbeyond/solid-dnd` 0.7.5, `solid-sortablejs`,
  `@neodrag/solid`): each declares Solid 1 as its peer. All but `@neodrag/solid` import what Solid
  2 removed, and it only makes an element draggable, with no drop targets or sorting.
- **EpiTrello's own pointer events**: no dependency, but hit-testing, auto-scroll, touch and keyboard
  dragging to write. Worth trying after the MVP, behind the same module.
- **Pragmatic drag and drop 4.0.1**: mature and without a framework, but built on the browser's
  native drag and drop, with no keyboard dragging; its own guidelines prefer a menu to arrow keys.
- **SortableJS 1.15.7**: no keyboard support.
- **The Move control alone, or keyboard dragging alone**: dnd-kit gives keyboard dragging for
  nothing, and the control also serves touch and needs no drag to test.
- **A handle on each card for touch**, or **no dragging on touch**: a press-and-hold keeps the whole
  card draggable and scrolling intact.
- **Gapped numbers**, as Trello's API returns (`65535`), a midpoint per move and a renumbering
  when a gap runs out; and **fractional-index strings** such as `fractional-indexing`, one row per
  move but growing keys and a dependency. Lists are short, and renumbering one in a transaction is
  cheap and keeps the order compact.
- **A move placed after a named card**: it fails once that card has moved.
- **A version per list, refusing a stale move**: with no live updates before the extras, it would
  mostly turn harmless races into errors.
- **Waiting for the server before showing a move.**

## Consequences

- The drag module depends on dnd-kit's timing: it waits for dnd-kit's placeholder to go before
  restoring the element. An upgrade that changes it breaks moving cards, which is why upgrades are
  pinned and checked.
- Every move writes as many rows as positions it shifts.
- Two members moving cards in one list at once each see their own move, then the server's order;
  neither sees the other's until the board is loaded again.
- Vitest's jsdom has no layout, so dragging is not tested automatically: the order logic, the Move
  control and the server's move are, and dragging is checked by hand at each defence. Tests in a
  real browser are an open question.
- Moving a card to another board, an extra after the MVP, extends the Move control and the server's
  check rather than the drag module.
