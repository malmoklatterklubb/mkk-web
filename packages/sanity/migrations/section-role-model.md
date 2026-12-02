# Section and Role Migration

The section and role model replaces `activityArea` and its embedded role objects. No documents are changed or deleted by this repository update.

Sanity document `_type` values are immutable, so an `activityArea` cannot be converted to a `section` in place. Recreate the replacement documents first, then retire the old draft only after the new data has been reviewed.

## Current Production Content

The dataset contains one unpublished activity area:

- `Kursverksamhet` (`kursverksamhet`)
- Embedded role: `Instruktör`

## Manual Migration Steps

1. Create and publish a `Sektion` named `Kursverksamhet` with slug `kursverksamhet`.
2. Create and publish a `Roll` named `Instruktör`, referencing the new section.
3. Compare the replacement records with the old activity-area draft.
4. Delete the legacy `activityArea` draft only after approval.
