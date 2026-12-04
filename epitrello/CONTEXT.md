# EpiTrello

A Kanban project-management application modelled on Trello: boards of lists, holding cards
that the members of a board move from list to list as the work progresses.

## Language

### The project

**EpiTrello**:
The project: the Trello clone from the B-PRO-500 catalogue.
_Avoid_: MyTrello, my_trello

**Trello**:
The reference application. EpiTrello follows its features and behaviour as closely as it can,
so a disagreement with Trello is a decision to record, not an accident.

### Organising work

**Board**:
The space one piece of work is organised in: its lists, their cards, and its members.
_Avoid_: project, workspace. The catalogue's "movable from one board to another" means a
**List**, not a board.

**List**:
An ordered column of cards on a board, standing for one stage of progress.
_Avoid_: column, stage, lane

**Card**:
One piece of work on a list. Moving it to another list records its progress.
_Avoid_: task, ticket, item. "Task" is a planning level in the organisation's tracker.

**Deletion**:
Removing a board, list or card for good, with everything it holds. Unlike Trello, EpiTrello has
no archive to restore it from.
_Avoid_: archive, close (a board)

### People

**User**:
A person with an EpiTrello account.
_Avoid_: account (that is what a user has)

**Member**:
A user with access to a board, and the only kind of user a card on that board can be assigned
to.
_Avoid_: collaborator, participant, user (for this role)
