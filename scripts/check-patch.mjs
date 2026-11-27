#!/usr/bin/env node
/**
 * check-patch.mjs — static checks on the generated patch and on the text it ships.
 *
 * The inherited composition checks run through `dsh-qiushi-team`'s own gate; what this
 * file adds is everything specific to the discipline row and to the fact that this preset
 * is used as a CHILD preset.
 *
 * Checked, in order of how badly each one fails:
 *
 *   1. this bundle's preset identity is stamped and no inherited identity survives;
 *   2. the discipline row is mounted exactly once, naming a module this package exports;
 *   3. SELF-SUFFICIENCY: a child preset replaces the parent composition instead of
 *      extending it, so the Team tools — `send_message` above all, since it is the return
 *      channel — must be present in this patch. This is the failure an earlier revision of
 *      `dsh-zcode` hit silently, and it is why this check exists at all;
 *   4. the discipline section name and order match the Lead bundle's, because that
 *      agreement is what lets the Lead's role row shadow this text onto a teammate;
 *   5. the prose carries every rule the description promises, and stays inside a budget;
 *   6. regenerating reproduces the file byte for byte.
 */

import { readFileSync } from 'node:fs'

import {
  DISCIPLINE_FILE,
  DISCIPLINE_MODULE,
  DISCIPLINE_ROW_ID,
  METHODOLOGY_FILE,
  METHODOLOGY_SOURCE,
  PRESET,
  PRESET_PATH,
  TEAM_DELEGATION_FILE,
  render,
} from './make-preset.mjs'
import { PRESET as PARENT_PRESET } from '../../dsh-qiushi-team/scripts/make-preset.mjs'
import { PRESET as TEAM_PRESET } from '../../dsh-zcode-team/scripts/make-preset.mjs'
import { PERSONA_FILE, composePersona } from '../../dsh-qiushi/scripts/make-preset.mjs'
import { SECTION_NAME, SECTION_ORDER } from '../src/discipline.js'
import * as LeadDiscipline from '../../dsh-qiushi-team-lead/src/discipline.js'
import * as LeadBundle from '../../dsh-qiushi-team-lead/scripts/make-preset.mjs'
// Read from the source of truth rather than redeclaring: this bundle deliberately reuses
// those two lists, so a local copy would be a second definition of the same fact.
const { DROPPED_SUBAGENT_ROWS, GATED_ORCHESTRATION_ROWS } = LeadBundle
import { standardPlugins, standardSource } from '../../dsh-zcode/scripts/make-preset.mjs'
import { delegationRows as layerDelegationRows, topRows as layerTopRows } from '../../dsh-zcode/scripts/layers.mjs'

const patch = readFileSync(PRESET_PATH, 'utf8')
/** This bundle's persona: dsh-qiushi's Chinese base with the Team delegation body spliced in. */
const composedPersona = () => composePersona(
  readFileSync(PERSONA_FILE, 'utf8'),
  readFileSync(TEAM_DELEGATION_FILE, 'utf8'),
)
const methodology = readFileSync(METHODOLOGY_FILE, 'utf8')
const discipline = readFileSync(DISCIPLINE_FILE, 'utf8')
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const checks = []

/**
 * Record one check.
 * @param label what was asserted
 * @param ok whether it held
 */
function check(label, ok) {
  checks.push(ok)
  process.stdout.write((ok ? 'PASS ' : 'FAIL ') + label + '\n')
}

// 1. Identity.
check('the preset row is ' + PRESET.rowId, patch.includes('    - id: ' + PRESET.rowId + '\n'))
check('the preset id is ' + PRESET.id, patch.includes('        id: ' + PRESET.id + '\n'))
check('the preset order is ' + PRESET.order, patch.includes('        order: ' + PRESET.order + '\n'))
check('the preset name is restated', patch.includes("        name: '" + PRESET.name + "'\n"))
check('the preset description is restated', patch.includes("        description: '" + PRESET.description + "'\n"))
check('no qiushi-team identity survives',
  !patch.includes('    - id: ' + PARENT_PRESET.rowId + '\n')
  && !patch.includes('        id: ' + PARENT_PRESET.id + '\n'))
check('the order does not collide with the Team preset', PRESET.order !== TEAM_PRESET.order)
check('the order does not collide with the inherited qiushi identity', PRESET.order !== PARENT_PRESET.order)

// 2. The row this bundle adds.
const rows = patch.match(new RegExp('^ {10}- id: ' + DISCIPLINE_ROW_ID + '$', 'gm')) ?? []
check('the discipline row is mounted exactly once', rows.length === 1)
check('the discipline row names a module this bundle publishes',
  patch.includes('          - id: ' + DISCIPLINE_ROW_ID + '\n' + "            name: '" + DISCIPLINE_MODULE + "'\n"))
