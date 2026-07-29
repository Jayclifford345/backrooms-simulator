/**
 * Content validation. Pure — no I/O — so the same function backs both
 * `npm run validate:content` and a vitest test, and CI cannot drift from the CLI.
 *
 * Two layers:
 *   1. Shape, via the zod schemas. Catches typos and missing fields.
 *   2. Graph and cross-reference, hand-rolled. Zod cannot express "every exit
 *      target resolves" or "Level 10 is reachable from Level 0", which are the
 *      checks that actually protect the product.
 */
import { COLOR_KEYS } from '../shared/types';
import {
  ArchetypeDefSchema,
  EntityDefSchema,
  FactionDefSchema,
  InfectionDefSchema,
  ItemDefSchema,
  LevelSchema,
  NarrativeTemplateSchema,
  OutpostDefSchema,
  PhenomenonDefSchema,
} from './schema';
import type { EffectOp, Level } from './schema';
import {
  ALL_LEVELS,
  ARCHETYPE_DEFS_RAW,
  ENTITY_DEFS_RAW,
  FACTION_DEFS_RAW,
  INFECTION_DEFS_RAW,
  ITEM_DEFS_RAW,
  NARRATIVE_TEMPLATES_RAW,
  OUTPOST_DEFS_RAW,
  PHENOMENON_DEFS_RAW,
} from './raw';

export interface Problem {
  where: string;
  message: string;
  hint?: string;
}

export interface ValidationResult {
  errors: Problem[];
  warnings: Problem[];
}

const ROOT_LEVEL = '0';
const GOAL_LEVEL = '10';

