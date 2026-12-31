export type SkillGroup = { name: string; note: string; skills: string[] }

export const skillGroups: SkillGroup[] = [
  {
    name: 'Backend',
    note: 'Services, persistence and concurrency on the JVM',
    skills: ['Java', 'Spring Boot', 'Hibernate/JPA', 'REST APIs', 'gRPC', 'Spring Batch', 'Multithreading', 'Design Patterns'],
  },
  {
    name: 'Distributed Systems',
    note: 'Service boundaries, messaging and consistency',
    skills: ['Microservices', 'System Design (HLD/LLD)', 'Apache Kafka', 'Redis', 'Idempotency', 'Saga', 'Transactional outbox'],
  },
  {
    name: 'Cloud: AWS & GCP',
    note: 'Container platforms, managed messaging and access control',
    skills: ['EC2/ECS', 'S3', 'SQS', 'RDS', 'IAM', 'Cloud Run', 'Pub/Sub', 'Cloud SQL', 'GKE'],
  },
  {
    name: 'Agentic AI',
    note: 'Agents with bounded tools and grounded answers',
    skills: ['Multi-agent workflows', 'Tool calling', 'RAG pipelines', 'LangChain', 'Python (FastAPI)'],
  },
  {
    name: 'Databases & DevOps',
    note: 'Storage choices, delivery and observability',
    skills: ['PostgreSQL', 'MySQL', 'MongoDB', 'ChromaDB', 'Docker', 'Kubernetes', 'Terraform', 'Jenkins', 'CI/CD', 'Git', 'Prometheus'],
  },
]

/** Skills shown in the reference designs or cost notes, without code in a repository. */
export const designOnly = ['RDS', 'GKE']
