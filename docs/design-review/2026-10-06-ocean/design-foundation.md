# Ocean Ledger — provisional design foundation

Status: Direction A candidate. Apply only after concept review. All values are proposal tokens; existing production tokens remain unchanged. Machine-readable values: [tokens.json](tokens.json).

## Semantic color contract

| Role | Light | Dark | Purpose |
| --- | --- | --- | --- |
| Canvas / card / popover | `#FFFFFF` | `#11242E` | Continuous work canvas; overlay content |
| Sidebar | `#F2F6F7` | `#0C1D26` | Quiet navigation context |
| Muted surface | `#F6F9FA` | `#19313D` | Table heads, supporting groups |
| Foreground | `#172D38` | `#E9F2F5` | Primary text and meaningful icons |
| Muted foreground | `#526975` | `#B2C5CE` | Supporting text; not lower-opacity text |
| Primary / focus | `#086B83` | `#79CADD` | CTA, active location, links, selected input |
| On primary | `#FFFFFF` | `#11242E` | Button text/icons |
| Primary hover | `#07566A` | `#A2DBE7` | Pointer feedback |
| Primary active | `#064759` | `#B8E5EE` | Pressed feedback |
| Selected surface | `#E7F3F6` | `#203E4D` | Selected navigation/check rows |
| Structural divider | `#DCE5E9` | `#36505E` | Quiet grouping only; never sole boundary of a control |
| Input/control boundary | `#8196A1` | `#6A8797` | Resting interactive field outline |
| Success text / surface | `#176646` / `#EEF8F1` | `#98DFB8` / `#203D34` | Saved state with check icon and explicit words |
| Warning text / surface | `#805500` / `#FFF7E6` | `#F2CE85` / `#3A352A` | Draft replacement, consequential state conflict |
| Error text / surface | `#B42332` / `#FFF0F1` | `#FFB1B9` / `#402C37` | Invalid field, failure, destructive-action explanation |
| Destructive button / text | `#B42332` / white | `#B42332` / white | Reserved for final destructive confirmation |

Map to the existing semantic RGB-channel variables (`--background`, `--foreground`, `--primary`, `--primary-hover`, `--input`, `--ring`, `--success`, etc.) at implementation time. Keep Tailwind opacity utilities compatible. Separate text/surface/boundary roles; do not reuse a faint divider as an input outline. Status fills do not authorize or establish lifecycle state.

Specified text pairs target 4.5:1 minimum; meaningful control boundaries/focus target 3:1. [Measured token pairs](contrast-verification.json) record ratios. Decorative dividers have no 3:1 claim. Disabled text remains understandable, but inactive controls have distinct semantics and need reasons. These measurements do not certify every rendered composite state.

## Typography, density and geometry

- Family: Inter 400/500/600 if bundled with Vietnamese glyph coverage; otherwise consistent system sans (`Segoe UI`, system-ui, Arial). Preserve the Rentix mark and name. No decorative luxury serif, all-caps body, or new logo.
- Page title 28/34px, weight 600, tracking -0.02em; mobile 25/31px. Section 17/24px, 600. Body/input/table 14/21px; form explanatory text 14/22px. Secondary labels 12/18px. Long reading content 16/24px. Technical capability keys 12/18px monospace, secondary to the human label. Never truncate the permission's only name.
- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 36, 48px. Between input/label 8; siblings 12–16; sections 24–32. Desktop mock gutter 36, tablet 24, phone 20. Compact variants should reduce whitespace, not shrink essential labels.
- Radius: 2 tiny details/checkboxes; 4 badges/tooltips; 6 controls/nav; 8 supporting surfaces/popovers; 12 dialogs; full avatar/switch; square outer sheet edges.
- No shadows on ordinary tables, sections or supporting summaries. Menus/popovers/toasts use `0 8px 24px -6px rgb(16 43 57 / 18%)`; dialog uses `0 12px 48px rgb(16 43 57 / 25%)`. No gradients or blur. Elevation communicates overlay, not importance.
- Lucide outline icons, consistent 1.5–2px stroke; 18–20px inline, 24px state graphic. Hide redundant icons from the accessibility tree. Icon-only controls require a Vietnamese action name. Chevron/active line/label support selection in addition to color.
- Controls: 44px operational target, labels never placeholder-only. Data rows: 60px single-line; 74px desktop identity/subtitle; 82px phone identity/subtitle. Table supports localized scrolling when genuinely wide. No forced large empty card wrappers.

