# Deployment architecture

Extend architecture with a Deployment view, following C4 deployment concepts: named environment, nested deployment nodes, explicit software instances and infrastructure, directional labeled relationships, and a visible key. This is C4-inspired, not ISO 5807 or a certification claim. Official references: https://c4model.com/diagrams/deployment and https://c4model.com/diagrams/notation.

Input adds environment, deployment_nodes (id/name/technology/parent/external), deployed_on on runtime elements and instance_of referencing a logical component by name/ID. Validate unique IDs, parents, no cycles, external placement consistency, technology and nonempty instance references. Deployment views cannot mix a static system boundary with infrastructure groups. Every internal element is placed in a deployment node. External opaque services can remain outside when placement is unknown.

Use nested ELK groups with INCLUDE_CHILDREN, absolute coordinate mapping for every edge container, route straightening, collision checks, wrapped titles/labels, and named SVG groups. Draw environment dashed, deployment nodes solid, runtime/infrastructure boxes with explicit stereotypes. Include key on the image and metadata indicating design status.

CRM demonstration follows cPanel hosting spec: browser outside production; shared-hosting logical execution environment; Laravel web instance, short-lived CLI queue instance, database, private filesystem, cron infrastructure; external SMTP. No specific provider/server/network topology is asserted. Cron-to-CLI arrow is a trigger; data and network connections carry protocols. Production is a proposed target environment, not observed deployment.

Update intake with Deployment and environment/placement questions, document JSON input and deliver SVG/HTML/PNG. Preserve Context/Container and existing flowcharts.
