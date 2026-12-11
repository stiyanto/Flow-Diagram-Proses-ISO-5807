# Security policy

## Supported versions

The latest release receives security fixes. Please state the version you tested (`office-diagram --version` or the version reported by your MCP client).

## Reporting a vulnerability

Use GitHub private vulnerability reporting:

https://github.com/stiyanto/office-diagram/security/advisories/new

Do not open a public issue for a security problem. Include the version, the steps to reproduce, the impact, and any suggested fix.

## Scope

office-diagram runs locally over stdio and does not open a network service. It validates output paths and keeps file writes inside the requested output directory; it renders user-provided text with SVG/HTML escaping. The security model and the excluded files are described in the [README](README.md). Problems in an MCP client or in the ISO reference documents are outside this project's scope.
