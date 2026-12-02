# The pre-delivery gate

Written rules about reading every signal and checking every pull did not fire on their own: a
pick was made from one sorted column while other columns in the same rows pointed elsewhere,
and a pull that silently missed one team fed a "no trade clears the bar" answer that a reviewer
then confirmed from the same broken file. The gate makes those two failures mechanical rather
than remembered. Every in-season call (start, sit, add, drop, claim, trade) reaches the user
only as a block the gate printed, and the plugin's Stop hook blocks any reply that carries a
call outside such a block.

The scripts live in the plugin's `scripts/` folder: `gate.py` (check, board, render, readback,
hook), three page collectors for a Yahoo Fantasy plus Draft Sharks setup (`gate-collect.js`,
`gate-gp-collect.js`, `gate-ds-collect.js`) and the host read-back (`gate-status.js`). Everything about the user (league ids, roster
slots, holds, team names, name aliases, pass data) lives in a private gate home outside the
plugin: the folder named by the `FANTASY_GATE_HOME` environment variable, or `.fantasy-gate`
in the user's home folder. With no gate home the hook does nothing.

## The gate home

- `leagues.json`: per league key, the host league id, the user's team id, the Draft Sharks
  league id, the league size, the starting slots in order, the active roster limit (`roster`:
  starters plus bench, injured reserve excluded; an empty starting slot is not an open spot),
  the playoff format (`playoffs`: playoff teams, playoff weeks, consolation places), and the
  aliases a chat message may use for it.
- `holds.json`: the user's holds, each with the league, the player, the kind (`drop`, `trade`
  or `both`), the user's own words, and an active flag.
- `teams.json`: each NFL team code with its nickname and city, because a host may name a
  defense either way and a hold on one must match the other.
- `aliases.json` (optional): name spellings that differ between the host and the engine.
- `config.json`: `passes` (the folder for pass data, default `passes` in the gate home) and
  `reader` (the command that copies the browser's saved collector output into a folder; it
  receives the key prefix, the output folder and the site origin), and optionally `tz` (the
  time zone that decides a pass's date; local time otherwise), `kb` (the knowledgebase folder,
  the one that holds `refresh-log.md`) and `kb_max_age_days` (how many days before the pass its
  last refresh may be; default 2, the sweep window of `references/lineups.md`), and
  `waiver_night` (a weekday such as `Tue`: on that day `render` refuses a lineup unless the
  calls file's `"lineup_asked"` quotes the user's own words asking for one, which must name a
  lineup, a start or a sit, and the Stop hook refuses a pasted lineup block rendered without them).

## A pass

1. `gate.py open WEEK` creates the pass folder for today.
2. Collect. Host tab: set the collector's config object and paste `gate-collect.js`, then
   `gate-gp-collect.js` (games played, once per pass, since it is the same in every league).
   Engine: sync each league in the tab first (the sync runs only in the top-level page), then
   paste `gate-ds-collect.js`. For a trade, read the engine's trade value chart for that league
   into the pass's data folder. Every fetch is checked and retried, team ids come from the
   league's own team list, the standings (rank, record, points) come from the league page, and
   every league ends with coverage lines: nothing incomplete is saved silently.
3. `gate.py ingest` copies the collector output into the pass; a missing league fails.
4. `gate.py check` refuses the pass on any failed coverage line, a team count that differs from
   the league size, a section under its row floor, a stale engine sync, an engine roster that
   differs from the host roster, or a rostered player with real points (more than 15 this season, or a point or more over the last four
   weeks) and no games played. A
   failure is re-pulled, or the call that depends on it goes to the user as INCOMPLETE, naming
   the gap. It is never answered from partial data.
5. `gate.py board LEAGUE` shows the lineup holes and, for each, the bench plus the top free
   agents on every signal: the host's week and rest-of-season projections, the engine's week
   and rest-of-season projections, and last-four and season points per game. A missing value
   prints `?`, never zero. No single sort decides a candidate list.
