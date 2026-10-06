# BHMS Ocean — UX audit and concept review

**Date:** 6 October 2026 · **Status:** Proposed, awaiting design review · **Scope:** Current frontend, no production implementation.

Recommended direction: **A — Ocean Ledger**. A continuous light workspace, deep ocean-blue actions, readable permissions, compact tables, and explicit Property scope. The existing Rentix identity and Vietnamese product language remain intact. Review documentation is in English.

## Review the concept

Open [the interactive review](mockups.html). Select a direction, screen, viewport, or dark preview. All names, counts, scope options, and saved results in this prototype are fictional examples. It does not call the backend.

| Mockup | What to evaluate |
| --- | --- |
| [01 — Home](01-home.png) | Honest entry point to available tasks, module availability, Property context. A proposed home replacement, not a delivered reporting dashboard. |
| [02 — Members](02-members.png) | Clear search boundary, concise navigation, identity/status/action hierarchy, quiet table separators. |
| [03 — Member access](03-member-access.png) | Role, inherited permissions, extra grants, after-save summary, draft indicator, separate removal action. |
| [04 — Create role](04-create-role.png) | Persistent field label, immutable-name explanation, grouped permissions, focused primary action. |
| [05 — Removal confirmation](05-remove-confirmation.png) | Explicit person, affected Property, effect of removal, safe cancel and specific destructive verb. |
| [06 — States and recovery](06-states.png) | No results, loading, conflict, success, request error, denied action, disabled/saving states. |
| [07 — Mobile members](07-mobile-members.png), [08 — Mobile editor](08-mobile-member.png), [11 — Mobile role](11-mobile-role.png) | Full task context, table adaptation, permission disclosure, stacked summary and actions. |
| [09 — Dark](09-dark.png), [10 — Conflict](10-conflict.png) | Ocean colors mapped independently for dark surfaces; retained drafts and guarded reload. |
| [B — Harbor Console](direction-b-harbor.png), [C — Coastal Studio](direction-c-coastal.png) | Compare navigation weight, surface warmth, and density using the same task and information architecture. |

Useful prototype interactions: search for a nonexistent name; clear search; open a member; expand permission groups; change an extra grant; attempt to leave; open removal confirmation; create a role with an empty name, then a valid name; use keyboard Tab and Escape. The review toolbar intentionally bypasses draft protection to compare screens. Product navigation demonstrates draft protection.

The global user-detail preview is intentionally read-only; the interactive editor covers one Property membership. Full global assignment replacement stays with the existing contract and is not reimplemented in the review prototype. Prototype task footers use normal flow so the result summary remains visible before saving.

## 1. Understand users and existing product boundaries

Personas below are **inferred from current contracts and fixtures**, not findings from interviews. The highest-priority current workflow is administration of contextual access. Occupancy, billing, and financial reporting cannot be evaluated as working flows in this checkout.

| User type | Goal and context | Primary task | Secondary task | Likely friction |
| --- | --- | --- | --- | --- |
| Global Owner | Administer accounts and permissions across the system, with responsibility for protected access | Inspect/replace a user's Property assignments; manage shared/default roles | Account lifecycle and Property access oversight | Confusing global administration with an aggregate Property view; changes affecting the wrong scope |
| Delegated Property administrator | Maintain staff access for one authorized Property during daily operations | Inspect a member, assign one active role, add permitted extra grants | Create/manage a local role | Raw permission names, long forms, unclear inherited versus editable rights |
| Operational manager | Work within assigned Properties and capabilities | Reach available tasks for the selected Property | Switch to another authorized Property | Navigation promises unavailable modules; context truncation on phone |
| Cashier/accountant | Perform only granted financial tasks | Reach authorized workspace; recognize limitations | Check current scope | Financial modules are unavailable here; no live task-completion evidence |

Current stack: React 18, Vite 5, Tailwind 3, React Router, TanStack Query, RHF/Zod, Radix primitives, Lucide. Current frontend catalogue marks **access available** and dashboard, Property/Room, Tenant, Contract, Meter, Invoice modules **unavailable**. Property collection/access endpoints support scope discovery; they do not establish a delivered Property-management screen. The visible product brand is Rentix.