## Layout and responsive priorities

| Width band | Layout / navigation | Information and actions |
| --- | --- | --- |
| 1280+ | 224px sidebar; 76px Header; fluid content up to 1600px; 36px gutters | Main task and scope first; editor uses main column plus 270px summary; CTA at task heading or editor footer |
| 1024–1279 | Sidebar 190–224px or existing collapsed rail; 24px gutters | Summary can narrow to 230px; no loss of form labels or effective-rights explanation |
| 768–1023 | Implementation should prefer navigation drawer when rail compromises form width | Single-column editor if main column would fall below ~480px; summary below permissions; preserve selected scope and user action |
| Below 768 | Menu drawer, readable scope control, account avatar/menu; 20px gutters | Hide decorative avatars/extra header controls; stack toolbar; retain name, status, named row action; summary after selection; full-width editor actions |
| 320 and zoom | Reflow body and labels; local table scroll only when essential | Keep scope accessible by picker; no page horizontal scroll, no CTA clipped; dialogs constrained to viewport |

The prototype uses a reduced sidebar at tablet widths and an explicit 375px phone mode. The final 768–1023 drawer breakpoint remains subject to content-width review rather than a mechanical port of the preview CSS.

Phone member table keeps one table representation, with combined identity, status and “Xem quyền”. Secondary identity text may be removed on small widths because it repeats the scope, while the primary name must wrap. For future wider tables, prioritize identity/status/action and progressively disclose secondary fields; use a keyboard-focusable, labeled scroll region when necessary. Never silently drop financial amounts or state constraints.

Footer rules: reserve enough end-of-content space; set scroll padding/margin for header/footer; maintain focused field visibility; stack cancel/save on phone; account for safe-area inset. Sticky must not mean overlaying the next required control. Main editors stay full-page; short confirmations stay modal. If an editor dialog is later chosen, cap its height, scroll its body and keep its actions fixed with clearance.

The review prototype deliberately uses a normal-flow action footer after the permissions and result summary, so no field or summary is covered. A sticky production variant remains an implementation-review choice and must pass focus-obscuration checks. The phone member list omits the repeated “Thành viên khu trọ” subtitle while retaining identity, status and named action.

## Component contract

Use a limited shared state vocabulary: **default / hover / focus / active / disabled / loading / error / selected / read-only**. Not every component needs every state.

| Component | Variants and rules | States and behavior |
| --- | --- | --- |
| Button | Primary, secondary/outline, ghost/link, destructive; one primary CTA per action region | Hover changes fill; active darkens; focus 3px outline + 3px offset; disabled semantic; loading keeps width, `aria-busy`, blocks duplicate action |
| Input / textarea | Persistent label, visible border, helper/error slots; 44px text input | Invalid boundary and text/icon, `aria-invalid` and linked message; retain entered values on failure; do not validate destructively on each key |
| Select / Property picker | One trigger, full selection in popup, code/name labels, selected check | Search authorized options only; loading/error/no-result/pagination states; keyboard opening/navigation/Escape; restore trigger focus; draft guard precedes switch |
| Checkbox / radio | Checkbox for independent grants; radio for exclusive choice; visible text | Checked and indeterminate distinct; disabled inherited rights include lock and “Từ vai trò”; delegated ceiling/protected reason shown; no artificial all-or-nothing module selection |
| Tabs | Underline, count only when meaningful; Members/Roles share task context | `tablist`/`tab`/`tabpanel`, selected border + text, arrows/Home/End, sensible tab order; do not use tabs as hidden sequential steps |
| Table | Semantic headers; identity/status/action; subtle row separator | Named row actions; no click-only row; pagination count/page; local scroll if needed; preserve rows during background refetch only when safe |
| Supporting surface / card | Muted, borderless by default; use for summary/context | Do not wrap every heading or list in a card; no content shadows |
| Status badge | Success, warning, error, info, neutral | Icon/word + color; permission names may wrap; meaningful statuses never abbreviation-only; disabled is not a lifecycle status |
| Tooltip | Supplementary hint, not the sole explanation of errors/rights | Appears on keyboard focus and hover; dismissible; does not obscure its trigger; accessible-name on icon remains independent |
| Modal / confirmation | Explicit object, Property, effect, safe cancel, specific verb | Focus inside, background inert, contained Tab, Escape according to pending state, return to invoking control; block dismissal if pending write cannot safely be repeated |
| Toast / notification | Success or nonblocking result; optional durable notice | `role=status` for routine save; high-impact errors persist inline; do not use toast as only validation or conflict feedback; avoid unimplemented Undo |
| Empty state | Empty collection vs no results vs no authorized Property | Explain next feasible step; clear search for no results; no unauthorized create button; no invented onboarding API |
| Loading | Stable table skeleton, local spinner for mutation, scope validation state | Reserved layout, `aria-busy`/status, no false numeric totals; disabled writes while authority is unresolved; reduced-motion removes shimmer |
| Error / conflict | Inline field errors + linked focusable summary; persistent request/conflict notices | Retry read safely; keep draft on conflict; explicit reload/discard; non-disclosing not-found/out-of-scope; show reference ID only when helpful |
| Permission groups | Three task groups; selected/total and inherited source | All permissions remain inspectable; human labels lead; exact keys preserved; open group containing a failed validation target; server payload stays canonical keys |
| Result summary | Role-derived, additional and total unique rights; short changes summary | Counts derive from set union; blocked/inactive role does not create editable authority; no duplicate inherited grants; revision/version stays internal |

