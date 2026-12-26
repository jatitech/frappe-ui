/**
 * @vitest-environment jsdom
 */

import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick, reactive, type App } from 'vue'
import { createAgent } from '@ui-sdk/vue/agent'
import { Breadcrumbs } from './components/Breadcrumbs'
import { ListHeaderCellSort } from './molecules/list'
import { Dialog } from './components/Dialog'
import { Select } from './components/Select'
import type { SelectOptionValue } from './components/Select/types'
import { Switch } from './components/Switch'
import { Password } from './components/Password'
import { SidebarItem, SidebarSection } from './components/Sidebar'
import { Tree } from './components/Tree'
import { SidebarRailItem } from './components/SidebarRail'
import { Tag } from './components/Tag'
import { Button } from './components/Button'
import { Tabs, TabList, TabTrigger, TabPanel } from './components/Tabs'
import { TextInput } from './components/TextInput'
import { Textarea } from './components/Textarea'

// jsdom has no CSS.escape, and ui-sdk calls it 300 ms after an unnamed listbox mounts.
globalThis.CSS ??= { escape: (value: string) => value } as typeof CSS

const agent = createAgent()

const mounted: App[] = []

async function mountPage(render: () => any) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render })
  mounted.push(app)
  app.mount(host)
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 0))
  return app
}

