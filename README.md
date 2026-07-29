# Backrooms Simulator

An always-running spectator simulation of ten people trying to get from Level 0 to
Level 10 of the Backrooms.

Wanderers move as named dots across per-level 2D maps. Entities hunt them as
differently-*shaped* coloured dots. People run out of water, hold their nerve or fail
to, linger at outposts they should have left, take a door into a level nobody has
charted, and die. You click a level to see who is down there, click a dot to read that
person's whole file, and every level and creature links to the wiki entry it came from.

It is **server-authoritative**: a Node process owns the world and browsers only watch.
Leave the server running and the descent continues with every tab closed.

---

## Running it

```bash
npm install
```

Two processes. The first is the world; leave it alone.

```bash
npm run sim
```

```bash
npm run web
```

Then open <http://localhost:5273>.

Or both at once, if you do not mind them sharing a lifetime:

```bash
npm run dev
```

The sim snapshots to `./.sim-state` every sixty seconds and on shutdown, and catches up
the elapsed wall-clock time when it restarts — so `Ctrl-C` costs you at most a minute of
the run, not the run.

### Watching it work without a browser

```bash
curl -s http://localhost:8787/api/status
```

### A headless descent, printed as a log

The fastest way to see whether the simulation is any good. Prints the chronicle plus
occupancy, causes of death, and the surviving roster.

```bash
npm run descend 48
```

---

## Docker

```bash
docker compose up --build
```

Then open <http://localhost:8080>.

Two services, mirroring the two halves of the architecture:

| Service | What it is | Restart it? |
| --- | --- | --- |
| `sim` | The authoritative world. Node, bundled to a single `.mjs`, runs as non-root, snapshots to a named volume. | No — this is the run. |
| `web` | nginx serving the built viewer and proxying `/ws` and `/api` through to `sim`. | Freely. |

That split buys something real:

```bash
docker compose restart web
```

…leaves the descent running. The world lives in the `sim` container and its volume,
never in the browser.

**The volume is the run.** `sim-state` holds the snapshot. `docker compose down`
destroys the containers but keeps it, so bringing the stack back up resumes and
catches up the elapsed wall-clock time:

```
state      resumed from snapshot, caught up 45m of sim time over 10 steps
```

To genuinely start over — and only then — remove the volume:

```bash
docker compose down -v
```

### Configuration

Compose reads these from the environment or a `.env` file:

| Variable | Default | Notes |
| --- | --- | --- |
| `WEB_PORT` | `8080` | Host port for the viewer. |
| `SIM_SCALE` | `60` | Sim seconds per real second. |
| `SIM_SEED` | `20260729` | Change it for a different world. |
| `ALLOW_LOCAL_CONTROL` | `1` | Set to `0` to remove the speed and pause controls. |

**Set `ALLOW_LOCAL_CONTROL=0` if you ever expose this beyond localhost.** The world is
shared, so those controls change it for every viewer at once — fine on your own
machine, wrong on a public URL. The `sim` service publishes no host port for the same
reason: nginx reaches it over the compose network, and exposing it directly would let
anything on the host drive a shared world.

### Notes on the images

- The server is bundled with esbuild rather than shipped with `tsx`, so the runtime
  image carries no dev dependencies. Bundling also compiles away the `const enum` in
  the chunk code, which Node's native type stripping cannot handle.
- `npm run build` typechecks and runs content validation *during the image build*, so
  a broken content graph — an exit pointing at a level that does not exist, a missing
  attribution — fails the build rather than surfacing hours into a run.
- The healthcheck hits `/api/status`, so it only passes once the world actually
  exists, and `web` waits on it before starting.
- `CMD` is exec form so Node is PID 1 and receives `SIGTERM` directly. Its handler
  writes a final snapshot; routing through a shell would swallow the signal and lose
  up to a minute of the run on every restart.

---

## Configuration

All optional, all environment variables on `npm run sim`.

| Variable | Default | Notes |
| --- | --- | --- |
| `SIM_SCALE` | `60` | Sim seconds per real second. 60 means one real second is one sim minute. |
| `SIM_SEED` | `20260729` | Same seed, same run, tick for tick. |
| `SIM_PORT` | `8787` | The sim server. Vite proxies `/ws` and `/api` to it. |
| `SIM_STATE_DIR` | `.sim-state` | Snapshot location. |
| `ALLOW_LOCAL_CONTROL` | on | Set to `0` to remove the speed and pause controls. |

