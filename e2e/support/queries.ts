export {};
/**
 * Własne zapytania (Commands.addQuery), a nie komendy. Różnica jest istotna:
 * zapytania są ponawiane razem z asercją, więc przeżywają ponowne renderowanie Angulara.
 * To jedyne miejsce w projekcie, które zna selektory CSS.
 */
const byCy = (name: string) => `[data-cy="${name}"]`;

type Query = (subject: unknown) => JQuery;

/** Szuka w całym dokumencie albo, w łańcuchu, wewnątrz poprzedniego elementu. */
function scoped(selector: string): Query {
  const getFromRoot = cy.now('get', selector) as Query;
  return (subject) =>
    Cypress.dom.isJquery(subject) ? (subject as JQuery).find(selector) : getFromRoot(subject);
}

Cypress.Commands.addQuery('getByCy', (name) => scoped(byCy(name)));

// Material chowa natywną kontrolkę w środku komponentu, a data-cy siedzi na hoście.
Cypress.Commands.addQuery('getControl', (name) =>
  scoped(`${byCy(name)} input, ${byCy(name)} [role="switch"]`),
);

/** Karta lub wiersz rozpoznawane po treści, np. getItem('desk-card', 'A-101'). */
Cypress.Commands.addQuery('getItem', (name, text) => {
  const getAll = scoped(byCy(name));
  return (subject) => {
    const all = getAll(subject);
    return all.filter((_, element) => element.innerText.includes(text));
  };
});

// Komórek kalendarza Materiala nie da się oznaczyć data-cy, więc używamy etykiety
// dla czytników ekranu. Przy okazji test pilnuje, że ta etykieta istnieje i jest po polsku.
const dayLabel = new Intl.DateTimeFormat('pl-PL', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
Cypress.Commands.addQuery('getCalendarDay', (date) =>
  scoped(`button[aria-label="${dayLabel.format(new Date(date))}"]`),
);

declare global {
  namespace Cypress {
    interface Chainable {
      /** Element z `data-cy`. W łańcuchu szuka wewnątrz poprzedniego elementu. */
      getByCy(name: string): Chainable<JQuery>;
      /** Natywny checkbox lub przełącznik ukryty w komponencie Materiala. */
      getControl(name: string): Chainable<JQuery>;
      /** Elementy `data-cy` zawierające podany tekst. */
      getItem(name: string, text: string): Chainable<JQuery>;
      /** Dzień w otwartym kalendarzu, data w formacie YYYY-MM-DD. */
      getCalendarDay(date: string): Chainable<JQuery>;
    }
  }
}
