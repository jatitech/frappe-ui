import { defineComponent, h, nextTick, ref } from 'vue'
import SettingsDialog from './SettingsDialog.vue'
import SettingsSidebar from './SettingsSidebar.vue'
import SettingsNavGroup from './SettingsNavGroup.vue'
import SettingsNavItem from './SettingsNavItem.vue'
import SettingsContent from './SettingsContent.vue'
import SettingsPanel from './SettingsPanel.vue'

const panel = (text: string) =>
  defineComponent({ render: () => h('div', { class: 'tab-panel' }, text) })

const tabs = [
  { label: 'Profile', value: 'profile', component: panel('Profile content') },
  { label: 'General', value: 'general', component: panel('General content') },
  { label: 'Members', value: 'members', component: panel('Members content') },
]

// A minimal consumer that wires the active tab the way an app would: the kit's
// ui-sdk Tabs owns selection, the consumer only binds `tab` and supplies a
// matching `value` on each nav item and panel.
const Harness = defineComponent({
  props: { open: { type: Boolean, default: true } },
  emits: ['update:open'],
  setup(props, { emit }) {
    const active = ref(tabs[0].value)
    return () =>
      h(
        SettingsDialog,
        {
          open: props.open,
          'onUpdate:open': (v: boolean) => emit('update:open', v),
          tab: active.value,
          'onUpdate:tab': (v: string) => (active.value = v),
        },
        () => [
          h(SettingsSidebar, () =>
            h(SettingsNavGroup, { label: 'Workspace' }, () =>
              tabs.map((tab) =>
                h(
                  SettingsNavItem,
                  { key: tab.value, value: tab.value },
                  () => tab.label,
                ),
              ),
            ),
          ),
          h(SettingsContent, () =>
            tabs.map((tab) =>
              h(SettingsPanel, { key: tab.value, value: tab.value }, () =>
                h(tab.component),
              ),
            ),
          ),
        ],
      )
  },
})

const ShortcutHarness = defineComponent({
  props: { keyboardShortcut: { default: undefined } },
  setup(props) {
    const open = ref(false)
    return () =>
      h(SettingsDialog, {
        open: open.value,
        keyboardShortcut: props.keyboardShortcut as any,
        'onUpdate:open': (value: boolean) => (open.value = value),
      })
  },
})

