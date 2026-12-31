import type { DiagramSpec, Step } from './types'

export type Topic = {
  id: string
  tab: string
  title: string
  intro: string
  diagram: DiagramSpec
  steps: Step[]
  table?: { head: string[]; rows: string[][] }
  code?: { title: string; code: string }
}

export const topics: Topic[] = [
  {
    id: 'hld',
    tab: 'HLD',
    title: 'Payments platform, high-level design',
    intro: 'Services are split by the data they own. A service reads another service’s data through its API or events, never through its tables.',
    diagram: {
      title: 'Payments platform high-level design',
      nodes: [
        { id: 'web', layer: 0, row: 1, label: 'Web and mobile', kind: 'client' },
        { id: 'gw', layer: 1, row: 1, label: 'API gateway', sub: 'Auth, rate limit', kind: 'service' },
        { id: 'pay', layer: 2, row: 0, label: 'Payments', sub: 'Own database', kind: 'service' },
        { id: 'trf', layer: 2, row: 1, label: 'Transfers', sub: 'Own database', kind: 'service' },
        { id: 'acc', layer: 2, row: 2, label: 'Accounts', sub: 'Own database', kind: 'service' },
        { id: 'bus', layer: 3, row: 1, label: 'Kafka', sub: 'Domain events', kind: 'queue' },
        { id: 'not', layer: 4, row: 0, label: 'Notifications', kind: 'service' },
        { id: 'aud', layer: 4, row: 1, label: 'Audit', kind: 'service' },
        { id: 'rep', layer: 4, row: 2, label: 'Reporting', kind: 'service' },
      ],
      edges: [
        { from: 'web', to: 'gw' },
        { from: 'gw', to: 'pay' }, { from: 'gw', to: 'trf' }, { from: 'gw', to: 'acc' },
        { from: 'pay', to: 'bus', async: true }, { from: 'trf', to: 'bus', async: true }, { from: 'acc', to: 'bus', async: true },
        { from: 'bus', to: 'not', async: true }, { from: 'bus', to: 'aud', async: true }, { from: 'bus', to: 'rep', async: true },
      ],
    },
    steps: [
      { node: 'gw', text: 'Cross-cutting checks run once at the edge. Business authorization stays inside each service.' },
      { node: 'trf', text: 'Synchronous calls are limited to work the user is waiting for.' },
      { node: 'bus', text: 'Everything else reacts to events, so a reporting outage does not stop a payment.' },
    ],
  },
  {
    id: 'lld',
    tab: 'LLD',
    title: 'Payment service, low-level design',
    intro: 'The use case depends on interfaces. Redis, JPA and provider SDKs sit behind adapters and can be replaced in tests.',
    diagram: {
      title: 'Payment service classes',
      nodes: [
        { id: 'ctl', layer: 0, row: 1, label: 'PaymentController', kind: 'service' },
        { id: 'uc', layer: 1, row: 1, label: 'CreatePayment', sub: 'Use case', kind: 'control' },
        { id: 'idp', layer: 2, row: 0, label: 'ResponseCache', sub: 'Interface', kind: 'control' },
        { id: 'rep', layer: 2, row: 1, label: 'PaymentStore', sub: 'Interface', kind: 'control' },
        { id: 'prv', layer: 2, row: 2, label: 'PaymentProvider', sub: 'Interface', kind: 'control' },
        { id: 'red', layer: 3, row: 0, label: 'RedisCache', sub: 'Adapter', kind: 'store' },
        { id: 'jpa', layer: 3, row: 1, label: 'JpaStore', sub: 'State and outbox', kind: 'store' },
        { id: 'upi', layer: 3, row: 2, label: 'Card, UPI', sub: 'Strategies', kind: 'external' },
      ],
      edges: [
        { from: 'ctl', to: 'uc' },
        { from: 'uc', to: 'idp' }, { from: 'uc', to: 'rep' }, { from: 'uc', to: 'prv' },
        { from: 'idp', to: 'red' }, { from: 'rep', to: 'jpa' }, { from: 'prv', to: 'upi' },
      ],
    },
    steps: [
      { node: 'uc', text: 'Holds the order of operations and no framework annotations beyond wiring.' },
      { node: 'rep', text: 'Commits the state change and outbox row in one method, so callers cannot save only one of them.' },
      { node: 'prv', text: 'Returns APPROVED, DECLINED or UNKNOWN. A timeout is modelled as a result, not as a failure.' },
    ],
    code: {
      title: 'Core types',
      code: `public sealed interface ProviderResult {
  record Approved(String reference) implements ProviderResult {}
  record Declined(String code)      implements ProviderResult {}
  record Unknown(String reason)     implements ProviderResult {}
}

public interface PaymentProvider {
  boolean supports(PaymentMethod method);
  ProviderResult authorize(Payment payment);
  ProviderResult findByReference(PaymentId id);
}

PaymentStatus next = switch (result) {
  case Approved a -> COMPLETED;
  case Declined d -> DECLINED;
  case Unknown  u -> PENDING;   // reconciliation decides
};`,
    },
  },
  {
    id: 'cache',
    tab: 'Caching',
    title: 'Caching strategies',
    intro: 'A cache is added for a known read pattern, with a stated answer for stale data and for the cache being unavailable.',
    diagram: {
      title: 'Cache-aside read path',
      nodes: [
        { id: 'svc', layer: 0, row: 1, label: 'Service', kind: 'service' },
        { id: 'l1', layer: 1, row: 1, label: 'In-process cache', sub: 'Very short TTL', kind: 'store' },
        { id: 'l2', layer: 2, row: 1, label: 'Redis', sub: 'TTL with jitter', kind: 'store' },
        { id: 'lock', layer: 3, row: 1, label: 'Single loader', sub: 'Per key', kind: 'control' },
        { id: 'db', layer: 4, row: 1, label: 'PostgreSQL', sub: 'Source of truth', kind: 'store' },
      ],
      edges: [{ from: 'svc', to: 'l1' }, { from: 'l1', to: 'l2' }, { from: 'l2', to: 'lock' }, { from: 'lock', to: 'db' }],
    },
    steps: [
      { node: 'l1', text: 'Used only for small, rarely changing data such as routing rules.' },
      { node: 'l2', text: 'Random variation in expiry prevents many keys from expiring together.' },
      { node: 'lock', text: 'One request reloads a missing key while others wait briefly or use a stale value.' },
    ],
    table: {
      head: ['Pattern', 'Use it for', 'Main risk'],
      rows: [
        ['Cache-aside', 'Profiles, configuration, product data', 'Stale until invalidated or expired'],
        ['Write-through', 'Data read right after it is written', 'Slower writes, two systems to update'],
        ['Write-behind', 'Counters where some loss is acceptable', 'Data loss if the cache fails before flush'],
        ['No cache', 'Balance checks before a debit', 'Higher database load, but always current'],
      ],
    },
  },
  {
    id: 'events',
    tab: 'Event flow',
    title: 'Event publication, retry and replay',
    intro: 'Delivery is at least once. Correct results come from idempotent consumers, not from assuming a message arrives exactly once.',
    diagram: {
      title: 'Event flow with retry and dead letters',
      nodes: [
        { id: 'db', layer: 0, row: 0, label: 'State and outbox', sub: 'One transaction', kind: 'store' },
        { id: 'rel', layer: 1, row: 0, label: 'Relay', kind: 'service' },
        { id: 'main', layer: 2, row: 0, label: 'Main topic', sub: 'Keyed by entity', kind: 'queue' },
        { id: 'con', layer: 3, row: 0, label: 'Consumer', sub: 'Dedupe by ID', kind: 'service' },
        { id: 'store', layer: 4, row: 0, label: 'Read model', kind: 'store' },
        { id: 'retry', layer: 4, row: 1, label: 'Retry topics', sub: 'Growing delay', kind: 'queue' },
        { id: 'dlt', layer: 5, row: 1, label: 'Dead letters', sub: 'Alert, replay', kind: 'queue' },
      ],
      edges: [
        { from: 'db', to: 'rel' },
        { from: 'rel', to: 'main', async: true },
        { from: 'main', to: 'con', async: true },
        { from: 'con', to: 'store' },
        { from: 'con', to: 'retry', async: true, both: true },
        { from: 'retry', to: 'dlt', async: true },
      ],
    },
    steps: [
      { node: 'main', text: 'The entity ID is the partition key, so events for one entity keep their order.' },
      { node: 'con', text: 'The event ID and business write commit together. A duplicate violates the unique key and is acknowledged.' },
      { node: 'retry', text: 'Only transient errors are retried. Validation errors go directly to dead letters.' },
      { node: 'dlt', text: 'Replay is a deliberate action after a fix. Retry topics can break ordering, so order-sensitive events carry a version.' },
    ],
  },
  {
    id: 'aws',
    tab: 'AWS',
    title: 'AWS reference topology',
    intro: 'The payment service on ECS. This is the production shape. The demo profile removes the load balancer, second zone and always-on database.',
    diagram: {
      title: 'AWS topology for the payment service',
      nodes: [
        { id: 'user', layer: 0, row: 1, label: 'Client', kind: 'client' },
        { id: 'alb', layer: 1, row: 1, label: 'Load balancer', sub: 'ALB, HTTPS', kind: 'control' },
        { id: 'ecs', layer: 2, row: 1, label: 'ECS Fargate', sub: 'Task role', kind: 'service' },
        { id: 'rds', layer: 3, row: 0, label: 'Amazon RDS', sub: 'PostgreSQL', kind: 'store' },
        { id: 'redis', layer: 3, row: 1, label: 'ElastiCache', sub: 'Redis protocol', kind: 'store' },
        { id: 's3', layer: 4, row: 2, label: 'SQS and S3', sub: 'Regional services', kind: 'queue' },
      ],
      edges: [
        { from: 'user', to: 'alb' },
        { from: 'alb', to: 'ecs' },
        { from: 'ecs', to: 'rds' },
        { from: 'ecs', to: 'redis' },
        { from: 'ecs', to: 's3', async: true },
      ],
      groups: [
        { label: 'VPC', nodes: ['alb', 'ecs', 'rds', 'redis'], outer: true },
        { label: 'Private subnets', nodes: ['ecs', 'rds', 'redis'] },
      ],
    },
    steps: [
      { node: 'alb', text: 'The only public entry point. Tasks accept traffic only from its security group.' },
      { node: 'ecs', text: 'The execution role pulls images and secrets. A separate task role grants access to named queues and buckets.' },
      { node: 'rds', text: 'The database has no public address and accepts connections only from the task security group.' },
      { node: 's3', text: 'S3 uses a gateway endpoint. SQS uses an interface endpoint or controlled outbound access.' },
    ],
  },
  {
    id: 'gcp',
    tab: 'GCP',
    title: 'GCP reference topology',
    intro: 'The operations copilot on Cloud Run. Both services can scale to zero, so the database is the main idle cost.',
    diagram: {
      title: 'GCP topology for the operations copilot',
      nodes: [
        { id: 'user', layer: 0, row: 1, label: 'Engineer', sub: 'Signed in', kind: 'client' },
        { id: 'api', layer: 1, row: 1, label: 'Cloud Run API', sub: 'min instances 0', kind: 'service' },
        { id: 'sql', layer: 2, row: 0, label: 'Cloud SQL', sub: 'Runs and audit', kind: 'store' },
        { id: 'ps', layer: 2, row: 1, label: 'Pub/Sub', sub: 'Long tasks', kind: 'queue' },
        { id: 'sec', layer: 2, row: 2, label: 'Secret Manager', kind: 'control' },
        { id: 'wrk', layer: 3, row: 1, label: 'Cloud Run worker', sub: 'Private', kind: 'service' },
        { id: 'llm', layer: 4, row: 0, label: 'Model API', sub: 'Or recordings', kind: 'external' },
        { id: 'gcs', layer: 4, row: 2, label: 'Cloud Storage', sub: 'Index, artifacts', kind: 'store' },
      ],
      edges: [
        { from: 'user', to: 'api' },
        { from: 'api', to: 'sql' },
        { from: 'api', to: 'ps', async: true },
        { from: 'api', to: 'sec' },
        { from: 'ps', to: 'wrk', async: true },
        { from: 'wrk', to: 'llm' },
        { from: 'wrk', to: 'gcs' },
      ],
      groups: [{ label: 'GCP project', nodes: ['api', 'sql', 'ps', 'sec', 'wrk', 'gcs'], outer: true }],
    },
    steps: [
      { node: 'api', text: 'Each service has its own service account. Maximum instances are capped to limit spend and database connections.' },
      { node: 'ps', text: 'Push requests carry an identity token, so the worker rejects unauthenticated callers.' },
      { node: 'wrk', text: 'Results and status are written back to the run record, which the API reads. That return path is omitted from the diagram.' },
      { node: 'llm', text: 'Public visitors use recorded responses. Only signed-in sessions can reach a live model.' },
    ],
  },
  {
    id: 'vpc',
    tab: 'Assumed VPC',
    title: 'Assumed VPC reference topology',
    intro: 'For an organization that already has a network and shared platform. The address range and services are assumptions, not a description of a real employer.',
    diagram: {
      title: 'Deployment into an existing VPC',
      nodes: [
        { id: 'user', layer: 0, row: 1, label: 'Company user', sub: 'VPN or SSO', kind: 'client' },
        { id: 'ing', layer: 1, row: 1, label: 'Shared ingress', sub: 'Existing', kind: 'control' },
        { id: 'app', layer: 2, row: 1, label: 'Application', sub: 'Own namespace', kind: 'service' },
        { id: 'pg', layer: 3, row: 0, label: 'PostgreSQL', sub: 'Own schema', kind: 'store' },
        { id: 'rd', layer: 3, row: 1, label: 'Redis', sub: 'Key prefix', kind: 'store' },
        { id: 'kf', layer: 3, row: 2, label: 'Kafka', sub: 'Topic ACLs', kind: 'queue' },
        { id: 'wk', layer: 4, row: 2, label: 'Worker', sub: 'Scales on lag', kind: 'service' },
      ],
      edges: [
        { from: 'user', to: 'ing' },
        { from: 'ing', to: 'app' },
        { from: 'app', to: 'pg' },
        { from: 'app', to: 'rd' },
        { from: 'app', to: 'kf', async: true },
        { from: 'kf', to: 'wk', async: true },
      ],
      groups: [
        { label: 'VPC 10.0.0.0/16', nodes: ['ing', 'app', 'pg', 'rd', 'kf', 'wk'], outer: true },
        { label: 'Private subnets', nodes: ['app', 'pg', 'rd', 'kf', 'wk'] },
      ],
    },
    steps: [
      { node: 'ing', text: 'Reuses existing ingress and certificates instead of adding a load balancer for one application.' },
      { node: 'app', text: 'Namespace quotas and network policies limit what the application can use and reach.' },
      { node: 'kf', text: 'Shared services are separated by schema, key prefix and topic permissions.' },
    ],
  },
  {
    id: 'agent',
    tab: 'Agent workflow',
    title: 'AI agent workflow',
    intro: 'The model proposes the next step. Application code decides whether that step is allowed.',
    diagram: {
      title: 'Agent control loop',
      nodes: [
        { id: 'goal', layer: 0, row: 1, label: 'Goal', sub: 'User request', kind: 'client' },
        { id: 'plan', layer: 1, row: 1, label: 'Planner', sub: 'Next step', kind: 'agent' },
        { id: 'pol', layer: 2, row: 1, label: 'Policy check', sub: 'Schema, budget', kind: 'control' },
        { id: 'read', layer: 3, row: 0, label: 'Read tool', sub: 'Runs directly', kind: 'service' },
        { id: 'appr', layer: 3, row: 2, label: 'Approval', sub: 'For any write', kind: 'control' },
        { id: 'write', layer: 4, row: 2, label: 'Write tool', sub: 'Scoped token', kind: 'service' },
        { id: 'obs', layer: 5, row: 1, label: 'Observation', sub: 'Stored, checked', kind: 'store' },
      ],
      edges: [
        { from: 'goal', to: 'plan' },
        { from: 'plan', to: 'pol' },
        { from: 'pol', to: 'read' },
        { from: 'pol', to: 'appr' },
        { from: 'appr', to: 'write' },
        { from: 'read', to: 'obs' },
        { from: 'write', to: 'obs' },
      ],
    },
    steps: [
      { node: 'plan', text: 'Receives the goal, prior observations and the tools permitted for this run.' },
      { node: 'pol', text: 'Rejects unknown tools, invalid arguments, repeated calls and runs over budget.' },
      { node: 'appr', text: 'Pauses the run and stores its state, so approval can arrive later.' },
      { node: 'obs', text: 'The result returns to the planner for another step, or ends the run when the goal is met or a limit is reached.' },
    ],
  },
]
