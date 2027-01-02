# Internal API

How the Django backend, React frontend, and mailer service work together

## Auth and Access

The frontend talks to Django using session cookies and CSRF protection.
Users log in with email and password.
Gate endpoints are public. Most other endpoints require an active session (IsAuthenticated), except GET /api/invites/<token>/ (requires a valid gate pass in the session or login).
Emails are rendered and written to the backend log via notifications/email.py.

## Health

GET /api/health/
Public.
200: {"status": "ok"}
503: {"status": "down", "database": "unreachable"}

## Gate

POST /api/gate/
Public.
Body: {"invite": "string", "password": "string"}
200: {"passed": true} (sets gate pass in session)
400: {"detail": "Wrong password."} (counts a failed attempt; 3 wrong attempts close the invite)
404: {"detail": "This invite link is no longer valid."}

## Auth

GET /api/auth/csrf/
Public. Sets the csrftoken cookie.
200: {"detail": "ok"}

POST /api/auth/register/
Requires gate pass in session (or login). Creates the user and logs them in.
Body: {"username": "string", "email": "string", "password": "string"}
201: {"id": 1, "username": "string", "email": "string"}
400: validation error (duplicate email/username, missing email, weak password)
403: {"detail": "Enter the daily password first."}

POST /api/auth/login/
Public.
Body: {"email": "string", "password": "string"}
200: {"id": 1, "username": "string", "email": "string"}
400: {"non_field_errors": ["Invalid credentials."]} or missing fields

POST /api/auth/logout/
Requires login and X-CSRFToken.
204: no body
403: not logged in or missing CSRF token

GET /api/auth/me/
Requires login.
200: {"id": 1, "username": "string", "email": "string"}
403: not logged in

## Member Profiles

GET /api/member/me/
Requires login or a valid gate pass.
Returns the current member's profile, cards, and expeditions.
200:
```json
{
  "id": 1,
  "username": "string",
  "email": "string",
  "first_name": "string",
  "last_name": "string",
  "gets_news": true,
  "collection_visible": true,
  "cards": [
    {
      "id": 1,
      "name": "string",
      "description": "string",
      "rarity": "common",
      "imageUrl": "string",
      "type": "creature",
      "attack": 6,
      "health": 4,
      "story": "string"
    }
  ],
  "expeditions": [
    {"id": 1, "name": "string", "status": "open"}
  ]
}
```
The cards list contains cards in the member's collection. The expeditions list includes expeditions they lead or joined.

GET /api/member/<member_id>/
Requires login or a valid gate pass.
Returns the same profile shape for the requested member.
404: member not found

GET /api/members/
Requires login or a valid gate pass.

Accepts optional "query" parameter to filter by username or first/last name and "limit" to limit search results count.

200: Returns a list of all members.

404: No members found.

## Balance

GET /api/balance/
Requires login. Returns only the logged-in member's own coins.
200: {"balance": 110}
403: not logged in

GET /api/balance/history/
Requires login. Returns the member's last 10 changes, newest first.
200: [{"id": 2, "amount": 10, "reason": "daily", "created_at": "2026-12-24T13:34:04Z"}]
reason: start, daily, invest, refund, reward
403: not logged in

The first login gives 100 coins. After that, the first login of each day (UTC) gives 10 more.

## Invites

POST /api/invites/
Requires login and X-CSRFToken. Creates an invite and replaces any unused invite for that email. The token is only sent in the email, not in the response.
Body: {"email": "string"}
201: {"email": "string", "expires_at": "ISO-8601"}
400: invalid email or {"email": ["This person is already a member."]}
403: not logged in

GET /api/invites/<token>/
Requires gate pass in session or login.
200: {"email": "string", "expires_at": "ISO-8601"}
403: {"detail": "Enter the daily password first."}
404: token not found, expired, used, or locked after too many failed attempts

## Expeditions

GET /api/expeditions/
Requires login.
200: list of expeditions with id, leader, leader_username, title, description, kind, status, latitude, longitude, starts_at, ends_at, max_members, participants_count, joined, comments, created_at

GET /api/expeditions/<id>/
Requires login.
200: the same fields, plus:
  participants: [{"member": 1, "username": "string", "investment": 30, "card_picked": false}], the biggest investment first
  reward_cards: [{"id": 7, "card": {...}}], cards that nobody has picked yet
  picker: id of the member whose turn it is, or null
  pick_until: after this time the picker gets a random card, or null
