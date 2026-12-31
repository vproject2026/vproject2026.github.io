import type { Lab } from './types'

export const labs: Lab[] = [
  {
    repo: 'redis-distributed-rate-limiter',
    name: 'Redis rate limiting algorithms',
    area: 'Backend',
    oneLine: 'Compares fixed window and token bucket limits under concurrent load, with both implemented as atomic Lua scripts.',
    problem:
      'A read followed by a write lets two application instances spend the same remaining allowance. This lab isolates that race and shows how each algorithm behaves at a window boundary.',
    stack: ['Java', 'Spring Boot', 'Redis', 'Lua', 'Docker'],
    skills: ['Multithreading', 'Design Patterns', 'REST APIs', 'Git', 'CI/CD'],
    concepts: ['Atomic scripts', 'Burst handling', 'Strategy pattern', 'Concurrency tests on real Redis'],
    diagram: {
      title: 'Rate limiter lab',
      nodes: [
        { id: 'c', layer: 0, row: 0, label: 'curl or test', kind: 'client' },
        { id: 'f', layer: 1, row: 0, label: 'Limiter filter', kind: 'service' },
        { id: 's', layer: 2, row: 0, label: 'Algorithm', sub: 'Strategy', kind: 'control' },
        { id: 'r', layer: 3, row: 0, label: 'Redis', sub: 'Lua script', kind: 'store' },
      ],
      edges: [{ from: 'c', to: 'f' }, { from: 'f', to: 's' }, { from: 's', to: 'r', both: true }],
    },
    tree: `redis-distributed-rate-limiter/
├── .github/workflows/
│   └── ci.yml
├── src/
│   ├── main/
│   │   ├── java/com/vproject/limiter/
│   │   │   ├── FixedWindowLimiter.java
│   │   │   ├── LimiterApplication.java
│   │   │   ├── LuaRateLimiter.java
│   │   │   ├── RateLimitFilter.java
│   │   │   ├── RateLimiter.java
│   │   │   └── TokenBucketLimiter.java
│   │   └── resources/
│   │       ├── lua/
│   │       │   ├── fixed_window.lua
│   │       │   └── token_bucket.lua
│   │       └── application.yml
│   └── test/java/com/vproject/limiter/
│       └── ConcurrentLimitTest.java
├── Dockerfile
├── compose.yaml
└── pom.xml`,
    setup: `# Docker is the only requirement
git clone https://github.com/<username>/redis-distributed-rate-limiter
cd redis-distributed-rate-limiter
docker compose up --build -d --wait`,
    run: `# capacity 5, refill 1 token every 10 seconds
for i in $(seq 1 7); do
  curl -s -o /dev/null -w "%{http_code}\\n" \\
    -H "X-Client-Id: demo" localhost:8080/api/ping
done`,
    expected: `200
200
200
200
200
429
429`,
    cost: 'Runs locally in Docker. No cloud account.',
  },
  {
    repo: 'kafka-dlq-retry-demo',
    name: 'Kafka retry topics and dead letters',
    area: 'Backend',
    oneLine: 'Shows a failing message moving through delayed retry topics to a dead-letter topic while later messages keep flowing.',
    problem:
      'Retrying inside a consumer blocks its partition. This lab moves failures to separate retry topics, then provides an endpoint to replay a dead letter after the cause is fixed.',
    stack: ['Java', 'Spring Boot', 'Apache Kafka', 'Docker'],
    skills: ['Idempotency', 'Microservices', 'REST APIs', 'Git', 'CI/CD'],
    concepts: ['Non-blocking retries', 'Poison messages', 'Idempotent consumers', 'Dead-letter replay'],
    diagram: {
      title: 'Kafka retry lab',
      nodes: [
        { id: 'p', layer: 0, row: 0, label: 'Order API', kind: 'service' },
        { id: 'o', layer: 1, row: 0, label: 'orders', sub: 'Main topic', kind: 'queue' },
        { id: 'c', layer: 2, row: 0, label: 'Order consumer', kind: 'service' },
        { id: 'r', layer: 3, row: 0, label: 'orders-retry-n', sub: 'Delayed', kind: 'queue' },
        { id: 'd', layer: 4, row: 0, label: 'orders-dlt', sub: 'Dead letters', kind: 'queue' },
      ],
      edges: [
        { from: 'p', to: 'o', async: true },
        { from: 'o', to: 'c', async: true },
        { from: 'c', to: 'r', async: true, both: true },
        { from: 'r', to: 'd', async: true },
      ],
    },
    tree: `kafka-dlq-retry-demo/
├── .github/workflows/
│   └── ci.yml
├── src/
│   ├── main/
│   │   ├── java/com/vproject/orders/
│   │   │   ├── Order.java
│   │   │   ├── OrderConsumer.java
│   │   │   ├── OrderController.java
│   │   │   ├── OrderStore.java
│   │   │   └── OrdersApplication.java
│   │   └── resources/
│   │       └── application.yml
│   └── test/java/com/vproject/orders/
│       └── RetryFlowTest.java
├── Dockerfile
├── compose.yaml
└── pom.xml`,
    setup: `# Java 21 and Docker
git clone https://github.com/<username>/kafka-dlq-retry-demo
cd kafka-dlq-retry-demo
docker compose up -d --wait
./mvnw spring-boot:run`,
    run: `# in a second terminal
curl -X POST localhost:8080/orders \\
  -H "Content-Type: application/json" \\
  -d '{"id":"o-1","fail":true}'

curl localhost:8080/dead-letters
curl -X POST localhost:8080/dead-letters/o-1/replay`,
    expected: `# application log
topic=orders          order=o-1 attempt=1 failed
topic=orders-retry-0  order=o-1 attempt=2 failed
topic=orders-retry-1  order=o-1 attempt=3 failed
topic=orders-dlt      order=o-1 stored for replay`,
    cost: 'Runs locally in Docker. No cloud account.',
  },
  {
    repo: 'spring-boot-aws-ecs-terraform',
    name: 'Spring Boot on ECS with Terraform',
    area: 'Cloud',
    oneLine: 'Deploys one Spring Boot container to ECS Fargate with least-privilege roles, no NAT gateway and a default of zero running tasks.',
    problem:
      'Many ECS examples create a load balancer and NAT gateway that bill while idle. This lab keeps the same IAM and deployment practices but leaves nothing running until a demo starts.',
    stack: ['Terraform', 'EC2/ECS', 'IAM', 'Java', 'Spring Boot', 'Docker'],
    skills: ['S3', 'CI/CD', 'Git'],
    concepts: ['Infrastructure as code', 'Task and execution roles', 'GitHub OIDC deploys', 'Optional load balancer flag'],
    diagram: {
      title: 'ECS Terraform lab',
      nodes: [
        { id: 'g', layer: 0, row: 0, label: 'GitHub Actions', sub: 'OIDC role', kind: 'control' },
        { id: 'e', layer: 1, row: 0, label: 'Amazon ECR', sub: 'Image', kind: 'store' },
        { id: 't', layer: 2, row: 0, label: 'ECS Fargate', sub: '0 or 1 task', kind: 'service' },
        { id: 'l', layer: 3, row: 0, label: 'CloudWatch', sub: 'Short retention', kind: 'store' },
      ],
      edges: [{ from: 'g', to: 'e' }, { from: 'e', to: 't' }, { from: 't', to: 'l' }],
      groups: [{ label: 'Public subnet', nodes: ['t'] }],
    },
    tree: `spring-boot-aws-ecs-terraform/
├── .github/workflows/
│   ├── ci.yml
│   └── deploy.yml
├── app/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/vproject/ecs/
│   │   │   │   └── DemoApplication.java
│   │   │   └── resources/
│   │   │       └── application.yml
│   │   └── test/java/com/vproject/ecs/
│   │       └── DemoApplicationTest.java
│   ├── Dockerfile
│   └── pom.xml
├── infra/
│   ├── tests/
│   │   └── cost_and_access.tftest.hcl
│   ├── budget.tf
│   ├── ecs.tf
│   ├── iam.tf
│   ├── main.tf
│   ├── network.tf
│   ├── outputs.tf
│   └── variables.tf
└── scripts/
    ├── push-image.sh
    └── task-url.sh`,
    setup: `# AWS credentials, Terraform 1.7+, Docker and Java 21
git clone https://github.com/<username>/spring-boot-aws-ecs-terraform
cd spring-boot-aws-ecs-terraform
terraform -chdir=infra init
export TF_VAR_allowed_cidr="$(curl -s https://checkip.amazonaws.com)/32"
terraform -chdir=infra apply -target=aws_ecr_repository.app
./scripts/push-image.sh v1`,
    run: `terraform -chdir=infra apply -var image_tag=v1 -var desired_count=1
curl "$(./scripts/task-url.sh)/actuator/health"

# always finish with
terraform -chdir=infra destroy`,
    expected: `{"status":"UP"}`,
    cost: 'Billed only while the task runs, plus image storage and logs. The security group should allow only your IP address.',
  },
  {
    repo: 'gcp-pubsub-cloudrun-worker',
    name: 'Pub/Sub worker on Cloud Run',
    area: 'Cloud',
    oneLine: 'Processes Pub/Sub messages in a private Cloud Run service that scales to zero and tolerates duplicate delivery.',
    problem:
      'Pub/Sub delivers at least once, so a worker must handle repeats. This lab uses a conditional Cloud Storage write as the duplicate guard, which avoids an always-on database.',
    stack: ['Java', 'Spring Boot', 'Pub/Sub', 'Cloud Run', 'Terraform'],
    skills: ['IAM', 'Idempotency', 'Docker', 'Git', 'CI/CD'],
    concepts: ['Authenticated push', 'Scale to zero', 'Conditional writes', 'Dead-letter topic'],
    diagram: {
      title: 'Pub/Sub worker lab',
      nodes: [
        { id: 'p', layer: 0, row: 0.5, label: 'Publisher', sub: 'gcloud', kind: 'client' },
        { id: 't', layer: 1, row: 0.5, label: 'Pub/Sub', sub: 'jobs topic', kind: 'queue' },
        { id: 'w', layer: 2, row: 0, label: 'Cloud Run', sub: 'min instances 0', kind: 'service' },
        { id: 'd', layer: 2, row: 1, label: 'jobs-dead', sub: 'Dead letters', kind: 'queue' },
        { id: 's', layer: 3, row: 0, label: 'Cloud Storage', sub: 'Result, guard', kind: 'store' },
      ],
      edges: [
        { from: 'p', to: 't', async: true },
        { from: 't', to: 'w', async: true },
        { from: 't', to: 'd', async: true },
        { from: 'w', to: 's' },
      ],
    },
    tree: `gcp-pubsub-cloudrun-worker/
├── .github/workflows/
│   └── ci.yml
├── infra/
│   ├── tests/
│   │   └── cost_and_access.tftest.hcl
│   ├── iam.tf
│   ├── main.tf
│   ├── pubsub.tf
│   └── run.tf
├── scripts/
│   └── build-image.sh
├── src/
│   ├── main/
│   │   ├── java/com/vproject/worker/
│   │   │   ├── Job.java
│   │   │   ├── JobHandler.java
│   │   │   ├── PushController.java
│   │   │   ├── ResultStore.java
│   │   │   └── WorkerApplication.java
│   │   └── resources/
│   │       └── application.yml
│   └── test/java/com/vproject/worker/
│       └── PushControllerTest.java
├── Dockerfile
├── compose.yaml
└── pom.xml`,
    setup: `# gcloud, Terraform and a throwaway project with billing
git clone https://github.com/<username>/gcp-pubsub-cloudrun-worker
cd gcp-pubsub-cloudrun-worker
gcloud auth application-default login
./scripts/build-image.sh "$PROJECT_ID"
terraform -chdir=infra init
terraform -chdir=infra apply -var="project_id=$PROJECT_ID"`,
    run: `# publish the same job twice
gcloud pubsub topics publish jobs --message='{"jobId":"j-1"}'
gcloud pubsub topics publish jobs --message='{"jobId":"j-1"}'`,
    expected: `# Cloud Run log
job=j-1 result=created
job=j-1 result=duplicate_ignored`,
    cost: 'Scales to zero between messages. Delete the project after the demo to remove everything.',
  },
  {
    repo: 'ai-log-triage-agent',
    name: 'Log triage agent',
    area: 'Agentic AI',
    oneLine: 'Reads an error log, calls three read-only tools and returns a structured triage report with evidence for each claim.',
    problem:
      'A plain summary of a log can state causes the log does not support. This lab requires every finding to reference a line number and rejects output that fails validation.',
    stack: ['Python (FastAPI)', 'LangChain', 'Docker'],
    skills: ['Tool calling', 'REST APIs', 'Git', 'CI/CD'],
    concepts: ['Tool calling', 'Structured output', 'Evidence validation', 'Record and replay testing'],
    diagram: {
      title: 'Log triage lab',
      nodes: [
        { id: 'l', layer: 0, row: 1, label: 'Log file', kind: 'store' },
        { id: 'a', layer: 1, row: 1, label: 'Triage agent', sub: 'Step limit', kind: 'agent' },
        { id: 's', layer: 2, row: 0, label: 'search_log', kind: 'service' },
        { id: 'c', layer: 2, row: 1, label: 'count_by_error', kind: 'service' },
        { id: 't', layer: 2, row: 2, label: 'read_lines', kind: 'service' },
        { id: 'v', layer: 3, row: 1, label: 'Validator', sub: 'Schema, lines', kind: 'control' },
      ],
      edges: [
        { from: 'l', to: 'a' },
        { from: 'a', to: 's' },
        { from: 'a', to: 'c' },
        { from: 'a', to: 't' },
        { from: 's', to: 'v' },
        { from: 'c', to: 'v' },
        { from: 't', to: 'v' },
      ],
    },
    tree: `ai-log-triage-agent/
├── .github/workflows/
│   └── ci.yml
├── recordings/
│   └── payment-timeout.json
├── samples/
│   └── payment-timeout.log
├── tests/
│   └── test_evidence.py
├── triage/
│   ├── agent.py
│   ├── api.py
│   ├── cli.py
│   ├── replay.py
│   ├── schema.py
│   └── tools.py
├── Dockerfile
└── pyproject.toml`,
    setup: `# Python 3.12, no API key in replay mode
git clone https://github.com/<username>/ai-log-triage-agent
cd ai-log-triage-agent
python -m venv .venv && source .venv/bin/activate
pip install -e .`,
    run: `python -m triage.cli samples/payment-timeout.log --mode replay`,
    expected: `{
  "summary": "Provider calls exceeded the client timeout",
  "severity": "high",
  "evidence": [
    { "line": 14, "text": "SocketTimeoutException: Read timed out" }
  ],
  "next_step": "Check pending payments before retrying"
}`,
    cost: 'Replay mode makes no model calls. Live mode needs your own LLM API key.',
  },
  {
    repo: 'rag-runbook-search',
    name: 'Runbook search with citations',
    area: 'Agentic AI',
    oneLine: 'Searches Markdown runbooks with local embeddings and returns cited passages, or no answer when nothing is relevant.',
    problem:
      'Retrieval quality is often judged by reading a few answers. This lab adds a small labelled question set, so changes to chunking or thresholds can be compared.',
    stack: ['Python (FastAPI)', 'LangChain', 'ChromaDB', 'Docker'],
    skills: ['RAG pipelines', 'REST APIs', 'Git', 'CI/CD'],
    concepts: ['Heading-aware chunking', 'Relevance threshold', 'Source citations', 'Retrieval evaluation'],
    diagram: {
      title: 'Runbook search lab',
      nodes: [
        { id: 'm', layer: 0, row: 0, label: 'Runbooks', sub: 'Markdown', kind: 'store' },
        { id: 'i', layer: 1, row: 0, label: 'Ingest job', sub: 'Chunk, embed', kind: 'service' },
        { id: 'c', layer: 2, row: 0.5, label: 'ChromaDB', sub: 'Local files', kind: 'store' },
        { id: 'u', layer: 0, row: 1, label: 'Question', kind: 'client' },
        { id: 'a', layer: 1, row: 1, label: 'Search API', sub: 'FastAPI', kind: 'service' },
      ],
      edges: [
        { from: 'm', to: 'i' },
        { from: 'i', to: 'c' },
        { from: 'u', to: 'a' },
        { from: 'a', to: 'c', both: true },
      ],
    },
    tree: `rag-runbook-search/
├── .github/workflows/
│   └── ci.yml
├── app/
│   ├── answer.py
│   ├── ingest.py
│   ├── main.py
│   ├── retriever.py
│   └── store.py
├── eval/
│   ├── questions.jsonl
│   └── run.py
├── runbooks/
│   ├── database-connections.md
│   ├── kafka-consumer-lag.md
│   ├── payment-provider-timeouts.md
│   └── redis-memory.md
├── tests/
│   ├── conftest.py
│   └── test_threshold.py
├── Dockerfile
└── pyproject.toml`,
    setup: `# Python 3.12, embeddings run on the CPU
git clone https://github.com/<username>/rag-runbook-search
cd rag-runbook-search
python -m venv .venv && source .venv/bin/activate
pip install -e . && python -m app.ingest runbooks/`,
    run: `uvicorn app.main:app --port 8000 &
curl -G localhost:8000/search \\
  --data-urlencode "q=consumer lag is growing"`,
    expected: `{
  "answered": true,
  "passages": [
    { "source": "kafka-consumer-lag.md#check-rebalances", "text": "...", "score": 0.541 },
    ...
  ]
}`,
    cost: 'Local embeddings and storage. An LLM is optional, only for rewriting passages into prose.',
  },
]

/** Builds the README text offered by the copy button. */
export const readme = (l: Lab) => `# ${l.repo}

${l.problem}

**Stack:** ${l.stack.join(', ')}
**Concepts:** ${l.concepts.join(', ')}

## Structure

\`\`\`text
${l.tree}
\`\`\`

## Setup

\`\`\`bash
${l.setup}
\`\`\`

## Run

\`\`\`bash
${l.run}
\`\`\`

## Expected output

\`\`\`text
${l.expected}
\`\`\`

## Cost

${l.cost}
`