export function validateContent(): ValidationResult {
  const errors: Problem[] = [];
  const warnings: Problem[] = [];

  // --- 1. Shape ------------------------------------------------------------
  const shapeChecks: Array<
    [
      string,
      { safeParse: (v: unknown) => { success: boolean; error?: unknown } },
      readonly unknown[],
      (v: unknown) => string,
    ]
  > = [
    ['level', LevelSchema, ALL_LEVELS, (v) => idOf(v)],
    ['entity', EntityDefSchema, ENTITY_DEFS_RAW, (v) => idOf(v)],
    ['phenomenon', PhenomenonDefSchema, PHENOMENON_DEFS_RAW, (v) => idOf(v)],
    ['item', ItemDefSchema, ITEM_DEFS_RAW, (v) => idOf(v)],
    ['outpost', OutpostDefSchema, OUTPOST_DEFS_RAW, (v) => idOf(v)],
    ['infection', InfectionDefSchema, INFECTION_DEFS_RAW, (v) => idOf(v)],
    ['archetype', ArchetypeDefSchema, ARCHETYPE_DEFS_RAW, (v) => idOf(v)],
    ['faction', FactionDefSchema, FACTION_DEFS_RAW, (v) => idOf(v)],
    ['template', NarrativeTemplateSchema, NARRATIVE_TEMPLATES_RAW, (v) => idOf(v)],
  ];

  for (const [kind, schema, records, label] of shapeChecks) {
    for (const rec of records) {
      const parsed = schema.safeParse(rec);
      if (!parsed.success) {
        for (const issue of issuesOf(parsed.error)) {
          errors.push({ where: `${kind} "${label(rec)}"`, message: issue });
        }
      }
    }
  }

  // --- 2. Id sets ----------------------------------------------------------
  const levelIds = new Set(ALL_LEVELS.map((l) => l.id));
  const entityIds = new Set(ENTITY_DEFS_RAW.map(idOf));
  const phenomenonIds = new Set(PHENOMENON_DEFS_RAW.map(idOf));
  const itemIds = new Set(ITEM_DEFS_RAW.map(idOf));
  const outpostIds = new Set(OUTPOST_DEFS_RAW.map(idOf));
  const infectionIds = new Set(INFECTION_DEFS_RAW.map(idOf));
  const templateIds = new Set(NARRATIVE_TEMPLATES_RAW.map(idOf));

  requireUnique(
    'level',
    ALL_LEVELS.map((l) => l.id),
    errors,
  );
  requireUnique('entity', [...entityIds], errors);

  // --- 3. Cross-references -------------------------------------------------
  for (const lvl of ALL_LEVELS) {
    const at = `level ${lvl.id}`;

    for (const ex of lvl.sim.exits) {
      if (!levelIds.has(ex.to)) {
        errors.push({
          where: at,
          message: `exit leads to unknown level "${ex.to}"`,
          hint: `run \`npm run new:stubs\` to generate a stub for level ${ex.to}`,
        });
      }
      if (ex.to === lvl.id) {
        errors.push({ where: at, message: `exit leads back to itself` });
      }
    }

    for (const e of lvl.sim.entities) {
      if (!entityIds.has(e.defId)) {
        errors.push({ where: at, message: `unknown entity id "${e.defId}"` });
      }
    }
    for (const p of lvl.sim.phenomena) {
      if (!phenomenonIds.has(p)) {
        errors.push({ where: at, message: `unknown phenomenon id "${p}"` });
      }
    }
    for (const o of lvl.sim.outposts) {
      if (!outpostIds.has(o)) {
        errors.push({ where: at, message: `unknown outpost id "${o}"` });
      } else {
        const op = OUTPOST_DEFS_RAW.find((x) => idOf(x) === o) as { levelId?: string } | undefined;
        if (op?.levelId !== undefined && op.levelId !== lvl.id) {
          errors.push({
            where: at,
            message: `outpost "${o}" declares levelId "${op.levelId}" but is listed on this level`,
          });
        }
      }
    }
    for (const it of lvl.sim.items) {
      if (!itemIds.has(it.defId)) {
        errors.push({ where: at, message: `unknown item id "${it.defId}"` });
      }
    }

    // --- 4. Status / uncharted pairing, both directions -------------------
    if (lvl.status === 'stub' && lvl.uncharted === undefined) {
      errors.push({
        where: at,
        message: 'stub level has no `uncharted` policy',
        hint: 'a stub must say what happens to a wanderer who reaches it',
      });
    }
    if (lvl.status === 'authored' && lvl.uncharted !== undefined) {
      errors.push({
        where: at,
        message: 'authored level still carries an `uncharted` policy',
        hint: 'delete the `uncharted` block — the level is simulated in place now',
      });
    }
    if (lvl.uncharted?.policy === 'transit' && lvl.uncharted.resurfaceTo.length === 0) {
      errors.push({
        where: at,
        message: '`transit` policy with no `resurfaceTo` targets — wanderers would vanish silently',
      });
    }
    for (const r of lvl.uncharted?.resurfaceTo ?? []) {
      if (!levelIds.has(r.to)) {
        errors.push({ where: at, message: `resurfaceTo unknown level "${r.to}"` });
      }
    }

    // --- 5. Theme completeness -------------------------------------------
    for (const key of COLOR_KEYS) {
      if (lvl.theme.palette[key] === undefined) {
        errors.push({
          where: at,
          message: `palette is missing colour key "${key}"`,
          hint: 'every ColorKey must be present so painters never read undefined',
        });
      }
    }

    // --- 6. Provenance ----------------------------------------------------
    const host = safeHost(lvl.source.url);
    if (host !== null && !host.endsWith('backrooms-wiki.wikidot.com')) {
      errors.push({
        where: at,
        message: `source.url host "${host}" is not the Wikidot wiki`,
        hint: 'mirrors belong in alternateUrls; the Wikidot original is the attributable source',
      });
    }
    if (lvl.source.authors.some((a) => a === 'TODO' || a.trim() === '')) {
      errors.push({
        where: at,
        message: 'source.authors still contains a TODO placeholder',
        hint: 'CC BY-SA 3.0 requires naming the original authors before this ships',
      });
    }

    // Effects referenced from this level's phenomena must resolve too.
    for (const pid of lvl.sim.phenomena) {
      const ph = PHENOMENON_DEFS_RAW.find((x) => idOf(x) === pid) as
        { effects?: EffectOp[]; templateId?: string } | undefined;
      for (const eff of ph?.effects ?? []) {
        checkEffect(
          eff,
          `phenomenon "${pid}" (via ${at})`,
          {
            levelIds,
            itemIds,
            infectionIds,
          },
          errors,
        );
      }
      if (ph?.templateId !== undefined && !templateIds.has(ph.templateId)) {
        warnings.push({
          where: `phenomenon "${pid}"`,
          message: `templateId "${ph.templateId}" has no narrative template; a generic line will be used`,
        });
      }
    }
  }

  // Entity and item effect references.
  for (const e of ENTITY_DEFS_RAW) {
    for (const c of e.counterItems ?? []) {
      if (!itemIds.has(c)) {
        errors.push({ where: `entity "${e.id}"`, message: `unknown counterItem "${c}"` });
      }
    }
    if (e.infectionId != null && !infectionIds.has(e.infectionId)) {
      errors.push({ where: `entity "${e.id}"`, message: `unknown infectionId "${e.infectionId}"` });
    }
  }
  for (const it of ITEM_DEFS_RAW) {
    for (const eff of it.effects ?? []) {
      checkEffect(eff, `item "${it.id}"`, { levelIds, itemIds, infectionIds }, errors);
    }
  }
  for (const inf of INFECTION_DEFS_RAW) {
    for (const c of inf.cureItems ?? []) {
      if (!itemIds.has(c)) {
        errors.push({ where: `infection "${inf.id}"`, message: `unknown cureItem "${c}"` });
      }
    }
    if (inf.becomesEntityId != null && !entityIds.has(inf.becomesEntityId)) {
      errors.push({
        where: `infection "${inf.id}"`,
        message: `becomesEntityId "${inf.becomesEntityId}" is not a known entity`,
      });
    }
    if (inf.terminal === 'becomeEntity' && inf.becomesEntityId == null) {
      errors.push({
        where: `infection "${inf.id}"`,
        message: 'terminal is becomeEntity but becomesEntityId is null',
      });
    }
    for (const eff of inf.perStageEffects ?? []) {
      checkEffect(eff, `infection "${inf.id}"`, { levelIds, itemIds, infectionIds }, errors);
    }
  }

  // --- 7. Reachability ----------------------------------------------------
  // The product promise is a descent from 0 to 10. If the graph cannot get
  // there, the whole thing is a treadmill and no amount of atmosphere fixes it.
  const byId = new Map(ALL_LEVELS.map((l) => [l.id, l]));
  if (!byId.has(ROOT_LEVEL)) {
    errors.push({
      where: 'graph',
      message: `no level "${ROOT_LEVEL}" — wanderers have nowhere to arrive`,
    });
  } else {
    const reached = walkForward(byId, ROOT_LEVEL);
    const goal = byId.get(GOAL_LEVEL);
    if (goal === undefined || goal.status !== 'authored') {
      // During incremental authoring the goal legitimately does not exist yet.
      // Warn so the baseline stays green, and escalate the moment it is authored.
      warnings.push({
        where: 'graph',
        message: `goal level "${GOAL_LEVEL}" is not authored yet, so the descent cannot be completed`,
      });
    } else if (!reached.has(GOAL_LEVEL)) {
      errors.push({
        where: 'graph',
        message: `level "${GOAL_LEVEL}" is not reachable from level "${ROOT_LEVEL}"`,
        hint: 'the descent is the product; an unreachable goal makes the run pointless',
      });
    }
    for (const lvl of ALL_LEVELS) {
      if (lvl.status === 'authored' && !reached.has(lvl.id)) {
        warnings.push({
          where: `level ${lvl.id}`,
          message: 'authored but unreachable from level 0 — no wanderer will ever see it',
        });
      }
    }
  }

  // A level nobody can leave traps the roster. Stubs are allowed to be dead
  // ends because their `uncharted` policy resurfaces or loses the wanderer.
  for (const lvl of ALL_LEVELS) {
    if (lvl.status !== 'authored') continue;
    const forward = lvl.sim.exits.filter((e) => !e.regressive);
    if (forward.length === 0) {
      warnings.push({
        where: `level ${lvl.id}`,
        message: 'every exit is marked regressive — nobody can make progress from here',
      });
    }
  }

  return { errors, warnings };
}