404: expedition not found

POST /api/expeditions/
Requires login and X-CSRFToken. The creator is the leader and the first participant.
Body: {"title": "string", "description": "string", "kind": "creature|phenomenon|artifact|place|other", "latitude": 48.16, "longitude": 24.5, "starts_at": "ISO-8601", "ends_at": "ISO-8601", "max_members": 5, "investment": 10}
Latitude and longitude must be within -90..90 and -180..180 respectively, and support up to 6 decimal places.
The expedition starts in the future and lasts at least one day. The investment is at least 10 coins.
201: created expedition object
400: validation error, or not enough coins
403: not logged in

POST /api/expeditions/<id>/join/
Requires login and X-CSRFToken.
Body: {"investment": 10}, at least 10 coins
201: {"id": 1, "status": "open", "joined": true, "participants_count": 2, "message": "Successfully joined the expedition."}
400: already joined, already started, full, finished, cancelled, or not enough coins
403: not logged in
404: expedition not found

POST /api/expeditions/<id>/leave/
Requires login and X-CSRFToken. Returns the coins.
Body: empty
200: {"id": 1, "status": "open", "joined": false, "participants_count": 1, "message": "Successfully left the expedition."}
400: not a participant, the leader, or the expedition has already started
403: not logged in
404: expedition not found

POST /api/expeditions/<id>/cancel/
Requires login and X-CSRFToken. Only for the leader. Returns the coins to everybody.
Body: empty
200: {"id": 1, "status": "cancelled"}
400: already finished or cancelled
403: not the leader, or not logged in
404: expedition not found

POST /api/expeditions/<id>/pick/
Requires login and X-CSRFToken. Only for the member whose turn it is.
Body: {"reward_card": 7}
200: the expedition, like in GET /api/expeditions/<id>/
400: not your turn
403: not logged in
404: expedition or card not found

When the end date comes, everybody gets the investment back plus 20%, and one card per participant is put on the table.
Members pick in order of investment and have 24 hours each. After that they get a random card.

GET /api/expeditions/<id>/comments/
Requires login.
200: list of comments with id, author, author_username, text, created_at
403: not logged in
404: expedition not found

POST /api/expeditions/<id>/comments/
Requires login and X-CSRFToken. Any logged-in member can comment.
Body: {"text": "string"}
201: {"id": 1, "author": 1, "author_username": "string", "text": "string", "created_at": "ISO-8601"}
400: validation error
403: not logged in
404: expedition not found

## Findings

GET /api/findings/
Requires login.
200: Returns the list of findings with the following fields: "id", "founder", "founder_username", "title", "description", "type", "latitude", "longitude", "found_at", "created_at".

POST /api/findings/
Requires login.
200: Creates the finding. Requires these fields:
"title", "description", "type", "latitude", "longitude", "found_at"

GET /api/findings/<int:id>
Requires login.
200: Returns the single finding the same look as in GET /api/findings/.

DELETE /api/findings/<int:id>/delete
Requires login.
200: Deletes the finding.
403: User is not the founder of the finding.

## Trades

POST /api/trade/
Requires login and X-CSRFToken. Creates a trade request from the logged-in user to `receiver`.
Body: `{"receiver": 2, "sender_items": [11, 14], "receiver_items": [8]}`. `sender_items` are card IDs owned by the logged-in user; `receiver_items` are card IDs owned by `receiver`. Both lists must contain at least one card, and cards cannot be repeated. The sender is taken from the authenticated session.
201: trade object:
`{"id": 1, "sender": 1, "receiver": 2, "created_at": "ISO-8601", "accepted": null, "sender_items": [{"id": 1, "trade_request": 1, "card": {"id": 11, "name": "Card name", "description": "Description", "rarity": "common", "picture": "card.png"}, "offered": true}], "receiver_items": [{"id": 2, "trade_request": 1, "card": {"id": 8, "name": "Other card", "description": "Description", "rarity": "rare", "picture": "other.png"}, "offered": false}]}`
400: validation error (missing/invalid receiver or card IDs, self-trade, or cards not owned by the expected member)
403: not logged in or missing CSRF token

