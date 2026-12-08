# UI Change Template

Use this record in the feature or pull request description before adding or
promoting UI code.

## Purpose and consumers

- **Purpose:**
- **Named workflow and consumer(s):**
- **Layer:** primitive / operational composite / feature UI / app composition
- **Promotion decision:** default to feature-owned; explain any promotion.

## Contract

- **States:** loading, empty, validation, forbidden, conflict, recoverable
  error, unavailable (mark non-applicable states explicitly).
- **Accessibility:** labels, keyboard path, focus management, overlay/Escape
  behaviour, and responsive strategy.
- **Token impact:** reused semantic tokens, or new token with its intent and
  permitted consumers.
- **Dependencies:** new package or vendor source, license and compatibility
  review when applicable.

## Dialogs

- **Recipe:** confirm / form / input + aside / picker / input + table, or why none fits.
- **What reacts to the input** and where it shows.
- **Preconditions** the dialog states before submitting.
- **Messages:** field errors through `FieldError`, totals that show their own error, at most one
  notice box.
- **Footer:** the dismiss label, and that no two buttons start with the same word.

## Evidence

- **Stories:** variants and meaningful states.
- **Tests:** focused unit/component/MSW tests, including the interaction
  contract.
- **Verification boundary:** inspected source / mock-backed / focused test /
  browser / live backend / environment-blocked.
- **Removal or migration evidence:** import, route, story, and test references
  are removed or migrated before a public API is retired.
