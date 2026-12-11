# Contributing

Thanks for helping improve office-diagram.

## Before you start

- Open an issue for a bug or a feature so the scope can be agreed first.
- Never include customer records, internal company documents, credentials, global MCP configuration, the ISO reference PDFs, or personal skill packages.
- Report security problems privately as described in [SECURITY.md](SECURITY.md), not in a public issue.

## Local checks

Node.js 24 or newer is required.

```powershell
npm ci --ignore-scripts
npm run build
npm test
npm run verify:artifacts
```

For a behavior change, add or update a test in `tests/` first and run the full suite. `npm run verify:workflow`, `npm run gallery`, `npm run verify:gallery` (Windows with Chrome), `npm run verify:install`, and the release checks are run by CI and may also be run locally.

## Pull requests

- Keep the change focused; unrelated refactors should be a separate pull request.
- Use conventional commit messages such as `feat:`, `fix:`, or `docs:`.
- Include a small example that reproduces the problem and the output of `npm run build` and `npm test`.
- By contributing, you agree that your contribution is licensed under the [Apache License 2.0](LICENSE).
