describe('Aether shell', () => {
  it('shows the workspace and command center trigger', () => {
    cy.visit('/')
    cy.contains('Aether').should('be.visible')
    cy.contains('GPU-accelerated spatial workspace').should('be.visible')
    cy.contains('Create text note').should('be.visible')
    cy.contains('Cluster board').should('be.visible')
  })
})
