# ERD and release review

User requests ERD, then code/security review, varied diagram tests, README/gallery cleanup and MCP installation verification. Deliver an editable Crow's Foot ERD and an illustrated catalog of five diagram families / eight primary views (technical flowchart, swimlane, Context, Container, Component, Deployment, Sequence, ERD), four color profiles and paper/orientation options.

ERD scope: one-column primary keys and foreign keys, nullable FK optionality, unique FK one-to-one versus nonunique one-to-many. Validate keys, references, type compatibility and displayed cardinality. Support nullable and unique variations; require a stated business constraint for a mandatory minimum of children. Composite/polymorphic relationships are out of scope and must not be fabricated. Example: selected customers/projects/rabs/proposals columns from CRM database design, with omitted fields/relations documented. No production data or credentials.

Use orthogonal field-row connections, crow's-foot endpoint symbols (no flow arrows), explicit cardinality text and a legend. Inspect outputs and reject unsafe geometry. Reuse theme/HTML and consolidate filename/export security checks across generators.

Review existing validation/render/export/registration boundaries, dependencies and tracked artifacts. Verify with malicious text/path tests, long-label/multi-role/loop/invalid-input variants and isolated clean installation + stdio generation. Read existing global registration state without exposing secrets; test backup/preservation in isolated files. Changes to global settings only if necessary and authorized.

Create an offline HTML gallery with eight real example previews and links, four actual theme previews, paper dimensions/orientation visuals, and a README embedding a visual overview. Record evidence, fixes and remaining limitations honestly in a local review report. Do not publish, commit or push as part of this request.
