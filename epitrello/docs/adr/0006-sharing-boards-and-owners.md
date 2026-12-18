# Sharing boards: members added at once, and one owner

A member shares a board by typing another user's username, and that user is a member at once,
with no invitation to accept. Every member works on the board as an equal, except its owner: the
user who created it, who alone may delete it or remove another member, and who cannot leave it. A
card is assigned to any number of the board's members.

Deletion is permanent ([ADR 0003](0003-sqlite-through-drizzle.md)), so a board that any member
could delete could be lost to one click by anyone it was shared with. Keeping that one action, and
removing others, with the user who created the board protects it with a single column rather than
a system of roles. EpiTrello sends no mail and has no notifications
([ADR 0004](0004-usernames-passwords-and-sessions-in-house.md)), so an invitation would need an
inbox that nothing else uses.

## The rules

- **Sharing**: a member types a username, in any case. EpiTrello shows the matching display name
  to confirm, or says no such user exists; there is no search of users. The user is a member at
  once and is not told. Sharing with an existing member changes nothing and says so. A board has
  no limit on its members.
- **The owner** is the member who created the board, from its creation, and never changes. Only
  the owner deletes the board or removes another member. Every member renames the board, shares
  it, and creates, edits, moves and deletes its lists and cards.
- **Leaving and removing**: any member but the owner may leave at any time; the owner cannot, so
  a board always has a member. A member who leaves or is removed stops being an assignee of every
  card on the board. Sharing the board with them again restores the membership, not those
  assignments.
- **Assigning**: a card has any number of assignees, none included, each a member of its board.
  Any member assigns or unassigns any member, themselves included. Assigning a user who is not a
  member is refused.
- **What others see**: a board, list or card on a board the user is not a member of answers 404,
  exactly as one that does not exist. A user's boards are the boards they are a member of. No
  board is public or read-only.
- **The server's check**: every query that reads or writes a board, list or card joins its board
  to its members with the signed-in user, through one helper per resource, so a missing row and a
  board the user is not a member of give the same empty result. An owner-only action by a member
  who is not the owner answers 403, since that member already sees the board. Each route has a
  test that a non-member gets the 404.
- **Showing members**: wherever EpiTrello lists a board's members, it shows each display name with
  `@username` beside it, since display names need not be unique. A card shows its assignees'
  display names alone.

## Considered options

- **An invitation to accept or decline**: a pending state, an inbox in the web app, and routes to
  accept and decline, in a sprint of four days. Its one benefit, not being put on an unwanted
  board, is covered by leaving it. Atlassian's course describes members who have been invited and
  not yet accepted, while older answers from its staff say an existing user is added directly; how
  today's Trello behaves was not established.
- **Every member equal**, deleting the board and removing anyone included: one member could
  destroy everyone's work for good.
- **Trello's admins and normal members**, where an admin promotes others and a board keeps at
  least one admin ([Trello's permissions](https://support.atlassian.com/trello/docs/changing-permissions-on-a-board)):
  a role per membership, an action to promote, and the rule that the last admin cannot leave,
  where one owner gives the same protection.
- **Handing on ownership**, or passing it on its own to the longest-standing member when the
  owner leaves: an action and a dialog more, or an owner nobody chose. Accounts cannot be deleted,
  so an owner never goes missing.
- **A search of users by username or display name**: any signed-in user could list every account.
  Looking up one exact username reveals nothing that signing up does not.
- **Keeping a removed member's assignments**, hidden: an assignee who is not a member, against
  the glossary.
- **A check before each handler**, through an Elysia macro: a second query, and one that every
  route has to aim at its board first, a card through its list.
- **404 for owner-only actions**, as for non-members: it hides from a member an action whose
  board they can already see, and leaves the web app unable to say why it was refused.

## Consequences

- The owner is a column of the board, and members and assignees are tables of their own, with
  foreign keys that delete them with their board or card.
- Anyone who knows a username can put that user on a board they did not ask for; leaving is the
  way out.
- An owner who wants out of a board that others still use can only delete it. Handing on
  ownership can come after the MVP without changing the data already kept.
- A removed member is not told: their board answers 404 at their next request.
- The user guide explains the two ways this departs from Trello: a user is a member at once, and
  a board has one fixed owner rather than admins.
