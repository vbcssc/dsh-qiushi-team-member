#!/usr/bin/env node
/**
 * unit-discipline.mjs — the member discipline row, mounted for real in one preset scope.
 *
 * check-patch.mjs proves the generated document says the right thing. This proves the
 * module it names actually does it, and — the part that matters for a CHILD preset —
 * that mounting this row in a scope shadows a same-named row inherited from an outer
 * scope. That shadowing is how a `spawn_teammate` teammate receives this text; here it is
 * exercised through the module itself, without the Lead bundle's role row.
 *
 * Checked:
 *   1. the section renders exactly once, under its declared name;
 *   2. it orders after the methodology frame and before the persona;
 *   3. its body is the file on disk, byte for byte;
 *   4. mounted NEARER than a Lead section of the same name, it replaces that text rather
 *      than adding to it — asserted together with the inherited BEFORE state, because an
 *      AFTER-only assertion also passes on a harness that inherited nothing;
 *   5. a scope that does not mount it does not get the section;
 *   6. it carries no template hole.
 */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

import { Context } from '@deepseek-ai/cordis'
import { mountAgentLoopTestDependencies } from '@deepseek-ai/dsh-agent-loop-testkit'

import * as Discipline from '../src/discipline.js'
import * as Methodology from '../../dsh-qiushi-team/src/methodology.js'
import { SECTION_TEXT as LEAD_TEXT } from '../../dsh-qiushi-team-lead/src/discipline.js'

const fromTools = createRequire(createRequire(import.meta.url).resolve('@deepseek-ai/dsh-tools'))
const { createScope, scopeOf, bindScopeParent } = await import(pathToFileURL(fromTools.resolve('@deepseek-ai/dsh-scope')).href)

let passed = 0
const failures = []

async function test(label, body) {
  try {
    await body()
    passed += 1
    process.stdout.write('PASS ' + label + '\n')
  } catch (error) {
    const line = 'FAIL ' + label + ' - ' + error.message
    failures.push(line)
    process.stdout.write(line + '\n')
  }
}

const SHIPPED = readFileSync(new URL('../text/member-discipline.md', import.meta.url), 'utf8').trim()

/**
 * Build a context with a preset scope that does or does not mount the row.
 * @param options - whether to mount the row
 * @returns the context and the scope key to assemble for
 */
async function harness({ mounted = true } = {}) {
  const ctx = new Context()
  await mountAgentLoopTestDependencies(ctx)
  ctx.get('systemPrompt').section({ name: 'test:persona', order: 0, interpolate: false, text: () => 'PERSONA' })
  let preset
  await ctx.plugin((inner) => { preset = createScope(inner, { name: 'qiushi-member-preset' }) })
  if (mounted) {
    await preset.ctx.plugin(Methodology)
    await preset.ctx.plugin(Discipline)
  }
  return { ctx, key: scopeOf(preset.ctx) }
}

await test('the section renders exactly once under its declared name', async () => {
  const { ctx, key } = await harness()
  const mine = (await ctx.get('systemPrompt').assemble({ scope: key })).sections
    .filter(section => section.name === Discipline.SECTION_NAME)
  assert.equal(mine.length, 1)
})

await test('the section renders after the methodology frame and before the persona', async () => {
  const { ctx, key } = await harness()
  const order = (await ctx.get('systemPrompt').assemble({ scope: key })).sections.map(section => section.name)
  const at = order.indexOf(Discipline.SECTION_NAME)
  assert.ok(at > order.indexOf(Methodology.SECTION_NAME), 'renders before the methodology: ' + order.join(','))
  assert.ok(at < order.indexOf('test:persona'), 'renders after the persona: ' + order.join(','))
})

await test('the rendered body is the file on disk', async () => {
  const { ctx, key } = await harness()
  const mine = (await ctx.get('systemPrompt').assemble({ scope: key })).sections
    .find(section => section.name === Discipline.SECTION_NAME)
  assert.equal(mine.text, SHIPPED)
})

await test('a nearer scope replaces a same-named inherited section', async () => {
  const ctx = new Context()
  await mountAgentLoopTestDependencies(ctx)
  // Outer: a section of the same name, as a Lead preset would carry. Registered through a
  // plugin with `inject`, because a property read on a scope from outside is refused
  // ("cannot get property ... without inject").
  let outer
  await ctx.plugin((inner) => { outer = createScope(inner, { name: 'lead-preset' }) })
  await outer.ctx.plugin({
    name: 'fake-lead-section',
    inject: ['systemPrompt'],
    apply(c) {
      c.systemPrompt.section({
        name: Discipline.SECTION_NAME, order: Discipline.SECTION_ORDER, interpolate: false, text: LEAD_TEXT,
      })
    },
  })
  // Inner: a child scope bound to it, which mounts this row.
  // The child's ctx is keyed by the AGENT OBJECT (as `createScope(loopCtx, this)` does),
  // then bound to the preset key — which is what `composeFrom` -> `join` ->
  // `bindScopeParent(childKey, generation.key)` does for a delegated child. Both halves
  // matter: the key shape decides event delivery, the parent link decides section
  // inheritance, and modelling only one of them hid a real bug.
  const agent = { id: 'child', session: { header: {} } }
  const inner = createScope(ctx, agent)
  agent.ctx = inner.ctx
  bindScopeParent(scopeOf(inner.ctx), scopeOf(outer.ctx))
  const key = scopeOf(inner.ctx)

  const before = (await ctx.get('systemPrompt').assemble({ scope: key })).sections
    .filter(section => section.name === Discipline.SECTION_NAME)
  assert.equal(before.length, 1, 'the child must inherit the outer section')
  assert.equal(before[0].text, LEAD_TEXT, 'the inherited text is not the Lead discipline')

  await inner.ctx.plugin(Discipline)
  const after = (await ctx.get('systemPrompt').assemble({ scope: key })).sections
    .filter(section => section.name === Discipline.SECTION_NAME)
  assert.equal(after.length, 1, 'shadowing must not leave two sections')
  assert.equal(after[0].text, SHIPPED)
})

await test('a scope that does not mount the row does not get the section', async () => {
  const { ctx, key } = await harness({ mounted: false })
  const names = (await ctx.get('systemPrompt').assemble({ scope: key })).sections.map(section => section.name)
  assert.ok(!names.includes(Discipline.SECTION_NAME), 'leaked into: ' + names.join(','))
})

await test('the discipline carries no template hole', () => {
  assert.ok(!SHIPPED.includes('${'), 'interpolate:false, so a hole would print literally')
})

process.stdout.write('\n' + passed + ' passed, ' + failures.length + ' failed\n')
if (failures.length > 0) process.exitCode = 1
