import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  emptyRecords, followUpDate, isCalendarDate, priceMinor, proposalTotal, readRecords, recordSend, saveRecords,
} from '../src/crm-prototype-store.ts'

const draft = {
  name: 'Retreat', proposalType: 'Corporate Travel', validUntil: '2027-01-15',
  introduction: '', selected: ['hotel', 'flights'], details: {}, currency: 'CAD',
  pricingCurrency: 'CAD', paymentTerms: '50% deposit', pricingNote: '',
  prices: { hotel: '7500.50', flights: '6000', transfer: '1000' },
}

function memoryStorage() {
  let raw = null
  return { getItem: () => raw, setItem: (_, value) => { raw = value } }
}

test('rejects impossible dates and keeps the calendar day independent of UTC rollover', () => {
  assert.equal(isCalendarDate('2027-02-29'), false)
  assert.equal(isCalendarDate('2028-02-29'), true)
  assert.equal(isCalendarDate('2027-01-15'), true)
})

test('prices keep currency precision and totals exclude unselected services', () => {
  assert.equal(priceMinor('13.09', 'CAD'), 1309)
  assert.equal(priceMinor('.50', 'CAD'), 50)
  assert.equal(priceMinor('13.009', 'CAD'), undefined)
  assert.equal(priceMinor('-2', 'CAD'), undefined)
  assert.equal(proposalTotal(draft), 1350050)
  assert.equal(proposalTotal({ ...draft, currency: 'USD' }), undefined)
  assert.equal(proposalTotal({ ...draft, prices: { ...draft.prices, flights: '0' } }), undefined)
})

test('versioned storage preserves drafts and rejects stale or invalid writes', () => {
  const storage = memoryStorage()
  const first = saveRecords(storage, emptyRecords, { ...emptyRecords, drafts: { 'deal-1': draft } })
  assert.deepEqual(readRecords(storage), first)
  assert.throws(() => saveRecords(storage, emptyRecords, emptyRecords), /another tab/)
  storage.setItem('', '{ "version": 2 }')
  assert.throws(() => saveRecords(storage, first, first), /existing data has been kept/)
  assert.equal(storage.getItem(), '{ "version": 2 }')
})

test('a successful send schedules follow-up three weekdays later', () => {
  assert.equal(followUpDate(new Date(2027, 0, 15, 12)), '2027-01-20')
  assert.equal(followUpDate(new Date(2027, 0, 18, 12)), '2027-01-21')
})

test('one confirmed send saves a stable snapshot and advances the deal once', () => {
  const deal = { id: 'deal-1', company: 'Example', opportunity: 'Retreat', stage: 'Qualified' }
  const now = new Date(2027, 0, 15, 12)
  assert.equal(recordSend(emptyRecords, deal, { ...draft, selected: [] }, now), emptyRecords)
  assert.equal(recordSend(emptyRecords, { ...deal, stage: 'New Inquiry' }, draft, now), emptyRecords)
  assert.equal(recordSend(emptyRecords, { ...deal, stage: 'Won' }, draft, now), emptyRecords)
  const update = recordSend(emptyRecords, deal, draft, now)
  assert.equal(update.progress['deal-1'].stage, 'Proposal')
  assert.equal(update.progress['deal-1'].activity.length, 1)
  assert.equal(update.progress['deal-1'].nextStepDue, '2027-01-20')
  assert.equal(update.sent['deal-1'].totalMinor, 1350050)
  assert.notEqual(update.sent['deal-1'].draft, draft)
  assert.equal(recordSend(update, deal, draft, now), update)
  const storage = memoryStorage()
  saveRecords(storage, emptyRecords, update)
  assert.equal(readRecords(storage).sent['deal-1'].draft.name, 'Retreat')
})
