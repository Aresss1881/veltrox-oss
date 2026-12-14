# VeltroX Open Source

Independent, community-oriented tools for financial operations and developers.

## Payment Tracker (v0.1.0)

Local-first, single-user payment tracking. Add obligations, track due dates, filter by status, mark payments as paid, and view outstanding amounts by currency.

Requires Node.js 22.13+ and npm (Node 24 recommended).

```sh
npm ci
npm test
npm start
```

Open http://127.0.0.1:8787. No third-party runtime dependencies. Do not expose this unauthenticated prototype to the network. Data stays in an ignored SQLite directory.

## Roadmap
See [30-day roadmap](docs/roadmap.md). Additional tools will be added only when they have working, tested implementations.

## Contributing
See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). No proprietary code or customer data is included. MIT licensed. Not a payment processor or accounting system.
