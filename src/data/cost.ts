export type CostNote = { label: string; text: string; source?: { name: string; url: string } }

export const costNotes: { id: string; tab: string; intro: string; notes: CostNote[]; teardown: string }[] = [
  {
    id: 'aws',
    tab: 'AWS',
    intro: 'Create the stack for a session, run the demo, then destroy it. ECS services do not scale to zero from web traffic, so the task count is set explicitly.',
    notes: [
      { label: 'Compute', text: 'Keep the ECS desired count at 0 between demos. For an endpoint that must stay reachable, use Lambda: it has no compute charge while idle, and SnapStart adds no charge on Java managed runtimes.', source: { name: 'AWS Lambda pricing', url: 'https://aws.amazon.com/lambda/pricing/' } },
      { label: 'Avoid', text: 'App Runner is closed to new customers. Its suggested replacement, ECS Express Mode, includes an Application Load Balancer, so it is not free when idle.', source: { name: 'App Runner availability change', url: 'https://docs.aws.amazon.com/apprunner/latest/dg/apprunner-availability-change.html' } },
      { label: 'Database', text: 'Use a PostgreSQL container for short demos, or Aurora Serverless with a minimum of 0 ACUs so capacity charges stop when it pauses. Storage is still billed.', source: { name: 'Aurora auto-pause guide', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-serverless-v2-auto-pause.html' } },
      { label: 'Stopped RDS', text: 'A standard RDS instance can be stopped for at most 7 days at a time, and storage is still charged. Snapshot and delete it instead.', source: { name: 'RDS stop documentation', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_StopInstance.html' } },
      { label: 'Network', text: 'Skip the NAT gateway. It bills hourly even without traffic, for example $0.045 per hour in US East (Ohio). Run demo tasks in a public subnet with a restricted security group, and use the free S3 gateway endpoint.', source: { name: 'Amazon VPC pricing', url: 'https://aws.amazon.com/vpc/pricing/' } },
      { label: 'Budget', text: 'Set a monthly budget with alerts at 50, 80 and 100 percent. Billing data is delayed, so an alert is a warning and not a spending cap.', source: { name: 'AWS Budgets guide', url: 'https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html' } },
    ],
    teardown: `terraform destroy

# then check for leftovers
aws ec2 describe-nat-gateways \\
  --filter Name=state,Values=available
aws elbv2 describe-load-balancers
aws ec2 describe-addresses
aws rds describe-db-snapshots --snapshot-type manual`,
  },
  {
    id: 'gcp',
    tab: 'GCP',
    intro: 'Cloud Run suits public demos because it can scale to zero. Use one project per demo, so deleting the project removes everything in it.',
    notes: [
      { label: 'Compute', text: 'Use request-based billing, minimum instances 0 and a low maximum. The monthly free tier includes 180,000 vCPU-seconds, based on us-central1 pricing.', source: { name: 'Cloud Run pricing', url: 'https://cloud.google.com/run/pricing' } },
      { label: 'Database', text: 'Cloud SQL does not scale to zero. Stopping an instance ends instance charges, but storage and IP addresses are still billed. Use a conditional Cloud Storage write or a container database for small demos.', source: { name: 'Cloud SQL stop documentation', url: 'https://cloud.google.com/sql/docs/postgres/start-stop-restart-instance' } },
      { label: 'Kubernetes', text: 'Practice locally with kind. GKE has a $0.10 hourly cluster fee. The free credit covers the fee for one zonal or Autopilot cluster, but not the workloads.', source: { name: 'GKE pricing', url: 'https://cloud.google.com/kubernetes-engine/pricing' } },
      { label: 'Messaging', text: 'Send repeated failures to a dead-letter topic. Pub/Sub accepts 5 to 100 delivery attempts, which prevents an endless retry loop.', source: { name: 'Pub/Sub dead-letter topics', url: 'https://cloud.google.com/pubsub/docs/dead-letter-topics' } },
      { label: 'Budget', text: 'An alerts-only budget does not stop spending. Add a spend cap budget where the service supports it.', source: { name: 'Cloud Billing budgets', url: 'https://cloud.google.com/billing/docs/how-to/budgets' } },
    ],
    teardown: `terraform -chdir=infra destroy

# remove the whole demo project
gcloud projects delete "$PROJECT_ID"`,
  },
  {
    id: 'vpc',
    tab: 'Assumed VPC',
    intro: 'When a company network and platform already exist, reuse shared services and pay only for the extra workload.',
    notes: [
      { label: 'Compute', text: 'Deploy to an existing Kubernetes cluster in a separate namespace with CPU, memory and pod quotas. Scale workers to zero outside demos.' },
      { label: 'Data', text: 'Use a schema on a shared development database or a container with temporary storage. Never copy production data into a demo.' },
      { label: 'Network', text: 'Reuse the shared ingress and outbound route. Keep the demo behind the company VPN or single sign-on.' },
      { label: 'Expiry', text: 'Tag every resource with an owner and expiry date. A scheduled job reports or removes expired environments.' },
      { label: 'No VPC available', text: 'Run the same containers with Docker Compose or kind on a laptop. The architecture stays the same and there is no cloud bill.' },
    ],
    teardown: `kubectl delete namespace "$DEMO_NAMESPACE"

# local version
docker compose down --volumes`,
  },
]

export const subscriptions: { item: string; use: string; need: 'Required' | 'Optional' | 'Not needed'; note: string }[] = [
  { item: 'Static hosting', use: 'Serves this website', need: 'Required', note: 'A free tier from Vercel, Cloudflare Pages or GitHub Pages is enough.' },
  { item: 'GitHub account', use: 'Repository links and source control', need: 'Required', note: 'A free account is enough.' },
  { item: 'Custom domain', use: 'A personal address', need: 'Optional', note: 'The host provides a free subdomain. A domain has a yearly fee.' },
  { item: 'CI/CD', use: 'Automatic builds and lab tests', need: 'Optional', note: 'Most static hosts build from Git. Jenkins is not needed for this site.' },
  { item: 'Cloud billing account', use: 'Running the AWS and GCP labs', need: 'Not needed', note: 'Only required when a cloud lab is deployed.' },
  { item: 'LLM API key', use: 'Live agent runs', need: 'Not needed', note: 'Public demos use recorded responses. Never put a key in frontend code.' },
  { item: 'Form or email service', use: 'A contact form', need: 'Not needed', note: 'The contact section uses a direct email link.' },
  { item: 'Hosted monitoring', use: 'Metrics and traces for the labs', need: 'Not needed', note: 'Prometheus can run locally in Docker.' },
]