Future reusable component API proposals: `PermissionGroups({metadata, inherited, grants, ceiling, locked, disabled, onChange})`; `PermissionSummary({role, extraCapabilities, effectiveCapabilities, changes})`; `EditorActionBar({dirty, pending, disabledReason, onCancel, primaryLabel})`. Domain capability decisions stay in access-policy and authority checks, not generic Button/Checkbox props. Extend current primitives only where needed.

## Feedback and error prevention

1. Create role: visible name label, 128-character maximum, immutable-name guidance. Safe initial permission defaults must be confirmed against existing policy; sample defaults are illustrative.
2. Member access: one active role, additive grants; show inherited rights as read-only. Fresh ceiling/authority check still happens before write. Role name never authorizes the actor.
3. Remove membership: separate trigger, consequence dialog, target Property, same current null-role/empty-grants contract. Do not delete account or other assignments.
4. Conflict: retain draft; show persistent notice; reload explains replacement and passes unsaved-change guard. No silent overwrite or stale retry.
5. Save succeeds but access revalidation fails: announce save success and instruct reload; block unsafe continuation until current authority is established. A green toast alone is insufficient.
6. Protected/shared/self restrictions: readable reason near relevant control. Removing decorative explanation must not remove these restrictions.
7. No generic “Submit” or “Confirm” where “Tạo vai trò”, “Lưu thay đổi”, or “Gỡ khỏi khu trọ” describes the result. Product copy stays Vietnamese; protocol keys remain stable English.

## Accessibility and motion acceptance

Design toward WCAG 2.2 AA using [W3C's quick reference](https://www.w3.org/WAI/WCAG22/quickref/). The 44px product target is a usability choice; WCAG 2.2 AA target-size minimum is 24×24 CSS pixels or its allowed exceptions. Do not misreport existing 32/36px controls as automatic failures.

- Perceivable: measured text/control contrast; non-color status labels; labels linked to inputs; errors adjacent and announced; independent dark mappings.
- Operable: skip link, semantic controls, keyboard tabs/picker/dialog, focus not hidden by sticky regions, 44px preferred targets; no critical hover-only action.
- Understandable: task language, explicit Property/global context, preserved drafts, predictable Back, focused linked error summary after failed submit.
- Robust: semantic tables, descriptive row actions, correct busy/expanded/selected states, live status/error regions, existing Radix interactions. Follow [APG dialog guidance](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).
- Motion: 120–180ms color/opacity feedback; 200ms overlay if useful; no decorative entrance choreography or layout animation. Respect reduced-motion. No flashing/pulsing indicators.
- Before shipping: keyboard walkthrough and screen reader checks; 200% text/zoom and 320px reflow; long Vietnamese names/labels; direct links; denied/revoked access; validation focus in closed groups; phone landscape; both themes. Current prototype verification covers only the explicitly recorded checks.

## Items to settle in design review

Direction A/B/C, table density, persistent versus disclosed unavailable navigation, scope label, permission grouping, sticky versus normal-flow editor footer on phone. Freeze approved values, then update the existing design contract. This file is not approval to start production implementation.