**A note on speed.** The world is shared, so speed and pause are *server* settings — one
viewer changing them changes them for everyone. That is fine on your own machine and
wrong on a public URL, which is why `ALLOW_LOCAL_CONTROL` exists and why the UI says so
rather than pretending each viewer has their own clock.

---

## Adding a level

Canon has over a hundred levels. Eleven are authored here; the rest are stubs. Adding a
real one is **one file plus one import line**, with no engine or renderer change:

1. `npm run new:level 11` scaffolds `src/content/levels/level-11.ts` and registers it.
2. Fill in `source` (the Wikidot URL, the exact page title, and the original authors —
   the licence requires them), `lore` (your own words), `sim`, and `theme`.
3. `npm run new:stubs` back-fills stubs for anything its exits newly point at.
4. `npm run validate:content`.

The validator checks that every exit resolves, every entity/item/phenomenon id exists,
palettes are complete, Level 10 is still reachable from Level 0, and no attribution
field is a placeholder.

### Uncharted levels

An exit never points at nothing. Canon exits from Levels 0–10 lead to about forty levels
this archive has not charted, so each gets a stub whose behaviour is data: the wanderer
goes off-map, the roster shows them under **UNCHARTED** with a live "no contact for
3h 12m" counter, and the link to the real wiki entry still works. Authoring that level
later replaces the stub and nothing else.

---

## Commands

| Command | What it does |
| --- | --- |
| `npm run sim` | The authoritative world. Long-lived. |
| `npm run web` | The viewer. |
| `npm run dev` | Both. |
| `npm test` | Determinism, chunk connectivity, content validation, pacing, purity. |
| `npm run typecheck` | `tsc` strict. |
| `npm run validate:content` | Shape, cross-references, graph reachability, attribution. |
| `npm run verify:sources` | HEAD-checks every cited wiki URL. |
| `npm run descend [hours]` | Headless run, printed. |
| `npm run new:level <id>` | Scaffold a level. |
| `npm run new:stubs` | Back-fill uncharted stubs. |

---

## How it is put together

```
src/shared/     the wire protocol and the shared vocabulary
src/content/    all level, entity, item, outpost and narrative data + zod schema
src/engine/     the simulation. PURE TS: no DOM, no React, no Date.now, no Math.random
src/server/     the tick loop, WebSocket fan-out, and snapshot persistence
src/client/     the Canvas renderer and the React chrome
```

Three decisions shape everything else.

**Geometry is regenerated, not transmitted.** Levels are effectively infinite, so
shipping map chunks is a non-starter. Chunk content is a pure function of
`(levelSeed, chunkX, chunkY)`, and the client imports the *same* generator module the
server paths against. The wire carries a seed. This is what makes a server-authoritative
build affordable.

**React renders at tick rate; Canvas renders at frame rate; they never touch.** The map
is one canvas owned by an imperative renderer with its own rAF loop. A test fails if
anything under `src/client/render/` imports React.

**Every level simulates at full fidelity, every tick.** A browser-only build would have
needed a cheaper abstraction for off-screen levels plus a harness to prove the
abstraction matched. A dedicated server core does not, so switching tabs shows true state
with zero drift.

The engine is deterministic — seeded PRNG with per-concern streams, injected time — which
is what makes snapshot/resume trustworthy and content changes testable.

---

## About the lore

This is an unofficial fan project. It is not affiliated with, endorsed by, or connected
to the Backrooms Wiki or any of its contributors.

The Backrooms is a collaborative fiction. The levels, entities and phenomena here are
derived from community-authored entries on the
[Backrooms Wiki](http://backrooms-wiki.wikidot.com/), licensed
[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). **All descriptive text
in this simulator is original writing, not reproduced from those entries.** Each level
and entity links to its source page and names its original authors, in the UI as well as
in the source files; the *About* dialog lists every cited page.

The concept originated in an anonymous post to 4chan's /x/ board in May 2019. Kane
Pixels' 2022 found-footage series is a separate work that popularised the aesthetic. Both
are described rather than reproduced.

Two accuracy notes worth knowing, because popular summaries get them wrong:

- **Level 0 is "Threshold"** on the wiki cited here, not "The Lobby" — that is the Fandom
  mirror's name. Both are shown. Level 2 is likewise "Abandoned Utility Halls", not
  "Pipe Dreams", and is Class 3 rather than Class 2.
- **Level 6 has no entities at all.** Its page says so outright. Everything dangerous
  there is a phenomenon or a group of people — the Mimicry are four humans, not a
  creature. It is still, by some distance, the hardest level to leave.

`src/content/` is licensed CC BY-SA 3.0 as a derivative dataset; the code is MIT.
