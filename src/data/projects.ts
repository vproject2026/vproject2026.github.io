import type { Project } from './types'

export const projects: Project[] = [
  {
    repo: 'payment-processing-system',
    name: 'Scalable Payment Processing System',
    categories: ['backend'],
    summary:
      'Accepts card and UPI payments through one API, charges at most once per idempotency key, and publishes every state change without a dual write.',
    stack: ['Java', 'Spring Boot', 'Apache Kafka', 'Redis', 'PostgreSQL', 'Docker'],
    skills: ['Hibernate/JPA', 'REST APIs', 'Spring Batch', 'Microservices', 'System Design (HLD/LLD)', 'Design Patterns', 'Idempotency', 'Transactional outbox', 'CI/CD', 'Git'],
    diagram: {
      title: 'Payment request from client to ledger',
      nodes: [
        { id: 'client', layer: 0, row: 1, label: 'Merchant client', kind: 'client' },
        { id: 'gw', layer: 1, row: 1, label: 'API key filter', sub: 'Merchant auth', kind: 'service' },
        { id: 'pay', layer: 2, row: 1, label: 'Payment service', sub: 'Spring Boot', kind: 'service' },
        { id: 'redis', layer: 3, row: 0, label: 'Redis', sub: 'Response cache', kind: 'store' },
        { id: 'pg', layer: 3, row: 1, label: 'PostgreSQL', sub: 'Payment, outbox', kind: 'store' },
        { id: 'psp', layer: 3, row: 2, label: 'Payment provider', sub: 'External', kind: 'external' },
        { id: 'relay', layer: 4, row: 1, label: 'Outbox relay', sub: 'Poll, publish', kind: 'service' },
        { id: 'kafka', layer: 5, row: 1, label: 'Kafka', sub: 'payments.events.v1', kind: 'queue' },
        { id: 'ledger', layer: 6, row: 0, label: 'Ledger consumer', kind: 'service' },
        { id: 'notify', layer: 6, row: 2, label: 'Notification consumer', kind: 'service' },
      ],
      edges: [
        { from: 'client', to: 'gw' },
        { from: 'gw', to: 'pay' },
        { from: 'pay', to: 'redis', both: true },
        { from: 'pay', to: 'pg', both: true },
        { from: 'pay', to: 'psp', both: true },
        { from: 'pg', to: 'relay' },
        { from: 'relay', to: 'kafka', async: true },
        { from: 'kafka', to: 'ledger', async: true },
        { from: 'kafka', to: 'notify', async: true },
      ],
    },
    steps: [
      { node: 'gw', text: 'The filter resolves the merchant from the API key, never from the request body. The request must carry an Idempotency-Key header.' },
      { node: 'redis', text: 'A completed response for the same key is returned immediately. A miss continues to the database.' },
      { node: 'pg', text: 'The payment is inserted as PENDING. A unique constraint on (merchant_id, idempotency_key) is the durable duplicate guard.' },
      { node: 'psp', text: 'The provider is called outside any database transaction, using the payment ID as the provider reference.' },
      { node: 'pg', text: 'The new state and its outbox row are committed in one local transaction.' },
      { node: 'relay', text: 'The relay claims rows with FOR UPDATE SKIP LOCKED, publishes them, then marks them sent.' },
      { node: 'ledger', text: 'Consumers record the event ID with their own write, so a redelivered event has no second effect.' },
    ],
    decisions: [
      { choice: 'Transactional outbox instead of publishing from the request', why: 'The database and Kafka cannot disagree about whether a payment changed state.', cost: 'Adds polling delay, and events can be delivered more than once.' },
      { choice: 'Duplicate guard in PostgreSQL, with Redis only as a fast path', why: 'Losing the cache never permits a second charge.', cost: 'Every new payment pays for a unique index write.' },
      { choice: 'Provider call outside the database transaction', why: 'A slow provider does not hold a pooled connection or row locks.', cost: 'Requires a PENDING state and a reconciliation job.' },
      { choice: 'Provider adapters behind a Strategy interface', why: 'A new payment method is an added class, not a change to the payment flow.', cost: 'Provider-specific features need explicit extension points.' },
    ],
    failures: [
      { when: 'The provider times out', then: 'The outcome is unknown, so the payment stays PENDING. A Spring Batch job queries the provider by reference before anything is retried.' },
      { when: 'Redis is unavailable', then: 'Requests fall through to the unique constraint. Latency rises, correctness does not change.' },
      { when: 'The relay stops after publishing but before marking a row', then: 'The event is published again and consumers discard it by event ID.' },
    ],
    contract: {
      title: 'API contract',
      code: `POST /v1/payments
Idempotency-Key: 7c1e...
{ "amount": 149900, "currency": "INR", "method": "UPI" }

201  payment completed
202  payment PENDING, poll GET /v1/payments/{id}
402  declined by the provider
409  same key is still being processed
422  same key, different request body

Kafka  payments.events.v1   key = payment_id`,
    },
  },
  {
    repo: 'distributed-banking-transactions',
    name: 'Distributed Banking Transaction System',
    categories: ['backend'],
    summary:
      'Moves money between accounts held by different services using an orchestrated saga, append-only ledgers and explicit compensation.',
    stack: ['Java', 'Spring Boot', 'gRPC', 'MySQL', 'PostgreSQL', 'Apache Kafka', 'Jenkins'],
    skills: ['Multithreading', 'Microservices', 'System Design (HLD/LLD)', 'Design Patterns', 'Saga', 'Idempotency', 'Transactional outbox', 'Docker', 'CI/CD', 'Git'],
    diagram: {
      title: 'Transfer saga across two account services',
      nodes: [
        { id: 'client', layer: 0, row: 1, label: 'Banking app', kind: 'client' },
        { id: 'orch', layer: 1, row: 1, label: 'Transfer orchestrator', sub: 'Saga steps', kind: 'control' },
        { id: 'src', layer: 2, row: 0, label: 'Source accounts', sub: 'gRPC service', kind: 'service' },
        { id: 'saga', layer: 2, row: 1, label: 'Saga store', sub: 'PostgreSQL', kind: 'store' },
        { id: 'dst', layer: 2, row: 2, label: 'Target accounts', sub: 'gRPC service', kind: 'service' },
        { id: 'srcdb', layer: 3, row: 0, label: 'Source ledger', sub: 'MySQL', kind: 'store' },
        { id: 'kafka', layer: 3, row: 1, label: 'Kafka', sub: 'transfers.events.v1', kind: 'queue' },
        { id: 'dstdb', layer: 3, row: 2, label: 'Target ledger', sub: 'MySQL', kind: 'store' },
        { id: 'audit', layer: 4, row: 1, label: 'Audit and statements', kind: 'service' },
      ],
      edges: [
        { from: 'client', to: 'orch' },
        { from: 'orch', to: 'src', both: true },
        { from: 'orch', to: 'saga', both: true },
        { from: 'orch', to: 'dst', both: true },
        { from: 'src', to: 'srcdb' },
        { from: 'dst', to: 'dstdb' },
        { from: 'saga', to: 'kafka', async: true },
        { from: 'kafka', to: 'audit', async: true },
      ],
    },
    steps: [
      { node: 'saga', text: 'The orchestrator persists the transfer and its next step before making any remote call, so a restart can resume it.' },
      { node: 'src', text: 'The source service locks the account row, checks the available balance and posts a debit against a clearing account.' },
      { node: 'dst', text: 'The target service posts the matching credit from its clearing account.' },
      { node: 'saga', text: 'The saga is marked COMPLETED and an outbox row is written in the same transaction.' },
      { node: 'audit', text: 'Audit and statement views are built from events, separate from the transfer path.' },
    ],
    decisions: [
      { choice: 'Orchestrated saga instead of two-phase commit', why: 'Neither service holds locks while waiting for the other.', cost: 'A transfer is briefly visible as in progress, and compensation must be designed.' },
      { choice: 'Append-only double-entry ledger', why: 'Each local posting balances, and a correction is a new entry instead of an edit.', cost: 'Balances need a maintained running total or snapshot.' },
      { choice: 'Pessimistic row lock on the debited account', why: 'Prevents two concurrent debits from passing the same balance check.', cost: 'Transfers from one busy account are serialized.' },
      { choice: 'Step ID as the idempotency key on every gRPC call', why: 'The orchestrator can retry a step without posting it twice.', cost: 'Each service stores processed step IDs with the ledger entry.' },
    ],
    failures: [
      { when: 'The credit call times out', then: 'The same step ID is retried. Compensation starts only after a definite rejection, because the credit may already exist.' },
      { when: 'The target account is closed', then: 'The orchestrator posts a reversal to the source ledger and ends as REVERSED.' },
      { when: 'The orchestrator restarts mid-transfer', then: 'A recovery worker claims unfinished sagas and continues from the persisted step.' },
    ],
    contract: {
      title: 'Saga states',
      code: `STARTED -> DEBITED -> CREDITED -> COMPLETED
   |          +-> COMPENSATING -> REVERSED
   +-> REJECTED            (insufficient funds)

rpc PostEntry(PostEntryRequest) returns (PostEntryReply)
  step_id      same ID, same outcome
  account_id   locked for the local transaction
  kind         DEBIT, CREDIT or REVERSAL
  amount_minor always positive, no floating point
  currency`,
    },
  },
  {
    repo: 'realtime-notification-system',
    name: 'Real-Time Notification System',
    categories: ['backend', 'cloud'],
    summary:
      'Turns domain events into in-app, email and SMS notifications, with per-channel isolation so one slow provider does not delay the others.',
    stack: ['Java', 'Spring Boot', 'Apache Kafka', 'Redis', 'MongoDB', 'SQS'],
    skills: ['REST APIs', 'Multithreading', 'Microservices', 'System Design (HLD/LLD)', 'Design Patterns', 'Idempotency', 'Terraform', 'IAM', 'Docker', 'CI/CD', 'Git'],
    diagram: {
      title: 'Event fan-out to in-app and provider channels',
      nodes: [
        { id: 'prod', layer: 0, row: 1, label: 'Domain services', kind: 'service' },
        { id: 'kafka', layer: 1, row: 1, label: 'Kafka', sub: 'Domain events', kind: 'queue' },
        { id: 'router', layer: 2, row: 1, label: 'Notification router', sub: 'Rules, templates', kind: 'control' },
        { id: 'redis', layer: 3, row: 0, label: 'Redis Pub/Sub', sub: 'Wake-up signal', kind: 'queue' },
        { id: 'sqs', layer: 3, row: 1, label: 'SQS', sub: 'Queue per channel', kind: 'queue' },
        { id: 'mongo', layer: 3, row: 2, label: 'MongoDB', sub: 'Inbox, preferences', kind: 'store' },
        { id: 'ws', layer: 4, row: 0, label: 'WebSocket gateway', kind: 'service' },
        { id: 'worker', layer: 4, row: 1, label: 'Channel workers', kind: 'service' },
        { id: 'user', layer: 5, row: 0, label: 'Browser or app', kind: 'client' },
        { id: 'prov', layer: 5, row: 1, label: 'Email and SMS providers', kind: 'external' },
        { id: 'log', layer: 5, row: 2, label: 'Delivery log', sub: 'MongoDB', kind: 'store' },
      ],
      edges: [
        { from: 'prod', to: 'kafka', async: true },
        { from: 'kafka', to: 'router', async: true },
        { from: 'router', to: 'redis', async: true },
        { from: 'router', to: 'sqs', async: true },
        { from: 'router', to: 'mongo', both: true },
        { from: 'redis', to: 'ws', async: true },
        { from: 'sqs', to: 'worker', async: true },
        { from: 'ws', to: 'user', async: true },
        { from: 'worker', to: 'prov' },
        { from: 'worker', to: 'log' },
      ],
    },
    steps: [
      { node: 'router', text: 'The router reads user preferences, selects channels and renders the template version.' },
      { node: 'mongo', text: 'In-app notifications are saved to the inbox before any live push is attempted.' },
      { node: 'redis', text: 'Redis Pub/Sub only signals that a user has something new. Each WebSocket node then reads the inbox for its own connections.' },
      { node: 'sqs', text: 'Email and SMS jobs go to separate queues, each with its own concurrency and dead-letter queue.' },
      { node: 'worker', text: 'Workers call the provider and record the result by notification ID and channel.' },
    ],
    decisions: [
      { choice: 'Kafka for domain events, SQS for channel jobs', why: 'Kafka keeps a replayable history. SQS gives per-message retry and visibility timeouts for provider calls.', cost: 'Two messaging systems to operate and monitor.' },
      { choice: 'Save first, then push', why: 'Redis Pub/Sub does not store messages, so the inbox is the source of truth for clients that were offline.', cost: 'An extra database write for every in-app notification.' },
      { choice: 'One queue per channel', why: 'An SMS provider outage does not consume email worker capacity.', cost: 'More queues, alarms and scaling settings.' },
    ],
    failures: [
      { when: 'A client reconnects', then: 'It sends the last notification ID it saw, and the gateway returns newer inbox items.' },
      { when: 'A provider returns 429 or 5xx', then: 'The worker extends the visibility timeout with backoff. After the receive limit, SQS moves the job to the dead-letter queue.' },
      { when: 'A worker stops after the provider accepts but before logging', then: 'The job may be sent again. Provider idempotency keys are used where available, and the remaining risk is documented.' },
    ],
    contract: {
      title: 'Message shape',
      code: `// SQS job
{
  "notificationId": "n-<uuid>",
  "userId": "u-77",
  "channel": "EMAIL",
  "template": "payment-received@3",
  "text": "..."
}

delivery _id  notificationId:channel
WS resume     { "lastSeenId": "n-<uuid>" }`,
    },
  },
  {
    repo: 'distributed-api-rate-limiter',
    name: 'Distributed API Rate Limiter',
    categories: ['backend', 'cloud'],
    summary:
      'Enforces one shared limit per client across every gateway replica, using an atomic token bucket in Redis and a defined policy for Redis outages.',
    stack: ['Java', 'Spring Boot', 'Redis', 'Lua', 'Kubernetes', 'Prometheus'],
    skills: ['REST APIs', 'Multithreading', 'Microservices', 'System Design (HLD/LLD)', 'Design Patterns', 'Docker', 'CI/CD', 'Git'],
    diagram: {
      title: 'Two gateway replicas sharing one limit',
      nodes: [
        { id: 'client', layer: 0, row: 1, label: 'API client', kind: 'client' },
        { id: 'lb', layer: 1, row: 1, label: 'Kubernetes service', sub: 'Load balancing', kind: 'control' },
        { id: 'a', layer: 2, row: 0, label: 'Gateway replica A', sub: 'Limiter filter', kind: 'service' },
        { id: 'b', layer: 2, row: 2, label: 'Gateway replica B', sub: 'Limiter filter', kind: 'service' },
        { id: 'redis', layer: 3, row: 1, label: 'Redis', sub: 'Lua token bucket', kind: 'store' },
        { id: 'up', layer: 4, row: 0, label: 'Upstream API', kind: 'service' },
        { id: 'prom', layer: 4, row: 2, label: 'Prometheus', sub: 'Scrapes replicas', kind: 'control' },
      ],
      edges: [
        { from: 'client', to: 'lb' },
        { from: 'lb', to: 'a' },
        { from: 'lb', to: 'b' },
        { from: 'a', to: 'redis', both: true },
        { from: 'b', to: 'redis', both: true },
        { from: 'a', to: 'up' },
        { from: 'b', to: 'prom' },
      ],
    },
    steps: [
      { node: 'lb', text: 'Requests from one client can reach any replica, so in-memory counters alone would multiply the limit.' },
      { node: 'a', text: 'The filter resolves the policy for the client and route from a locally cached configuration.' },
      { node: 'redis', text: 'A Lua script refills the bucket from elapsed time, tries to take a token and sets the key expiry in one atomic operation.' },
      { node: 'up', text: 'Allowed requests are forwarded. Rejected requests receive 429 with Retry-After. Both replicas follow the same path; one is drawn.' },
      { node: 'prom', text: 'Each replica exposes counters for allowed, rejected and fallback decisions.' },
    ],
    decisions: [
      { choice: 'Token bucket instead of fixed window', why: 'Permits short bursts without the double allowance at a window boundary.', cost: 'Needs a token count and timestamp per key, and is harder to explain than a counter.' },
      { choice: 'Lua script instead of read then write', why: 'Two replicas cannot both spend the last token.', cost: 'Scripts block Redis while running, so they must stay small.' },
      { choice: 'Redis TIME as the clock', why: 'Refill does not depend on clock agreement between replicas.', cost: 'Tests need a controllable time source in the script arguments.' },
      { choice: 'Outage policy set per route', why: 'Read endpoints can fail open, while login and OTP routes use a strict local limit.', cost: 'Limits are approximate until Redis returns.' },
    ],
    failures: [
      { when: 'Redis exceeds its short timeout', then: 'A circuit breaker opens and the replica applies its route-specific local limit.' },
      { when: 'One client becomes a hot key', then: 'Clearly over-limit clients are cached locally until their Retry-After time passes, which removes repeat calls to Redis.' },
      { when: 'A policy is changed', then: 'The key includes the policy version, so the client starts with a new bucket.' },
    ],
    contract: {
      title: 'Limiter contract',
      code: `key    rl:{client-42}:orders:v3
hash   tokens, updated_at_ms
args   capacity, refill_per_second, cost
reply  allowed (0|1), remaining, retry_after_ms

HTTP/1.1 429 Too Many Requests
Retry-After: 2`,
    },
  },
  {
    repo: 'agentic-ops-copilot',
    name: 'Agentic AI Operations Copilot',
    categories: ['ai', 'cloud'],
    summary:
      'Helps an on-call engineer investigate an incident by combining runbook retrieval with read-only diagnostics. Any change needs human approval.',
    stack: ['Python (FastAPI)', 'LangChain', 'ChromaDB', 'PostgreSQL', 'Cloud Run', 'Docker'],
    skills: ['Multi-agent workflows', 'Tool calling', 'RAG pipelines', 'REST APIs', 'System Design (HLD/LLD)', 'Cloud SQL', 'Terraform', 'IAM', 'CI/CD', 'Git'],
    diagram: {
      title: 'Supervisor, specialist agents and the approval gate',
      nodes: [
        { id: 'op', layer: 0, row: 1, label: 'On-call engineer', kind: 'client' },
        { id: 'api', layer: 1, row: 1, label: 'Copilot API', sub: 'FastAPI', kind: 'service' },
        { id: 'state', layer: 2, row: 0, label: 'Run state, audit', sub: 'PostgreSQL', kind: 'store' },
        { id: 'sup', layer: 2, row: 1, label: 'Supervisor', sub: 'Plan and route', kind: 'agent' },
        { id: 'ret', layer: 3, row: 0, label: 'Runbook agent', sub: 'Retrieval', kind: 'agent' },
        { id: 'diag', layer: 3, row: 1, label: 'Diagnostics agent', sub: 'Read-only', kind: 'agent' },
        { id: 'act', layer: 3, row: 2, label: 'Action agent', sub: 'Proposes only', kind: 'agent' },
        { id: 'chroma', layer: 4, row: 0, label: 'ChromaDB', sub: 'Runbook chunks', kind: 'store' },
        { id: 'obs', layer: 4, row: 1, label: 'Logs and metrics', kind: 'external' },
        { id: 'gate', layer: 4, row: 2, label: 'Approval gate', sub: 'Human decision', kind: 'control' },
        { id: 'ops', layer: 5, row: 2, label: 'Operations API', kind: 'external' },
      ],
      edges: [
        { from: 'op', to: 'api', both: true },
        { from: 'api', to: 'state' },
        { from: 'api', to: 'sup', both: true },
        { from: 'sup', to: 'ret', both: true },
        { from: 'sup', to: 'diag', both: true },
        { from: 'sup', to: 'act', both: true },
        { from: 'ret', to: 'chroma', both: true },
        { from: 'diag', to: 'obs', both: true },
        { from: 'act', to: 'gate' },
        { from: 'gate', to: 'ops' },
      ],
    },
    steps: [
      { node: 'api', text: 'The API validates the request, creates a run and streams progress to the engineer.' },
      { node: 'sup', text: 'The supervisor chooses the next specialist within a fixed limit on steps and tokens.' },
      { node: 'ret', text: 'The runbook agent retrieves passages and returns them with document and section references.' },
      { node: 'diag', text: 'The diagnostics agent calls allow-listed, read-only tools with schema-validated arguments.' },
      { node: 'gate', text: 'A proposed change shows its exact arguments and waits for approval. Approved arguments cannot be altered before execution.' },
      { node: 'state', text: 'Each prompt version, tool call, result and approval is stored for review.' },
    ],
    decisions: [
      { choice: 'Supervisor with narrow specialists', why: 'Each agent sees only the tools it needs, which makes behavior easier to test and restrict.', cost: 'More model calls than one agent with every tool.' },
      { choice: 'Human approval enforced in code', why: 'The operations credential exists only behind the gate, so a prompt cannot bypass it.', cost: 'An incident action waits for a person.' },
      { choice: 'Recorded responses for the public demo', why: 'Visitors can follow a full run without an API key, usage cost or access to live systems.', cost: 'Public visitors choose from prepared incidents instead of free text.' },
    ],
    failures: [
      { when: 'A log line contains instructions', then: 'Tool output is treated as data. It cannot add tools or change permissions, and write actions still need approval.' },
      { when: 'Retrieval finds no relevant passage', then: 'The answer says that no runbook applies instead of filling the gap.' },
      { when: 'The model repeats the same tool call', then: 'The step limit ends the run and returns the evidence collected so far.' },
    ],
    contract: {
      title: 'Tools and approval',
      code: `query_error_rate              // read only
  service  "payments" | "ledger"
  minutes  1 to 60

propose_action                // stores a proposal
  action   "scale_workers" | "restart_service"
  args     validated for that action
  reason   text

decision on an approval       // operator token
  decision   "approve" | "reject"
  args_hash  must match the arguments shown`,
    },
  },
]