/** Levels reachable from `from`, traversing authored levels and stub resurfacing. */
function walkForward(byId: Map<string, Level>, from: string): Set<string> {
  const seen = new Set<string>([from]);
  const queue = [from];
  while (queue.length > 0) {
    const id = queue.pop()!;
    const lvl = byId.get(id);
    if (lvl === undefined) continue;
    const nexts =
      lvl.status === 'authored'
        ? lvl.sim.exits.map((e) => e.to)
        : (lvl.uncharted?.resurfaceTo ?? []).map((r) => r.to);
    for (const n of nexts) {
      if (!seen.has(n)) {
        seen.add(n);
        queue.push(n);
      }
    }
  }
  return seen;
}

function checkEffect(
  eff: EffectOp,
  where: string,
  sets: { levelIds: Set<string>; itemIds: Set<string>; infectionIds: Set<string> },
  errors: Problem[],
): void {
  switch (eff.op) {
    case 'giveItem':
      if (!sets.itemIds.has(eff.itemId)) {
        errors.push({ where, message: `giveItem references unknown item "${eff.itemId}"` });
      }
      break;
    case 'loseItem':
      if (eff.itemId !== null && !sets.itemIds.has(eff.itemId)) {
        errors.push({ where, message: `loseItem references unknown item "${eff.itemId}"` });
      }
      break;
    case 'infect':
      if (!sets.infectionIds.has(eff.infectionId)) {
        errors.push({ where, message: `infect references unknown infection "${eff.infectionId}"` });
      }
      break;
    case 'teleport':
      if (!sets.levelIds.has(eff.to)) {
        errors.push({ where, message: `teleport references unknown level "${eff.to}"` });
      }
      break;
    case 'grantIntel':
      if (eff.levelId !== null && !sets.levelIds.has(eff.levelId)) {
        errors.push({ where, message: `grantIntel references unknown level "${eff.levelId}"` });
      }
      break;
    default:
      break;
  }
}

