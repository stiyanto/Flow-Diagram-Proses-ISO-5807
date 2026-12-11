# Diagram gallery

[English](README.md) | [Bahasa Indonesia](README.id.md)

Click an SVG to see the full diagram, or open its HTML file to print it. JSON files show the inputs used to generate each example. To use filters and paper orientation buttons, download or clone the repo and open the [interactive gallery](index.html) in a browser. GitHub displays the HTML source.

![Eight diagram views](overview.png)

The samples use an unfinished CRM design with the owner's permission. They contain no real customer records and do not describe a verified production deployment. Sample labels are in Indonesian; a new diagram can use the language you ask your assistant for.

## Pick a view

| View | SVG | HTML / print | JSON input |
| :--- | :--- | :--- | :--- |
| Technical | [SVG](../../examples/technical-review/crm-proposal-system.svg) | [HTML](../../examples/technical-review/crm-proposal-system.html) | [JSON](../../examples/technical-review/crm-proposal-system.json) |
| Swimlane | [SVG](../../examples/business-review/crm-proposal-swimlane.svg) | [HTML](../../examples/business-review/crm-proposal-swimlane.html) | [JSON](../../examples/business-review/crm-proposal-swimlane.json) |
| Context | [SVG](../../examples/architecture-review/crm-context.svg) | [HTML](../../examples/architecture-review/crm-context.html) | [JSON](../../examples/architecture-review/crm-context.json) |
| Container | [SVG](../../examples/architecture-review/crm-container.svg) | [HTML](../../examples/architecture-review/crm-container.html) | [JSON](../../examples/architecture-review/crm-container.json) |
| Component | [SVG](../../examples/architecture-review/crm-component.svg) | [HTML](../../examples/architecture-review/crm-component.html) | [JSON](../../examples/architecture-review/crm-component.json) |
| Deployment | [SVG](../../examples/architecture-review/crm-deployment.svg) | [HTML](../../examples/architecture-review/crm-deployment.html) | [JSON](../../examples/architecture-review/crm-deployment.json) |
| Sequence | [SVG](../../examples/sequence-review/crm-proposal-sequence.svg) | [HTML](../../examples/sequence-review/crm-proposal-sequence.html) | [JSON](../../examples/sequence-review/crm-proposal-sequence.json) |
| ERD | [SVG](../../examples/erd-review/crm-commercial-erd.svg) | [HTML](../../examples/erd-review/crm-commercial-erd.html) | [JSON](../../examples/erd-review/crm-commercial-erd.json) |

A technical flowchart follows the work a system performs. A swimlane follows the work each person or team owns. Context shows a system and its surroundings; Container shows its applications and data stores; Component looks inside one application container; Deployment shows where software instances run. Sequence shows the order of messages. ERD shows data structure and relationships, so its lines do not describe process order.

In these architecture views, a container is an application or data store, such as a web app or database.

There are five diagram families and eight main views, including four architecture views.

## Pick a color profile

![Color profiles A-D](colors.svg)

Use A for formal office documents, B for black-and-white printing, C for a restrained sage accent, or D for personal work when you want several colors. You can also supply custom brand colors.

## Pick paper size and orientation

![Paper sizes and orientations](paper-sizes.svg)

A4 suits short flows. A3 gives detailed diagrams or several columns more space. F4 in this project is 215 × 330 mm, so check your printer settings. Each size supports portrait (tall) and landscape (wide), with an 8 mm print margin.

The [main README](../../README.md) explains installation, tools and feature limits.
