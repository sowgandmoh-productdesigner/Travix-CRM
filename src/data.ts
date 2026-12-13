export type DealActivity = { title: string; detail?: string }
export type DealTask = { title: string; status: 'Completed' | 'In Progress' | 'To Do' }

export type Deal = {
  id: string
  company: string
  opportunity: string
  stage: string
  stageTrail?: readonly string[]
  date?: string
  destination?: string
  travel?: string
  departureDate?: string
  returnDate?: string
  task?: string
  nextStepDue?: string | null
  value?: string
  sentValue?: { totalMinor: number; currency: string }
  travellers?: number
  owner?: string
  timing?: string
  travelType?: string
  priority?: Priority
  primaryContact?: { name: string; role?: string }
  activity?: DealActivity[]
  expectedCloseDate?: string
  description?: string
  tripDetails?: readonly string[]
  additionalRequests?: readonly string[]
  checklist?: readonly DealTask[]
  stageNotes?: Readonly<Record<string, string>>
}

type Priority = 'High' | 'Medium' | 'Low'

export type DashboardDeal = Deal & {
  requestType?: 'Travel Request' | 'Proposal'
  reviewStatus?: 'Pending' | 'Scheduled'
  followUpStatus?: 'Confirmed' | 'In Progress' | 'Pending'
  taskPriority?: Priority
  priority?: Priority
}

export const deals: DashboardDeal[] = [
  {
    id: 'horizon', stage: 'Proposal', company: 'Horizon Consulting', opportunity: 'Corporate Travel Package',
    date: 'July 1, 2024', destination: 'London', travel: 'Nov 10 - Nov 15', task: 'Review travel request',
    value: '$48,000', travellers: 20, requestType: 'Travel Request', reviewStatus: 'Pending',
    followUpStatus: 'Confirmed', taskPriority: 'High', priority: 'High',
  },
  {
    id: 'atlas', stage: 'Negotiation', company: 'Atlas Manufacturing', opportunity: 'Annual Flight Contract',
    date: 'July 25, 2024', destination: 'Paris', travel: 'Nov 14 - Nov 20', task: 'Proposal follow-up',
    value: '$58,000', travellers: 35, requestType: 'Proposal', reviewStatus: 'Pending',
    followUpStatus: 'In Progress', taskPriority: 'Medium', priority: 'Medium',
  },
  {
    id: 'northstar', stage: 'Qualified', company: 'Northstar Technologies', opportunity: 'Group Travel Request',
    date: 'August 1, 2024', destination: 'Tokyo', travel: 'Nov 18 - Nov 25', task: 'Client meeting',
    value: '$18,000', travellers: 12, requestType: 'Travel Request', reviewStatus: 'Scheduled',
    followUpStatus: 'Pending', taskPriority: 'Medium', priority: 'Low',
  },
]

export const metrics = [
  { title: 'Open Deals', note: 'Current open pipeline', icon: 'dashboard-kpi-open', tone: 'blue' },
  { title: 'Pending Proposals', note: 'Waiting client response', icon: 'dashboard-kpi-pending', tone: 'yellow' },
  { title: 'Pipeline Value', note: 'Total deal value', icon: 'dashboard-kpi-value', tone: 'purple' },
  { title: 'Won Deals', note: 'Closed as won', icon: 'dashboard-kpi-won', tone: 'green' },
]

export const navigation = [
  ['Dashboard', '93095', 'dashboard', 'dashboard-nav-active'],
  ['Sale pipeline', 'a87ee', 'sales-pipeline', 'dashboard-sales-pipeline'],
  ['Corporate Accounts', '5e0cf', null], ['Proposals', '23faa', 'proposals'],
  ['Task & Activities', '2e4ba', 'tasks'], ['Report', '1b32b', 'pipeline'], ['Settings', '023a7', null],
] as const

export const pipeline = [
  ['Won', '5a61a'], ['In Progress', 'ab87d'], ['Pending', 'f295b'], ['Lost', '34c34'],
] as const
