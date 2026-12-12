# office-diagram

[English](README.md) | [Bahasa Indonesia](README.id.md)

<p align="center"><img src="docs/gallery/iso-5807-logo.jpeg" alt="ISO 5807 flow diagram" width="320"></p>

Create flowcharts, system architecture diagrams, sequence diagrams, and ERDs through your AI assistant. This local MCP server arranges the diagram, checks the connections, and saves SVG files you can edit in Figma or HTML files you can print.

Flowcharts use ISO 5807 symbols. Architecture diagrams use the C4 model, sequence diagrams use basic UML notation, and ERDs use Crow's Foot notation.

MCP lets an AI application call tools on your computer. This project provides the diagram tools; you use them through an application such as Claude Desktop, Claude Code, Gemini CLI, or Antigravity.

![Eight diagram examples](docs/gallery/overview.png)

[Browse the examples](docs/gallery/README.md) | [Interactive gallery](docs/gallery/index.html) | [Review and test results](docs/reviews/review-report.md)

The CRM examples use a design that is still in development, with the owner's permission. They contain no real customer records. The diagrams describe a sample design, not a verified production deployment. Existing sample labels are in Indonesian; tell your assistant which language you want for a new diagram.

## Install on Windows

You need Node.js 22 or newer, npm, and an AI application that supports MCP servers over stdio. Installation and automatic registration have been tested on Windows. The download is source code, so you need to install its dependencies and build it first.

Open a terminal in the folder where you keep projects, then run:

```powershell
git clone https://github.com/stiyanto/office-diagram.git
cd office-diagram
npm ci --ignore-scripts
npm run build
npm test
```

Register the server with your MCP applications:

```powershell
npm run register
npm run register -- --check
```

The registrar supports Gemini CLI, Antigravity, Claude Code, and Claude Desktop. It keeps other MCP entries and backs up existing configuration files. Registering again keeps the first backup. The `--check` command reports whether the configuration points to this checkout, without changing it or displaying credentials.

Restart your MCP application after registration. Keep the project in a permanent location: the configuration points directly to its `dist/index.js`. If you move the folder, build and register it again. After a code update, rebuild and restart the application. A matching configuration path does not by itself prove that the application's UI has reloaded the server.

If PowerShell blocks `npm.ps1`, use `npm.cmd` in place of `npm` for the same commands. See [troubleshooting](docs/troubleshooting.md) if the tools do not appear.

## Make your first diagram

Ask your connected assistant:

> Create a swimlane diagram for a purchase approval process. Ask me for any missing process details. Use A3 portrait and corporate color profile A. Save both SVG and HTML in the project's output folder.

For a database diagram:

> Create an ERD from this database schema. Show primary keys, foreign keys, unique fields, and whether a field may be empty. Use A3 landscape and profile B. Ask about business rules before assuming that every parent must have a child record.

The assistant asks for choices you have not supplied: diagram type, architecture view where relevant, paper size and orientation, and colors. It then collects the process steps, roles, decisions and revision paths, or the systems/tables and their relationships. It reuses your preferences for revisions.

The server checks the JSON description, arranges the shapes, routes connections with 90° corners and places labels. Open the resulting SVG in Figma or another vector editor. Open the HTML in a browser and use **Download SVG** or **Print / PDF**. Tell the assistant where to save the files.

## Choose a diagram

There are five diagram families and eight main views. The architecture family has four views.

| Diagram | Use it to show | SVG example |
| :--- | :--- | :--- |
| Technical system flowchart | How a system handles input, decisions, storage, output and failures | [CRM proposal](examples/technical-review/crm-proposal-system.svg) |
| Business swimlane | Who does each task and where work moves between people | [CRM approval](examples/business-review/crm-proposal-swimlane.svg) |
| Architecture: Context | Who uses a system and which external systems it connects to | [Context](examples/architecture-review/crm-context.svg) |
| Architecture: Container | The applications, services and data stores within a system | [Container](examples/architecture-review/crm-container.svg) |
| Architecture: Component | Responsibilities and dependencies inside one application container | [Component](examples/architecture-review/crm-component.svg) |
| Architecture: Deployment | Where software instances run and how they are placed within environments | [Deployment](examples/architecture-review/crm-deployment.svg) |
| Sequence | The order of calls, explicit replies and asynchronous messages in one scenario | [Sequence](examples/sequence-review/crm-proposal-sequence.svg) |
| ERD | Tables, fields, keys and the allowed number of related records | [ERD](examples/erd-review/crm-commercial-erd.svg) |

Here, container means an application or data store, such as a web application or database.