describe('agent-ready pilot', () => {
  afterEach(async () => {
    for (const app of mounted.splice(0)) app.unmount()
    await new Promise((resolve) => setTimeout(resolve, 0))
    document.body.innerHTML = ''
  })

  it('an agent can change a text input and a textarea, and the app sees it', async () => {
    const state = reactive({ name: 'Atlas', notes: '' })
    await mountPage(() =>
      h('div', [
        h(TextInput, {
          label: 'Project name',
          modelValue: state.name,
          'onUpdate:modelValue': (value: string) => (state.name = value),
        }),
        h(Textarea, {
          label: 'Notes',
          modelValue: state.notes,
          'onUpdate:modelValue': (value: string) => (state.notes = value),
        }),
      ]),
    )

    const result = await agent.act({
      steps: [
        { ref: 'Project name', action: 'setValue', args: ['Borealis'] },
        { ref: 'Notes', action: 'setValue', args: ['Ready for review'] },
      ],
    })
    expect(result.ok, result.error?.message).toBe(true)
    expect(state.name).toBe('Borealis')
    expect(state.notes).toBe('Ready for review')
  })

  it('names every control on a page', async () => {
    const state = reactive({
      digest: false,
      plan: null as SelectOptionValue | null,
    })
    await mountPage(() =>
      h('div', [
        h(Switch, {
          label: 'Weekly digest',
          modelValue: state.digest,
          'onUpdate:modelValue': (value: boolean) => (state.digest = value),
        }),
        h(Select, {
          label: 'Plan',
          options: [{ label: 'Starter', value: 'starter' }],
          modelValue: state.plan,
          'onUpdate:modelValue': (
            value: SelectOptionValue | null | undefined,
          ) => {
            state.plan = value ?? null
          },
        }),
        h(TextInput, { label: 'Project name', modelValue: '' }),
        h(Textarea, { label: 'Notes', modelValue: '' }),
        h(Button, { 'aria-label': 'Save settings' }, () => 'Save'),
      ]),
    )

    const unnamed = agent
      .snapshot()
      .filter(
        (entry) =>
          !entry.offPage &&
          entry.component !== 'more' &&
          entry.component !== 'closed',
      )
      .filter((entry) => !entry.label)
    expect(unnamed.map((entry) => entry.component)).toEqual([])
    const labels = agent.snapshot().map((entry) => entry.label)
    for (const label of [
      'Weekly digest',
      'Plan',
      'Project name',
      'Notes',
      'Save settings',
    ]) {
      expect(labels, `${label} is missing from the snapshot`).toContain(label)
    }
  })

  it('an agent can press a tab trigger by its label, though the snapshot lists only the open tab', async () => {
    const state = reactive({ view: 'overview' })
    await mountPage(() =>
      h(
        Tabs,
        {
          modelValue: state.view,
          'onUpdate:modelValue': (value: string | number) =>
            (state.view = String(value)),
        },
        () => [
          h(TabList, null, () => [
            h(TabTrigger, { value: 'overview' }, () => 'Overview'),
            h(TabTrigger, { value: 'activity' }, () => 'Activity'),
          ]),
          h(TabPanel, { value: 'overview' }, () => 'Overview panel'),
          h(TabPanel, { value: 'activity' }, () => 'Activity panel'),
        ],
      ),
    )

    const result = await agent.act({
      steps: [{ ref: 'Activity', action: 'press' }],
    })
    expect(result.ok, result.error?.message).toBe(true)
    expect(state.view).toBe('activity')
  })

  it('refuses a press on a data-agent-confirm button until the person approves', async () => {
    let approve = false
    const agent = createAgent({ allow: (step) => !step.confirm || approve })
    const clicks = reactive({ count: 0 })
    await mountPage(() =>
      h(
        Button,
        {
          'aria-label': 'Delete project',
          'data-agent-confirm': 'Deletes the project and its files',
          onClick: () => (clicks.count += 1),
        },
        () => 'Delete project',
      ),
    )

    const remove = { steps: [{ ref: 'Delete project', action: 'press' }] }
    expect((await agent.act(remove)).ok).toBe(false)
    expect(clicks.count).toBe(0)
    approve = true
    expect((await agent.act(remove)).ok).toBe(true)
    expect(clicks.count).toBe(1)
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

  it('an agent can find and confirm a Dialog action', async () => {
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

  it('an agent can find and dismiss a Tag', async () => {
    let dismissed = false
    await mountPage(() =>
      h(Tag, {
        label: 'Design',
        dismissible: true,
        onDismiss: () => {
          dismissed = true
        },
      }),
    )

    const names = agent.snapshot().map((item) => item.label)
    expect(names, 'Remove Design is missing from the snapshot').toContain(
      'Remove Design',
    )

    const result = await agent.act({
      steps: [{ ref: 'Remove Design', action: 'press' }],
    })
    expect(result.ok, result.error?.message).toBe(true)
    expect(dismissed).toBe(true)
  })

  it('an agent can find and reveal a Password', async () => {
    const state = reactive({ value: 'secret' })
    await mountPage(() =>
      h(Password, {
        label: 'API key',
        modelValue: state.value,
        'onUpdate:modelValue': (value: string | undefined) => {
          state.value = value ?? ''
        },
      }),
    )

    const names = agent.snapshot().map((item) => item.label)
    expect(names, 'Show password is missing from the snapshot').toContain(
      'Show password',
    )

    const result = await agent.act({
      steps: [{ ref: 'Show password', action: 'press' }],
    })
    expect(result.ok, result.error?.message).toBe(true)
    expect(document.querySelector('input')?.type).toBe('text')
  })

  it('an agent can find and press a Breadcrumbs item', async () => {
    let pressed = false
    await mountPage(() =>
      h(Breadcrumbs, {
        items: [
          {
            label: 'Projects',
            onClick: () => {
              pressed = true
            },
          },
          { label: 'Atlas' },
        ],
      }),
    )

    const names = agent.snapshot().map((item) => item.label)
    expect(names, 'Projects is missing from the snapshot').toContain('Projects')

    const result = await agent.act({
      steps: [{ ref: 'Projects', action: 'press' }],
    })
    expect(result.ok, result.error?.message).toBe(true)
    expect(pressed).toBe(true)
  })

  it('an agent can find and press a SidebarItem', async () => {
    let pressed = false
    await mountPage(() =>
      h(SidebarItem, {
        label: 'Inbox',
        icon: 'lucide-inbox',
        onClick: () => {
          pressed = true
        },
      }),
    )

    const names = agent.snapshot().map((item) => item.label)
    expect(names, 'Inbox is missing from the snapshot').toContain('Inbox')

    const result = await agent.act({
      steps: [{ ref: 'Inbox', action: 'press' }],
    })
    expect(result.ok, result.error?.message).toBe(true)
    expect(pressed).toBe(true)
  })

  it('an agent can find and press a SidebarRailItem', async () => {
    let pressed = false
    await mountPage(() =>
      h(SidebarRailItem, {
        label: 'Search',
        icon: 'lucide-search',
        onClick: () => {
          pressed = true
        },
      }),
    )

    const names = agent.snapshot().map((item) => item.label)
    expect(names, 'Search is missing from the snapshot').toContain('Search')

    const result = await agent.act({
      steps: [{ ref: 'Search', action: 'press' }],
    })
    expect(result.ok, result.error?.message).toBe(true)
    expect(pressed).toBe(true)
  })

  it('an agent can find and press a sortable list header', async () => {
    let pressed = false
    await mountPage(() =>
      h(
        ListHeaderCellSort,
        {
          onClick: () => {
            pressed = true
          },
        },
        { default: () => 'Name' },
      ),
    )

    const names = agent.snapshot().map((item) => item.label)
    expect(names, 'Name is missing from the snapshot').toContain('Name')

    const result = await agent.act({
      steps: [{ ref: 'Name', action: 'press' }],
    })
    expect(result.ok, result.error?.message).toBe(true)
    expect(pressed).toBe(true)
  })

  it('an agent can find and collapse a SidebarSection', async () => {
    await mountPage(() =>
      h(SidebarSection, { label: 'Projects', collapsible: true }, () =>
        h('span', 'Atlas'),
      ),
    )

    const names = agent.snapshot().map((item) => item.label)
    expect(names, 'Projects is missing from the snapshot').toContain('Projects')

    const result = await agent.act({
      steps: [{ ref: 'Projects', action: 'press' }],
    })
    expect(result.ok, result.error?.message).toBe(true)
    expect(
      document
        .querySelector('[data-slot="button"][aria-expanded]')
        ?.getAttribute('aria-expanded'),
    ).toBe('false')
  })

  it('an agent can find and expand a Tree node', async () => {
    await mountPage(() =>
      h(Tree, {
        nodes: [{ label: 'Docs', children: [{ label: 'Guide' }] }],
      }),
    )

    const names = agent.snapshot().map((item) => item.label)
    expect(names, 'Expand is missing from the snapshot').toContain('Expand')

    const result = await agent.act({
      steps: [{ ref: 'Expand', action: 'press' }],
    })
    expect(result.ok, result.error?.message).toBe(true)
  })
})
