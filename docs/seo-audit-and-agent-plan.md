# Vishwakarma Tools & Dies — SEO implementation notes

Updated: 2026-12-26
Canonical host assumption: https://vishwakarma-tools-dies.vercel.app/

## Verified public business facts from the current production homepage
- Business name used on site: Vishwakarma Tools & Dies.
- Primary positioning: footwear machine manufacturer.
- Factory address published on site: MIE Part-A, Plot No. 271, Bahadurgarh, District Jhajjar, Haryana 124507, India.
- The homepage currently describes footwear production machinery and links to CNC, VMC and laser cutting machine categories.
- Exact machine model, capacity, power, dimensions and detailed specifications are explicitly described as requiring confirmation. Do not invent these details.
- Public homepage currently says phone and email details will be added once confirmed.

## Current route inventory from the repository
- /
- /pu-footwear-machinery/
- /cnc-machines/
- /vmc-machines/
- /laser-cutting-machines/
- /catalogue/
- /machinery-catalogue/
- /completed-projects/
- /thank-you.html (transactional; intentionally excluded from sitemap)

## Technical SEO changes in this branch
- Expanded sitemap from homepage-only to the existing content routes above.
- Added robots.txt allowing public pages and excluding /api/ from crawling.
- Kept the current Vercel production hostname as canonical host because no custom domain is configured.
- No claims are made that Google has crawled or indexed the newly listed URLs.

## Known audit findings / remaining implementation
- The production homepage has a title and meta description, but the repository's homepage head does not currently show a canonical link, Open Graph tags, or JSON-LD.
- Sitemap was previously homepage-only.
- robots.txt was absent from the repository tree.
- Main homepage is a very large static HTML document with substantial inline base64 imagery (about 3.26 MB source file); this is a likely transfer, caching and maintainability concern. Optimize only after identifying and preserving actual image assets.
- Current Vercel project has Web Analytics enabled; this is not proof that GA4 is configured.
- Vercel SSO protection is enabled for all deployment types except custom domains. Do not disable it without approval.
- Search Console and Google Business Profile account data were not available through the connected tools during this audit.
- No GA4 measurement ID or credentials were exposed to the project audit. Do not add a guessed ID.

## Keyword-to-page starting map (hypotheses, validate with Search Console)
| Page | Commercial intent themes |
| --- | --- |
| / | footwear machinery manufacturer; footwear machine manufacturer in Bahadurgarh |
| /pu-footwear-machinery/ | PU footwear machinery; PU sole moulding machine manufacturer |
| /cnc-machines/ | CNC machine; CNC machining solutions |
| /vmc-machines/ | VMC machine; vertical machining centre |
| /laser-cutting-machines/ | laser cutting machine; industrial laser cutting |
| /machinery-catalogue/ | footwear machinery catalogue; industrial machine catalogue |
| /catalogue/ | product catalogue (confirm actual page scope before expanding targeting) |
| /completed-projects/ | footwear machinery projects; machine manufacturing projects |

These are seed topics, not measured search volumes or ranking claims. Use Search Console query/page data before prioritizing copy changes.

## Lead-generation and autonomous-agent safety design
- Separate public uptime/link monitoring from authenticated admin/reporting endpoints.
- Require a server-side secret for scheduled job endpoints; reject unauthenticated requests.
- Add durable job-run records, idempotency keys, bounded retries and structured logs before enabling scheduled writes.
- Store lead source URL, discovery date and qualification rationale; deduplicate by normalized website/domain.
- Use only permitted APIs/directories and public company contact channels. Do not scrape Google Maps/Search or bypass access controls.
- Generate outreach drafts only; require human approval before sending.
- Do not add paid AI/API integrations until budget and credentials are explicitly approved.

## Deployment status
Changes are on feat/technical-seo-foundation. This branch must be reviewed and preview-tested before merge. Production has not been modified.


## Immediate project focus and execution order (approved safe scope)
The immediate focus is to improve qualified organic enquiries without disrupting the live enquiry flow or production site. Work in this order:

1. **Technical SEO foundation:** add and verify one canonical URL per indexable page, unique title/description, Open Graph/Twitter metadata, accurate Organization and WebPage JSON-LD, robots directives and sitemap consistency. Use the existing Vercel hostname until a custom domain is purchased. Never mark an unverified product capability as a fact.
2. **Page quality and conversion:** inspect each existing route, improve headings and internal links, add descriptive image alt text only where the image subject is known, and preserve existing enquiry/WhatsApp/contact behavior. Create new landing pages only for confirmed offerings.
3. **Performance and mobile:** identify embedded/base64 image payloads, optimize assets without breaking image references, then run production build, route checks and Lighthouse/PageSpeed measurements. Record baseline and after values rather than estimating scores.
4. **Measurement:** connect Search Console and GA4 only through authorized account access and confirmed property/measurement identifiers. Until then, report these integrations as blocked, not completed.
5. **Automation foundation:** implement authenticated, idempotent scheduled health/link checks and job history before adding AI analysis. Add Search Console ingestion only after authorization.
6. **B2B lead workflow:** build permitted-source discovery, domain deduplication, qualification notes, source tracking, CRM/CSV export and draft-only outreach. No automatic messaging.
7. **Release:** keep changes on the feature branch, run lint/type/build checks that match the actual repository, test preview routes and forms, then request human review. Do not merge, publish to production, disable SSO, buy a domain or incur paid API costs without explicit approval.

## Priority and acceptance criteria
- **P0 — SEO correctness:** canonical host and URL paths verified against actual deployed routes; no accidental noindex; sitemap URLs return successful public responses; structured data validates and contains only verified facts.
- **P1 — Conversion-safe content:** unique page metadata and clear enquiry paths; no invented specifications, certifications, customer names or contact details.
- **P2 — Speed/accessibility:** image payload reductions measured; mobile layout and meaningful image alt text checked; no broken forms or navigation.
- **P3 — Analytics and automation:** access-controlled integrations, secure secrets, job deduplication, retries, logs and historical reports.
- **P4 — Lead generation:** compliant source provenance, duplicate detection, human-reviewed outreach drafts and export.

## Explicit blockers
- Search Console query/performance/indexing data: verified property is reported by the owner, but connected account data is not available to this implementation session.
- Google Business Profile: account access and permission to edit verified details are unavailable.
- GA4: no confirmed measurement ID or authorized credentials supplied.
- AI provider and paid data APIs: no credentials or spending approval supplied.
- Production release: preview must be tested and the pull request approved; production security protections remain unchanged.
- Contact details and detailed machine specifications: not published in a verifiable form in the audited homepage; obtain confirmation before adding them.
