export const deals = [
  { company: 'Horizon Consulting', opportunity: 'Corporate Travel Package', date: 'July 1, 2024', destination: 'London', travel: 'Nov 10 - Nov 15', task: 'Review travel request', value: '$48,000', travellers: 20 },
  { company: 'Atlas Manufacturing', opportunity: 'Annual Flight Contract', date: 'July 25, 2024', destination: 'Paris', travel: 'Nov 14 - Nov 20', task: 'Proposal follow-up', value: '$58,000', travellers: 35 },
  { company: 'Northstar Technologies', opportunity: 'Group Travel Request', date: 'August 1, 2024', destination: 'Tokyo', travel: 'Nov 18 - Nov 25', task: 'Client meeting', value: '$18,000', travellers: 12 },
]

export type Deal = (typeof deals)[number]

export const metrics = [
  { title: 'Open Deals', value: '12', note: '+2 this month', icon: '7f05c', tone: 'blue' },
  { title: 'Pending Proposals', value: '5', note: 'Awaiting client response', icon: '1aeac', tone: 'yellow' },
  { title: 'Pipeline Value', value: '$245,000', note: '+18% vs. last month', icon: '95a2c', tone: 'purple' },
  { title: 'Won Deals', value: '4', note: '+1 this month', icon: '3e55e', tone: 'green' },
]

export const navigation = [
  ['Main menu', '93095', 'dashboard'], ['Sale pipeline', 'a87ee', 'deals'],
  ['Corporate Accounts', '5e0cf', 'attention'], ['Proposals', '23faa', 'attention'],
  ['Task & Activities', '2e4ba', 'tasks'], ['Report', '1b32b', 'pipeline'], ['Settings', '023a7', 'profile'],
]

export const pipeline = [
  ['Won', 45, '5a61a'], ['In Progress', 30, 'ab87d'], ['Pending', 15, 'f295b'], ['Lost', 10, '34c34'],
] as const