Existing `docs/DESIGN.md` is predominantly monochrome. This ocean proposal is a candidate replacement for its color direction, not a silently approved edit. The proposal retains its useful radius and overlay conventions.

Historical notes describe Building/Floor and newer editor-dialog work that is **absent from this checkout**. Current source takes precedence. No hierarchy screen, Room flow, business totals, email column, last-seen field, or audit feed is invented. The member list DTO supplies identity/name, active status, and global Owner status; role and grant details belong to the detail boundary.

## 2. Audit of the current UX/UI

Evidence: inspected current source and rendered the existing Owner/MSW access list and Property member editor at 1440px and 375px. [Desktop list](current-access.png), [desktop editor](current-member.png), [phone editor](current-member-mobile.png), [browser evidence](current-browser-evidence.json). These are mock-backed captures, not live-backend verification. No user sessions or analytics were observed.

Severity: **High** = risk of wrong action/scope or substantial task friction; **Medium** = clarity/efficiency/accessibility improvement; **Low** = refinement. These are design-review priorities, not vulnerability ratings or confirmed WCAG failures.

| ID | Finding / evidence | Severity | UX rationale | Recommended improvement |
| --- | --- | --- | --- | --- |
| A01 | Six unavailable destinations appear as ordinary navigation links; route entries lead to unavailable states. `app/route-catalog.ts`, `layouts/sidebar-nav.tsx`. | High | Discovery suggests a task is available, then ends in a dead end. | Put available tasks first; mark future modules clearly and make their unavailable state predictable. Keep route availability distinct from authorization. |
| A02 | Scope switcher says “Tất cả khu trọ”, while access content says global administration. `app/property-switcher.tsx`, `access-common.tsx`. | High | Users can interpret global account/role administration as a combined Property workspace. | Use “Quản trị toàn hệ thống” for the Owner access context; use Property code/name for local context. Preserve underlying `scope=all` semantics and discovery rules. |
| A03 | Member role selector includes “Gỡ thành viên khỏi khu trọ” as its empty option. `member-editor.tsx:192`. | High | Removal resembles a routine role change, increasing accidental access revocation risk. | Separate removal from role selection. Reuse null-role write semantics, confirmation, empty grants, fresh authority checks. |
| A04 | Permission groups show raw keys and all modules expanded, then repeat effective rights as chips. `access-common.tsx:112–203`. | High | Operators must translate machine keys and scan a long page. | Human task labels first, exact keys second; inherited versus extra rights; three collapsible task groups with selected/total counts; compact resulting-rights summary. |
| A05 | Property identity in the settled 375px header truncates to “A ·…”. `app-shell.tsx`, `property-switcher.tsx`; phone capture. | High | Scope is safety-critical context. A short code alone does not reliably identify the target. | Preserve a readable scope control; move theme/account details to the account menu; reveal the full selected name in the picker and near high-impact actions. |
| A06 | Search input uses a transparent border and the same light surface as its surrounding content. `ui/input/input.tsx:11`; desktop list. | Medium | The input boundary is difficult to discover at rest. | Visible control boundary, visible label and search icon; contextual no-results state. Reserve subtle separators for structural grouping. |
| A07 | Tall divided page header, then another content band, then tabs and search. `page-header.tsx`, `page-container.tsx`. | Medium | The actual task starts below repeated orientation and framing. | One continuous canvas; smaller breadcrumb; title and one scoped subtitle; toolbar directly before the data. |
| A08 | Long compound navigation labels truncate. `route-catalog.ts`, `sidebar-nav.tsx`; desktop capture. | Medium | Destination recognition depends on remembering partial labels. | Concise nav labels; retain full terms in page headings and context. Group access under “Thành viên & quyền”; future audit functionality stays unavailable until delivered. |
| A09 | Header carries disabled global search, a disabled notification control and another Demo badge in addition to the mock-data badge. `app-shell.tsx:120–163`. | Medium | Nonfunctional controls compete with working context selection. | Remove unsupported search/notifications from the primary shell; keep one environment indicator when applicable. Mockups use the review bar for sample-data labeling. |
| A10 | Neutral colors represent both warning and success in the current token map. `index.css:30–40`. | Medium | Status differences rely heavily on reading every label. | Use semantic success/warning/error roles with icon and text. Ocean blue remains for action/selection, not “success”. |
| A11 | Shared buttons include 32px small and 36px icon sizes. `ui/button/button.tsx:26–28`. | Medium | Small targets can hinder touch work and tightly packed controls. | Default operational targets 44px; retain compact desktop density only with appropriate spacing. Existing dimensions alone do not prove an AA failure. |
| A12 | Sticky editor actions overlap the scrolling form in the full-page capture. `editor-form.tsx:EditorActions`. | Medium | Keyboard focus and validation targets can become obscured; persistent actions need a deliberate content reservation. | Keep actions visible with reserved scroll clearance and `scroll-padding`; verify focused fields behind footer/header before implementation passes. |
| A13 | Mixed user-facing Vietnamese and English theme labels; unavailable-state copy mentions capabilities, API contracts and feature gates. `app-shell.tsx`, `module-entry.tsx:26–32`. | Medium | Implementation terminology adds translation and comprehension work. | Vietnamese task copy; technical codes remain secondary troubleshooting/permission metadata. “Chức năng này chưa khả dụng” replaces developer explanations. |
| A14 | Pagination footer says record count but not current page, while search updates the URL/query on every keystroke. `access-list.tsx:21–43`, `data-table.tsx`. | Low / Medium | Orientation is weaker on multi-page results; request churn may distract typing. | Show total and page; reset page on search; consider a cancellable ~250ms search debounce without changing URL/back behavior. Latency impact is a hypothesis, not measured here. |

