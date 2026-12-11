# Sequence diagrams

Implement the next roadmap item: ordered interaction diagrams. Separate `generate_sequence_diagram` with a dedicated schema and deterministic lifeline layout; do not overload static C4 relationships or ISO flowchart validation. Notation is a basic UML-inspired subset: participant heads, vertical dashed lifelines, horizontal synchronous call (filled arrow), asynchronous message (open arrow), reply (dashed/open arrow). SVG/HTML/themes/paper options remain consistent. No activation bars, combined fragments, self calls, create/destroy or duration claims in this iteration.

Require unique participant/message IDs, known endpoints, nonempty labels. Calls require explicit matching replies with reversed endpoints; validate reply order per callee and reject actions by a blocked synchronous caller. Async has no synchronous reply. Require the trace to close all synchronous calls. Participant array defines column order; message array defines order down the page. Crossing an intermediate dashed lifeline does not mean delivery to that participant. Label backgrounds keep text clear of dashed lifelines. Provide an on-image legend and scope/preconditions.

CRM sample: staff submits to Laravel application, application checks Policy, commits proposal + approval slots, invokes queue adapter after commit, receives acknowledgement of persisted job, and replies to staff. Queue adapter is a logical part of Laravel using database queue, not a separate server. Email delivery/cron execution and rejection paths are outside this normal trace. RAB is already final/current as a precondition; this is a conceptual design based on CRM specs, not instrumented application behavior.

Add Sequence as the fourth intake type with questions about scenario, participants, message order, sync/async semantics and scope. Reuse supplied paper/color preferences. Generate one Corporate CRM example and inspect it in Chrome.

References: https://www.omg.org/spec/UML/2.5.1 and https://developer.ibm.com/articles/the-sequence-diagram/.