Flowchart symbols refer to ISO 5807:1985. Architecture uses C4-inspired notation, Sequence uses a basic UML-inspired notation, and ERD uses Crow's Foot. Flowcharts can include ISO 9001 document-control information, such as the document ID and revision. This project does not certify ISO compliance.

Six starter templates are available through `get_flowchart_template`: `iso9001_sop_swimlane`, `program_flowchart`, `system_flowchart`, `data_flowchart`, `program_network`, and `system_resources`. They are templates within the flowchart generator. `data_flowchart` is not a formal DFD editor.

## Choose colors

![Four color profiles](docs/gallery/colors.svg)

| Profile | Appearance | Suggested use |
| :--- | :--- | :--- |
| A | White background, slate lines and navy accents | Office documents; default `corporate` theme |
| B | Black and white | SOPs and monochrome printing; `iso-monochrome` theme |
| C | Muted sage green with dark text | Documents that need a restrained color accent; `corporate` with `custom_theme` |
| D | Different colors for different symbols | Personal work when you explicitly choose it; `colorful` theme |

You can supply brand colors through `custom_theme`. The fields `accent`, `stroke`, `text`, and `background` accept hex colors; `font_family` sets the font. The interview maps profiles A-D to generator options. The generator's `theme` field accepts `corporate`, `iso-monochrome`, or `colorful`.

## Choose paper size and orientation

![Paper sizes and orientations](docs/gallery/paper-sizes.svg)

Portrait is the tall layout. Landscape is the wide layout. Start with A4 for a short flow and A3 for a detailed diagram or several roles.

| Paper | Portrait | Landscape | Suggested use |
| :--- | :--- | :--- | :--- |
| A4 | 210 × 297 mm | 297 × 210 mm | Short flows |
| A3 | 297 × 420 mm | 420 × 297 mm | More detail, roles or columns |
| F4 | 215 × 330 mm | 330 × 215 mm | Office forms; check your printer's supported size |

Use `A4-portrait`, `A4-landscape`, `A3-portrait`, `A3-landscape`, `F4-portrait`, `F4-landscape`, or `auto`. F4 uses the dimensions shown here. Automatic sizing chooses an orientation from the diagram's dimensions, then A4 or A3 based on scale. ERD defaults to A3 landscape.

Paper size and orientation affect the printable HTML sheet and its scale; the SVG keeps the layout's own canvas dimensions and orientation.

The print margin is 8 mm. HTML fits the diagram onto one sheet. If you receive a `density_warning`, choose a larger sheet or split the diagram. Tall flows often suit portrait; many columns, participants or tables often suit landscape. Changing paper size does not fix intersecting connections.

## Explore the examples

Open `docs/gallery/index.html` locally to use the gallery filters and orientation buttons. GitHub shows HTML source instead of running the gallery; the [gallery guide](docs/gallery/README.md), PNGs and SVGs can be viewed on GitHub.

The [office walkthrough](examples/usage-review/README.md) follows a diagram from the first questions through validation, a rejected edit, a corrected revision and printing. Additional procurement examples cover the [overview](examples/purchase-approval.svg), [request](examples/01-request-authorization.svg), [sourcing](examples/02-sourcing-purchase-order.svg), and [payment](examples/03-receiving-invoice-payment.svg).

## Connect another MCP application

For another client that supports stdio, add an entry in the format that client expects. This common `mcpServers` example uses placeholder paths; replace both with absolute paths on your machine:

```json
{
  "mcpServers": {
    "office-diagram": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": ["C:\\path\\to\\office-diagram\\dist\\index.js"]
    }
  }
}
```

Running `node dist/index.js` starts a server that waits for MCP JSON-RPC messages over stdio. It does not open a website.

## Tools and export options

| Tool | What it does |
| :--- | :--- |
| `get_flowchart_brief` | Collects diagram, paper and color preferences that are still missing |
| `list_iso_symbols` | Lists symbols and the flowchart types that allow them |
| `get_flowchart_template` | Returns one of the six starter templates |
| `validate_flowchart` | Checks flowchart structure and ISO guidance |
| `generate_flowchart` | Creates a technical flowchart or business swimlane |
| `generate_system_architecture` | Creates Context, Container, Component or Deployment views |
| `generate_sequence_diagram` | Creates a basic Sequence diagram |
| `generate_erd` | Creates a Crow's Foot ERD and checks keys and relationships |

Generators accept `{ "spec": { ... }, "options": { ... } }`. The `spec` describes the diagram. Use the JSON examples in the [gallery](docs/gallery/README.md) as a starting point. Shared export options look like this:

```json
{
  "theme": "corporate",
  "page_size": "A3-landscape",
  "output_format": "both",
  "output_dir": "C:/diagram-output",
  "filename": "crm-review",
  "return_inline": false
}
```

`output_format` accepts `both`, `svg`, or `html`. Without `output_dir`, files go into the server's working directory. Setting `return_inline: true` also includes SVG/HTML in the tool response. `strict_iso` and `show_iso_codes` apply to the flowchart generator. Generator responses include output paths, paper size and geometry results.

## Limits and file handling

- Stacked copies using `repetitive: true` or nonempty `overlay_labels` are not supported. The generator rejects them with an explanation. Use separate document nodes with their own labels.
- ERD supports one primary key per entity and single-column primary/foreign/unique keys. Represent many-to-many relationships with a linking entity. Composite and polymorphic keys are not supported. A minimum of one child requires an explicit `constraint_note` on the image; a foreign key alone cannot enforce that rule. See the [ERD example](examples/erd-review/README.md).
- Sequence supports calls, paired replies and asynchronous messages. Self-calls, activation bars, and combined fragments such as `alt/loop/par` are not supported.
- Architecture separates the four view scopes. Sample diagrams show design choices, not a verified production topology.
- Limits are 200 nodes/600 edges for flowcharts, 100 nodes/300 relationships for architecture, and 20 entities/30 columns per entity/60 relationships for ERD. A crowded model may be rejected when routing fails its checks. Review both the drawing and its business meaning before using it as an official procedure.

The server processes diagrams locally over stdio. It does not run an HTTP service or need cloud credentials. It writes to the caller's chosen directory, normalizes filenames, and rejects symbolic-link targets. An ordinary file with the same name can be replaced. It checks all destinations, stages the output, and restores committed changes if a paired export fails. The system cannot guarantee recovery after a crash or stop another process from changing the files. If restoration fails, the error identifies the retained backup.

Text is escaped and invalid XML characters are rejected. Exported HTML uses a Content Security Policy (CSP) with a nonce, a value that allows its own script to run. SVG uses named groups and avoids `foreignObject`, `marker`, and `filter`.

## Check the project and prepare a source package

```powershell
npm run build
npm test
npm audit
npm run gallery
npm run verify:gallery
npm run verify:artifacts
npm run verify:install
```

`gallery` rebuilds all eight SVG/HTML examples, the gallery and the paper/color visuals through MCP. `verify:gallery` needs Google Chrome, or a `CHROME_PATH` pointing to its executable. It checks images, export controls, mobile layout and printing, and produces PNGs and a local PDF print check.

`verify:artifacts` checks JSON, local Markdown links, selected secret patterns and Windows user-home paths in source/documentation. `verify:install` needs access to npm's registry. It creates an isolated temporary installation, builds it, runs its tests and audit, connects over stdio, generates an ERD and tests configuration backup/preservation without changing your global configuration.

Run `npm run verify:workflow` before `npm run verify:gallery` to check the office scenario. [GitHub Actions](docs/ci.md) runs the checks on Windows and Ubuntu with Node 22 and 24; browser and release checks run on Windows. [test reports](docs/reviews/review-report.md), [installation evidence](docs/reviews/install-verification.json), [gallery generation](docs/reviews/gallery-generation.json), and [browser evidence](docs/reviews/gallery-verification.json) are included.

The owner's [manual acceptance report](docs/reviews/manual-acceptance.json) records successful SVG import into Figma. The [release preparation report](docs/reviews/release-readiness.md) and [final review](docs/reviews/final-package-review.md) describe the checks and their scope.

The latest release is available on [GitHub Releases](https://github.com/stiyanto/office-diagram/releases/latest). Read the [changelog](CHANGELOG.md) and the release notes there. To build a local source ZIP with checksums and an internal manifest, run `npm run release:prepare` on Windows PowerShell. The ZIP needs dependency installation and a build on the receiving machine. Run `npm run verify:release` to check its checksum and run installation/tests from that ZIP. These commands do not publish a release.

## License and contributions

The project code uses the [Apache License 2.0](LICENSE). Copyright and attribution are recorded in [NOTICE](NOTICE). ISO reference files and personal skill packages are not distributed with the public source and are not covered by the project's license. Local AI instructions and `.env` files are also excluded from Git.

See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup and checks, and [SECURITY.md](SECURITY.md) to report a vulnerability privately.

To suggest a change, make a fork (your own copy), work on a branch, then open a pull request. Include a small example that reproduces the problem and the results of `npm run build` and `npm test`. The maintainer reviews changes, and required CI checks must pass before merging. Do not include customer records, internal company documents, credentials or global MCP configuration in code, examples, issues or pull requests.