function requireUnique(kind: string, ids: string[], errors: Problem[]): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) errors.push({ where: kind, message: `duplicate id "${id}"` });
    seen.add(id);
  }
}

function idOf(v: unknown): string {
  return typeof v === 'object' && v !== null && 'id' in v ? String((v as { id: unknown }).id) : '?';
}

function safeHost(url: string): string | null {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

/** Pulls readable messages out of a zod error without depending on its internals. */
function issuesOf(err: unknown): string[] {
  const issues = (err as { issues?: Array<{ path?: unknown[]; message?: string }> } | undefined)
    ?.issues;
  if (!Array.isArray(issues)) return [String(err)];
  return issues.map((i) => {
    const path = Array.isArray(i.path) && i.path.length > 0 ? i.path.join('.') : '(root)';
    return `${path}: ${i.message ?? 'invalid'}`;
  });
}

/** Human-readable report, used by the CLI and by test failure messages. */
export function formatResult(r: ValidationResult): string {
  const lines: string[] = [];
  for (const e of r.errors) {
    lines.push(`  ERROR  ${e.where}`);
    lines.push(`         ${e.message}`);
    if (e.hint !== undefined) lines.push(`         hint: ${e.hint}`);
  }
  for (const w of r.warnings) {
    lines.push(`  WARN   ${w.where}`);
    lines.push(`         ${w.message}`);
    if (w.hint !== undefined) lines.push(`         hint: ${w.hint}`);
  }
  if (lines.length === 0) return '  all content valid';
  return lines.join('\n');
}
