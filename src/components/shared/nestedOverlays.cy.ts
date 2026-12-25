import { defineComponent, h, ref } from 'vue'
import BottomSheet from '../BottomSheet/BottomSheet.vue'
import Button from '../Button/Button.vue'
import Combobox from '../Combobox/Combobox.vue'
import Dialog from '../Dialog/Dialog.vue'
import Dropdown from '../Dropdown/Dropdown.vue'
import MultiSelect from '../MultiSelect/MultiSelect.vue'
import Popover from '../Popover/Popover.vue'
import Select from '../Select/Select.vue'
import ChartTooltip from '../../charts/components/ChartTooltip.vue'
import {
  Editor,
  EditorContent,
  EditorTableMenu,
  RichTextKit,
} from '../../molecules/editor'
import '../../molecules/editor/style.css'

// One overlay opened from inside another. The selectors are roles and
// `data-cy` only, so the cases do not depend on which library draws a layer.

const fruits = [
  { label: 'Apple', value: 'a' },
  { label: 'Banana', value: 'b' },
]

const button = (name: string, label = name) =>
  h('button', { 'data-cy': name, type: 'button' }, label)

const dialog = () => cy.get('[data-cy="dialog-body"]')
const focused = (name: string) =>
  cy.focused().should('have.attr', 'data-cy', name)

/** Opens a dialog from a real trigger, with `content` as its body. */
function mountInDialog(content: () => any) {
  cy.mount(
    defineComponent({
      setup() {
        const open = ref(false)
        return () => [
          h(
            'button',
            { 'data-cy': 'open-dialog', onClick: () => (open.value = true) },
            'Open',
          ),
          h(
            Dialog,
            {
              title: 'Host',
              open: open.value,
              'onUpdate:open': (value: boolean) => (open.value = value),
            },
            {
              default: () =>
                h(
                  'div',
                  { 'data-cy': 'dialog-body', style: 'min-height: 160px' },
                  [content()],
                ),
            },
          ),
        ]
      },
    }),
  )
  cy.get('[data-cy="open-dialog"]').focus().click()
  dialog().should('be.visible')
}

function mountInPopover(content: () => any) {
  cy.mount(() =>
    h(Popover, null, {
      trigger: () => button('open-popover'),
      default: () =>
        h(
          'div',
          { 'data-cy': 'popover-body', style: 'width: 240px; height: 160px' },
          [content()],
        ),
    }),
  )
  cy.get('[data-cy="open-popover"]').click()
  cy.get('[data-cy="popover-body"]').should('be.visible')
}

function closeDialogWithEscape() {
  cy.press(Cypress.Keyboard.Keys.ESC)
  dialog().should('not.exist')
  focused('open-dialog')
}

