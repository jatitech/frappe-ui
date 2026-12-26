import TableSizePicker from './TableSizePicker.vue'

function pickWith(...keys: string[]) {
  const onPick = cy.spy().as('onPick')
  cy.mount(TableSizePicker, { props: { onPick } })
  cy.get('[role="grid"]').focus().should('have.focus')
  for (const key of keys) cy.get('[role="grid"]').trigger('keydown', { key })
}

describe('TableSizePicker', () => {
  it('ArrowRight adds a column', () => {
    pickWith('ArrowRight', 'Enter')
    cy.get('@onPick').should('have.been.calledWith', { rows: 3, cols: 4 })
  })

  describe('on an RTL page', () => {
    beforeEach(() => {
      document.documentElement.dir = 'rtl'
    })
    afterEach(() => {
      document.documentElement.dir = ''
    })

    it('ArrowLeft adds a column, as the grid grows to the left', () => {
      pickWith('ArrowLeft', 'Enter')
      cy.get('@onPick').should('have.been.calledWith', { rows: 3, cols: 4 })
    })

    it('ArrowRight removes a column', () => {
      pickWith('ArrowRight', 'Enter')
      cy.get('@onPick').should('have.been.calledWith', { rows: 3, cols: 2 })
    })
  })
})