describe('SettingsDialog', () => {
  it('toggles with the default keyboard shortcut', () => {
    cy.mount(ShortcutHarness)
    cy.get('[role=dialog]').should('not.exist')
    cy.window().then((win) => {
      const isMac = /Mac|iPod|iPhone|iPad/i.test(win.navigator.platform)
      win.document.dispatchEvent(
        new win.KeyboardEvent('keydown', {
          key: ',',
          code: 'Comma',
          ctrlKey: !isMac,
          metaKey: isMac,
          shiftKey: true,
          bubbles: true,
          cancelable: true,
        }),
      )
    })
    cy.get('[role=dialog]').should('exist')
  })

  it('disables the keyboard shortcut when keyboardShortcut is false', () => {
    cy.mount(ShortcutHarness, { props: { keyboardShortcut: false } })
    cy.window().then((win) => {
      const isMac = /Mac|iPod|iPhone|iPad/i.test(win.navigator.platform)
      win.document.dispatchEvent(
        new win.KeyboardEvent('keydown', {
          key: ',',
          code: 'Comma',
          ctrlKey: !isMac,
          metaKey: isMac,
          shiftKey: true,
          bubbles: true,
          cancelable: true,
        }),
      )
    })
    cy.get('[role=dialog]').should('not.exist')
  })

  it('uses a new keyboardShortcut value after mount', () => {
    const keyboardShortcut = ref<false | 'Mod+K'>(false)
    const open = ref(false)
    cy.mount({
      render: () =>
        h(SettingsDialog, {
          open: open.value,
          keyboardShortcut: keyboardShortcut.value,
          'onUpdate:open': (value: boolean) => (open.value = value),
        }),
    })

    cy.then(() => {
      keyboardShortcut.value = 'Mod+K'
      return nextTick()
    })
    cy.window().then((win) => {
      const isMac = /Mac|iPod|iPhone|iPad/i.test(win.navigator.platform)
      win.document.dispatchEvent(
        new win.KeyboardEvent('keydown', {
          key: 'k',
          ctrlKey: !isMac,
          metaKey: isMac,
          bubbles: true,
          cancelable: true,
        }),
      )
    })
    cy.get('[role=dialog]').should('exist')
  })

  it('does not render while closed; renders when open (v-model:open)', () => {
    cy.mount(Harness, { props: { open: false } })
    cy.get('[role=dialog]').should('not.exist')

    cy.mount(Harness, { props: { open: true } })
    cy.get('[role=dialog]').should('exist')
  })

  it('renders all nav items in the sidebar', () => {
    cy.mount(Harness)
    cy.get('[role=dialog]').within(() => {
      cy.contains('Profile').should('exist')
      cy.contains('General').should('exist')
      cy.contains('Members').should('exist')
    })
  })

  it('shows the first tab content by default', () => {
    cy.mount(Harness)
    cy.get('[role=dialog] .tab-panel').should('have.text', 'Profile content')
  })

  it('switches the active tab on click', () => {
    cy.mount(Harness)
    cy.get('[role=dialog] .tab-panel').should('have.text', 'Profile content')
    cy.get('[role=dialog]').contains('Members').click()
    cy.get('[role=dialog] .tab-panel').should('have.text', 'Members content')
  })

  it('exposes tablist / tab / tabpanel roles with aria-selected', () => {
    cy.mount(Harness)
    cy.get('[role=tablist]').should('exist')
    cy.get('[role=tab]').should('have.length', 3)
    // cy.contains(selector, text) returns the element matching the selector;
    // a bare .contains() would drill into the inner label <span> instead.
    cy.contains('[role=tab]', 'Profile').should(
      'have.attr',
      'aria-selected',
      'true',
    )
    cy.contains('[role=tab]', 'Members').should(
      'have.attr',
      'aria-selected',
      'false',
    )
    cy.get('[role=tabpanel]').should('have.text', 'Profile content')
  })

  it('moves the active tab with arrow keys (manual activation needs Enter)', () => {
    cy.mount(Harness)
    cy.contains('[role=tab]', 'Profile').focus().type('{downarrow}')
    // manual activation: arrow only moves focus, selection follows on Enter
    cy.focused().should('contain.text', 'General')
    cy.focused().type('{enter}')
    cy.get('[role=tabpanel]').should('have.text', 'General content')
  })

  it('selects on its own when `tab` is not bound, and keeps number values', () => {
    const onTab = cy.spy().as('onTab')
    cy.mount({
      render: () =>
        h(SettingsDialog, { open: true, 'onUpdate:tab': onTab }, () => [
          h(SettingsSidebar, () =>
            [1, 2].map((n) =>
              h(SettingsNavItem, { value: n }, () => `Tab ${n}`),
            ),
          ),
          h(SettingsContent, () =>
            [1, 2].map((n) =>
              h(SettingsPanel, { value: n }, () => `Panel ${n}`),
            ),
          ),
        ]),
    })
    cy.get('[role=tab][aria-selected=true]').should('not.exist')
    cy.contains('[role=tab]', 'Tab 2').click()
    cy.contains('Panel 2').should('be.visible')
    cy.get('@onTab').should('have.been.calledOnceWith', 2)
  })

  it('keeps hidden panels mounted when unmountOnHide is false', () => {
    const tab = ref('a')
    const mountTabs = (unmountOnHide: boolean) =>
      cy.mount({
        render: () =>
          h(
            SettingsDialog,
            {
              open: true,
              unmountOnHide,
              tab: tab.value,
              'onUpdate:tab': (value: any) => (tab.value = value),
            },
            () => [
              h(SettingsSidebar, () =>
                ['a', 'b'].map((v) =>
                  h(SettingsNavItem, { value: v }, () => v),
                ),
              ),
              h(SettingsContent, () =>
                ['a', 'b'].map((v) =>
                  h(SettingsPanel, { value: v }, () =>
                    h('input', { id: `field-${v}` }),
                  ),
                ),
              ),
            ],
          ),
      })

    mountTabs(false)
    cy.get('#field-a').type('draft')
    cy.contains('[role=tab]', 'b').click()
    cy.get('#field-b').should('be.visible')
    cy.get('#field-a').should('exist').and('not.be.visible')
    cy.contains('[role=tab]', 'a').click()
    cy.get('#field-a').should('be.visible').and('have.value', 'draft')

    mountTabs(true)
    cy.get('#field-a').should('be.visible')
    cy.get('#field-b').should('not.exist')
  })

  it('emits update:open when the dialog is closed', () => {
    const onUpdate = cy.spy().as('onUpdate')
    cy.mount(Harness, {
      props: { open: true, 'onUpdate:open': onUpdate },
    })
    cy.get('[role=dialog]').should('exist')
    cy.get('body').type('{esc}')
    cy.get('@onUpdate').should('have.been.calledWith', false)
  })
})
