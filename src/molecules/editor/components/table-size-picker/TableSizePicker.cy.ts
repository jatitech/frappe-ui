import TableSizePicker from './TableSizePicker.vue'

function pickWith(...keys: string[]) {
  const onPick = cy.spy().as('onPick')
  cy.window().then((w) => {
    const log: unknown[] = []
    ;(w as any).__ev = log
    const types = ['pointerenter', 'pointerover', 'pointermove', 'pointerdown', 'pointerup', 'mouseover', 'mousemove', 'click', 'focusin', 'keydown']
    for (const t of types) {
      w.document.addEventListener(t, (e: Event) => {
        const el = e.target as HTMLElement
        const label = el.getAttribute?.('aria-label') || el.getAttribute?.('role') || el.tagName
        const me = e as MouseEvent
        log.push({ t, trusted: e.isTrusted, label, x: me.clientX, y: me.clientY, key: (e as KeyboardEvent).key, ts: Math.round(performance.now()) })
      }, true)
    }
  })
  cy.mount(TableSizePicker, { props: { onPick } })
  cy.get('[role="grid"]').focus().should('have.focus')
  cy.wait(300)
  for (const key of keys) cy.get('[role="grid"]').trigger('keydown', { key })
  cy.get('[role="grid"]').then(() => {})
  cy.window().then((w) => {
    expect(JSON.stringify((w as any).__ev), 'EVENT LOG').to.equal('dump')
  })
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
