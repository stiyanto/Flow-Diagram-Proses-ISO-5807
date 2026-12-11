# System architecture

User approved adding system architecture with Context and Container views and requested a generated CRM example. Implement a separate architecture tool/schema rather than extending ISO symbol compatibility. Use explicit element kinds, technology, descriptions, directional relationships and optional system boundary. Label the output C4-inspired; ISO 5807 applies to existing flowcharts only.

Reuse existing themes, vector/HTML export and geometry checks. Use ELK compound layout with INCLUDE_CHILDREN for actual boundary membership. Flat rectangular architecture elements are distinguished by explicit type labels. Validate unique IDs, all references, nonempty relationship labels, boundary membership, and context/container level consistency. Escape input text and sanitize output names.

CRM example follows hosting-stack specification: Laravel/Livewire monolith including backend, MySQL/MariaDB with database jobs/session, private local storage, bounded cron worker using the same codebase, SMTP service, staff and customer. No Redis, standalone backend, permanently running worker, or mobile future phase. It is a design preview, not deployed-system evidence. Corporate, A3 landscape; editable SVG, HTML, PNG and JSON under examples/architecture-review.

Add architecture as the third intake choice and ask Context/Container level only if missing. Reuse known user preferences. Do not request fresh approval for this already authorized example.

## Route refinement

ELK may add a tiny dogleg when automatically assigned ports differ slightly. Architecture elements use rectangular faces and automatic ports. When opposite faces have an overlapping span, attempt a straight connection by sliding its endpoints along those faces, keeping at least 12px from corners. Accept only if full geometry checks still pass, including every other edge. Preserve an obstacle-avoiding route if straightening is unsafe. Perform optimization before label placement so labels follow final geometry; wrap architecture labels within 120px to fit compact gaps.
