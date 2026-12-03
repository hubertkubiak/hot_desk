import { outputToObservable } from '@angular/core/rxjs-interop';
import { WorkdayPicker } from './workday-picker';

const bounds = { value: '2026-03-02', min: '2026-03-02', max: '2026-03-16' };

describe('WorkdayPicker', () => {
  it('pokazuje datę po polsku', () => {
    cy.mount(WorkdayPicker, { componentProperties: { ...bounds, label: 'Dzień' } });
    cy.getByCy('date-input').should('have.value', 'pon., 2 marca 2026');
    cy.contains('label', 'Dzień').should('be.visible');
  });

  it('każdy dzień marca ma właściwą dostępność', () => {
    cy.mount(WorkdayPicker, { componentProperties: bounds });
    cy.getByCy('date-input').click();

    // Pełna tabela zamiast kilku przykładów: na tym poziomie to ułamek sekundy.
    const enabled = [2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 16];
    Cypress._.range(1, 32).forEach((day) => {
      const date = `2026-03-${String(day).padStart(2, '0')}`;
      cy.getCalendarDay(date).should(
        enabled.includes(day) ? 'not.have.attr' : 'have.attr',
        'aria-disabled',
      );
    });
  });

  it('bez min i max blokuje tylko weekendy', () => {
    cy.mount(WorkdayPicker, { componentProperties: { value: '2026-03-02' } });
    cy.getByCy('date-input').click();
    cy.getCalendarDay('2026-03-31').should('not.have.attr', 'aria-disabled');
    cy.getCalendarDay('2026-03-28').should('have.attr', 'aria-disabled', 'true');
  });

  it('emituje wybór jako YYYY-MM-DD, a zablokowany dzień ignoruje', () => {
    const onChange = cy.stub().as('onChange');
    cy.mount(WorkdayPicker, { componentProperties: bounds }).then(({ component }) => {
      outputToObservable(component.valueChange).subscribe(onChange);
    });
    cy.getByCy('date-toggle').click();
    cy.getCalendarDay('2026-03-07').click();
    cy.get('@onChange').should('not.have.been.called');
    cy.getCalendarDay('2026-03-16').click();
    cy.get('@onChange').should('have.been.calledOnceWith', '2026-03-16');
  });
});
