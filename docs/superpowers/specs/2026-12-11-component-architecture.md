# Component architecture

User authorized the next Component view with one CRM example. Follow C4's single-container scope (https://c4model.com/diagrams/component); use explicit type/technology/responsibility and labeled directional dependencies. C4-inspired notation, not ISO 5807 and not an assertion of code implemented in CRM.

Extend architecture level/kind with component. Require container_ref, container_technology, one boundary and at least one internal component. All component elements must be inside that boundary; supporting people, stores and containers remain outside. Reject component fields in other views and mixed deployment metadata. Require descriptions/technology for components and technology on relationships so in-process PHP calls are not mistaken for network APIs.

CRM sample focuses Proposal/Approval: UI, proposal service, policy, approval service, customer export, and Eloquent data access. Caller, database and private filesystem support the view. These are conceptual responsibility groups from the hosting-stack and Proposal task documents, not asserted class names. Retain final-RAB sourcing, customer-safe export and sequential approval in responsibilities; do not draw the static diagram as a runtime sequence or decision flow. Additional business domains and notification workers are outside this sample's detail scope.

Reuse compound layout, straightening, collision checks, clear titles and on-image key. Keep previous views backward-compatible. Provide JSON/SVG/HTML/PNG and document the trace to logical container web.

Review refinement: separate parallel dependency corridors by 24px within the component boundary. If source/target faces cannot be aligned, attempt a two-bend route with original endpoints before keeping a longer detour; accept only when global geometry remains valid. Re-place labels after routing.