**Keep the existing strengths:** persistent form labels, inline errors and focusable error summary, semantic table headers, explicit row-action names, RHF draft state, conflict retention, guarded reload, route/context validation, actor-keyed query boundaries, fresh checks before mutation, protected Owner rules, one role per User–Property, and additive grants. This redesign improves their presentation.

**Correction in the responsive audit:** an early screenshot taken during the sidebar transition appeared to overflow. A settled rerun measured **375px document width at a 375px viewport**. There is no confirmed persistent horizontal-overflow defect in that captured page. The narrow context and long form remain evidenced issues.

**States:** loading, empty, forbidden, API error, validation, saving, success, conflict, and destructive confirmation already exist. The gap is contextual clarity and uniform presentation, not wholesale missing error handling. Differentiate empty collection/no search results/no authorized Property; stable table skeletons; protected/read-only reasons; save success followed by revalidation failure; lifecycle conflict; deleted/out-of-scope records. Some are specified in the foundation rather than executable in this limited prototype.

## 3. Improve information architecture and flows

### Proposed architecture

Keep the Header as the one authoritative Property switcher. Local access workspace has Members and Roles tabs; global Owner access has Users and Roles tabs. Retain current URLs and scope query parameters. The proposed Home helps reach available tasks; report/dashboard modules retain an explicit unavailable state. Future operational destinations keep availability labels and must not become authorized simply because they appear in the shell.

The mock sidebar shows Home, Members & rights, and clearly labeled future operations. At implementation review, unavailable operations can be collapsed into one disclosure if their long-term visibility is not useful. No such grouping may hide working tasks from authorized users.

| Task | Current flow | Proposed flow | Change and expected effect |
| --- | --- | --- | --- |
| Start work | Open `/app` → unavailable dashboard → navigate to access | Task home → available access task | Removes the landing-page dead end. Home is a new proposed screen requiring a route/permission review. |
| Add one grant | Select Property → members → view rights → scan every module → select key → save | Same context/list/detail steps → expand relevant group → select human-readable permission → inspect result → save | Does not claim fewer network steps. Reduces exposed choices and scrolling. Current ten module groups become three task groups; no permission is removed. |
| Remove member | View rights → select empty role option → save → generic confirm | View rights → explicit “Gỡ thành viên” → scoped confirm | Removes the intermediate save step for this explicit action; clarifies intent. Same null-role payload and guardrails. |
| Create local role | Roles tab → create link → name and all permission sections → save | Roles tab → create CTA → immutable-name guidance → grouped selection → “Tạo vai trò” | Same essential steps; stronger action hierarchy and early explanation. |
| Change Property with a draft | Header picker → unsaved-change guard → validate context | Preserve flow; retain full source/target scope in the guard | No steps removed because confirmation prevents data loss. Only switch after server-authorized discovery and access revalidation. |
| Recover from conflict | Error → reload → discard guard | Specific persistent notice → reload → explain draft replacement → reload latest state | Preserve draft and explicit replacement. Never silently retry a stale write. |

