import { h, ref } from 'vue'
import IconPicker from './IconPicker.vue'
describe('IconPicker', () => {
  it('opens from the chevron, filters, picks and clears', () => {
    const sprite = document.createElement('div')
    sprite.innerHTML =
      '<svg id="lucide-sprite"><symbol id="arrow-up"/><symbol id="bell"/></svg>'
    document.body.appendChild(sprite)
    const icon = ref<string | null>(null)
    cy.mount({
      render: () =>
        h(IconPicker, {
          modelValue: icon.value,
          'onUpdate:modelValue': (name: string | null) => (icon.value = name),
        }),
    })
    cy.get('[aria-label="Show popup"]').click()
    cy.get('[role=option]').should('have.length', 2)
    cy.get('[aria-label="Show popup"]').click()
    cy.get('[role=option]').should('not.exist')
    cy.get('[role=combobox]').click().type('be')
    cy.get('[role=option]').should('have.length', 1).click()
    cy.get('[role=combobox]')
      .should('have.value', 'Bell')
      .then(() => expect(icon.value).to.eq('bell'))
    cy.get('[role=option]').should('not.exist')
    cy.get('[role=combobox]')
      .clear()
      .then(() => expect(icon.value).to.eq(null))
  })
})
