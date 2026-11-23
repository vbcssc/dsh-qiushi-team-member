/**
 * dsh-qiushi-team-member — the bundle patch plus the member discipline row.
 *
 * The preset this bundle contributes is generated into `cordis.patch.yml`; the only
 * runtime API is `./discipline`, one prompt section named `qiushi:team-role`.
 *
 * That name is shared with `dsh-qiushi-team-lead/discipline` on purpose — see the
 * discipline module's JSDoc. Two paths reach this preset:
 *
 * - A delegation row in the Lead preset carries `agentPreset: qiushi-team-member`, so a
 *   plain subagent mounts this preset outright.
 * - A `spawn_teammate` teammate inherits the Lead preset instead, and
 *   `dsh-qiushi-team-lead/role` shadows that inherited section with this same text.
 *
 * This preset is self-sufficient on purpose: a child preset REPLACES the parent
 * composition rather than extending it, so every tool a member needs — the Team tools
 * included, `send_message` above all, since that is the return channel — must be declared
 * here. `scripts/check-patch.mjs` fails when one goes missing.
 * @module dsh-qiushi-team-member
 */

export {}
