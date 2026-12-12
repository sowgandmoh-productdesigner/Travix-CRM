import assert from 'node:assert/strict'
import { extname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.env.CRM_PLAYWRIGHT).href)
const dist = resolve(process.env.CRM_STUDY_DIST)
const origin = 'https://travix-study.example'
const tag = 'https://www.clarity.ms/tag/test000000'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const company = 'North Star Consulting'
const message = 'Fictional QA contact qa@example.invalid'
const contentTypes = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' }

async function fixture(buildDirectory = dist) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1200 } })
  const unexpected = []
  const errors = []
  await context.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.href === tag) return route.fulfill({ contentType: 'text/javascript', body: `
      window.studyCalls = (window.clarity.q || []).slice();
      window.clarity = (...args) => window.studyCalls.push(args);
    ` })
    if (url.origin !== origin || route.request().method() !== 'GET') {
      unexpected.push(url.origin)
      return route.abort()
    }
    const path = url.pathname === '/' ? '/index.html' : url.pathname
    await route.fulfill({ path: resolve(buildDirectory, '.' + path), contentType: contentTypes[extname(path)] })
  })
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)))
  return { context, unexpected, errors }
}

try {
  const { context, unexpected, errors } = await fixture()
  const page = await context.newPage()
  let loads = 0
  const button = name => page.getByRole('button', { name, exact: true })
  const link = name => page.getByRole('link', { name, exact: true })
  const eventNames = () => page.evaluate(() => window.studyCalls.filter(call => call[0] === 'event').map(call => call[1]))
  async function choose(name, option) {
    await page.getByRole('combobox', { name, exact: true }).click()
    await page.getByRole('option', { name: option, exact: true }).click()
  }
  async function today(name) {
    await page.getByRole('button', { name: new RegExp('^' + name) }).click()
    await page.getByRole('dialog', { name: new RegExp(name + '.*calendar') }).getByRole('button', { name: 'Today', exact: true }).click()
  }
  page.on('request', request => { if (request.url() === tag) loads++ })
  await page.goto(origin + '/?tester=PILOT')
  await button('Accept recording').waitFor()
  assert.equal(loads, 0)
  assert.equal(new URL(page.url()).search, '')
  assert.equal(await page.evaluate(() => sessionStorage.getItem('travix-study-v1-participant')), 'PILOT')
  const replayStyles = await page.evaluate(async () => {
    await document.fonts.ready
    return {
      externalStylesheets: document.querySelectorAll('link[rel="stylesheet"]').length,
      embeddedFonts: Array.from(document.querySelectorAll('head style')).some(style =>
        style.textContent.includes('data:font/woff2;base64,')),
      dashboardColumns: getComputedStyle(document.querySelector('.shell')).gridTemplateColumns,
      interLoaded: Array.from(document.fonts).some(font =>
        font.family.includes('Inter') && font.status === 'loaded'),
    }
  })
  assert.equal(replayStyles.externalStylesheets, 0)
  assert(replayStyles.embeddedFonts)
  assert.match(replayStyles.dashboardColumns, /^\d+(\.\d+)?px \d+(\.\d+)?px$/)
  assert(replayStyles.interLoaded)
  await button('Accept recording').click()
  await page.waitForFunction(() => window.studyCalls?.some(call => call[1] === 'dashboard_viewed'))
  assert.equal(loads, 1)
  assert.equal(await page.locator('script[src="' + tag + '"]').count(), 1)
  assert(await page.evaluate(() => window.studyCalls.some(call => call[0] === 'set' &&
    call[1] === 'participant_id' && call[2] === 'PILOT')))
  assert.equal(await page.locator('#root').getAttribute('data-clarity-mask'), 'true')

  await button('New Opportunity').click()
  await button('Create opportunity').click()
  await page.getByLabel('Company name').fill(company)
  await page.getByLabel('Opportunity name').fill('Corporate Leadership Retreat')
  await page.getByLabel('Destination').fill('Vancouver')
  await choose('Travel Type', 'Package')
  await page.getByLabel('Number of travelers').fill('12')
  await today('Departure date')
  await today('Return date')
  await button('Create opportunity').click()
  const card = button('View details for ' + company)
  await card.waitFor()
  await page.getByRole('searchbox').fill('North Star')
  await choose('Travel type', 'Package')
  await card.click()
  await button('Move to Qualified').click()
  await card.click()
  await button('Deal details').click()
  await link('Create Proposal').click()
  await button('Continue to Travel Services').click()
  await page.getByLabel('Client-facing message').fill(message)
  await choose('Proposal Type', 'Corporate Travel')
  await today('Valid Until')
  await button('Continue to Travel Services').click()
  await page.getByRole('checkbox', { name: 'Flights' }).check()
  await button('Continue to Pricing').click()
  await choose('Payment Terms', '50% deposit, 50% before departure')
  const price = page.getByRole('textbox', { name: /^Flights/ })
  await price.fill('-1')
  await price.press('Tab')
  await price.fill('350.25')
  await button('Continue to Review').click()
  await button('Edit pricing').click()
  await button('Continue to Review').click()
  await button('Send Proposal').click()
  await page.getByRole('dialog', { name: 'Send proposal?' }).getByRole('button', { name: 'Send Proposal' }).click()
  await page.getByText('Proposal sent successfully', { exact: true }).waitFor()
  await page.getByRole('region', { name: 'Deal stage', exact: true }).scrollIntoViewIfNeeded()
  await page.waitForFunction(() => window.studyCalls.some(call => call[1] === 'deal_status_viewed'))

  const events = await eventNames()
  for (const name of ['study_started', 'dashboard_viewed', 'new_opportunity_opened',
    'opportunity_validation_error', 'opportunity_form_started', 'opportunity_created',
    'pipeline_viewed', 'pipeline_search_used', 'pipeline_filter_used',
    'deal_details_viewed_study_opportunity', 'opportunity_selected', 'create_proposal_clicked',
    'proposal_started', 'proposal_introduction_edited', 'travel_services_updated', 'pricing_updated',
    'proposal_validation_error', 'proposal_saved', 'proposal_reviewed', 'proposal_edit_returned',
    'send_proposal_clicked', 'proposal_sent', 'deal_tracking_viewed_study_opportunity', 'form_validation_error']) {
    assert(events.includes(name), name)
  }
  assert.equal(events.filter(name => name === 'proposal_reviewed').length, 2)
  assert.equal(events.filter(name => name === 'proposal_sent').length, 1)
  assert(events.indexOf('proposal_sent') < events.indexOf('deal_tracking_viewed_study_opportunity'))
  assert.equal(loads, 1)
  assert(!JSON.stringify(await page.evaluate(() => window.studyCalls)).includes(company))
  assert(!page.url().includes('North'))
  assert.deepEqual(unexpected, [])
  assert.deepEqual(errors, [])

  await page.reload()
  await page.waitForFunction(() => window.studyCalls?.some(call => call[1] === 'deal_tracking_viewed'))
  assert.equal(loads, 2)
  assert(!(await eventNames()).includes('study_started'))
  await link('View Proposal').click()
  await page.getByText(message, { exact: true }).waitFor()
  assert.equal(await page.getByText(message, { exact: true }).evaluate(node => !!node.closest('[data-clarity-mask]')), true)

  const otherTab = await context.newPage()
  await otherTab.goto(origin + '/?tester=U01')
  await otherTab.getByRole('button', { name: 'Accept recording' }).click()
  await otherTab.getByText('Study recording is unavailable in this browser profile.').waitFor()
  await otherTab.getByRole('link', { name: 'Sale pipeline', exact: true }).click()
  assert.equal(await otherTab.getByRole('button', { name: 'View details for ' + company }).count(), 0)

  const other = await fixture()
  const decline = await other.context.newPage()
  for (const param of ['', '?tester=u01', '?tester=U01&tester=U02']) {
    await decline.goto(origin + '/' + param)
    await decline.getByRole('heading', { name: 'Sales Dashboard' }).waitFor()
    assert.equal(await decline.getByRole('button', { name: 'Accept recording' }).count(), 0)
  }
  await decline.goto(origin + '/?tester=U02')
  await decline.getByRole('button', { name: 'Decline' }).click()
  await decline.reload()
  assert.equal(await decline.locator('script[src="' + tag + '"]').count(), 0)
  assert.equal(await decline.getByRole('button', { name: 'Accept recording' }).count(), 0)
  await decline.getByRole('button', { name: 'New Opportunity' }).click()

  const blocked = await fixture()
  await blocked.context.route(tag, route => route.abort('blockedbyclient'))
  const blockedPage = await blocked.context.newPage()
  await blockedPage.goto(origin + '/?tester=U03')
  const failedTag = blockedPage.waitForEvent('requestfailed', { predicate: request => request.url() === tag })
  await blockedPage.getByRole('button', { name: 'Accept recording' }).click()
  await failedTag
  await blockedPage.getByRole('button', { name: 'New Opportunity' }).click()

  await Promise.all([page.waitForEvent('load'), button('Stop study recording').click()])
  assert.equal(await page.locator('script[src="' + tag + '"]').count(), 0)
  assert.equal(loads, 2)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('travix-study-v1-decision')), 'declined')
  await page.getByText(message, { exact: true }).waitFor()
  if (process.env.CRM_PRODUCTION_DIST) {
    const production = await fixture(resolve(process.env.CRM_PRODUCTION_DIST))
    const productionPage = await production.context.newPage()
    await productionPage.goto(origin + '/?tester=PILOT')
    await productionPage.getByRole('heading', { name: 'Sales Dashboard' }).waitFor()
    assert(await productionPage.locator('link[rel="stylesheet"]').count())
    assert.equal(await productionPage.locator('#root').getAttribute('data-clarity-mask'), null)
    assert.equal(await productionPage.getByRole('button', { name: 'Accept recording' }).count(), 0)
    assert.equal(await productionPage.locator('script[src="' + tag + '"]').count(), 0)
    assert.equal(await productionPage.evaluate(() => sessionStorage.getItem('travix-study-v1-participant')), null)
    assert.deepEqual(production.errors, [])
  }
  console.log('Study Chrome checks passed with a stubbed Clarity endpoint.')
} finally {
  await browser.close()
}
