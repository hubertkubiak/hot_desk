# Hot Desk

[![CI](https://github.com/hubertkubiak/hot_desk/actions/workflows/ci.yml/badge.svg)](https://github.com/hubertkubiak/hot_desk/actions/workflows/ci.yml)
[![Nightly](https://github.com/hubertkubiak/hot_desk/actions/workflows/nightly.yml/badge.svg)](https://github.com/hubertkubiak/hot_desk/actions/workflows/nightly.yml)
[![Deploy](https://github.com/hubertkubiak/hot_desk/actions/workflows/deploy.yml/badge.svg)](https://github.com/hubertkubiak/hot_desk/actions/workflows/deploy.yml)

Rezerwacja biurek w biurze hybrydowym. Aplikacja jest celowo prosta, bo głównym bohaterem są **testy w Cypressie wpięte w CI**: role, konflikty rezerwacji, reguły dat i stany błędów.

<p>
  <img src="https://skillicons.dev/icons?i=cypress,angular,ts,nodejs,express,sqlite,vitest,docker,nginx,githubactions,sass&perline=11" alt="Cypress, Angular, TypeScript, Node.js, Express, SQLite, Vitest, Docker, nginx, GitHub Actions, Sass" />
</p>

![Cypress 16](https://img.shields.io/badge/Cypress-16-69D3A7?logo=cypress&logoColor=white)
![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![Angular Material](https://img.shields.io/badge/Angular_Material-22-757575?logo=materialdesign&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-4-3E67B1?logo=zod&logoColor=white)
![ESLint](https://img.shields.io/badge/ESLint-10-4B32C3?logo=eslint&logoColor=white)
![Prettier](https://img.shields.io/badge/Prettier-3-F7B93E?logo=prettier&logoColor=black)

![Lista biurek: wolne, zajęte i własne](docs/desks.png)

## Uruchomienie

Wymagany jest Node 24 lub Docker.

```bash
docker compose up        # gotowa aplikacja na http://localhost:4200
```

```bash
npm ci
npm run dev              # aplikacja z przeładowaniem na http://localhost:4200
npm run e2e:open         # API w trybie testowym + front + Cypress w trybie interaktywnym
```

| Konto     | E-mail               | Hasło       |
| --------- | -------------------- | ----------- |
| Pracownik | `anna@hotdesk.test`  | `Test1234!` |
| Admin     | `admin@hotdesk.test` | `Test1234!` |

To jawne dane z seeda.

| Polecenie              | Co robi                                                              |
| ---------------------- | -------------------------------------------------------------------- |
| `npm run e2e`          | pełna regresja E2E w Chrome, sama podnosi aplikację                  |
| `npm run e2e:smoke`    | tylko 5 testów `@smoke`                                              |
| `npm run e2e:coverage` | E2E na zinstrumentowanym buildzie, raport w `e2e/artifacts/coverage` |
| `npm run e2e:visual`   | regresja wizualna w kontenerze (`e2e:visual:update` odświeża wzorce) |
| `npm run ct`           | testy komponentów (`npm run ct:open` interaktywnie)                  |
| `npm test`             | testy jednostkowe API, frontu i skryptów CI                          |
| `npm run lint`         | ESLint, w tym reguły testów opisane niżej (`typecheck` osobno)       |

Jeden spec: `npm run cy:run -w e2e -- --spec specs/bookings/create.cy.ts` (aplikację podnosi `npm run dev:test`).

## Testy w liczbach

| Poziom      | Narzędzie          | Liczba | Co sprawdza                                                         |
| ----------- | ------------------ | -----: | ------------------------------------------------------------------- |
| E2E         | Cypress            |     82 | ścieżki użytkownika na prawdziwym API, stany błędów, a11y, kontrakt |
| Komponenty  | Cypress Component  |     14 | karta biurka we wszystkich stanach, każdy dzień w kalendarzu        |
| Jednostkowe | Vitest             |     76 | reguły BR-1…BR-7, daty i strefy czasowe, błędy HTTP                 |
| Wizualne    | cypress-image-diff |      3 | logowanie, lista biurek i rezerwacje piksel w piksel ze wzorcem     |
| Skrypty CI  | `node:test`        |      7 | podział na shardy, czasy speców, instrumentacja, podsumowanie       |

Pełna regresja E2E trwa lokalnie około minuty, bez podziału na maszyny.

## Na co warto spojrzeć w kodzie

| Technika                                                                  | Gdzie                                                                |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Własne **zapytania** (`addQuery`), ponawiane razem z asercją              | [support/queries.ts](e2e/support/queries.ts)                         |
| `cy.session()` z `validate()` i współdzieleniem między specami            | [support/commands.ts](e2e/support/commands.ts)                       |
| Prawdziwy wyścig o biurko: UI ma starą listę, a admin rezerwuje przez API | [bookings/create.cy.ts](e2e/specs/bookings/create.cy.ts)             |
| Stan ładowania bez opóźnień: test sam wstrzymuje i zwalnia odpowiedź      | [desks/list.cy.ts](e2e/specs/desks/list.cy.ts)                       |
| Kontrakt API w Zod, który sprawdza żywe odpowiedzi **i** fixtures         | [api/contract.cy.ts](e2e/specs/api/contract.cy.ts)                   |
| axe, kolejność fokusu i obsługa klawiaturą                                | [a11y/pages.cy.ts](e2e/specs/a11y/pages.cy.ts)                       |
| Wykrywanie flaky testów i kasowanie zbędnego wideo w `after:spec`         | [support/node/reporting.ts](e2e/support/node/reporting.ts)           |
| Podział speców na maszyny według czasów z poprzednich przebiegów          | [scripts/shard.mjs](e2e/scripts/shard.mjs)                           |
| Pokrycie z E2E mimo buildera esbuild: instrumentacja gotowego buildu      | [scripts/instrument.mjs](e2e/scripts/instrument.mjs)                 |
| Component Testing z tymi samymi zapytaniami co E2E                        | [workday-picker.cy.ts](apps/web/src/app/shared/workday-picker.cy.ts) |
| Reguły ESLint, które nie przepuszczą selektora CSS ani `cy.wait(500)`     | [eslint.config.mjs](eslint.config.mjs)                               |

## Decyzje testowe

**1. Selektory tylko po `data-cy`.** Zmiana klasy czy układu nie psuje testów. Specy używają `cy.getByCy()`, a surowy selektor CSS w specu zatrzymuje ESLint. Wyjątkiem są komórki kalendarza Angular Material, których nie da się oznaczyć. Szukam ich po `aria-label`, w jednym miejscu w `support/`.

**2. Każdy test startuje z tego samego stanu.** `beforeEach` woła `cy.resetDb()`, więc kolejność nie ma znaczenia i każdy spec działa osobno. Sprzątam przed testem, a nie po nim, żeby po porażce dało się obejrzeć stan aplikacji.

**3. Czas jest zamrożony.** „Dziś” to zawsze poniedziałek 2 marca 2026. API bierze datę z serwisu `Clock`, a front z `GET /api/meta`, więc wystarczy ustawić zegar w jednym miejscu i nie trzeba oszukiwać zegara przeglądarki.

**4. Logowanie przez API.** `cy.login(role)` wysyła jedno żądanie i zapamiętuje sesję. Formularz logowania testuje tylko `specs/auth`.

**5. Czekanie na zdarzenia, nie na czas.** Wyłącznie `cy.intercept` z aliasem albo asercja na stanie. `cy.wait(<liczba>)` jest błędem lintera.

**6. Prawdziwe API, a stub tylko tam, gdzie trzeba.** Ścieżki szczęśliwe i reguły biznesowe idą przez prawdziwy backend i bazę. Stubuję to, co trudno wywołać: 500, 502, brak sieci, wygasły token, pusty wynik. Fixtures przechodzą przez ten sam schemat co żywe API, więc stub nie rozjedzie się z backendem po cichu.

**7. Komendy zamiast Page Objectów.** Ekrany są małe, a wspólne akcje to kilka funkcji (`pickDate`, `confirmDialog`). Dodatkowa warstwa klas tylko ukrywałaby, co test robi.

**8. Pięć testów `@smoke`.** Pokrywają krytyczne ścieżki i działają także na produkcji: nie zakładają konkretnych dat ani kodów biurek, nie używają `/test/*` i po sobie sprzątają.

**9. Powtórki nie ukrywają problemów.** W CI test ma dwie dodatkowe próby, ale jeśli przeszedł dopiero przy powtórce, trafia do podsumowania, a nightly zakłada issue z etykietą `flaky`.

**10. Pusty przebieg to porażka.** Cypress uznaje zero testów za sukces. Trafiłem na to przy konfiguracji Component Testing, dlatego `after:run` kończy taki przebieg błędem.

**11. Regresja wizualna tylko w kontenerze.** Te same piksele wymagają tej samej przeglądarki i tych samych fontów. Wzorce powstają w obrazie `cypress/included` z `docker-compose.ci.yml` i w CI porównuje je ten sam obraz. Brak wzorca w CI to błąd, a nie nowy wzorzec.

**12. Pokrycie z E2E osobno od regresji.** Builder `application` (esbuild) nie instrumentuje kodu, więc `scripts/instrument.mjs` dodaje liczniki Istanbul do gotowego buildu deweloperskiego, a mapy źródeł prowadzą raport z powrotem do plików `.ts`. Regresja dalej testuje czysty build produkcyjny, a pokrycie liczy nightly.

**Dostępność:** axe blokuje naruszenia `serious` i `critical`. Żadna reguła axe nie jest wyłączona.

## Pipeline

```mermaid
flowchart LR
  lint --> build
  unit --> build
  component
  build --> e1["e2e 1/3"] --> report
  build --> e2["e2e 2/3"] --> report
  build --> e3["e2e 3/3"] --> report
  build --> visual
  report -- "zielony main" --> deploy --> smoke["smoke na produkcji"]
  nightly["nightly: Chrome + Firefox"] -- porażka lub flaky --> issue
  nightly --> coverage["pokrycie frontu z E2E"]
```

- E2E testuje **ten sam build**, który powstał w jobie `build`. Obrazy Dockera tylko go kopiują.
- Zrzuty i wideo są artefaktami wyłącznie po porażce. Scalony raport HTML jest zawsze.
- Shardy dzielą specy według czasów z ostatniego zielonego `main` (cache `e2e-timings-*`). Bez cache biorą `e2e/timings.json` z repo, a nowy spec dostaje szacunek z liczby testów.
- `/test/reset` i `/test/seed` istnieją tylko przy `NODE_ENV=test`. W każdym innym trybie zwracają 404 i pilnuje tego test.

## Konfiguracja repozytorium

<details>
<summary>Branch protection i deploy</summary>

**Branch protection na `main`:** wymagane checki `lint`, `unit`, `component`, `visual` i `report`. Ten ostatni zbiera wynik wszystkich shardów E2E.

**Deploy** jest pominięty, dopóki zmienna `DEPLOY_ENABLED` nie ma wartości `true`.

1. Render: nowy Blueprint z [render.yaml](render.yaml), z ustawionymi `SMOKE_USER_EMAIL` i `SMOKE_USER_PASSWORD`.
2. Netlify: pusta strona, bez podłączania repozytorium.
3. GitHub, zmienne: `DEPLOY_ENABLED`, `API_URL`, `WEB_URL` (adresy bez końcowego `/`).
4. GitHub, sekrety: `RENDER_DEPLOY_HOOK`, `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID`, `SMOKE_USER_EMAIL`, `SMOKE_USER_PASSWORD`.

</details>

## Znane ograniczenia

- Wersja online nie jest jeszcze wdrożona. Workflow czeka na konfigurację kont opisaną wyżej.
- Darmowy plan Render nie ma trwałego dysku, więc po uśpieniu API baza wraca do seeda.
- Token JWT w `localStorage` to świadome uproszczenie. W prawdziwym produkcie byłoby to ciasteczko `HttpOnly`.
- Startowe czasy w `e2e/timings.json` pochodzą z lokalnego przebiegu. Po pierwszym zielonym `main` zastępują je czasy z CI.
- Pokrycie liczy tylko pliki, które przeglądarka faktycznie załadowała. Nieodwiedzony leniwy moduł nie pojawi się w raporcie jako 0%.
- Rezerwacje obejmują całe dni. Nie ma rejestracji, resetu hasła ani powiadomień.

Pełna specyfikacja: [spec.md](spec.md).
