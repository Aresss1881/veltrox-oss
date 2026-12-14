# Installment Engine

Dependency-free JavaScript library for fixed, interest-free installments in integer minor currency units. Not a lending or interest calculation engine. Supports 1–120 installments, each at least one minor unit. Remainders are distributed one unit at a time to the earliest installments. Dates use the original day of the month, clamped to the last day when necessary, with no month-to-month drift.

```js
import { installmentSchedule } from '@veltrox/installment-engine';
const schedule = installmentSchedule({
  totalMinor: 100000,
  count: 3,
  firstDueDate: '2027-01-31'
});
// 33334, 33333, 33333 minor units
// 2027-01-31, 2027-02-28, 2027-03-31
```

Run `node --test packages/installment-engine/index.test.mjs` from the repository root. Local workspace only; not yet published to npm or integrated into Payment Tracker.
