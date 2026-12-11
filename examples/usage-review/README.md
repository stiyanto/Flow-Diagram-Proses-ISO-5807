# An office diagram from first request to revision

[English](README.md) | [Bahasa Indonesia](README.id.md)

![Revised office diagram](office-revised.png)

[Revised SVG for Figma](office-revised.svg) | [Printable HTML](office-revised.html) | [Revised JSON](office-revised.json) | [Initial SVG](office-initial.svg) | [Initial JSON](office-initial.json)

In this sample process, the commercial team prepares a proposal, a reviewer checks it, and a general manager approves it or requests changes. The team then sends the proposal. The revision request adds recording the sending time to that final activity.

The test supplies these choices: a business swimlane, A3 portrait and corporate profile A. It uses an unfinished CRM design as sample data with the owner's permission and contains no real customer records.

## What the test does

1. Start without preferences and check that the tool asks for the diagram type, paper and colors.
2. Choose the business flow and check that it asks only for the remaining paper and color choices.
3. Complete the preferences, collect the process questions and use the predefined sample process.
4. Validate and generate the initial diagram, revision 0.1.
5. Submit an edit with a connection to a step that does not exist. Check that it is rejected without creating or changing output files.
6. Reuse the preferences, update the sending activity and generate revision 0.2 while preserving the initial files.
7. Open the result in Chrome, check the revised text and layers, and print one A3 portrait page.

Run `npm run verify:workflow`, then `npm run verify:gallery`. Evidence is available for the [MCP workflow](../../docs/reviews/usage-verification.json) and [browser/printing](../../docs/reviews/gallery-verification.json).

## What has been checked manually

This is a scripted integration test. The answers come from a fixture, a fixed set of test inputs; it is not a recording of a person using an MCP application's chat UI. The owner confirmed that SVG import into Figma worked smoothly. See the [manual acceptance record](../../docs/reviews/manual-acceptance.json). Complete conversations in each client UI have not been recorded.

The [current release notes](../../docs/releases/v0.1.1.md) explain acceptance checks and limits. The [v0.1.0 notes](../../docs/releases/v0.1.0.md) keep the original checklist.
