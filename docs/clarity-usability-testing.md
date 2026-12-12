# Travix CRM usability study

The study branch is `feature/clarity-usability-testing`. The CRM uses Vite, React state, hash routing and a client-side fixture store. Its existing send action saves a local proposal snapshot, advances the deal, and schedules a follow-up. It has no email, booking, payment, or backend submission in the study journey. New opportunities still start in New Inquiry and must be qualified through the existing pipeline.

## Deploy and verify links

1. In the existing **Travix CRM** Vercel project, add `VITE_TRAVIX_CLARITY_PROJECT_ID` with the public Clarity project ID `zrotv4t2ti`. Scope it to **Preview** and to the study branch. Build a fresh Preview after changing the variable.
2. The integration requires Vercel's system environment variables. It checks `VERCEL`, `VERCEL_ENV`, `VERCEL_GIT_COMMIT_REF` and `VERCEL_URL` at build time. The browser checks the exact HTTPS deployment host. Use the commit-specific deployment URL when verifying the final four links. Production, local development, branch aliases and other previews have tracking disabled.
3. Prepare four links from that verified deployment with the single `tester` parameter set respectively to `PILOT`, `U01`, `U02`, or `U03`. Test all four from a logged-out browser and confirm the Dashboard and correct participant. If deployment protection requires sign-in, use the existing project's deployment-specific sharing workflow if approved and supported by the project. Keep project-wide protection in place. Treat access-granting links as private.

## Consent and participant isolation

A valid study link opens a recording consent dialog. Decline leaves the CRM available. A decision survives refreshes in the current tab. Accept queues Clarity ConsentV2 with analytics storage granted and ad storage denied before the asynchronous tag loads. Stop study recording sends a denial, saves the decision and reloads without the tracker. Previously uploaded data remains in Clarity and an in-flight request may already have been sent.

IDs are case-sensitive and repeated parameters are rejected. The link parameter is removed before loading the tag. Consent is reset when the ID changes. CRM records, proposal drafts and sent snapshots are isolated in tab-scoped session storage under a study namespace. Each fresh tab starts with the same bundled fictional fixture data, including the existing similarly named Northstar Consulting example. The North Star Consulting record created during the test is independent of the example. Participant IDs grant no permissions.

Use one fresh browser profile or independent private browser session per participant, including the pilot. Tabs can inherit session storage when duplicated or opened with an opener. Clarity cookies are shared within a browser profile, so the study reserves each Preview origin in that profile for the first consenting ID. A different ID may still use the CRM, with recording unavailable. Tracking also stays off if Web Locks or browser storage are unavailable. Browser extensions and network restrictions may block the tracker. Closing the tab normally ends the working session. Browser restore may recover it.

## Clarity project setup and privacy

- In **Settings → Setup**, turn off the default cookie setting to enable Consent Mode. Confirm analytics is granted and ads denied in the accepted pilot session using the ConsentV2 metadata check from Microsoft.
- In **Settings → Masking**, choose **Strict** and remove any rules that explicitly unmask CRM content. The integration also sets `data-clarity-mask` on the entire CRM root before Clarity can start. Verify a fresh pilot replay after settings propagate. Check entered values, contact data, priced services, proposal text, and the send confirmation. The recording may show masked labels, so keep facilitator timestamp notes.
- In browser Network, check the tag and Clarity collection requests only after accepting. Confirm there is no tag or collection on fresh decline and none after withdrawal reload. Examine requests and replay using fictional sentinel text. Custom calls contain only event names and fixed tags. App-generated detail and proposal URLs use fixture IDs or opaque UUIDs.
- Separately confirm the recording and tags in Clarity. Successful browser requests prove transport only. Do not distribute participant links before a real pilot verifies masking, replay and logged-out access.
- The study Preview embeds its compiled stylesheet and fonts in the document because an unauthenticated request for a protected stylesheet gets the Vercel sign-in page. New recordings can capture the inline styles. Older recordings retain their original resources. Verify the recorded layout, icons and controls on a fresh pilot. Image assets can still be masked or unavailable to Clarity.

