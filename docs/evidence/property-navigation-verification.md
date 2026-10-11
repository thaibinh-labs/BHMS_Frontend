# Property navigation and scope verification

Date: 2026-10-11. Scope: authorized directory/global-create policies, nested route
registration, path-owned context, safe return navigation, and paginated Header discovery.

- TypeScript passed.
- Focused routing/session/policy/navigation tests: 50 passed across six files;
  the subsequently added empty-system/create-context scenario also passed in
  the five-test Property context suite.
- Focused ESLint passed.
- `git diff --check` passed.

MSW-backed context tests verify directory isolation from a revoked remembered P,
staff without global grants, explicit mismatch rejection without target requests,
deep-link canonicalization, dropping child identifiers on Property switch, and
searching a selected record beyond the first 100 records. Header options support
keyboard arrows/Home/End, paging, current-record resolution, and inactive labels.

Property creation works independently of an existing selected record at the
navigation boundary. The route currently renders a preparation state: Property
CRUD UI follows in its own commit. Building/Floor terminal routes are registered
but remain preparation states until their workflow implementation. No production
write, authenticated live acceptance, or browser accessibility claim is made.