check('package.json exports the module the row names',
  pkg.exports?.['./discipline'] === './src/discipline.js')
check('package.json declares the patch as this bundle', pkg.dsh?.bundle?.patch === './cordis.patch.yml')
const installed = patch.indexOf('    - id: ' + PRESET.rowId + '\n')
check('the discipline row sits inside the preset that declares it',
  installed !== -1 && patch.indexOf(DISCIPLINE_MODULE, installed) !== -1)

// 3. Self-sufficiency — the reason this file exists.
//
// A delegation row naming this preset REPLACES the parent composition; nothing is
// inherited. The Team tool row is how a member gets `send_message` back to the Lead.
check('the Team tool row is mounted', patch.split('\n').filter(line => line === '          - id: agent-team-tools').length === 1
  && patch.includes("            name: 'dsh-agent-team-tools'\n"))
// The four lifecycle tools a member needs; `send_message` is the return channel.
const MEMBER_TOOLS = ['spawn_teammate', 'send_message', 'list_agents', 'wait_agent', 'interrupt_agent']
for (const tool of MEMBER_TOOLS) {
  check('the composition can reach ' + tool,
    patch.includes(tool) || patch.includes("name: 'dsh-agent-team-tools'"))
}
check('the ask-user tool is mounted (a member must be able to ask)',
  patch.includes("name: '@deepseek-ai/dsh-tool-ask-user'"))
check('the todo tool is mounted (a member tracks its own steps)',
  patch.includes("name: '@deepseek-ai/dsh-tool-todo'"))
