import type { Deal } from './data'

export const demoTravelDetails: Partial<Record<string, Pick<Deal, 'tripDetails' | 'additionalRequests' | 'checklist'>>> = {
  'pipeline-1': {
    tripDetails: ["Crew hotel block near the Las Vegas production venue","Staggered rooms for setup and shoot dates"],
    additionalRequests: ["Late check-in for crew arriving after wrap","Separate rooming lists by production team"],
    checklist: [
      { title: "Confirm production dates", status: 'Completed' },
      { title: "Review room block and release terms", status: 'In Progress' },
      { title: "Send hotel shortlist", status: 'To Do' },
      { title: "Confirm crew arrivals", status: 'To Do' },
    ],
  },
  'pipeline-2': {
    tripDetails: ["Chicago conference venue and nearby hotel options","Group transfers between hotel and conference venue"],
    additionalRequests: ["Accessible meeting rooms and transport","Collect dietary requirements for catering"],
    checklist: [
      { title: "Confirm conference city", status: 'Completed' },
      { title: "Gather attendee accessibility requirements", status: 'In Progress' },
      { title: "Request venue quotes", status: 'To Do' },
      { title: "Review conference budget", status: 'To Do' },
    ],
  },
  'pipeline-3': {
    tripDetails: ["Flights into Vancouver for the site visit","Return flight options coordinated with the site schedule"],
    additionalRequests: ["Allow flexibility if the site schedule changes","Share fare rules with the travel coordinator"],
    checklist: [
      { title: "Confirm the Vancouver destination", status: 'Completed' },
      { title: "Qualify flight budget", status: 'In Progress' },
      { title: "Compare flexible fares", status: 'To Do' },
      { title: "Prepare itinerary options", status: 'To Do' },
    ],
  },
  'pipeline-4': {
    tripDetails: ["Barcelona accommodation for the partner offsite","Group transfers for arrivals and departures"],
    additionalRequests: ["Private room for partner discussions","Coordinate rooming assignments with the organizer"],
    checklist: [
      { title: "Confirm the offsite location", status: 'Completed' },
      { title: "Gather traveler profiles", status: 'In Progress' },
      { title: "Request meeting room quotes", status: 'To Do' },
      { title: "Review package options", status: 'To Do' },
    ],
  },
  'northstar': {
    tripDetails: ["Group accommodation in Tokyo","Coordinated airport transfers for the delegation"],
    additionalRequests: ["Allow for staggered arrivals","Share an English-language itinerary with the coordinator"],
    checklist: [
      { title: "Confirm Tokyo as the destination", status: 'Completed' },
      { title: "Hold client meeting", status: 'In Progress' },
      { title: "Collect arrival schedules", status: 'To Do' },
      { title: "Prepare group travel options", status: 'To Do' },
    ],
  },
  'pipeline-6': {
    tripDetails: ["Flights to Milan for the buying team","Return options aligned with market appointments"],
    additionalRequests: ["Prioritize fares that permit changes","Keep arrival windows close for shared transfers"],
    checklist: [
      { title: "Confirm market dates", status: 'Completed' },
      { title: "Check fare options", status: 'In Progress' },
      { title: "Shortlist flight schedules", status: 'To Do' },
      { title: "Review fare restrictions", status: 'To Do' },
    ],
  },
  'horizon': {
    tripDetails: ["London corporate travel package","Accommodation near the consulting team’s meetings"],
    additionalRequests: ["Provide clear change and cancellation terms","Coordinate arrival times for shared transfers"],
    checklist: [
      { title: "Confirm London meetings", status: 'Completed' },
      { title: "Review travel request", status: 'In Progress' },
      { title: "Compare hotel options", status: 'To Do' },
      { title: "Share package with the client", status: 'To Do' },
    ],
  },
  'pipeline-8': {
    tripDetails: ["Orlando kickoff venue and group lodging","Ground transport for attendees arriving in waves"],
    additionalRequests: ["Confirm audiovisual support for presentations","Include accessible seating and dietary options"],
    checklist: [
      { title: "Confirm kickoff location", status: 'Completed' },
      { title: "Send revised proposal", status: 'In Progress' },
      { title: "Verify audiovisual requirements", status: 'To Do' },
      { title: "Confirm proposal review date", status: 'To Do' },
    ],
  },
  'atlas': {
    tripDetails: ["Group flights to Paris","Return options aligned with the manufacturing team’s schedule"],
    additionalRequests: ["Provide a breakdown of fare and change fees","Keep a flexible return option available"],
    checklist: [
      { title: "Send the flight proposal", status: 'Completed' },
      { title: "Follow up on the proposal", status: 'In Progress' },
      { title: "Confirm preferred fare terms", status: 'To Do' },
      { title: "Prepare final flight summary", status: 'To Do' },
    ],
  },
  'pipeline-10': {
    tripDetails: ["Recurring corporate travel arrangements in Toronto","Annual program coverage and booking support"],
    additionalRequests: ["Outline the preferred supplier options","Provide pricing for finance review"],
    checklist: [
      { title: "Confirm Toronto program scope", status: 'Completed' },
      { title: "Review final pricing", status: 'In Progress' },
      { title: "Resolve contract questions", status: 'To Do' },
      { title: "Send final program terms", status: 'To Do' },
    ],
  },
  'pipeline-11': {
    tripDetails: ["Calgary travel package for the project site team","Accommodation and transport to the site"],
    additionalRequests: ["Coordinate arrivals around the site induction","Provide booking references to the site coordinator"],
    checklist: [
      { title: "Confirm project travel package", status: 'Completed' },
      { title: "Confirm hotel and transport", status: 'Completed' },
      { title: "Send booking confirmations", status: 'In Progress' },
      { title: "Share arrival instructions", status: 'To Do' },
    ],
  },
  'pipeline-12': {
    tripDetails: ["Monthly crew rotation flights into Singapore","Coordinated outbound flights for departing crews"],
    additionalRequests: ["Support roster changes between rotations","Share ticketing deadlines with the crew planner"],
    checklist: [
      { title: "Agree on the rotation schedule", status: 'Completed' },
      { title: "Confirm flight coverage", status: 'Completed' },
      { title: "Hold kickoff call", status: 'In Progress' },
      { title: "Circulate booking instructions", status: 'To Do' },
    ],
  },
  'pipeline-13': {
    tripDetails: ["Frankfurt trade show travel and accommodation","Travel coordinated around exhibition setup and teardown"],
    additionalRequests: ["Keep setup-day arrivals together where possible","Send the travel summary to the event lead"],
    checklist: [
      { title: "Confirm trade show travel", status: 'Completed' },
      { title: "Approve final itinerary", status: 'Completed' },
      { title: "Issue tickets", status: 'In Progress' },
      { title: "Share travel documents", status: 'To Do' },
    ],
  },
  'pipeline-14': {
    tripDetails: ["Cancún incentive trip accommodation and transfers","Group travel aligned with the incentive program"],
    additionalRequests: ["Collect activity preferences from the group","Confirm accessibility and dietary requirements"],
    checklist: [
      { title: "Confirm incentive trip package", status: 'Completed' },
      { title: "Approve destination arrangements", status: 'Completed' },
      { title: "Collect traveler details", status: 'In Progress' },
      { title: "Send participant itinerary", status: 'To Do' },
    ],
  },
}