6. Write one role card per player for the pass (as-of date, role line, the sources actually
   read) and a calls file per league: moves, lineup, fallbacks for questionable starters,
   overrides with reasons, holds lifted in the user's words, a trade with the partner's reason,
   and optionally a one-line reason per pick (`why`), conditions to watch (`if`), and
   `kb_override`, the reason a pass goes out on a knowledgebase older than the limit (printed in
   the block's NOTE with the last refresh date). An offer the
   user received carries `"incoming": true` and `"starts_week"`, the week the host's offer page
   says it takes effect: its block is headed as the other manager's offer, and the reason line
   says why they made it. `starts_week` may be set on a trade the user sends too. Name every
   trade's `call`: `accept`, `decline` or `counter` for an offer received, `send` or
   `don't send` for a trade the user would propose (without one, the header says only whose
   move it is). The block's header carries it
   (`TRADE OFFER from <manager> (they sent it) · call: decline`, `TRADE PROPOSAL to <manager>
   (not sent) · call: don't send`), so the header never reads as an instruction the call
   does not give.
   One card per player means the same evidence in every league. A defense's card serves every
   one-team spelling of it (city, nickname or code); a city two teams share matches neither.
   A card read after the pass's data date (a later news read) counts as fresh: its as-of date
   may run from three days before the pass to today.
   On waiver night the calls file carries `"waiver_only": true` (`references/waivers.md`): the block then prints the
   moves, their conditions and reasons, and no lineup. Every move check still runs (free agent or claim, roster
   room, IR slots step by step, holds, the add against the other free agents, a role card per add); the lineup checks
   do not (filled slots, byes, lock order, contested starters, close-call reads), and the header says "waiver moves
   only". A waiver-only file needs at least one add (a claim or a free add) and cannot carry a trade: a drop or an IR
   move with nothing coming in is refused, because it is not a waiver move. A pool player still on waivers is
   added by claim (`"claim": true`) or, when his waivers end no later than his game this week, by `"flip": true`:
   a free add at the flip with no claim, which the block marks as one another manager can take first.
   IR slots are moves in the calls file, in click order: `{"to_ir": NAME}` moves a rostered
   player into an IR slot (his tag must be one the host lets into IR), `{"from_ir": NAME}`
   moves one back to the bench, and an add with `"ir": true` lands straight in an IR slot.
   The moves are replayed click by click from the host's current roster, the free moves in the
   order listed and then the claims (a claim lands overnight, so its drop frees nothing for a
   free move); an add and its drop are one click, the drop first. Roster size, the IR capacity
   the host's header states, the untagged player in an IR slot and the open spot a `from_ir`
   needs are all checked at every step, not on the end state, and an error names the step.
   A close call needs two reads on the starter's card, dated from the pass to today:
   `"injury_predictor": {"date": ..., "row": ...}` (the engine's Injury Predictor row, as read) and
   `"who_should_i_start": {LEAGUE: {"date": ..., "start": NAME, "vs": [NAME, ...]}}` (the engine's
   tool run in that league: the player it starts, and whom he was compared with). Both go to the
   evidence file; when the tool starts someone else, `override` names him and the block's reason
   line says so.
   A drop called season-ending (in its `drop_reason`, its `why` line, or an add's `why`, a note or an
   `if` line naming the player) carries `"season_source": {"who": "team" | "league" | "coach" | "host", "text": ..., "date": ...}`:
   the primary source's own words, never a report about one. For a trade's drops it is
   `trade["season_source"][NAME]`.
7. `gate.py render LEAGUE [NAME]` fails with a list of problems or prints the block ending
   `gate ✓ NAME <hash>`. The block is short: what the user clicks and by when, the lineup with
   changes marked, the conditions, and one line of reason per pick (the `why` text, or the week
   signals when none is given), naming any player the signals favored over the pick. Every signal, role card and override reason goes to
   `renders/NAME.txt`, which the block names. The block is pasted to the user verbatim, one
   league per message.
8. After the user clicks, `gate.py readback LEAGUE [NAME]` reads the host back. Paste
   `gate-status.js` in the host tab first (it takes the collector's config object): it reads every
   row of every league's team page, refuses to call a league clean when a row does not parse, and
   saves each league with the time it was read. `readback` copies that one key through the reader
   (with no `reader` configured it reads the file already in the pass's data folder), refuses a
   read that is missing, not whole, for another week or older than 15 minutes, compares the host
   with the latest render of NAME (its lineup slot by slot; its adds on the roster, its drops
   gone, its IR moves made) and prints a stamped block: the time, the host's lineup, and
   `matches the block <hash> ✓` or one line per difference. A claim that has not landed is a
   difference and says so. What the host shows is said to the user with this block, pasted
   verbatim, so saying it does not trip the Stop hook.
9. `gate.py watch` writes the pass's watch list (`watch.md`) and prints it as a stamped block:
   every waiver player who beats the user's weakest droppable bench player on both engines rest
   of season (a kicker or defense: the starter, both engines this week), with his arrival date,
   the user's waiver priority and the share of leagues that roster him; every condition and
   fallback from the delivered calls; and the pending claims. Each waiver row gets an explicit
   claim-or-wait call with its priority cost: a player with real production does not reach free
   agency. Then set reminders at each arrival and at the final injury reports.
10. `gate.py trades LEAGUE` for every league: trade potentials with every rival, never cut by a
   fixed number, each with both sides' gains this week, over the next four weeks, in the playoff
   weeks and rest of season (the weeks until the playoffs replace the next four when the format
   is set), each player's trade value and projection side by side, both sides' place in the
   playoff race with a contender's cushion, the other manager's weakest
   starters ranked against the league and what the deal does to them, and the engine's trade
   value where the league's chart is in the pass. Four ranked lists: best for both rest of
   season, best for both this week, sell to teams in a playoff spot (your weeks until the playoffs
   against their playoff weeks: a stashed star who returns for the playoffs is worth most to
   them), and buy from teams below the playoff line (your playoff weeks against their weeks
   until the playoffs). Leads are not calls:
   a lead reaches the user only through a calls file and `render`, after the chart, role cards
   and the partner's reason are in.
   Depth: a lead that sends a starter is dropped when the deal leaves his position weaker (no
   player at least as good at it comes back) and the user's next man there is a backup (ranked
   outside the league's starting jobs at the position among rostered players) or carries any
   injury tag. Two starters sent at one position each need their own next man, and a player
   the deal drops is never counted as one. The count of leads dropped for depth is printed, and
   each lead shown prints its depth lines.
11. `gate.py close` marks the pass finished.

Two planning rules hold in `trades` and in every trade render. A pending claim the user is
certain to win (they hold waiver priority 1) counts as landed, so nothing waits on the day it
processes. And trade math runs week by week: each player scores his projected rate except in his
bye week, where the bench fills the slot, so a bye is never compared as a zero. In a trade render
it starts at the trade's `starts_week`: a deal that processes next week earns nothing this week,
so no horizon counts a week before it.

## What render refuses

An incoming offer without `starts_week`, a `starts_week` outside this week through the last
week of the season, an `incoming` that is not true or false, and a `call` that is not one of
the calls for its direction.

An unfilled starting slot; a starter on bye or out, or questionable with no fallback (a starter
whose game is final is scored and locked, so a tag he picked up in it is not refused); a
flex starter who kicks off before a starter he could swap with; an add that is not a free agent
(or a waiver claim flagged as one); a held player dropped or traded; a step that takes the roster over capacity;
any add made while an IR slot holds an untagged player; a step of the moves that leaves too many
active or too many in IR, or brings a player out of IR with no open spot, at that step; a contested
starter or an add who loses most
of the shared signals to an available alternative, or a kicker or defense a free agent beats on
both engines this week (unless the rostered one is ahead on both rest-of-season projections: then
no override is needed and the block says the free agent is ahead this week and behind rest of
season, with the numbers), without an override that names the alternative and says why (a starter whose game
is final is never contested, and a player whose game is final is never the alternative); too few signals
present for a pick; a role card missing, unsourced or stale; and a trade without both lineups
recomputed, the engine's trade value for every player, roster room, and a written reason the
other manager would say yes. No gain or value cutoff refuses a trade: the block shows both
sides' gains on every horizon (this week, the weeks until the playoffs or the next four, playoff
weeks, rest of season), each player's values side by side, who pays more on the engine's value, the other manager's needs
as computed, and a flag for any questionable player the user would send.

A close call without its two reads. For each contested starter (kickers and defenses aside, and
only while his game has not started), an available alternative whose game has not started is a
close call when both services hold a week projection for both players and the two sit within a
point on either one or are ordered differently by the two. His card then needs the Injury
Predictor row and Who Should I Start in that league, compared with every close bench alternative
(the two best by the two projections together when there are more, since the tool compares three
players) or, when no bench player is close, with the best close free agent. When the tool starts
someone else, `override` names him.

An added kicker or defense whose drop is ahead of it on both rest-of-season projections, unless
`override` for the add names the dropped one.

A drop called season-ending without a `season_source`: season-ending; out, done, lost, finished,
gone, sidelined or shut down for the (rest of the) season, the year or a named year; missing the
rest of it; will not play, return or be back this season; season over; ends his season. A denial ("not season-ending", "avoids a season-ending injury") is
not one.

A knowledgebase older than `kb_max_age_days` before the pass, by the newest dated line of its
`refresh-log.md`, or with no readable dated line, when `config.json` names one (`kb`), unless the
calls file gives a `kb_override`.

A trade that leaves a starter's position without a trustworthy next man (the depth rule in
`trades` above) is refused when its call is anything but `don't send` or `decline`, unless
`override["depth"]` carries the user's words; its depth lines print in the block either way.

## The Stop hook

The hook reads every text block of the turn, verifies each stamped block against the renders
on file (an edited block fails; the watch list and the read-backs are stamped too), and looks for call lines
elsewhere once a league is named, trade-lead lines included. A
hit blocks the reply; the next reply is judged on its new text and must say the earlier text
was not a checked call, or carry a stamped block or an INCOMPLETE note. After three blocks in
a row it lets the reply through with a warning to the user. It cannot catch complete but wrong
data, a wrong role card, a call written without a verb and a position, or judgment errors.