Suggested acceptance targets for a later usability session: 5 representative administrators; locate scope without assistance; add `tenant.manage` correctly; distinguish inherited rights; remove membership without confusing account deletion; recover from conflict without draft loss. Measure completion, wrong-scope attempts, backtracks, time and confidence. These are proposed measures, not achieved results.

## 4. Three design directions

All directions use the same flows and component semantics so visual preference does not change authorization behavior.

| Aspect | A — Ocean Ledger (recommended) | B — Harbor Console | C — Coastal Studio |
| --- | --- | --- | --- |
| Philosophy | Refined operational clarity | Strong workspace anchoring | Calm, approachable administration |
| Visual language | Continuous white canvas, pale cool rail, crisp alignments | Deep-ocean rail, light work canvas, stronger separation | Warm off-white canvas, gentle teal, broader margins |
| Primary color | Ocean `#086B83`, pale selection `#E7F3F6` | Same action blue; rail `#123849` | Ocean teal `#116F78`, warm `#FCFBF8` canvas |
| Typography | Inter 400/500/600; 28px heading, 14px data | Same; firm 600-weight navigation | Same sans family; 31px headings, more breathing room |
| Spacing | 4px base; 8/12/16/24/32; 36px desktop concept gutter | Same work-area spacing | 48px concept gutter and more section separation |
| Radius | 4px supporting, 6px controls, 8px groups, 12px dialogs | Same | 8px controls, 8px groups, 12px dialogs |
| Elevation | None in content; overlay-only shadow | Same | Same; no floating card grids |
| Components | Table-first, restrained separators, clear field outlines | Same components with inverse navigation tokens | Same components with warmer surfaces |
| Navigation | Light sidebar + Header scope + local tabs | Dark sidebar + Header scope + local tabs | Light warm sidebar + Header scope + local tabs |
| Density | Standard/compact; 74px identity rows with secondary line | Same density, more perceived structure | 84px identity rows; fewer records visible |
| Hierarchy | One primary action, text and selected ocean cue | Navigation gains more emphasis | Content headings gain more emphasis |
| Benefits | Best balance for repeated administrative work; easy semantic-token adoption | Stronger brand identity and location awareness | Comfortable for occasional operators and longer forms |
| Trade-offs | Requires disciplined spacing to retain identity | Large dark area adds visual weight; more contrast pairs | More scrolling and reduced table throughput |

**Why A:** BHMS currently centers on scoped, consequential administrative tasks. Ocean Ledger gives context, table scanning and permission review priority. Its identity comes from ocean ink, cool surfaces, precise typography and clear selection indicators. It fits the existing primitives and avoids a card-heavy reporting aesthetic that the current product cannot support.

Skill use: the first design-system search matched property marketing (hero pattern and luxury typography), which was rejected for an operational app. The narrower enterprise search produced a suitable Minimalism/Swiss style and Inter pairing, but its marketing layout and gold/black palette were also rejected. Ocean colors are deliberate adaptations to the user's requested primary color. The skill's targeted validation/focus recommendations informed the form and dialog rules. No generated search output overwrites the existing design system.

## 5. Design system foundation

See [design-foundation.md](design-foundation.md) and [tokens.json](tokens.json) for proposed semantic colors, typography, spacing, layout, component variants, states, feedback, accessibility, and responsive rules. This is a **provisional foundation for Direction A**; freeze it only after concept review. Existing `DESIGN.md`, Tailwind mapping and production CSS are unchanged.

The HTML preview uses local system fallbacks if Inter is absent; no web font is downloaded. Before production, verify Vietnamese glyph coverage and font-loading behavior with the chosen bundled font. The screenshots show the actual local rendering, not a promise that Inter is installed.

## 6. Implementation plan — after design review

