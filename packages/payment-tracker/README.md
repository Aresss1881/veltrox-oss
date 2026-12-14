# Payment Tracker

A local-only single-user web application. Add bills or other obligations, filter by status, edit or delete records and mark them paid or unpaid. Amounts are stored as integer minor units. Supports TRY, USD, EUR and GBP. Records represent manual tracking, not verified bank transactions. No recurring generation yet.

Run npm start and npm test from the repository root. Open http://127.0.0.1:8787. Stop the server before a filesystem backup of the SQLite database directory. Do not expose the app to a network.

The API accepts same-origin JSON POST, PUT and PATCH; DELETE also requires the local origin. Deletion is permanent. HTTP integration tests use an isolated in-memory database.

## Payment plans
Create fixed interest-free installment plans or a finite number of monthly obligations (1–120). The app materializes all records immediately in one SQLite transaction, using the original day of the month and clamping short months. Amounts are exact minor units. POST `/api/payment-plans` accepts `title`, `amount`, `currency`, `dueDate`, `mode` (`installment` or `monthly`), integer `count`, and a unique `requestId` (16–80 letters/digits/underscore/hyphen). Retries with the same ID and normalized payload replay the original result, even if individual payments were later deleted. A new ID creates a new plan. Browser retry IDs are retained only until reload or changed form submission. No recurring background scheduler, actual charges, interest or plan-level editing yet.
