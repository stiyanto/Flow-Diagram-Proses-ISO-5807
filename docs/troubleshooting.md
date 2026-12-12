# Troubleshooting

[English](troubleshooting.md) | [Bahasa Indonesia](troubleshooting.id.md)

| Problem | What to check |
| :--- | :--- |
| The MCP server does not appear | Check Node 22+, run `npm ci --ignore-scripts`, `npm run build`, then `npm run register -- --check`. Restart your MCP application. |
| The ERD tool is missing | Restart the MCP process or application so it reloads the tools. Check that the configuration points to the checkout you just built. |
| The server looks idle | `node dist/index.js` waits for MCP JSON-RPC messages over stdio. It does not open a website. Try `npm run verify:workflow` to test the connection. |
| You moved the project folder | Build and register from the new permanent location, then restart the application. |
| Configuration JSON is broken | The registrar skips files it cannot parse. Fix the JSON and keep other applications' entries. Do not upload global configuration files to this repo. |
| PowerShell blocks npm.ps1 | Use `npm.cmd` for the same commands. You do not need to change the execution policy. |
| A label is too long or layout is rejected | Shorten the activity text, enlarge the node where appropriate, or split the diagram. Keep validation enabled. Changing paper size does not fix colliding connections. |
| You receive a density warning | Try A3 or another orientation, or split the model. Check readability at its actual print size. |
| An ERD relationship is rejected | Match references, field types, whether fields can be empty, and unique constraints. A required minimum of one child needs constraint_note. Use a linking entity for many-to-many relationships. |
| Figma changes the font | Use a font available on the destination machine. Compare the imported diagram with the source SVG/PNG and recheck line wrapping. |
| Chrome is missing | Install Chrome or set CHROME_PATH to the executable, then run `npm run verify:gallery`. The check does not need an open browser or an account. |
| npm audit fails | Read the advisory and update the affected dependency and lockfile after review. Keep the audit enabled; review changes before using force. |
| CI does not appear | Push the workflow file and check that Actions is enabled. A local checkout does not run hosted GitHub Actions. |
| You expected a ZIP installer | Extract the ZIP, install dependencies with npm ci and run the build. The source release does not include Node or node_modules. |

When reporting a problem, include your Node/npm versions, diagram type, a small JSON example with dummy data, the command, and the error message. Remove credentials, personal paths, client configuration and operational data before posting.

See the [README](../README.md), [current release notes](releases/v0.1.1.md), and [test report](reviews/review-report.md). The [v0.1.0 release notes](releases/v0.1.0.md) describe the earlier candidate.
