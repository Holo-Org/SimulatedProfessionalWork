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

**User guide**:
The pages that tell a user how to use EpiTrello, feature by feature.
_Avoid_: manual, help, documentation, docs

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

**Position**:
A card's place in its list, counted from the top, or a list's place on its board, counted from
the left.
_Avoid_: index, rank, order (for one card's place)

**Moving**:
Changing a card's list or its position in its list, or a list's position on its board, whichever
way the user does it. Dragging is one way of moving.
_Avoid_: drag, drop, reorder (for the act itself)

**Deletion**:
Removing a board, list or card for good, with everything it holds. Unlike Trello, EpiTrello has
no archive to restore it from.
_Avoid_: archive, close (a board)

### People

**User**:
A person with an EpiTrello account, which anyone may create for themselves.
_Avoid_: account (that is what a user has)

**Username**:
The name a user signs in with and is found by, unique across EpiTrello. Unlike Trello, a user
has no email address: nothing in EpiTrello sends mail.
_Avoid_: login, handle, email

**Display name**:
The name EpiTrello shows for a user, on the cards they are assigned to and among a board's
members. It need not be unique.
_Avoid_: full name, nickname

**Signing up**, **signing in**, **signing out**:
Creating an account; proving to EpiTrello who you are, with your username and password; and
ending a session.
_Avoid_: register, log in, log out, login

**Session**:
One browser's signed-in stay, from signing in until signing out or until it expires.
_Avoid_: login, token

**Member**:
A user with access to a board, and the only kind of user a card on that board can be assigned
to. To anyone else, the board does not exist.
_Avoid_: collaborator, participant, user (for this role)

**Owner**:
The member who created a board, and the only one who may delete it or remove another member.
_Avoid_: admin, creator

**Sharing**:
Making a user a member of a board, by their username. They are a member at once, with nothing to
accept.
_Avoid_: invite, invitation

**Leaving**, **removing**:
A member other than the owner ending their own membership of a board, and the owner ending
another member's. Either way, they stop being an assignee of the board's cards.
_Avoid_: kick, quit, unshare

**Assignee**:
A member a card is assigned to. A card has any number of assignees, none included.
_Avoid_: owner (of a card), responsible