check('the filesystem and shell tool surface is present',
  /name: '@deepseek-ai\/dsh-tool-(read|write|edit|pwsh|bash)/.test(patch))

// 4. The two sides of the shadowing contract.
check('the section name is namespaced', SECTION_NAME.startsWith('qiushi:'))
check('the section renders after the methodology frame', SECTION_ORDER > -400)
check('the section renders before the persona', SECTION_ORDER < 0)
check('the Lead bundle registers the same section name', LeadDiscipline.SECTION_NAME === SECTION_NAME)
check('the Lead bundle registers at the same order', LeadDiscipline.SECTION_ORDER === SECTION_ORDER)
check('the two bundles ship different text (otherwise the swap is pointless)',
  LeadDiscipline.SECTION_TEXT !== discipline.trim())

// 5. The text itself.
const required = [
  ['the brief-is-the-world rule', /Your brief is your whole world/],
  ['the write scope is a boundary', /The write scope in it is a boundary/],
  ['the code wins over a stale brief', /When the brief contradicts the code, the code wins/],
  ['finishing your own scope first', /Finish your scope before expanding it/],
  ['not doing the Lead\'s job', /Do not do the Lead's job/],
  ['not silently narrowing scope', /Do not silently narrow your scope either/],
  ['reporting findings not steps', /Report what you found, not what you did/],
  ['the three kinds of statement', /Verified/],
  ['no upgrading an unverified result', /Never upgrade an unverified result/],
  ['reporting early', /The moment you find something that changes what the Lead should do next/],
  ['what a message must contain', /What a message must contain/],
  ['the shared filesystem', /You share one working directory and one filesystem/],
  ['settling with the other member directly', /settle it with that member directly/],
  ['re-reading the artifact', /Re-read the artifact, not your account of it/],
  ['checking the brief\'s acceptance condition', /Check the acceptance condition in the brief/],
  ['saying what you did not do', /Say what you did not do/],
]
for (const [label, pattern] of required) check('the text carries ' + label, pattern.test(discipline))
check('the text stays inside its size budget (<= 12 KB)', Buffer.byteLength(discipline) <= 12288)
check('the text is not empty', discipline.trim().length > 3000)
check('the text names no PTC-specific call surface', !/run_code|await tools\./.test(discipline))
check('the text does not restate the Lead discipline verbatim',
  !discipline.includes('Your hands are for integration, not for production'))

// 6. The methodology copy and the inherited composition.
check('text/methodology.md is byte-identical to the authored copy',
  methodology === readFileSync(METHODOLOGY_SOURCE, 'utf8'))
check('the methodology row is still mounted',
  patch.split('\n').filter(line => line === '          - id: qiushi-methodology').length === 1)
check('the persona still carries the Team delegation body', composedPersona().includes('Agent Team'))

// 7. The delegation surface matches the Lead bundle's.
//
// `spawn_teammate` is the only delegation channel here for the same reasons it is there:
// several subagent tools under one preset are one capability under several names, and a
// workflow run's workers would join the caller's composition and read the WRONG
// discipline. The two bundles must agree on this, because a member is spawned by a Lead
// running the other preset, and a member that could delegate differently would make the
// pair's behaviour depend on which one happened to spawn first.
for (const id of DROPPED_SUBAGENT_ROWS) {
  check('"' + id + '" is removed from the patch entirely',
    !new RegExp(`^ {14}- id: ${id}$`, 'm').test(patch))
}
for (const id of GATED_ORCHESTRATION_ROWS) {
  const gated = patch.match(new RegExp(`^ {14}- id: ${id}\\n {16}name: [^\\n]*\\n {16}disabled: true\\n`, 'm'))
  check('"' + id + '" is gated', gated !== null)
}
check('no zcode named-subagent row survives under another id',
  !/toolName: subagent_(?:explore|general)\b/.test(patch))
check('the delegation group keeps no ungated subagent or workflow row',
  (patch.match(/^ {14}- id: [^\n]+\n {16}name: [^\n]+\n(?! {16}disabled:)/gm) ?? [])
    .every(entry => !/tool-subagent|workflow/.test(entry)))
check('both bundles drop and gate the same row ids',
  DROPPED_SUBAGENT_ROWS.join() === LeadBundle.DROPPED_SUBAGENT_ROWS.join()
  && GATED_ORCHESTRATION_ROWS.join() === LeadBundle.GATED_ORCHESTRATION_ROWS.join())


// Only the two turn-boundary guards are gated, as of 2026-11-27. The seven prompt-hint
// rows stay mounted: turning off a guard removes an obstacle, while turning off a hint
// removes a correction (`shell-hint`, `observed-write-hint`, `edit-notfound-hint` and
// `situation` all fix measured defects).
// This bundle renders from dsh-zcode-team rather than dsh-qiushi, so it never passes
// through that bundle's DISABLE_ZCODE_* switches and needs its own gate plus its own
// assertion. Pinned here so a future edit that re-enables one has to change this line.
const ZCODE_ROWS_TO_GATE = [
  'zcode-verification-guard',
  'zcode-reproduce-guard',
]
const ZCODE_HINT_ROWS_TO_KEEP = [
  'zcode-situation',
  'zcode-read-dedup',
  'zcode-observed-write-hint',
  'zcode-edit-notfound-hint',
  'zcode-shell-hint',
  'zcode-record-nudge',
]
const rowBlockOfZcode = (id) => {
  const at = patch.indexOf('          - id: ' + id + '\n')
  if (at === -1) return null
  const next = patch.indexOf('\n          - id: ', at + 1)
  return patch.slice(at, next === -1 ? patch.length : next)
}
check('exactly the two guard rows are gated and every hint row stays mounted',
  ZCODE_ROWS_TO_GATE.every(id => {
    const block = rowBlockOfZcode(id)
    return block !== null && /^ +disabled: true$/m.test(block)
  })
    && ZCODE_HINT_ROWS_TO_KEEP.every(id => {
      const block = rowBlockOfZcode(id)
      return block !== null && !/^ +disabled: true$/m.test(block)
    }),
  [
    ...ZCODE_ROWS_TO_GATE.filter(id => {
      const block = rowBlockOfZcode(id)
      return block === null || !/^ +disabled: true$/m.test(block)
    }).map(id => id + '(ungated)'),
    ...ZCODE_HINT_ROWS_TO_KEEP.filter(id => {
      const block = rowBlockOfZcode(id)
      return block === null || /^ +disabled: true$/m.test(block)
    }).map(id => id + '(gated)'),
  ].join(', ') || 'ok')
// The verification guard is gated too, and asserted separately from the loop above so a
// patch that drops the row instead of gating it fails here rather than passing silently.
check('the verification guard is mounted and gated',
  rowBlockOfZcode('zcode-verification-guard') !== null
    && /^ +disabled: true$/m.test(rowBlockOfZcode('zcode-verification-guard')))
// 7. Idempotence.
const { repo, file } = standardSource()
const sourceText = readFileSync(file, 'utf8')
const args = {
  plugins: standardPlugins(sourceText),
  persona: composedPersona(),
  delegationRows: layerDelegationRows(),
  topRows: layerTopRows(),
  sourceText,
  sourceFile: file,
  repo,
}
check('regenerating reproduces the file byte for byte', render(args) === patch)

const failed = checks.filter(ok => !ok).length
process.stdout.write('\n' + (checks.length - failed) + ' passed, ' + failed + ' failed\n')
if (failed > 0) process.exitCode = 1