GET /api/trade/<id>/
Requires login.
200: trade object with `id`, `sender`, `receiver`, `created_at`, `accepted`, `sender_items`, and `receiver_items`. Each item contains `id`, `trade_request`, `card` (card object with `id`, `name`, `description`, `rarity`, `picture`), and `offered`.
404: trade request not found
403: not logged in

GET /api/trades/
Requires login. Lists trade requests sent by the logged-in user (not requests they received).
200: list of trade objects (same shape as GET /api/trade/<id>/)
403: not logged in

POST /api/trade/<id>/accept/
Requires login and X-CSRFToken. Only the trade's receiver can accept a pending request.
Body: empty
200: updated trade object (`accepted`: `true`); the offered cards are transferred to the receiver and requested cards to the sender
400: `{"detail": "Trade request has already been responded to."}`
400: `{"detail": "One or more cards are no longer owned by the expected member."}` if card ownership changed before acceptance
404: trade request not found or the logged-in user is not its receiver
403: not logged in or missing CSRF token

POST /api/trade/<id>/reject/
Requires login and X-CSRFToken. Only the trade's receiver can reject a pending request.
Body: empty
200: updated trade object (`accepted`: `false`)
400: `{"detail": "Trade request has already been responded to."}`
404: trade request not found or the logged-in user is not its receiver
403: not logged in or missing CSRF token

POST /api/trade/<id>/decline/
Requires login and X-CSRFToken. Only the trade's sender can decline a pending request; this deletes the request.
Body: empty
200: `{"detail": "Trade request declined."}`
400: `{"detail": "Trade request has already been responded to."}`
404: trade request not found or the logged-in user is not its sender
403: not logged in or missing CSRF token

When a trade is accepted, transferred collection entries are recreated for their new owners with no expedition association; the original expedition reward remains represented by the trade history, not as the new owner's reward.

## Cards

GET /api/cards/
Requires login. Returns all cards of the game. Trades return cards in the same form.
200: [{"id": 1, "name": "Kitsune", "description": "string", "rarity": "rare", "picture": "/card-pictures/kitsune.webp", "type": "creature", "attack": 6, "health": 4}]
rarity: common, rare, epic, legendary
type: creature, weapon, equipment, buff
attack and health are stats for creatures and a boost for all other types.
The story is not here, only in the member's profile, so members read it when they get the card.

## Duels

GET /api/duels/
Requires login. Returns duels where the logged-in member is the challenger or opponent, newest first.
200: list of duel summary objects:
`[{"id": 1, "challenger": 1, "challenger_name": "string", "opponent": 2, "opponent_name": "string", "status": "pending", "total_rounds": 5, "current_round": 1, "challenger_score": 0, "opponent_score": 0, "winner": null, "winner_name": null, "created_at": "ISO-8601", "finished_at": null}]`
status: `pending`, `active`, `finished`, `cancelled`
403: not logged in

POST /api/duels/
Requires login and X-CSRFToken. Creates a pending duel against `opponent_id` with a deck of 5 distinct cards owned by the logged-in user. Both players must have at least 5 cards in their collection.
Body: `{"opponent_id": 2, "card_ids": [1, 2, 3, 4, 5]}`
201: duel detail object (summary fields plus `my_hand`, `opponent_cards_left`, and `rounds`)
400: validation error (missing/invalid `opponent_id` or `card_ids`, self-duel, fewer than 5 cards in either collection, duplicate cards, or cards not owned by the challenger)
403: not logged in or missing CSRF token
404: opponent not found

GET /api/duels/<duel_id>/
Requires login. Only participants (`challenger` or `opponent`) can view the duel.
200: duel detail object:
```json
{
  "id": 1,
  "challenger": 1,
  "challenger_name": "string",
  "opponent": 2,
  "opponent_name": "string",
  "status": "active",
  "total_rounds": 5,
  "current_round": 1,
  "challenger_score": 0,
  "opponent_score": 0,
  "winner": null,
  "winner_name": null,
  "created_at": "ISO-8601",
  "finished_at": null,
  "my_hand": [
    {"card": {"id": 1, "name": "Kitsune", "description": "string", "rarity": "rare", "picture": "/card-pictures/kitsune.webp", "type": "creature", "attack": 6, "health": 4}, "played_round": null}
  ],
  "opponent_cards_left": 5,
  "rounds": [
    {
      "round_number": 1,
      "challenger_card": null,
      "opponent_card": null,
      "challenger_played": false,
      "opponent_played": false,
      "winner": null,
      "winner_name": null,
      "resolved": false
    }
  ]
}
```
Until a round is resolved, each player can only see their own played card in `rounds`; the opponent's card stays `null` while `challenger_played` / `opponent_played` indicates whether they have played.
403: not logged in
404: duel not found or user is not a participant

