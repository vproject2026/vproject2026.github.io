import type { DiagramSpec } from './types'

export const heroDiagram: DiagramSpec = {
  title: 'Payment request path',
  nodes: [
    { id: 'client', layer: 0, row: 1, label: 'Client', kind: 'client' },
    { id: 'api', layer: 1, row: 1, label: 'Payment API', kind: 'service' },
    { id: 'redis', layer: 2, row: 0, label: 'Redis', sub: 'Responses', kind: 'store' },
    { id: 'pg', layer: 2, row: 1, label: 'PostgreSQL', sub: 'State, outbox', kind: 'store' },
    { id: 'psp', layer: 2, row: 2, label: 'Provider', sub: 'External', kind: 'external' },
    { id: 'kafka', layer: 3, row: 1, label: 'Kafka', sub: 'Events', kind: 'queue' },
    { id: 'ledger', layer: 4, row: 0, label: 'Ledger', kind: 'service' },
    { id: 'dlt', layer: 4, row: 2, label: 'Dead letters', kind: 'queue' },
  ],
  edges: [
    { from: 'client', to: 'api', both: true },
    { from: 'api', to: 'redis', both: true },
    { from: 'api', to: 'pg', both: true },
    { from: 'api', to: 'psp', both: true },
    { from: 'pg', to: 'kafka', async: true },
    { from: 'kafka', to: 'ledger', async: true },
    { from: 'kafka', to: 'dlt', async: true },
  ],
}

export type TraceStep = { node: string; edge?: [string, string]; text: string; state?: 'ok' | 'warn' | 'fail' }
export const scenarios: { id: string; label: string; outcome: string; steps: TraceStep[] }[] = [
  {
    id: 'ok',
    label: 'Successful payment',
    outcome: 'Charged once. The ledger is updated from the event.',
    steps: [
      { node: 'api', edge: ['client', 'api'], text: 'POST /v1/payments with key 7c1e' },
      { node: 'redis', edge: ['api', 'redis'], text: 'No stored response for this key' },
      { node: 'pg', edge: ['api', 'pg'], text: 'Insert payment as PENDING' },
      { node: 'psp', edge: ['api', 'psp'], text: 'Provider approves the charge', state: 'ok' },
      { node: 'pg', edge: ['api', 'pg'], text: 'Commit COMPLETED and outbox row' },
      { node: 'client', edge: ['client', 'api'], text: 'Return 201 to the client', state: 'ok' },
      { node: 'kafka', edge: ['pg', 'kafka'], text: 'Relay publishes PaymentCompleted' },
      { node: 'ledger', edge: ['kafka', 'ledger'], text: 'Ledger records the entry', state: 'ok' },
    ],
  },
  {
    id: 'dup',
    label: 'Duplicate request',
    outcome: 'The client receives the original response. The provider is not called again.',
    steps: [
      { node: 'api', edge: ['client', 'api'], text: 'Client retries with the same key 7c1e' },
      { node: 'redis', edge: ['api', 'redis'], text: 'Stored response found', state: 'ok' },
      { node: 'client', edge: ['client', 'api'], text: 'Return the original 201 response', state: 'ok' },
    ],
  },
  {
    id: 'timeout',
    label: 'Provider timeout',
    outcome: 'The payment stays pending until the provider confirms what happened.',
    steps: [
      { node: 'api', edge: ['client', 'api'], text: 'POST /v1/payments with key 9ab2' },
      { node: 'redis', edge: ['api', 'redis'], text: 'No stored response for this key' },
      { node: 'pg', edge: ['api', 'pg'], text: 'Insert payment as PENDING' },
      { node: 'psp', edge: ['api', 'psp'], text: 'No reply before the timeout', state: 'fail' },
      { node: 'client', edge: ['client', 'api'], text: 'Return 202, payment still PENDING', state: 'warn' },
      { node: 'psp', edge: ['api', 'psp'], text: 'Reconciliation looks up the reference', state: 'ok' },
      { node: 'pg', edge: ['api', 'pg'], text: 'Commit the confirmed result', state: 'ok' },
      { node: 'kafka', edge: ['pg', 'kafka'], text: 'Relay publishes the final state' },
      { node: 'ledger', edge: ['kafka', 'ledger'], text: 'Ledger records the entry', state: 'ok' },
    ],
  },
  {
    id: 'consumer',
    label: 'Consumer failure',
    outcome: 'The payment is unaffected. The event is kept for replay after a fix.',
    steps: [
      { node: 'pg', text: 'Payment is already COMPLETED', state: 'ok' },
      { node: 'kafka', edge: ['pg', 'kafka'], text: 'Relay publishes PaymentCompleted' },
      { node: 'ledger', edge: ['kafka', 'ledger'], text: 'Consumer fails while processing', state: 'fail' },
      { node: 'ledger', edge: ['kafka', 'ledger'], text: 'Delayed retries also fail', state: 'fail' },
      { node: 'dlt', edge: ['kafka', 'dlt'], text: 'Event moves to dead letters, alert sent', state: 'warn' },
    ],
  },
]
