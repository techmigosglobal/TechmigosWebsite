# Techmigos visual redesign and FlareMail integration

[Review the interactive design and planning brief](https://chatgpt.com/space/page_40e46cb1293c8191b10431c989bd4b07)

Make Techmigos easier to understand at a glance and bring FlareMail into the same repository. The team should be able to update both together and keep access to existing mail.

## Local implementation status

Implemented in this checkout: the mail source is imported under `mail/` without nested Git metadata; TechMigos branding and the `inbox.techmigos.com` defaults are applied; the Worker has additive shared-mailbox membership/audit tables and server-side mailbox/history checks; administrators can grant read or read-and-send access with all/from-date/new-message history; the public homepage has the corrected Focus Today description and a reduced-motion-safe 3D orbital visual; root scripts and path-scoped mail CI verify both applications independently.

Still intentionally local-only: production Cloudflare bindings, DNS, Resend credentials/domain verification, real delivery, and live data writes were not changed. Per-person unread/star state, quota enforcement and the controlled external delivery rehearsal remain release-gate work before enabling shared sending in production.

## In scope

- Adopt Version 2 for the complete public website. Keep the TechMigos logo, green palette and existing functionality. Use interactive 3D product showcases, animated transitions and short captions.
- Use the reviewed desktop and phone designs as the starting point. The Finance workspace stays unchanged. The dedicated inbox has its own branding work.
- Keep a dedicated mail login at [inbox.techmigos.com](https://inbox.techmigos.com). Apply Techmigos branding to sign-in, the inbox, the installed app, and sender settings.
- Import [FlareMail](https://github.com/techmigosglobal/FlareMail) as ordinary files tracked in TechmigosWebsite. Use one Git history going forward, without a nested repository or submodule.
- Give each person a private inbox. Allow authorized teammates to open and reply from designated shared addresses using their own logins. Administrators choose how much history each member can see for each shared address.
- Keep existing users, addresses, messages, attachments and settings. Preserve browser drafts for each hostname. Adding support for shared mailboxes does not grant access to existing mail by itself.
- Support business email from @techmigos.com, including replies, attachments and new conversations. Use Resend Free for outgoing messages to recipients who have explicitly opted in.
- Use free plans only. Do not enable billing, automatic upgrades or paid overages.

## What exists today

Cloudflare’s production dashboard confirms that **inbox.techmigos.com** and **mail.techmigos.com** both reach the **techmigos-mail** Worker. It builds from the FlareMail repository today. The account is on Workers Free.

| Live inventory on 31 December 2026 | Verified result |
| --- | --- |
| D1 database | techmigos-mail-db, 1.43 MB |
| Users and addresses | 3 users and 3 addresses, excluding deleted records |
| Mail | 36 records from 12 November through 31 December 2026 |
| Direction | 34 incoming and 2 outgoing. Both outgoing records name Cloudflare. |
| Attachments and delivery events | 0 attachment records and 0 delivery events. Delivery remains unverified. |
| Other storage | techmigos-mail-kv is bound. No R2 binding appeared. |

The inventory used aggregate queries. It did not read message bodies or credentials. The [mail type definitions](https://github.com/techmigosglobal/FlareMail/blob/0cc429f/apps/worker/src/const/entity-const.js) identify incoming and outgoing rows. Counts will change as mail arrives.

## Proposed approach

**Keep the existing mail service and change its source.** Put the Vue app and Worker in `mail/` with their pnpm workspace. Keep the Astro site at the root with npm. Check both builds from one checkout, deploy only affected parts, and leave the finance login and public forms independent. Keep the two release schedules independent so an inbox issue cannot hold up the public site. The proposed sequence is to establish both baselines first, then work on the site and mail in parallel. Only the mail release depends on recovery and provider checks.

**Protect live mail.** The [deployment file](https://github.com/techmigosglobal/FlareMail/blob/0cc429f/wrangler.jsonc) omits both storage IDs and includes a space after the database name. Match the live bindings before switching builds. Keep routing, secrets and scheduled tasks intact. Verify backup and recovery, compare counts and new arrivals, and roll back code without overwriting new mail.

**Keep old bookmarks working.** Make inbox.techmigos.com the address shown to users. Keep mail.techmigos.com working while checking [browser drafts](https://github.com/techmigosglobal/FlareMail/blob/0cc429f/apps/web/src/db/owned-draft-database.js), sessions and callback URLs. A redirect could leave drafts behind.

**Brand the mail experience.** Replace the [WeevCrafts login variant](https://github.com/techmigosglobal/FlareMail/blob/0cc429f/apps/web/src/views/login/index.vue) and generic FlareMail identity. Retain the [license notices](https://github.com/techmigosglobal/FlareMail/blob/0cc429f/THIRD-PARTY-NOTICES.md) and offer users the matching mail source, excluding secrets and private data.

### Private and shared mailboxes

**Keep each message in one mailbox.** FlareMail currently [checks the owner when sending or replying](https://github.com/techmigosglobal/FlareMail/blob/0cc429f/apps/worker/src/service/email-service.js#L309-L324). Keep existing owners and message IDs. Add a D1 membership record for each person who can use a shared address. Record who granted access and when. Start with no extra members.

**Administrators choose history for each person and shared address.** The same person can have different access in two mailboxes. Show the chosen range and a preview of how many messages it would expose before saving.

| Administrator selects | What a teammate who joins on 15 January sees |
| --- | --- |
| All history | Every retained message they are allowed to read in that mailbox, including December. |
| From 1 January | Messages received or sent from the start of 1 January in the displayed time zone. December stays hidden. |
| New messages only | Messages that arrive or are sent after access starts, including new replies in older conversations. |

**Proposed default and limits.** Start with new messages only and require confirmation to include older records. Filter each message before building a thread. A new email may itself quote earlier text. Removing access prevents future retrieval but cannot recall files already downloaded.

**Proposed team workflow.** A customer asks for a quote. Two authorized teammates see the enquiry in their shared inbox. One replies from the shared address. Both can see the reply in the same thread and who sent it. If a colleague already replied while the other was typing, show the newer reply and keep the unfinished draft for review.

**Proposed permissions.** Let the mail administrator assign read-only or read-and-send access per address. Keep membership management and permanent deletion separate from replying. Record the person who sent each shared reply internally. Keep individual drafts, stars and read status personal. The existing [read status is stored on each email](https://github.com/techmigosglobal/FlareMail/blob/0cc429f/apps/worker/src/service/email-service.js#L243-L257), so shared mail needs per-person state.

**Verify access on the server.** Apply the same mailbox and history rules to search, counts, threads, [attachments](https://github.com/techmigosglobal/FlareMail/blob/0cc429f/apps/worker/src/service/att-service.js#L277-L291), replies and direct links. Recheck permissions before sending. Removing a member must block further access, including from a tab already open. Test with an owner, a teammate and an unrelated user.

### Sending and delivery

**Keep Cloudflare for incoming mail and use Resend Free for eligible outgoing mail.** The [existing provider service](https://github.com/techmigosglobal/FlareMail/blob/0cc429f/apps/worker/src/service/mail-provider-service.js) supports Resend. Keep the receiving records and existing mailboxes intact. Verify the Resend plan and domain, check SPF and DKIM, and keep credentials on the Worker. The Resend dashboard required sign-in, so account limits and domain status remain unverified.

| Example | Proposed behavior |
| --- | --- |
| A prospect explicitly requests an emailed quotation. | Allow the requested email through Resend within the free quota. |
| A salesperson finds a business address online and wants to send an uninvited introduction. | Keep the draft unsent. [Resend’s acceptable use policy](https://resend.com/legal/acceptable-use) prohibits cold outreach, including individual messages. |

[Resend Free](https://resend.com/docs/knowledge-base/account-quotas-and-limits) allows 100 transactional emails per UTC day and 3,000 per month. Each To, Cc and Bcc recipient counts. Include any mail received through Resend, other account usage and administrator sends. Preserve drafts at the limit and explain when sending can resume.

**Verify delivery separately.** With approval, send to a controlled external address and reply. Check the From address, authentication, attachments, matching thread and single Sent copy. Show accepted, failed or unknown status accurately. Never automatically resend an uncertain submission.

## Chosen website design

**Show the product sooner.** The current homepage repeats imagery and describes Focus Today as a planning app. Its case study shows a civic news platform. FocusFlow is the productivity app. Give each project a distinct screen, one line explaining what it does and a direct path to the case study or an enquiry.

**Version 2 is the design reference.** The 105 still images cover 43 public pages and 10 additional views. The interactive prototype demonstrates the three featured products. Desktop and simulated phone checks passed for rotation, product selection, pause, reset and reduced motion. Performance on physical phones still needs testing.

| Screens | What to review |
| --- | --- |
| 01–07 | Home, Services, Work, About, Blog, Careers and Contact. Check whether a visitor can see what TechMigos builds and start an enquiry. |
| 08–10 | Support, Privacy and Terms. Check form clarity and reading comfort. |
| 11–19 | All nine case studies. Check product screenshots, captions and the steps shown. Preserve the existing redirects from /portfolio to /work. |
| 20–22 | All three positions and their email application instructions. |
| 23–43 | All 21 articles with illustrations and section navigation. |
| 44–53 | Project filtering, expanded service details, blog pagination, contact and support feedback, empty search results and phone navigation. |

**Try the product showcase.** Choose Mobile for FocusFlow, Web for WeeVCrafts or Desktop for AeroTrace 1553. Drag to rotate the scene, or focus it and use the arrow keys. Pause stops automatic movement. Reset restores the first view.

**Use motion where it helps explain a product.** Visitors can rotate devices on Home and in project showcases. Introduce service examples as they enter the viewport. Use still 3D illustrations on forms, long articles and policy pages. Respect reduced motion, pause offscreen animation and provide still images when 3D is unavailable.

**Website acceptance checks.** Confirm that product screens are recognizable, controls are easy to reach on a phone, and visitors can reach Work or Contact without interacting with a model. Keep the original image assets and project descriptions available to search engines and assistive technology. Test keyboard navigation, smaller screens and the fallback with WebGL disabled.

## Deferred

**Cold outreach.** Leave unsolicited sales introductions out of the first release. Revisit them only if a free sender explicitly allows this use, supports @techmigos.com and works with the existing inbox. The first release can proceed independently.

## Implementation plan

### Phase 1 · Establish a baseline and import FlareMail

**Owners — project-planner, devops-engineer and security-auditor.** Start after local implementation approval. Inventory the public routes, form contracts and finance smoke tests. Record the deployed Worker revision and compare it with the [reviewed source](https://github.com/techmigosglobal/FlareMail/tree/0cc429f56ce5ebee6e9016b904885980da7b4a40). Reconcile changes before choosing the import revision.

- [ ] Export the reviewed Git tree under `mail/`. Record source URL, revision, authorship and notices. Exclude nested Git metadata, credentials, backups, generated output and unrelated deployment settings. Preserve the old repository for reference. Check the mail source distribution process against the license before release.
- [ ] Keep `src/`, `public/`, `functions/`, npm and Vercel at the root. Keep `mail/apps/web`, `mail/apps/worker`, Wrangler, scripts and the pnpm lockfile together. Use Node 22.12 or a supported newer version and pnpm 10.34.5 for the reviewed mail revision. Keep website assets and mail bundles separate.
- [ ] Scope checks by changed path. Run both sets on shared brand or build changes. Ensure website packaging excludes private mail files and mail builds cannot access website secrets. Compare clean checkout results with the separate baselines. Run deployment checks offline.

**Ready when** one checkout builds both applications independently and neither deploys automatically during rehearsal. Website and mail work can now proceed in parallel.

### Phase 2 · Rebuild the public site around product demonstrations

**Owners — frontend-specialist, seo-specialist and performance-optimizer.** Use the approved desktop and phone gallery. Keep the existing TechMigos mark, emerald, deep green and mint. Use silver and jade materials to frame the actual interfaces. Keep headings, captions and links as selectable HTML.

| Area | Work and evidence |
| --- | --- |
| Home and Work | Describe Focus Today as civic news. Replace repeated feature images with the right product screens. Lead with an interactive FocusFlow, WeeVCrafts and AeroTrace 1553 showcase. Keep a visible path to enquire and view all work. Exercise filters, search, empty results and all nine project details. |
| Services and About | Pair each capability with a concrete product example. Preserve web, mobile, desktop, QA, backend, AI and consulting deep links. Show the team’s process with short captions. Verify each anchor on direct load. |
| Blog and Careers | Preserve categories, pagination, subscription feedback, 21 articles and three job pages. Keep current email applications to info@techmigos.com with the role as subject. Retain the conditional application form and its upload contract. |
| Contact, Support, Privacy and Terms | Keep the forms and full policies readable with static illustrations. Exercise validation, success, failure, retry and duplicate submission protection. Confirm phone navigation and keyboard focus throughout. |

- [ ] Refactor Astro layouts and reusable components. Keep `/work` and project slugs canonical. Test both `/portfolio` redirects and their detail equivalents in Astro and Vercel. Check sitemap, metadata, one main landmark, headings, image alternatives and private-page exclusions.
- [ ] Deliver a responsive poster first. Load Three.js locally only on relevant screens and defer expensive work until visible. Provide drag, keyboard, pause, reset and product switching without trapping vertical scrolling. Pause offscreen, respect reduced motion, cap rendering resolution on phones and dispose of inactive scenes. Simulate WebGL failure and a slow network. Proposed targets at the 75th percentile are LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1. Treat lab results as estimates until field data exists.
- [ ] Keep `src/lib/firebase/publicBridge.js` as the browser contract for `contact_leads`, `newsletter_subscribers` and `career_applications`. Retain PDF, DOC and DOCX below 5 MiB under `resumes/applications/`. Test with mocks or emulators. Do not add mail credentials or direct finance writes to public code.

**Ready when** all 43 routes and the ten additional states match the intended behavior on desktop and mobile, including with motion disabled. Finance, login and payment handoff remain independent.

### Phase 3 · Preserve mail and apply TechMigos branding

**Owners — database-architect, devops-engineer and frontend-specialist.** Begin from phase 1. Keep local development on synthetic D1 and KV data. The live system remains the source of truth.

- [ ] Map the deployed Worker, both hostnames, email routing, DNS, scheduled jobs, secret names, bindings, storage mode, schema revision and callback URLs. Validate exact binding identities against the existing resources. Block any command that would initialize a fresh production database, reset accounts or enable a paid resource.
- [ ] Rehearse export, verification and restore against an empty isolated target using synthetic data. Cover D1, KV objects, settings, references, deleted flags, IDs, ownership and scheduled deliveries. Check the backup scripts’ consistency requirements. A D1 snapshot alone cannot restore KV objects, secrets or browser drafts.
- [ ] Replace inherited brand variants in login, app icon, manifest, installed app, inbox, compose, notifications, errors, password recovery and sender preferences. Validate display name, reply address and signature per identity. Retain the mail source link and license notices.
- [ ] Test sign-in, sign-out, session isolation, local drafts and updates on each hostname. Keep the legacy origin reachable until users can recover its drafts. Never transfer cookies between hosts or redirect away from unreviewed drafts.

**Ready when** the restored copy matches the baseline, mailbox owners retain access, and the proposed build can be bound to the existing service without bootstrapping or redirecting it.

### Phase 4 · Add access to shared addresses

**Owners — backend-specialist, database-architect, frontend-specialist and security-auditor.** Build on phase 3. Start behind a server switch with sharing disabled. Existing mail remains private unless an administrator chooses an address and adds members.

- [ ] Add reversible, additive migrations for memberships, personal message state and an audit trail. Key membership by immutable mailbox and user IDs. Store permission, history mode, boundary, grantor, grant time, revision and revocation. Index mailbox, message order and membership lookups. Preserve original message IDs, owners and flags. Keep owners’ existing state on first load. No automatic membership or administrator read access.
- [ ] In the administrator screen, select the address and member, choose read or read-and-send and set the history range. Show the time zone, affected count and confirmation. Audit changes without storing message bodies. Record any expansion of access. A fresh grant starts with a fresh boundary.
- [ ] Use a trusted server receipt or send time for a selected date. Propose Asia/Kolkata at midnight inclusive, converted to UTC. Validate legacy timestamps before use and withhold ambiguous records for review. For new mail only, capture an atomic per-mailbox ingestion boundary when saving the grant. Use a monotonic sequence to distinguish simultaneous arrivals. Ignore the sender’s Date header.
- [ ] Apply one Worker authorization check to identity selection, lists, direct IDs, search, unread totals, previews, conversation assembly, downloads, inline files, exports, notifications, API clients, quoted replies and queued sends. Filter before pagination or grouping. Never expose another user’s private drafts, hidden recipients or message metadata through a shared view. Scope caches by user, address and grant revision. Recheck on every request and clear stale views on revocation.
- [ ] Add a private/shared switcher, a prominent From identity and an indicator of who replied. Check the conversation version before submitting. Warn when someone else has replied, preserve the draft and require review. Store a single Sent record with the actor ID and address. Keep permanent deletion and membership changes separate from sending.

**Ready when** synthetic tests cover owner, read-only member, member with sending rights, administrator without access, revoked member and unrelated user across all three history options. Include same-second arrivals, mixed-age threads, backdated messages, two tabs, old links, stale sessions and two people replying at once.

### Phase 5 · Connect eligible outbound email through Resend Free

**Owners — backend-specialist, security-auditor and devops-engineer.** Mock the provider locally. Require phases 3 and 4 before enabling real submissions. [Cloudflare Free sending](https://developers.cloudflare.com/email-service/platform/pricing/) is limited to verified destination addresses. Preserve Cloudflare Email Routing for inbound mail.

- [ ] Confirm Resend Free, available allowance, other account users, verified techmigos.com domain and permitted sender identities. Check DKIM, SPF, return path and DMARC alignment without disturbing the existing receiving MX or creating conflicting SPF records. Keep scoped credentials and webhook secrets on the Worker. If verification fails, leave sending disabled and keep incoming mail working.
- [ ] Enforce recipient consent and suppression checks for new messages, replies and forwards. Preserve evidence of the request or opt-in. Require review if the basis is unclear. Keep unsolicited messages unsent. Check all send paths, including administrators, scheduled jobs and programmatic access.
- [ ] Reserve quota atomically for every To, Cc and Bcc recipient before submission. Track daily and monthly totals across mailboxes, other Resend usage and pending reservations. Reconcile with provider limits. At exhaustion, unclear allowance or throttling, save the draft and explain when to retry. Never authorize overages or switch to a paid sender.
- [ ] Give each logical send a stable request key. Persist pending state before contacting Resend. Store provider ID, thread headers and one Sent copy. Verify the signature on `/api/delivery/resend`, deduplicate events and handle out-of-order updates. Separate accepted, delivered, bounced, failed and uncertain results. Reconcile timeouts before retry. Test rejected attachments, unknown outcomes and duplicates.
- [ ] Measure [Workers Free](https://developers.cloudflare.com/workers/platform/limits/) use against 100,000 requests per day and the 10 ms HTTP CPU budget. Test realistic incoming MIME and attachment sizes. Watch [D1 usage](https://developers.cloudflare.com/d1/platform/pricing/) against 5 million rows read and 100,000 written per day, the [500 MB database limit](https://developers.cloudflare.com/d1/platform/limits/) and [KV](https://developers.cloudflare.com/kv/platform/pricing/) against 1 GB and 1,000 writes per day. Alert early, preserve incoming capacity and surface intake failures. Do not silently discard mail or activate metered storage.

**Ready when** a simulated send to three recipients with two places remaining is blocked for everyone including administrators. Eligible sends, signed events, failure handling and quotas pass locally. Live delivery remains a separate check.

### Phase 6 · Release independently and retain a recovery path

**Owners — devops-engineer and test-engineer.** Production changes require separate authorization. Check commercial hosting eligibility, build quotas and existing Firebase usage before release. Stop if any change would require billing. The website can ship after phase 2 and its checks, independently of mail readiness.

1. Validate the website preview under production headers, including the content security policy. Keep the previous working deployment available. Revert just the website if navigation, form submissions, finance access or performance regress.

2. Before changing mail, record fresh counts by direction, ownership and time, plus attachment references and the last recorded message. Keep sensitive evidence outside Git. Capture protected backups and verify recovery in isolation. For a consistent export, coordinate inbound buffering or verified retry, user writes and scheduled jobs, then allow KV to settle. If safe receipt during the window is unproven, defer the change.

3. Compare build output, live bindings and rollback revision. Stop the old automatic deployment trigger before enabling the new one. Change the Worker build root to `mail/` in TechmigosWebsite. Deploy the equivalent build first with sharing off, preserving routes and mail flow. Reconcile the baseline plus new arrivals. Then apply compatible schema changes and enable features one at a time.

4. With separate send approval, use a controlled opted-in recipient. Check inbound, outbound, reply, threading, sender authentication, attachment integrity, one Sent copy and a matching delivery event. Test an individual and a designated shared address. Confirm both hosts, existing accounts and all new arrivals.

5. Stop on missing messages, misrouted mail, unauthorized visibility, duplicate submissions, unexpected costs or failing delivery checks. Disable the affected capability, suspend uncertain sends and restore the last compatible Worker with safe access controls. Keep one active deployment source. Preserve new mail and audit events. Recover any missing data in isolation and reconcile before an approved repair. Never roll live D1 back over new arrivals.

### Phase X · Verification checklist

**Owners — qa-automation-engineer, security-auditor and project-planner.** Run the applicable checks before each release and repeat the live checks after the approved switch. Record the revision, environment and results for each.

- [ ] **Website** — From the root run `npm ci`, `npm run validate`, `npm test`, `npm run build:vercel` and `npm run test:e2e` in local test mode. Add public route, form and interaction tests to the existing suite. Run `npm run test:finance` against emulators. Never seed production.
- [ ] **Visuals** — Compare 1440 px desktop, 390 px phone and smaller screens. Verify keyboard focus, touch, reduced motion, zoom, fallback posters and actual phones. Confirm all public links and redirects and verify private pages stay out of the sitemap.
- [ ] **Mail** — Inside `mail/` run `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm run test:deploy` and `pnpm build`. Exercise local Worker bindings and migration ordering, repeat runs, recovery, authorization, isolated drafts, quota races, signed callbacks and safe rollback.
- [ ] **Production evidence** — Record separately the approved revisions, hostnames, active deployment source, before-and-after reconciliation, free allowances and controlled delivery results. Keep private message content and secrets out of the report. Mark any unperformed check as untested.
