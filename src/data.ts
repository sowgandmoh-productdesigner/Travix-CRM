export type Deal = {
  id: string
  company: string
  opportunity: string
  stage: string
  date?: string
  destination?: string
  travel?: string
  task?: string
  value?: string
  travellers?: number
  owner?: string
  timing?: string
  travelType?: string
  priority?: string
}

export const deals: Deal[] = [
  { id: 'horizon', stage: 'Proposal', company: 'Horizon Consulting', opportunity: 'Corporate Travel Package', date: 'July 1, 2024', destination: 'London', travel: 'Nov 10 - Nov 15', task: 'Review travel request', value: '$48,000', travellers: 20 },
  { id: 'atlas', stage: 'Negotiation', company: 'Atlas Manufacturing', opportunity: 'Annual Flight Contract', date: 'July 25, 2024', destination: 'Paris', travel: 'Nov 14 - Nov 20', task: 'Proposal follow-up', value: '$58,000', travellers: 35 },
  { id: 'northstar', stage: 'Qualified', company: 'Northstar Technologies', opportunity: 'Group Travel Request', date: 'August 1, 2024', destination: 'Tokyo', travel: 'Nov 18 - Nov 25', task: 'Client meeting', value: '$18,000', travellers: 12 },
]

export const metrics = [
  { title: 'Open Deals', value: '12', note: '+2 this month', icon: '7f05c', tone: 'blue' },
  { title: 'Pending Proposals', value: '5', note: 'Awaiting client response', icon: '1aeac', tone: 'yellow' },
  { title: 'Pipeline Value', value: '$245,000', note: '+18% vs. last month', icon: '95a2c', tone: 'purple' },
  { title: 'Won Deals', value: '4', note: '+1 this month', icon: '3e55e', tone: 'green' },
]

export const navigation = [
  ['Main menu', '93095', 'dashboard'], ['Sale pipeline', 'a87ee', 'sales-pipeline'],
  ['Corporate Accounts', '5e0cf', null], ['Proposals', '23faa', null],
  ['Task & Activities', '2e4ba', 'tasks'], ['Report', '1b32b', 'pipeline'], ['Settings', '023a7', null],
] as const

export const pipeline = [
  ['Won', 45, '5a61a'], ['In Progress', 30, 'ab87d'], ['Pending', 15, 'f295b'], ['Lost', 10, '34c34'],
] as const
