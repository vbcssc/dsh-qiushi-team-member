#!/usr/bin/env node
/**
 * make-preset.mjs — the ONLY writer of this bundle's cordis.patch.yml.
 *
 * This bundle is `dsh-qiushi-team` with one addition: a prompt row mounting
 * `src/discipline.js`, which carries the team-member discipline. The methodology section
 * at -400 and the rest of the composition come from that bundle's own `render` unchanged.
 *
 * The delegation surface is then narrowed to match the Lead bundle's, by reusing that
 * bundle's two functions rather than restating what they do: the two zcode named subagent
 * rows are removed, and the workflow engine plus its tool are gated. `spawn_teammate` ends
 * up the only delegation channel here for the same reasons it is there — several subagent
 * tools under one preset are one capability under several names, and a workflow run's
 * workers join the CALLER's composition, so they would read the Lead discipline instead of
 * this one. The two bundles must agree, because either can be the one that spawns a
 * member.
 *
 * Deriving from `dsh-qiushi-team` rather than from `dsh-zcode-team` keeps one generator
 * for the methodology row: this bundle must land that row exactly as its parent does, and
 * re-deriving it here would be a second definition of the same fact.
 *
 * ## Why this preset must be self-sufficient
 *
 * A delegation row that names `agentPreset` REPLACES the parent composition instead of
 * extending it (`dsh-zcode/scripts/layers.mjs` records how an earlier revision silently
 * lost the child's `send_message` return channel that way). So a child running this preset
 * gets exactly what this patch declares — no more. Every tool a member needs has to be
 * listed here, and `scripts/check-patch.mjs` asserts the Team tools are.
 *
 * ## The shared section name
 *
 * `qiushi:team-role` is registered here AND by `dsh-qiushi-team-lead/discipline`, at the
 * same order. That is how a `spawn_teammate` teammate — which inherits the Lead preset —
 * ends up with this text instead of the Lead's. Both bundles' checks assert the two sides
 * agree, because a drift would render both disciplines at once.
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  PRESET as PARENT_PRESET,
  METHODOLOGY_ROW_ID as PARENT_METHODOLOGY_ROW_ID,
  METHODOLOGY_MODULE as PARENT_METHODOLOGY_MODULE,
  METHODOLOGY_SOURCE,
  render as renderParent,
} from '../../dsh-qiushi-team/scripts/make-preset.mjs'
import { PRESET as TEAM_PRESET } from '../../dsh-zcode-team/scripts/make-preset.mjs'
// The persona base and the delegation-body splicer come from dsh-qiushi: it authors the
// Chinese text, and its anchors are the ones that text actually contains.
import { PERSONA_FILE, composePersona } from '../../dsh-qiushi/scripts/make-preset.mjs'
// The two removals this bundle needs are the lead bundle's own, so its function is reused
// rather than reimplemented: `dropSubagentRows` already targets exactly the zcode named
// subagents, and both bundles want the identical result.
// Reused, not reimplemented: the lead bundle already removes exactly the two zcode named
// subagents and gates exactly the two orchestration rows, which is what this bundle needs
// too. `dsh-zcode-team`'s own `disableDelegationRows` cannot be used here — its fold-back
// removes the gate text with `String.replace`, so it fails on any patch that already
// carries a `disabled: true` line, as this one does.
import {
  dropSubagentRows,
  gateOrchestrationRows,
  gateZcodeRows,
} from '../../dsh-qiushi-team-lead/scripts/make-preset.mjs'
import { standardPlugins, standardSource } from '../../dsh-zcode/scripts/make-preset.mjs'
import { delegationRows as layerDelegationRows, topRows as layerTopRows } from '../../dsh-zcode/scripts/layers.mjs'

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const PRESET_PATH = join(ROOT, 'cordis.patch.yml')
/** The methodology prose this bundle ships; a copy of the authored file below. */
export const METHODOLOGY_FILE = join(ROOT, 'text', 'methodology.md')
/** Re-exported so a consumer does not have to know which bundle authors it. */
export { METHODOLOGY_SOURCE }
/** The Team delegation prose, authored in dsh-qiushi next to the persona it replaces a section of. */
export const TEAM_DELEGATION_FILE = resolve(ROOT, '..', 'dsh-qiushi', 'text', 'persona-delegation-team.md')
/** The member discipline prose this bundle ships. */
export const DISCIPLINE_FILE = join(ROOT, 'text', 'member-discipline.md')

/** Preset identity this bundle contributes. */
export const PRESET = {
  rowId: 'preset-qiushi-team-member',
  id: 'qiushi-team-member',
  // Two past the Team preset, so the picker lists lead (8) before member (9).
  order: TEAM_PRESET.order + 3,
  name: '求是 Team Member 模式',
  description: '求是方法论 + team-member 纪律：简报即契约、守自己的写范围、报事实不报过程、发现即上报。Lead 派普通子代理时用它；spawn_teammate 的队友由 Lead 侧换上同一份纪律。',
}

