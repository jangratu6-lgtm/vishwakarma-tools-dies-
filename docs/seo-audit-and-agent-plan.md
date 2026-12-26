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
