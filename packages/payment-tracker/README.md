# Payment Tracker

A local-only single-user web application. Add bills or other obligations, filter by status, edit or delete records and mark them paid or unpaid. Amounts are stored as integer minor units. Supports TRY, USD, EUR and GBP. Records represent manual tracking, not verified bank transactions. No recurring generation yet.

Run npm start and npm test from the repository root. Open http://127.0.0.1:8787. Stop the server before a filesystem backup of the SQLite database directory. Do not expose the app to a network.

The API accepts same-origin JSON POST, PUT and PATCH; DELETE also requires the local origin. Deletion is permanent. HTTP integration tests use an isolated in-memory database.