[Microsoft Consent Mode](https://learn.microsoft.com/en-us/clarity/setup-and-installation/consent-mode) · [ConsentV2](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-consent-api-v2) · [Masking](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking) · [Vercel Preview sharing](https://vercel.com/docs/deployments/sharing-deployments)

## Event reference

| Events | Trigger |
| --- | --- |
| `study_started` | First tracking initialization for that ID in the tab |
| `dashboard_viewed`, `pipeline_viewed` | Dashboard or available Pipeline displayed |
| `new_opportunity_opened` | New Opportunity drawer opens |
| `opportunity_form_started` | First form edit per opening |
| `opportunity_validation_error`, `form_validation_error` | Invalid opportunity submission |
| `opportunity_created`, `opportunity_cancelled` | Record saved successfully, or drawer closed without creating |
| `pipeline_search_used`, `pipeline_filter_used`, `opportunity_selected` | First nonempty search per search run, scope or travel-type filter change, or opening a deal drawer |
| `deal_details_viewed`, `create_proposal_clicked` | Valid full Deal Details route, or an enabled Create Proposal action |
| `proposal_started` | Editable proposal opens |
| `proposal_introduction_edited`, `travel_services_updated`, `pricing_updated` | First successfully persisted change of each kind per step visit |
| `proposal_validation_error`, `form_validation_error` | Details or services rejected on Continue, or an invalid price field loses focus |
| `proposal_saved` | First successful autosave per step visit |
| `proposal_reviewed`, `proposal_edit_returned` | Review step displayed, or an Edit action from Review |
| `send_proposal_clicked`, `proposal_sent` | Send confirmation opened, or confirmed simulated send successfully persisted |
| `deal_tracking_viewed`, `deal_status_viewed` | Deal Details opens for a locally sent proposal, or at least half of its Deal stage section enters the viewport |
| `submission_failed`, `navigation_error` | CRM save failure or existing simulated send failure, and unavailable deal routes or Pipeline loading failure, respectively |

Deal-scoped events also emit a companion `_study_opportunity` event for records created in the tab during the study. This distinguishes study-created records from bundled fixtures without transmitting a deal or company identifier. If a participant creates several opportunities, use the replay and timestamps to identify the correct attempt. Enabled buttons and explicit transitions supply the events. Disabled controls, comprehension and hesitation require observation.

## Recordings and analysis

Open **Recordings → Filters → Custom tags**. Add `study_name = Travix_Usability_Test_V1` and `environment = preview`. Save a segment for each `participant_id` value **PILOT**, **U01**, **U02** and **U03**. For the combined participant segment, use `participant_type = participant`. Cross-check timestamps and custom events in recording details. Tags may take time to appear. No manual creation of the code-defined custom tags is required.

In **Heatmaps**, use the same segment and select the relevant page when available. Review click and scroll heatmaps alongside individual recordings. Rage clicks, dead clicks, excessive scrolling and quick backs are Clarity signals that need context from the replay. With three participants, treat heatmaps as descriptive. Test whether separate hash-routed screens can be selected reliably in the project before using page-specific heatmaps.

| Task | Start | Success evidence to review |
| --- | --- | --- |
| 01 Create a new opportunity | `new_opportunity_opened` | `opportunity_created` plus the intended record |
| 02 Find and open the opportunity | `pipeline_viewed` | `deal_details_viewed_study_opportunity` plus the correct record |
| 03 Create the proposal | `proposal_started` | `proposal_reviewed_study_opportunity` plus the intended details, services and pricing |
| 04 Review and send | `proposal_reviewed` | `proposal_sent_study_opportunity` after confirmed simulated send |
| 05 Track the deal | `proposal_sent` | `deal_tracking_viewed_study_opportunity` plus observed interpretation of stage and next step |

Use timestamps between observed task start and first verified success to calculate time on task. Note pauses and moderator help separately. Use the replay timeline and task sheet to record paths, revisits, repeated events, errors and recovery, hesitation, backtracking, abandonment and unexpected actions. Mark incomplete or ambiguous tasks explicitly. A page view establishes exposure only. Timing, intent and comprehension require manual review. Clarity does not automatically calculate those research outcomes.

## Disable or remove

Remove the study-branch Preview environment variable and redeploy to disable new builds. Retire previously shared deployments or revoke their deployment-specific access, because an existing static build retains its original settings. Stop distributing links. To remove the integration, revert the study changes in a follow-up PR. Leave the CRM storage and simulated-send logic intact. Review existing recordings and retention separately in Clarity.

## Local verification

The study is off in ordinary local builds. Run the existing domain checks with `node --test tests/crm-prototype.test.mjs`. Run the existing CRM Chrome regression in Vite test mode with its documented environment variables.

For the study browser test, build into a temporary directory with `VERCEL=1`, `VERCEL_ENV=preview`, `VERCEL_GIT_COMMIT_REF=feature/clarity-usability-testing`, `VERCEL_URL=travix-study.example`, and `VITE_TRAVIX_CLARITY_PROJECT_ID=test000000`. Set `CRM_STUDY_DIST` to that directory and `CRM_PLAYWRIGHT` to Playwright's `index.mjs`, then run `node tests/clarity-browser.test.mjs` with Chrome installed. The test serves the artifact at a synthetic HTTPS origin and intercepts the tag request. It does not create a Microsoft recording.

Set `CRM_PRODUCTION_DIST` to the output of a regular production build to verify that the same host and tester link leave Clarity and the study dialog disabled in that artifact.
