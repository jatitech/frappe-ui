/**
 * @vitest-environment jsdom
 */

import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick, reactive } from 'vue'
import { createAgent } from '@ui-sdk/vue/agent'
import { Dialog } from './components/Dialog'
import { Select } from './components/Select'
import type { SelectOptionValue } from './components/Select/types'
import { Switch } from './components/Switch'

const agent = createAgent()

async function mountPage(render: () => any) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render })
  app.mount(host)
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 0))
  return app
}

describe('agent-ready pilot', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('an agent can find and change a Switch by its label', async () => {
    const state = reactive({ digest: false })
    await mountPage(() =>
      h(Switch, {
        label: 'Weekly digest',
        modelValue: state.digest,
        'onUpdate:modelValue': (value: boolean) => (state.digest = value),
      }),
    )

    const entry = agent
      .snapshot()
      .find((item) => item.label === 'Weekly digest')
    expect(entry, 'Weekly digest is missing from the snapshot').toBeDefined()

    const result = await agent.act({
      steps: [{ ref: 'Weekly digest', action: 'setChecked', args: [true] }],
    })
    expect(result.ok, result.error?.message).toBe(true)
    expect(state.digest).toBe(true)
  })

  it('an agent can find and pick a Select option by its label', async () => {
    const state = reactive<{ plan: SelectOptionValue | null }>({ plan: null })
    await mountPage(() =>
      h(Select, {
        label: 'Plan',
        options: [
          { label: 'Starter', value: 'starter' },
          { label: 'Team', value: 'team' },
        ],
        modelValue: state.plan,
        'onUpdate:modelValue': (
          value: SelectOptionValue | null | undefined,
        ) => {
          state.plan = value ?? null
        },
      }),
    )

    const entry = agent.snapshot().find((item) => item.label === 'Plan')
    expect(entry, 'Plan is missing from the snapshot').toBeDefined()

    const result = await agent.act({
      steps: [{ ref: 'Plan', action: 'setValue', args: ['team'] }],
    })
    expect(result.ok, result.error?.message).toBe(true)
    expect(state.plan).toBe('team')
  })

  // Known gap: Dialog actions render frappe-ui's native <button>, which snapshot() cannot see.
  it.fails('an agent can find and confirm a Dialog action', async () => {
    const state = reactive({ open: true, deleted: false })
    await mountPage(() =>
      h(Dialog, {
        open: state.open,
        'onUpdate:open': (value: boolean) => (state.open = value),
        title: 'Delete project',
        actions: [
          {
            label: 'Delete forever',
            variant: 'solid',
            theme: 'red',
            onClick: () => {
              state.deleted = true
            },
          },
        ],
      }),
    )

    const names = agent.snapshot().map((item) => item.label)
    expect(names, 'Delete forever is missing from the snapshot').toContain(
      'Delete forever',
    )

    const result = await agent.act({
      steps: [
        { ref: 'Delete project', action: 'press', args: ['Delete forever'] },
      ],
    })
    expect(result.ok, result.error?.message).toBe(true)
    expect(state.deleted).toBe(true)
  })
})