/** The prompt row this bundle contributes, and the id that makes it legible in the patch. */
export const DISCIPLINE_MODULE = 'dsh-qiushi-team-member/discipline'
export const DISCIPLINE_ROW_ID = 'qiushi-member-discipline'

/**
 * Refresh this bundle's copy of the methodology prose from the authored file.
 * @returns the bytes written
 * @throws when the authored file is missing or empty
 */
export function syncMethodology() {
  const prose = readFileSync(METHODOLOGY_SOURCE, 'utf8')
  if (prose.trim().length === 0) throw new Error('the authored methodology file is empty: ' + METHODOLOGY_SOURCE)
  writeFileSync(METHODOLOGY_FILE, prose)
  return Buffer.byteLength(prose)
}

/**
 * Re-stamp the parent preset identity onto the inherited render.
 *
 * `dsh-qiushi-team`'s render carries its own identity; leaving it would make this bundle
 * write the parent's id and one of the two would become unselectable.
 * @param text - the inherited render.
 * @returns the same patch under this bundle's identity.
 * @throws when any identity line is not found verbatim.
 */
export function renamePreset(text) {
  const substitutions = [
    ['    - id: ' + PARENT_PRESET.rowId + '\n', '    - id: ' + PRESET.rowId + '\n'],
    ['        id: ' + PARENT_PRESET.id + '\n', '        id: ' + PRESET.id + '\n'],
    ['        order: ' + PARENT_PRESET.order + '\n', '        order: ' + PRESET.order + '\n'],
    ["        name: '" + PARENT_PRESET.name + "'\n", "        name: '" + PRESET.name + "'\n"],
    ["        description: '" + PARENT_PRESET.description + "'\n", "        description: '" + PRESET.description + "'\n"],
  ]
  let out = text
  for (const [from, to] of substitutions) {
    if (!out.includes(from)) {
      throw new Error('preset identity line not found in the inherited render: ' + JSON.stringify(from))
    }
    out = out.replace(from, to)
  }
  return out
}

/**
 * Append the discipline row after the inherited methodology row.
 *
 * Anchored on that row rather than the end of file so the addition lands inside the
 * preset's plugin list, adjacent to the other row this composition appends. The fold-back
 * removes exactly the appended text and must recover the input, which is the whole proof
 * that the addition reached nothing else.
 * @param text - the inherited render, already re-stamped.
 * @returns the patch with one more indent-10 row.
 * @throws when the anchor is missing, ambiguous, or the fold-back differs.
 */
export function appendDisciplineRow(text) {
  const anchor = '          - id: ' + PARENT_METHODOLOGY_ROW_ID + '\n'
    + "            name: '" + PARENT_METHODOLOGY_MODULE + "'"
  const at = text.indexOf(anchor)
  if (at === -1) throw new Error('methodology row anchor not found in the inherited render')
  if (text.indexOf(anchor, at + 1) !== -1) throw new Error('methodology row anchor appears more than once')
  const appended = [
    '          - id: ' + DISCIPLINE_ROW_ID,
    "            name: '" + DISCIPLINE_MODULE + "'",
  ].join('\n')
  const cut = at + anchor.length
  const patched = text.slice(0, cut) + '\n' + appended + text.slice(cut)
  if (patched.replace('\n' + appended, '') !== text) {
    throw new Error('discipline row addition touched bytes outside the appended rows')
  }
  return patched
}

/**
 * Say in the generated header what this bundle adds.
 *
 * Replaces the parent's methodology note with one that covers both rows, so a reader of
 * the generated file is not told about the methodology and left guessing at the second.
 * @param text - the rendered patch.
 * @returns the patch with the note replaced.
 * @throws when the parent note is not found verbatim or the replacement did not land.
 */
