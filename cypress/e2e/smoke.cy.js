describe('App Landing Page', () => {
  it('should load successfully', () => {
    cy.visit('/');
    cy.contains('Interview').should('be.visible');
  });
});
