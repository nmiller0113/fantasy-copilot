# Fantasy Copilot

A Claude Code skill that turns Claude into a fantasy football copilot riding shotgun with
[Draft Sharks](https://www.draftsharks.com): live draft-day advising, pre-draft strategy and
draft plans, and season-long weekly guidance (start/sit, waivers, trades, playoff prep).

**Requires Draft Sharks.** This skill advises alongside Draft Sharks' valuation engine: its
Draft War Room, 3D Value, live-draft sync extension, injury model, and in-season suite.
Without a paid Draft Sharks subscription it has nothing to steer by. **Only Draft Sharks is
supported today; other tools may be added in the future.**

It also supports whatever your league host's paid subscription tiers provide, Yahoo
Fantasy Plus and Yahoo Fantasy Ultra today, as data points beside the engine, never as a
second engine: it asks which tier you pay for, records it in your private league
document, and reads the live offering rather than a list it carries, because what a tier
provides changes.

Two things the skill will establish up front:

- **Your subscription tier.** Draft Sharks sells several tiers and they gate real features
  (keeper/dynasty/auction tools, analyst Q&A). The skill asks which tier you pay for, scopes
  its claims and workflows to it, and, because tier contents change over time, verifies the
  current offering on draftsharks.com before asserting what your tier includes.
- **Browser access for live drafts.** Real-time in-draft advising requires Claude to see
  your draft room and the Draft Sharks panel as picks land, for example via the Claude in
  Chrome extension. Without browser access you still get pre-draft strategy and weekly
  guidance, and the skill will tell you plainly that live advising is unavailable.

## What it does

- **Draft day:** a two-line recommendation decided *before* your pick clock starts, live
  color commentary the whole draft (run alerts, pivot flags, reactions), opponent-need
  tracking, and rehearsed fallbacks for every known sync failure mode.
- **Pre-draft:** league-synced settings audits, mock-draft calibration, slot-specific plans
  with tier-cliff triggers and pivot trees, and (top tier) drafted questions for Draft
  Sharks' Personalized Advice analysts.
- **In-season:** a weekly cadence over Draft Sharks' tools: waivers by rest-of-season value,
  lineup and matchup calls (floor when favored, ceiling when underdog), trade guidance
  (finding the right partner, valuing both sides of an offer in your league's scoring, not
  someone else's), and trade-deadline and playoff-week positioning.
- **IR stashes:** an on-demand sweep of injured free agents, Draft Sharks first, that tags
  who actually returns this season, values them against your bench, and leads with the
  next date a player clears to free agency so a stash never costs waiver priority.
- **A knowledgebase of the NFL's current state:** a dossier per team (who the coach
  named, whether an injured starter's replacement is one man or a committee, the rookie
  behind the aging veteran, preseason usage and rest) plus NFL-wide cross-cuts, built
  before the season with your go-ahead and refreshed as a delta before every decision.
  The numbers behind it come from source tables pulled once (Draft Sharks' own tools
  first, then the free public tables) and saved beside the profiles, so no pass has to
  fetch a table on its own.
- **Discipline you'll be glad it has:** it never clicks a pick or submits a roster move
  (you drive, always), it never skews Draft Sharks' projections to match its own opinions
  (two independent signals, argued out loud), and it keeps your league details in your own
  private notes file, never in the skill.

## Install

```
/plugin marketplace add nmiller0113/claude-marketplace
/plugin install fantasy-copilot@nates-plugins
```

Then `/reload-plugins`, or restart. Update later with
`/plugin update fantasy-copilot@nates-plugins` followed by `/reload-plugins` again.

## Using it

- It loads automatically for fantasy football work: drafts, mocks, waivers, trades, lineups,
  or Draft Sharks questions. Load it on demand with `/fantasy-copilot:fantasy-copilot`.
- On first use, tell it about your leagues (host, format, scoring, roster). It will keep a
  private league-profile document in your files; that is where everything specific to you
  lives, and where it appends dated lessons after every draft and season.
- During a live draft, keep the draft room and the Draft Sharks sync panel visible to Claude
  through its browser access (Claude in Chrome) and let it talk. You click. It advises.
- The skill is keenly aware of your league's settings, and every opinion it gives is
  formulated around them. Third-party grades, ranks, and analyzers that do not account for
  your format and scoring get treated as noise, and that applies everywhere a settings-blind
  number shows up: draft grades, matchup ratings, trade evaluators, generic expert ranks.

## The pre-delivery gate (in-season)

In-season calls go through a gate (`skills/fantasy-copilot/references/gate.md`): page
collectors that check every page they read and retry, a completeness check that refuses a
partial pass, a candidate board built on every signal at once, and a renderer that is the only
way a call is printed. The plugin's Stop hook blocks any reply that carries a call outside a
rendered block. Every pass ends with a watch list (waiver players worth a claim, with arrival
dates; the conditions and fallbacks in play; pending claims) and a two-sided trade search in
every league, whose trade math runs week by week with byes filled from the bench and which shows
why the other manager would want each deal (his needs and his place in the playoff race), the
playoff weeks as their own horizon, and sell-to-contender and buy-from-the-rest lists. No fixed
number rules a trade out. It does nothing until you create a gate home: a private folder (set
`FANTASY_GATE_HOME`, or use `.fantasy-gate` in your home folder) holding `leagues.json`,
`holds.json`, `teams.json`, optionally `aliases.json`, and `config.json`. The collectors are
written for Yahoo Fantasy with Draft Sharks; nothing about your leagues ships in this plugin.

## Maintaining

The skill itself needs no shell, interpreter, or particular operating system: it is a skill
file, its reference files, and a manifest. The in-season gate (`scripts/gate.py`, three page
collectors and a read-back reader run in the browser, and a Stop hook that runs `gate.py` through `sh` and Python 3.9
or later) does nothing until you create a gate home; see "The pre-delivery gate" above. Eleven
other optional scripts ship with it (Python 3.8 or later, nothing else; the skill copies each one beside the files it reads,
ten of them into the knowledgebase's `build/` folder, and runs them from there, and
without Python it reports the joins as not built rather than having an agent write
them): `scripts/pull-list.py` names the source
tables the knowledgebase keeps, their cadence and the columns kept at pull time, and
refuses a run until they are present and each weekly one was pulled within seven days;
`scripts/kb-lint.py` enforces the profile
templates (headings, table headers, column counts, no source lists, no gap or method
notes), deriving the two parts of the shape that name a season from the files themselves
unless `--season` is given, so no script needs editing when a new season starts, and every build
and refresh stops on it; `scripts/rollups.py` writes the nine NFL-wide cross-cut files as
a join over the per-team tables and takes the season as a required flag rather than
guessing it from the date; `scripts/refresh-seed.py` prints the starters whose
absence plan is still open, which seeds the refresh's role collector;
`scripts/build-scaffold.py` writes every profile in its template shape with the
team-level table cells filled, and later fills ages and games missed by player name from
the fantasy pages; `scripts/schedule-tables.py` builds the schedule-strength tables from
the schedule and the defense-ratings files, reading the team codes from the
knowledgebase's own `data/teams.md`; `scripts/missing-lines.py` and
`scripts/gap-list.py` count and list the cells still open in a knowledgebase written as
prose (the first build's shape) and are the yardstick for one; `scripts/merge-tags.py`
writes extractor agents' JSON tag rows from a subscriber draft guide into the team
files' media-read tables under the guide's outlet label, so no agent edits a profile
and a new edition of the guide is one rerun. The tenth,
`scripts/check-fills.py` (same requirement; without Python the build reports the fills as
unchecked rather than checked, and the set is not called complete), holds each cell a
build filled from a saved source table to the table it cites, requiring one of the cell's
numbers in the rows of a player or team the line, its heading or its file name names; see
its `--help` for how the anchors and the search space are resolved. Two things a clean
run does not prove: that the figure came from the right column; and that the cell's other
figures are right, since one correct figure carries the cell past every wrong one beside
it. The eleventh, `scripts/transactions.py`, is the one that reads no knowledgebase: it
reads a private folder of transaction rows pulled from each of your leagues' host pages
and prints what every manager added, dropped and swapped, every player dropped in the
window with the date he arrives (his drop date plus that league's waiver days plus one,
since the waiver period starts the day after the drop and the host's overnight run the
morning after it ends delivers him, so your host's own row still governs the real cost and
date), the names managers other than you added in more than one league, and your own adds
and drops, every date carrying its weekday. Its `--drop <date> --days <N>` mode reads no
files and prints that one waiver window: today, the drop, the days on waivers, the arrival.
It counts and lists what the rooms did; it does not rate or recommend. The release validator, `scripts/check.sh`, is a
maintainer tool run by hand before publishing and needs bash and git; on Windows, Git
for Windows provides both. Users never run it, and Claude never runs it inside the skill.

## License

MIT.
