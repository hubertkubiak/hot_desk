import { outputToObservable } from '@angular/core/rxjs-interop';
import { Desk } from '../../core/models';
import { DeskCard } from './desk-card';

const desk = (patch: Partial<Desk> = {}): Desk => ({
  id: 7,
  code: 'A-107',
  floor: 1,
  hasMonitor: false,
  nearWindow: false,
  isActive: true,
  isAvailable: true,
  isMine: false,
  ...patch,
});

describe('DeskCard', () => {
  [
    { label: 'Wolne', patch: {}, bookable: true },
    { label: 'Zajęte', patch: { isAvailable: false }, bookable: false },
    { label: 'Twoje', patch: { isAvailable: false, isMine: true }, bookable: false },
  ].forEach(({ label, patch, bookable }) => {
    it(`stan „${label}” ${bookable ? 'pozwala' : 'nie pozwala'} rezerwować`, () => {
      cy.mount(DeskCard, { componentProperties: { desk: desk(patch) } });
      cy.getByCy('desk-status').should('have.text', label);
      cy.getByCy('desk-book').should(bookable ? 'be.visible' : 'not.exist');
    });
  });

  [
    { hasMonitor: false, nearWindow: false },
    { hasMonitor: true, nearWindow: false },
    { hasMonitor: false, nearWindow: true },
    { hasMonitor: true, nearWindow: true },
  ].forEach((features) => {
    it(`cechy: monitor=${features.hasMonitor}, okno=${features.nearWindow}`, () => {
      cy.mount(DeskCard, { componentProperties: { desk: desk(features) } });
      cy.getByCy('desk-feature-monitor').should(features.hasMonitor ? 'be.visible' : 'not.exist');
      cy.getByCy('desk-feature-window').should(features.nearWindow ? 'be.visible' : 'not.exist');
    });
  });

  it('emituje wybrane biurko', () => {
    const onBook = cy.stub().as('onBook');
    cy.mount(DeskCard, { componentProperties: { desk: desk() } }).then(({ component }) => {
      outputToObservable(component.book).subscribe(onBook);
    });
    cy.getByCy('desk-book').click();
    cy.get('@onBook').should('have.been.calledOnceWith', desk());
  });

  it('w trakcie rezerwacji przycisk jest zablokowany', () => {
    cy.mount(DeskCard, { componentProperties: { desk: desk(), disabled: true } });
    cy.getByCy('desk-book').should('be.disabled');
  });

  it('reaguje na zmianę danych bez ponownego montowania', () => {
    cy.mount(DeskCard, { componentProperties: { desk: desk() } }).then(({ fixture }) => {
      cy.getByCy('desk-status').should('have.text', 'Wolne');
      cy.then(() => {
        fixture.componentRef.setInput('desk', desk({ isAvailable: false, isMine: true }));
      });
      cy.getByCy('desk-status').should('have.text', 'Twoje');
      cy.getByCy('desk-book').should('not.exist');
    });
  });
});
