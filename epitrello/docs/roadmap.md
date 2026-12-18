# Roadmap

Delivery plan for EpiTrello, from its first defence, D06, to the end of B-PRO-500. This file is the
only place dates belong.

EpiTrello is the Trello clone from the module's catalogue, which asks for three things: boards that
organise cards, cards assignable to users, and cards that move as the work progresses. In this
project's words ([glossary](../CONTEXT.md)), a card moves from list to list on its board.

## Calendar

Working days are **Thursdays and Fridays**, with a third day in a week that needs it. The Christmas
and New Year weeks get one day each, on any day of that week. Defences are on Friday mornings,
between about 09:00 and 12:00 depending on the order of students, so a defence day is half a working
day.

| Sprint | Window | Working days | Defence |
|---|---|---|---|
| 6 | 04/12 | the setup, before the defence | **D06** 04/12 |
| 7 | 07/12 – 20/12 | 10/12, 11/12, 17/12, half of 18/12 | **D07** 18/12 |
| 8 | 21/12 – 03/01 | one day in each holiday week | **D08** unscheduled ⚠️ |
| 9 | 04/01 – 17/01 | 07/01, 08/01, 14/01, half of 15/01 | **D09** 15/01 |
| 10 | 18/01 – 31/01 | 21/01, 22/01, 28/01, half of 29/01 | **D10** ~29/01 ⚠️ |

That is about twelve and a half working days from D07 to D10.

⚠️ **D08 is not scheduled.** The fortnightly rhythm would put it on 01/01, New Year's Day; its date
will be set after the holidays.

⚠️ **D10's date is not confirmed.** The fortnightly rhythm puts it on 29/01, and the end of the
project follows from it.

## Scope commitment

- **MVP — guaranteed, at D09.** What the catalogue asks for. A user signs in and organises their
  work into boards of lists holding cards. They share a board with other users, who become its
  members. A card is assigned to members and moved from list to list, and everything is still there
  the next day.
- **Committed beyond the MVP, at D10.** Delivery: whatever slipped, the user guide complete, and
  EpiTrello deployed and built from a fresh clone.
- **Extras, in order, only once the MVP holds.** Live updates, so that a change appears on every
  member's screen without a reload; labels; due dates; moving a card to another board.

## Sprints

| Sprint | Chapter | Work | What is demonstrated |
|---|---|---|---|
| 6 | Setup | The Bun workspace, the Solid 2 web app, the Elysia 2 server, the Nix toolchain, the checks in CI, this roadmap and the first decisions | A project that builds, tests and checks itself on every pull request, and a plan to the end |
| 7 | Walking skeleton, deployed | Nix packages for the web app and the server, the checks as flake checks, coverage gated through Codecov, a NixOS module and its deployment, the web app calling the server through Eden | A page served by the deployed host, showing what the server answered |
| 8 | EpiTrello for one person | Accounts and sign-in; creating, showing, renaming and deleting boards, lists and cards; persistence | One user organises their work, signs out, and finds it again |
| 9 | **MVP — shared boards** | Moving cards and lists, by dragging and from their menus; then members: sharing a board with another user, assigning a card to members; demo data for the defences | A card moving from list to list, and two users working on one board |
| 10 | Buffer and delivery | Whatever slipped, the Elysia upgrade, the host's nightly snapshot of the database, the user guide, the extras in order | Everything, from a fresh clone |

**A feature is done once the user guide describes it**: a how-to guide for each thing a user does with
it, its rules in the reference, and an explanation of each way it departs from Trello. The guide
grows with each sprint rather than being written at the end.

**The decisions come before the code they shape.** What the MVP depends on but is not yet decided
(storage, accounts, drag and drop, the API's contract, where the guide lives, how deployment works)
is tracked as a wayfinder map: one issue, whose sub-issues are each a research, prototype, grilling
or task ticket, worked before the feature that needs it.

## Risks

| Risk | Mitigation |
|---|---|
| Solid 2 is weeks old, and Elysia 2 is a release candidate | Each gets a prototype ticket before features rest on it. Versions are pinned by the lockfile, Elysia's exactly, and Elysia 1.4 is the fallback ([ADR 0001](adr/0001-solid-2-and-elysia-2-on-bun.md)) |
| Sprint 8 has two days for the largest chapter | Moving cards and lists waits for sprint 9, so sprint 8 holds accounts, and boards, lists and cards without moving them. A third day in a holiday week when needed. What still slips moves into sprint 9 ahead of moving, since everything after needs what sprint 8 builds |
| Sprint 9 holds moving as well as members | Moving comes first, then members; sprint 10's buffer takes what slips |
| The deployment host is not known yet | Its details are a task of their own on the map, which blocks the deployment work, not the rest of sprint 7 |
| D08's and D10's dates are not set | Each defence states what the next will show, whatever its date |
| Versions drift between machines | Nix pins the toolchain and `bun.lock` pins the packages, identically on the Mac and in CI ([ADR 0002](adr/0002-flake-at-the-root.md)) |
| Scope creep toward Trello's whole feature set | The extras come in a fixed order, only after the MVP; anything else is written down, not started |
| Solo, with no one to catch a bad decision | Decisions are recorded as ADRs when they are made, and the map makes each open one visible before it is built on |

## Working method

Solo, but run as if contributing to someone else's project, under the organisation's conventions:
one initiative for EpiTrello, one epic per defence, and a task per pull request. Each defence closes
by stating what the next one will show.
