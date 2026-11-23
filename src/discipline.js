/**
 * `dsh-qiushi-team-member/discipline` — the team-member discipline as one prompt section.
 *
 * ## Why the section name is shared with the Lead bundle, on purpose
 *
 * This section is named `qiushi:team-role`, and `dsh-qiushi-team-lead/discipline`
 * registers a section under the SAME name at the SAME order. That sharing is the
 * mechanism, not a collision: `systemPrompt.section()` is scope-aware, so a nearer scope
 * shadows a same-named section from an outer one.
 *
 * Two paths reach this text:
 *
 * 1. **A plain subagent** delegated through a delegation row carrying
 *    `agentPreset: qiushi-team-member`. It mounts this preset for real, so this section
 *    is simply its own.
 * 2. **A `spawn_teammate` teammate**, which inherits the Lead's preset because the Team
 *    roster forwards no preset. `dsh-qiushi-team-lead/role` re-registers this same
 *    section name in the teammate's own scope, shadowing the Lead's text.
 *
 * Renaming either side breaks path 2 silently: both sections would render and a teammate
 * would be told both to lead and to follow. `scripts/check-patch.mjs` in both bundles
 * asserts the names and orders match byte for byte.
 *
 * @module dsh-qiushi-team-member/discipline
 */

import { readFileSync } from 'node:fs'

export const name = 'qiushi-member-discipline'

/** The one registry this row reads. */
export const inject = ['systemPrompt']

/**
 * Section name, shared verbatim with `dsh-qiushi-team-lead/discipline`.
 *
 * The sharing is the shadowing contract; see the module JSDoc.
 */
export const SECTION_NAME = 'qiushi:team-role'

/** Placement: after the methodology frame at -400, before the persona at 0. */
export const SECTION_ORDER = -395

/** The discipline prose, read once at module load. */
export const SECTION_TEXT = readFileSync(new URL('../text/member-discipline.md', import.meta.url), 'utf8').trim()

/**
 * Register the member discipline for the mounting scope.
 * @param ctx - the plugin context; its scope decides which preset is affected
 */
export function apply(ctx) {
  ctx.systemPrompt.section({
    name: SECTION_NAME,
    order: SECTION_ORDER,
    interpolate: false,
    text: SECTION_TEXT,
  })
}