describe('nested overlays', () => {
  describe('in a Dialog', () => {
    describe('Select', () => {
      function mountSelect() {
        const value = ref('a')
        mountInDialog(() =>
          h(Select, {
            modelValue: value.value,
            'onUpdate:modelValue': (next: any) => (value.value = next),
            options: fruits,
          }),
        )
        cy.get('[role="combobox"]').click()
        cy.get('[role="listbox"]').should('be.visible')
        return value
      }

      it('takes a click and keeps the dialog open', () => {
        const value = mountSelect()
        cy.contains('[role="option"]', 'Banana').click()
        cy.get('[role="listbox"]').should('not.exist')
        cy.then(() => expect(value.value).to.equal('b'))
        dialog().should('be.visible')
      })

      it('Escape closes the list, returns focus, then closes the dialog', () => {
        mountSelect()
        cy.press(Cypress.Keyboard.Keys.ESC)
        cy.get('[role="listbox"]').should('not.exist')
        dialog().should('be.visible')
        cy.focused().should('have.attr', 'role', 'combobox')
        closeDialogWithEscape()
      })
    })

    describe('Dropdown', () => {
      function mountDropdown() {
        const onClick = cy.spy().as('action')
        mountInDialog(() =>
          h(
            Dropdown,
            {
              options: [
                { label: 'Archive', onClick },
                { label: 'Move', submenu: [{ label: 'Inbox', onClick }] },
              ],
            },
            { trigger: () => button('menu') },
          ),
        )
        cy.get('[data-cy="menu"]').click()
        cy.get('[role="menu"]').should('be.visible')
      }

      it('takes a click and keeps the dialog open', () => {
        mountDropdown()
        cy.contains('[role="menuitem"]', 'Archive').click()
        cy.get('@action').should('have.been.calledOnce')
        cy.get('[role="menu"]').should('not.exist')
        dialog().should('be.visible')
      })

      it('runs an item in a submenu', () => {
        mountDropdown()
        cy.contains('[role="menuitem"]', 'Move').click()
        cy.contains('[role="menuitem"]', 'Inbox').click()
        cy.get('@action').should('have.been.calledOnce')
        cy.get('[role="menu"]').should('not.exist')
        dialog().should('be.visible')
      })

      it('Escape closes the menu, returns focus, then closes the dialog', () => {
        mountDropdown()
        cy.press(Cypress.Keyboard.Keys.ESC)
        cy.get('[role="menu"]').should('not.exist')
        dialog().should('be.visible')
        focused('menu')
        closeDialogWithEscape()
      })
    })

    describe('Popover', () => {
      function mountPopover() {
        mountInDialog(() =>
          h(Popover, null, {
            trigger: () => button('edit'),
            default: () => h('input', { 'data-cy': 'field' }),
          }),
        )
        cy.get('[data-cy="edit"]').click()
        cy.get('[data-cy="field"]').should('be.visible')
      }

      it('takes clicks and typing', () => {
        mountPopover()
        cy.get('[data-cy="field"]').click()
        focused('field').type('hello')
        cy.get('[data-cy="field"]').should('have.value', 'hello')
        dialog().should('be.visible')
      })

      it('Escape closes the popover, returns focus, then closes the dialog', () => {
        mountPopover()
        focused('field')
        cy.press(Cypress.Keyboard.Keys.ESC)
        cy.get('[data-cy="field"]').should('not.exist')
        dialog().should('be.visible')
        focused('edit')
        closeDialogWithEscape()
      })
    })

    for (const trigger of ['input', 'button'] as const) {
      describe(`Combobox with trigger="${trigger}"`, () => {
        function mountCombobox() {
          const value = ref<any>(null)
          mountInDialog(() =>
            h(Combobox, {
              trigger,
              placeholder: 'Pick',
              modelValue: value.value,
              'onUpdate:modelValue': (next: any) => (value.value = next),
              options: fruits,
            }),
          )
          if (trigger === 'input') dialog().find('input').click()
          else dialog().contains('button', 'Pick').click()
          cy.get('[role="option"]').should('have.length', 2)
          return value
        }

        it('filters, takes a click and keeps the dialog open', () => {
          const value = mountCombobox()
          cy.focused().type('ban')
          cy.get('[role="option"]').should('have.length', 1).click()
          cy.get('[role="option"]').should('not.exist')
          cy.then(() => expect(value.value).to.equal('b'))
          dialog().should('be.visible')
        })

        it('Escape closes only the list', () => {
          mountCombobox()
          cy.press(Cypress.Keyboard.Keys.ESC)
          cy.get('[role="option"]').should('not.exist')
          dialog().should('be.visible')
          closeDialogWithEscape()
        })
      })
    }

    describe('MultiSelect', () => {
      function mountMultiSelect() {
        const value = ref<any[]>([])
        mountInDialog(() =>
          h(MultiSelect, {
            placeholder: 'Pick',
            modelValue: value.value,
            'onUpdate:modelValue': (next: any) => (value.value = next),
            options: fruits,
          }),
        )
        dialog().contains('button', 'Pick').click()
        cy.get('[role="option"]').should('have.length', 2)
        return value
      }

      it('takes clicks and keeps the list and the dialog open', () => {
        const value = mountMultiSelect()
        cy.contains('[role="option"]', 'Apple').click()
        cy.contains('[role="option"]', 'Banana').click()
        cy.then(() => expect(value.value).to.deep.equal(['a', 'b']))
        cy.get('[role="option"]').should('have.length', 2)
        dialog().should('exist')
      })

      it('Escape closes only the list', () => {
        mountMultiSelect()
        cy.press(Cypress.Keyboard.Keys.ESC)
        cy.get('[role="option"]').should('not.exist')
        dialog().should('be.visible')
        closeDialogWithEscape()
      })
    })

    it('shows the tooltip of a Button above the dialog', () => {
      mountInDialog(() => h(Button, { label: 'Save', tooltip: 'Save it' }))
      cy.contains('button', 'Save').trigger('pointermove', {
        pointerType: 'mouse',
      })
      cy.get('[role="tooltip"]').should('exist')
      cy.contains(':visible', 'Save it').then(($tip) => {
        const { left, top, width, height } = $tip[0].getBoundingClientRect()
        const hit = document.elementFromPoint(
          left + width / 2,
          top + height / 2,
        )
        // A tooltip may let the pointer through, so only the dialog being on
        // top counts as covered.
        expect($tip[0].contains(hit) || hit?.contains($tip[0])).to.equal(true)
      })
      dialog().should('be.visible')
    })
  })

  describe('in a Popover', () => {
    it('a Select takes a click and keeps the popover open', () => {
      const value = ref('a')
      mountInPopover(() =>
        h(Select, {
          modelValue: value.value,
          'onUpdate:modelValue': (next: any) => (value.value = next),
          options: fruits,
        }),
      )
      cy.get('[role="combobox"]').click()
      cy.contains('[role="option"]', 'Banana').click()
      cy.get('[role="option"]').should('not.exist')
      cy.then(() => expect(value.value).to.equal('b'))
      cy.get('[data-cy="popover-body"]').should('be.visible')
    })

    it('Escape closes a Select, then the popover, and focus goes back up', () => {
      mountInPopover(() => h(Select, { modelValue: 'a', options: fruits }))
      cy.get('[role="combobox"]').click()
      cy.get('[role="listbox"]').should('be.visible')
      cy.press(Cypress.Keyboard.Keys.ESC)
      cy.get('[role="listbox"]').should('not.exist')
      cy.get('[data-cy="popover-body"]').should('be.visible')
      cy.focused().should('have.attr', 'role', 'combobox')
      cy.press(Cypress.Keyboard.Keys.ESC)
      cy.get('[data-cy="popover-body"]').should('not.exist')
      focused('open-popover')
    })

    it('Escape closes a Dropdown, then the popover, and focus goes back up', () => {
      mountInPopover(() =>
        h(
          Dropdown,
          { options: [{ label: 'Archive' }] },
          { trigger: () => button('menu') },
        ),
      )
      cy.get('[data-cy="menu"]').click()
      cy.get('[role="menuitem"]').should('be.visible')
      cy.press(Cypress.Keyboard.Keys.ESC)
      cy.get('[role="menuitem"]').should('not.exist')
      cy.get('[data-cy="popover-body"]').should('be.visible')
      focused('menu')
      cy.press(Cypress.Keyboard.Keys.ESC)
      cy.get('[data-cy="popover-body"]').should('not.exist')
      focused('open-popover')
    })
  })

  // These float on <body> too, but no overlay component draws them.
  describe('floating content of a Dialog', () => {
    /** Paints above the dialog at its own centre. It takes no clicks itself. */
    const isOnTop = ($el: JQuery<HTMLElement>) => {
      const el = $el[0]
      el.style.pointerEvents = 'auto'
      const { left, top, width, height } = el.getBoundingClientRect()
      const hit = el.ownerDocument.elementFromPoint(
        left + width / 2,
        top + height / 2,
      )
      expect(el.contains(hit)).to.equal(true)
    }

    it('shows a chart tooltip above the dialog', () => {
      const show = ref(false)
      mountInDialog(() => [
        h(
          'button',
          { 'data-cy': 'plot', onClick: () => (show.value = true) },
          'Plot',
        ),
        h(ChartTooltip, {
          open: show.value,
          x: window.innerWidth / 2,
          y: 90,
          label: 'June',
          items: [
            {
              kind: 'series',
              name: 'a',
              label: 'Sales',
              value: 4,
              formattedValue: '4',
              color: 'red',
            } as any,
          ],
        }),
      ])
      cy.get('[data-cy="plot"]').click()
      cy.get('[data-slot="chart-tooltip"]')
        .should('have.css', 'visibility', 'visible')
        .then(isOnTop)
    })

    it('the table toolbar of an editor takes a click', () => {
      const content = ref(
        '<table><tbody><tr><td><p>one</p></td><td><p>two</p></td></tr></tbody></table>',
      )
      mountInDialog(() =>
        h(
          Editor,
          {
            modelValue: content.value,
            'onUpdate:modelValue': (value: string) => (content.value = value),
            extensions: [RichTextKit],
          },
          { default: () => [h(EditorContent), h(EditorTableMenu)] },
        ),
      )
      cy.get('.ProseMirror td').first().click()
      cy.get('[data-slot="table-menu"]').should('be.visible')
      cy.get('[data-slot="table-menu"] button[aria-label*="Delete table" i]')
        .should('exist')
        .click()
      cy.get('.ProseMirror td').should('not.exist')
      dialog().should('be.visible')
    })

    it('a popover in a named portal target takes a click', () => {
      const host = document.createElement('div')
      host.id = 'portal-host'
      document.body.appendChild(host)
      const clicked = cy.stub().as('clicked')
      mountInDialog(() =>
        h(
          Popover,
          { portalTo: '#portal-host' },
          {
            trigger: () => button('open-popover'),
            default: () =>
              h('button', { 'data-cy': 'inside', onClick: clicked }, 'Inside'),
          },
        ),
      )
      cy.get('[data-cy="open-popover"]').click()
      cy.get('#portal-host [data-cy="inside"]').click()
      cy.get('@clicked').should('have.been.calledOnce')
      dialog()
        .should('be.visible')
        .then(() => host.remove())
    })
  })

  it('a Dialog over a BottomSheet takes clicks, and Escape closes only it', () => {
    const sheet = ref(true)
    const open = ref(false)
    cy.mount(() => [
      h(
        BottomSheet,
        {
          open: sheet.value,
          'onUpdate:open': (value: boolean) => (sheet.value = value),
          title: 'Sheet',
        },
        {
          default: () =>
            h(
              'button',
              { 'data-cy': 'ask', onClick: () => (open.value = true) },
              'Ask',
            ),
        },
      ),
      h(
        Dialog,
        {
          open: open.value,
          'onUpdate:open': (value: boolean) => (open.value = value),
          title: 'Discard changes?',
        },
        { default: () => h('input', { 'data-cy': 'reason' }) },
      ),
    ])
    cy.get('[data-cy="ask"]').click()
    cy.get('[data-cy="reason"]').click().type('typo')
    cy.get('[data-cy="reason"]').should('have.value', 'typo')
    cy.press(Cypress.Keyboard.Keys.ESC)
    cy.get('[data-cy="reason"]').should('not.exist')
    cy.get('[data-cy="ask"]').should('be.visible')
    focused('ask')
  })
})