export function annotateHeader(text) {
  const anchor = [
    '#',
    '# This bundle also mounts qiushi-methodology (dsh-qiushi-team/methodology): the',
    '# 求是 methodology as one always-on prompt section at order -400, before the persona.',
    '# Its text is text/methodology.md, copied from dsh-qiushi by npm run preset;',
    '# scripts/check-patch.mjs fails when the two copies differ.',
  ].join('\n')
  if (!text.includes(anchor)) throw new Error('inherited methodology header note not found in render output')
  const note = [
    '#',
    '# This bundle mounts two prompt rows: qiushi-methodology (dsh-qiushi-team/methodology)',
    '# at order -400, and qiushi-member-discipline (dsh-qiushi-team-member/discipline) at',
    '# order -395. Both texts are copied from their authored copies by npm run preset;',
    '# scripts/check-patch.mjs fails when a copy differs.',
    '#',
    '# The discipline section is named `qiushi:team-role`, shared verbatim with',
    '# dsh-qiushi-team-lead. A nearer scope shadows a same-named section, which is how a',
    '# spawn_teammate teammate (which inherits the Lead preset) receives this text instead',
    '# of the Lead discipline. The preset is self-sufficient by construction: a child preset',
    '# replaces the parent composition rather than extending it.',
  ].join('\n')
  const withNote = text.replace(anchor, note)
  if (withNote === text) throw new Error('header annotation did not land')

  // The inherited note says the delegation rows carry no `agentPreset` so a child joins
  // the parent preset. That is true of the rows INSIDE this patch, but this bundle is
  // itself the preset those rows name, so read unqualified it tells a reader the opposite
  // of what this file is for.
  const inherited = [
    '# Each named subagent is a plain tool-subagent row with no `agentPreset`: DSH 0.2.1',
    '# removed `persona`/`toolFilter` and a child preset REPLACES the parent inheritance',
    '# rather than extending it, so a delegating child joins the parent preset and gets',
    '# its full tool set, its persona, and the `send_message` return channel.',
  ].join('\n')
  if (!withNote.includes(inherited)) throw new Error('inherited subagent-row note not found in render output')
  const qualified = [
    '# Delegation rows inside this patch carry no `agentPreset`, so a child they spawn',
    '# joins THIS preset and gets its whole tool set, its persona, and the `send_message`',
    '# return channel. This preset is itself named by `agentPreset` on the Lead-side',
    '# delegation rows, and a child preset REPLACES the parent composition rather than',
    '# extending it — which is why every tool a member needs is declared here.',
  ].join('\n')
  const patched = withNote.replace(inherited, qualified)
  if (patched === withNote) throw new Error('subagent-row note qualification did not land')
  return patched
}

/**
 * Render the bundle patch.
 * @param args - the derived child list, persona, source text, and its location.
 * @returns the complete patch file text.
 */
/**
 * Add the python tool row right after `tool-bash`.
 *
 * `python_run` reads its program from stdin, so a model that needs Python does not have to
 * thread a heredoc through a shell quoting layer — the failure mode that makes
 * `bash -c "python -c \"...\""` go wrong in ways the exit code does not show. Placing it
 * beside `tool-bash` keeps the two execution tools together in the list.
 *
 * The row mounts `dsh-tool-python` from the profile, not this bundle: the package ships its
 * own `dist/` and is linked into the profile, exactly like the shipped tool rows.
 * @param text - the rendered patch.
 * @returns the patch with the python row added.
 * @throws when the `tool-bash` row is missing, appears twice, or the fold-back differs.
 */
export function appendPythonRow(text) {
  // Idempotent: a bundle whose parent already added this row must not add it twice.
  if (text.includes(PYTHON_ROW_MARK)) return text
  const at = text.indexOf(BASH_ROW_ANCHOR)
  if (at === -1) throw new Error('tool-bash row anchor not found in the inherited render')
  if (text.indexOf(BASH_ROW_ANCHOR, at + 1) !== -1) throw new Error('tool-bash row anchor appears more than once')
  const appended = [
    '          - id: tool-python',
    "            name: 'dsh-tool-python'",
    '          - id: qiushi-python-guard',
    "            name: 'dsh-qiushi/python-guard'",
  ].join('\n')
  const cut = at + BASH_ROW_ANCHOR.length
  const patched = text.slice(0, cut) + '\n' + appended + text.slice(cut)
  // Fold back: removing exactly the insertion must recover the input byte for byte.
  if (patched.replace('\n' + appended, '') !== text) {
    throw new Error('python row addition touched bytes outside the appended row')
  }
  return patched
}

/** The `tool-bash` row the python row is inserted after. */
const PYTHON_ROW_MARK = '          - id: tool-python'

const BASH_ROW_ANCHOR = [
  '          - id: tool-bash',
  "            name: '@deepseek-ai/dsh-tool-bash'",
].join('\n')

export function render(args) {
  const rest = gateZcodeRows(gateOrchestrationRows(dropSubagentRows(renderParent(args))))
  return annotateHeader(appendDisciplineRow(renamePreset(appendPythonRow(rest))))
}

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(import.meta.filename)
if (isMain) {
  const bytes = syncMethodology()
  const { repo, file } = standardSource()
  const sourceText = readFileSync(file, 'utf8')
  // The parent's render consumes the parent's own layer inputs, and this bundle inherits
  // that composition unchanged, so the same inputs are forwarded verbatim.
  const args = {
    plugins: standardPlugins(sourceText),
    persona: composePersona(readFileSync(PERSONA_FILE, 'utf8'), readFileSync(TEAM_DELEGATION_FILE, 'utf8')),
    delegationRows: layerDelegationRows(),
    topRows: layerTopRows(),
    sourceText,
    sourceFile: file,
    repo,
  }
  const out = render(args)
  writeFileSync(PRESET_PATH, out)
  if (render(args) !== out) process.stdout.write('WARNING: generator is not byte-idempotent\n')
  process.stdout.write('synced text/methodology.md (' + bytes + ' bytes) and wrote cordis.patch.yml ('
    + out.length + ' chars) from ' + file + '\n')
}