| Order | Work | Reuse | Refactor / new component | Verification boundary |
| --- | --- | --- | --- | --- |
| 1 | Approve direction and screen/interaction adjustments; lock foundation | Existing token contracts and design documentation | Add approved migration spec; reconcile monochrome rules | Design review only |
| 2 | Map semantic ocean light/dark values and input borders | RGB channel variables, Tailwind opacity handling, shape tokens | `index.css`, `tailwind.config.cjs`, token stories | Palette contrast, theme parity, glyph coverage |
| 3 | Simplify shell, scope hierarchy and page framing | AppShell, PageHeader, PageContainer, SidebarNav, MobileNav, PropertySwitcher | Restyle; remove unsupported shell controls; clarify scope copy | Scope switching, URL/back, keyboard, 375/768/1024/1440, zoom and long names |
| 4 | Members/Roles table and search states | DataTable, Table, StatusBadge, Tabs, Input, Button, query hooks | Extend empty-state content hooks only if needed; pagination copy; optional search debounce | Existing pagination, search/page reset, aborts, accessible actions; no added role/email list requests |
| 5 | Member/role editors, grouped permissions and resulting-rights summary | RHF/Zod, access-policy, authority checks, mutation feedback, ConfirmationDialog | New `PermissionGroups`, `PermissionSummary`, optional permission-label mapping; separate removal trigger | Inherited/protected/self/ceiling locks, duplicate prevention, null-role payload, untouched global assignments, dirty guards, 403/404/409 paths |
| 6 | Make footer, errors, confirmation and loading states consistent | Radix dialogs/alert dialogs, StateSurface, notifications, error summary | Shared `EditorActionBar`; optional scoped-impact content in confirmation | Focus trap/return, error summary target, sticky clearance, announcements, pending double-submit protection |
| 7 | Add proposed task home only within approved scope | Route metadata, access/context policy | New `WorkspaceHome` composed from available route metadata | No reports/API inventions, no unauthorized links, safe initial Property discovery |
| 8 | Integrate approved UI and exercise live contracts | Existing focused tests, MSW/browser tests and live suite | Small vertical slices and reviewable diffs | Mock evidence remains distinct from live authorization/backend evidence |

Do not rebuild session, router, API adapters, query boundaries or primitives. The current checkout lacks the historical `EditorDialog` component; do not plan reuse of a nonexistent file. Assess `FormDrawer` or existing Radix dialogs only if a later editor-overlay choice needs them; the representative proposal keeps main editors as full pages.

High-risk areas: Property/global scope semantics, query cancellation during switching, accessVersion/version freshness, additive grants versus inherited rights, protected/default roles, delegated ceilings, self-access rules, global replacement preserving untouched assignments, draft loss after conflict or navigation, focus hidden under fixed controls. Design labels and visibility never establish permission. Server decisions remain authoritative.

**Target-name boundary:** sample member headings use the name already known from the mock list. The member access document does not contain a display name. Production may reuse known list-cache identity; a direct link needs a neutral “Quyền của thành viên” fallback unless an existing authorized identity source is available. Do not invent a new endpoint to match the screenshot.

**Undo boundary:** no access-revocation undo is promised. Current contract provides confirmation/recovery rather than transactional undo. An undo toast requires backend support and a fresh authorization/version check.

## 7. Verification and review decision

[Mockup verification](mockup-verification.json) records isolated browser checks: five screens at 320/375/768/1024/1440, no page/app horizontal overflow, search/no-results, role validation/focus, simulated saving, inherited disabled rights, draft protection, removal confirmation/Escape, conflict reload guard and reduced-motion behavior. [Contrast verification](contrast-verification.json) measures specified token pairs. Representative screenshots were visually inspected, including phone and dark layouts.

This proves review-artifact behavior only. It does not prove full WCAG conformance, live authorization, production performance, backend integration, or real task efficiency. Native dialog behavior is a preview convenience; production should retain its existing Radix focus-management primitives.

Accessibility references: [WCAG 2.2 quick reference](https://www.w3.org/WAI/WCAG22/quickref/) and [WAI-ARIA modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). These inform contrast, keyboard operation, focus visibility, reflow, status messages and dialog behavior.

**Review decision requested:** choose A/B/C; assess the member table, permission grouping, removal separation and phone hierarchy. Production implementation remains pending that review. The user requested this design-review pause; no additional approval rule was inferred from a skill or repository file.