POST /api/duels/<duel_id>/accept/
Requires login and X-CSRFToken. Only the challenged opponent can accept a pending duel.
Body: `{"card_ids": [6, 7, 8, 9, 10]}`
200: updated duel detail object (`status`: `"active"`)
400: validation error (not the opponent, duel is not pending, invalid `card_ids`, fewer than 5 cards, duplicate cards, or cards not owned by the opponent)
403: not logged in or missing CSRF token
404: duel not found

POST /api/duels/<duel_id>/decline/
Requires login and X-CSRFToken. Either participant can decline/cancel a pending duel.
Body: empty
200: updated duel summary object (`status`: `"cancelled"`, `finished_at` set)
400: validation error (not a participant or duel is not pending)
403: not logged in or missing CSRF token
404: duel not found

POST /api/duels/<duel_id>/play/
Requires login and X-CSRFToken. Plays one unused card from the member's duel deck for the current round. When both participants play a card in a round, the round resolves automatically: higher `attack + health` wins (ties broken by higher `attack`, otherwise draw). After round `total_rounds`, the duel becomes `finished` and `winner` is set (or `null` on a tie).
Body: `{"card_id": 1}`
200: updated duel detail object
400: validation error (missing `card_id`, duel is not active, not a participant, card not in duel deck, card already played, or already played a card this round)
403: not logged in or missing CSRF token
404: duel not found

## Votings

Rank promotion voting. Only one voting can be `active` at a time. A voting lasts 48 hours and closes early once the required number of `yes` votes is reached (or immediately if there are no eligible voters of the required rank yet).

Eligibility and thresholds:
- `bronze` -> `silver`: 75% (`ceil`) of members with rank `silver` or `gold`.
- `silver` -> `gold`: 90% (`ceil`) of members with rank `gold`.

GET /api/votings/
Requires login. Returns the currently active voting (after finalizing it if expired or if the threshold was met).
200:
```json
{
  "id": 1,
  "member": 2,
  "member_username": "string",
  "target_rank": "silver",
  "status": "active",
  "total_members": 4,
  "required_votes": 3,
  "vote_yes": 2,
  "vote_no": 0,
  "voted": false,
  "created_at": "ISO-8601",
  "expires_at": "ISO-8601"
}
```
status: `active`, `passed`, `expired`
403: not logged in
404: no active voting

POST /api/votings/create/
Requires login and X-CSRFToken. Only the candidate (logged-in member) can start their own promotion voting. Automatically records the candidate's vote as `yes` and sets `expires_at` to 48 hours from creation. If no eligible voters exist yet, the voting immediately becomes `passed` and the candidate is promoted.
Body: empty
201: `{"message": "Voting created successfully.", "voting_id": 1, "status": "active"}`
400: `{"error": "Already at maximum rank."}`
403: not logged in or missing CSRF token
409: `{"error": "An active voting already exists."}`

POST /api/votings/yes/
POST /api/votings/no/
Requires login and X-CSRFToken. Records a single irreversible vote (`yes` or `no`) from an eligible member. After recording, checks whether the voting has passed or expired and updates its status (and promotes the candidate on `passed`).
Body: empty
200: `{"message": "Vote recorded successfully.", "status": "active"}`
403: not logged in, missing CSRF token, or `{"error": "Your rank is not eligible to vote in this voting."}`
404: no active voting
409: `{"error": "You have already voted."}` or `{"error": "Voting is no longer active (status: <status>)."}`

## Emails / Notifications

Templates currently in the backend:
- invite (to new user, with link, daily password, invited_by, expires_at, time_zone)
- expedition_new (to members with gets_news=True, excluding leader)
- expedition_cancelled (to expedition participants, excluding leader)

All emails are logged via notifications/email.py.
