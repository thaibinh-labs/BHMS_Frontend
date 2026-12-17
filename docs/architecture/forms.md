# Forms

New module forms use React Hook Form with Zod through `components/ui/form`
([ADR-006](../decisions/adr-006-rhf-zod-forms-for-new-modules.md)). Existing `useState` forms in
Properties and Users stay as they are until they are reworked for another reason.

## Recipe

1. **Schema.** Define the Zod schema next to the feature's API contract. Validation
   messages come from `lib/i18n/validation`, never inline text.
2. **Form.** Render `<Form schema={schema} options={...} onSubmit={...}>` from
   `components/ui/form`. It applies a localized Zod resolver and reports invalid
   submits. Render fields with `FormField`, `FormItem`, `FormLabel`, `FormControl`
   and `FormMessage`. Use UI-kit controls only.
3. **Changes.** Track dirty state with `useRHFFormChanges` from `lib/form-changes`
   and register it with `unsaved-changes`, so leaving the page asks first.
4. **Submit.** `Form` wraps `onSubmit` in `handleSubmitWithFeedback` from
   `lib/form-feedback`, so invalid submits report once and focus the first invalid
   field. A form built with `useForm` directly must do the same.
5. **Write.** Call the module's `use-<name>-command` hook
   ([ADR-004](../decisions/adr-004-feature-local-command-hooks.md)) from `onValid`. The hook
   rechecks authority, sends the write and reports the outcome. When the outcome
   is unknown, keep the form locked, as the Users create flow does.
6. **Server field errors.** Map `ApiError.fieldErrors` to form fields with an
   explicit map from contract field to form path, then call `form.setError` for
   each. Never derive the path with a regular expression; an unmapped field is
   shown as a form-level message.

```ts
const serverFields: Record<string, Path<TenantForm>> = {
  FullName: 'fullName',
  'Contact.Phone': 'phone',
};

for (const [field, messages] of Object.entries(error.fieldErrors)) {
  const path = serverFields[field];
  if (path) form.setError(path, { message: messages[0] });
}
```

## Dialog forms

A dialog form uses the shared parts in `components/ui/form/dialog-form.tsx`:

- `useDialogForm` takes the schema, the server field map and an optional duplicate-conflict
  field.
- `DialogForm` wraps the body and the footer.
- `DialogField` and `DialogControl` bind the controls; `FieldFrame` draws a label and an
  error around any control.
- `WriteProblem` shows a failure no field can show, or an unknown outcome.
- `DialogButtons` puts the dismiss button (**Đóng**, or `dismissLabel`) before the submit.
- `ChoiceSelect` and `MonthSelect` are the shared selects.

A step that asks only for a reason uses `ReasonDialog` with the feature's schema and write.

## Tests

Cover the invalid-submit focus, one server field error mapped to its field, and
the locked state after an unknown outcome.

## Money inputs

An amount of money is entered through `MoneyInput` (or `InputField` with `money`), which shows
groups of three digits separated by a space (`1 500 000`, owner decision 2026-12-02) and hands the form a plain
digit string. Values never pass through `Number`, so amounts beyond 2^53 stay exact.
