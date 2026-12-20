# Fact-check: security and billing claims in short-video transcript

**Transcript checked:** `0f6b1f3f33014841a647930f4e475404.txt` (`E:\MediaPlayer\docs\research\video-transcripts\0f6b1f3f33014841a647930f4e475404.txt`)
**Check date:** 19 December 2026 (so "last year" = 2025)
**Method:** Underlying incidents, official documentation, statutes/regulations, and published litigation counts were checked directly. Social-media/forum posts are identified as such. No source is cited unless it was actually retrieved for this check.

## Verdict summary

| # | Claim in video | Verdict | Real number / actual fact |
|---|---|---|---|
| 1 | Netlify bills per GB; a static site got a **$104,500** DDoS invoice | **True** (amount and incident), with material context | Bill was **$104,500.00** (Feb 2024) after **~190 TB** of traffic in 4 days against a free-tier static site. Netlify's overage rate at the time was **$55 per 100 GB** ($0.55/GB). Netlify confirmed a DDoS in support replies, first offered a 95% reduction (to about **$5,000**), and the bill was later reported **waived** after the post went viral. |
| 2 | "Over **5,000** accessibility lawsuits were filed last year, mostly against companies smaller than you think" | **Mostly true** (definition-dependent) | 2025 digital-accessibility lawsuits: **5,114** per UsableNet (**3,210 federal + 1,904 NY/CA state**). Federal court website-accessibility suits alone: **3,117** (Seyfarth). **64%** of companies sued in 2025 had annual revenue under **$25 million**; **36%** were above $25M. |
| 3 | AI-built Supabase apps often ship with RLS off, and **"1 in 10"** vibe-coded apps has this, letting anyone read the users table with the public key in JavaScript | **Mixed: mechanism true, "1 in 10" unverified** | Supabase docs confirm a table in an exposed schema without RLS is readable/writable by any role with a grant, and that only Dashboard-created tables default to RLS on (SQL-created tables do not). The publishable/`anon` key is *meant* to be public; it is safe only when RLS is correctly applied. No rigorous survey shows "1 in 10 apps has RLS off." Closest figures: Wiz (Sep 2025) found **1 in 5 organizations** with at least one of four systemic vibe-coding risks; a vendor scan (SupaExplorer, Jan 2026) of **20,052** indie-directory URLs found **11.04%** exposing Supabase credentials or tables without RLS (vendor-run, non-peer-reviewed, and conflates leaked `service_role` keys with missing RLS). |
| 4 | Sending waitlist texts without written consent costs **$500 per text** under federal law; 10,000 texts = **$5 million** | **Partly true / misleading as stated** | **$500 per violation** is the real TCPA statutory damages floor (up to **3× = $1,500** for willful/knowing violations), and 10,000 × $500 = $5,000,000 is arithmetically right — but that is a theoretical aggregate, not an automatic fine. Prior **express written** consent is required for **autodialed/prerecorded telemarketing or advertising** texts to mobile numbers. Informational texts can rely on oral consent (FCC), and manually sent texts fall outside the autodialer rule. |
| 5 | Claude wrote a recursive function; alert ignored; startup woke to a **$72,000** bill | **Mixed: $72k real, AI attribution false** | Real **$72,000** Google Cloud/Firebase bill (Dec 2020) at startup **Milkie Way** (founder Sudeep Chauhan), caused by **human-written** code: Cloud Run scraping jobs that POSTed URLs to each other, and pages linking back to each other caused infinite recursion. **116 billion** Firestore reads and **33 million** writes; a **$7** budget alert did not cap spend. The founder first saw ~**$5,000**, which climbed to just under **$72,000** over about two hours. Google waived the bill. Claude did not exist in 2020. |

---

## 1. Netlify "$104,500 static-site DDoS bill"

**Claim:** "Netlify bills per gigabyte, and one static site got an invoice for $104,500."

**Verdict: True**, with context the video omits (it was later discounted and reportedly waived; the video's premise that a static site "can't cost anything" is the misconception being debunked, not a claim of the video).

**What actually happened (February 2024):**
- A developer posted on r/webdev, "Netlify just sent me a $104K bill for a simple static site." The post's original text states the invoice was **$104,500.00**, covering **190 TB of bandwidth in 4 days** on a free-tier static site (peak Feb 16: roughly 60.7 TB in one day; normal usage was under 10 GB/month, ~200 visitors/day).
- The overage rate cited from Netlify's pricing page was **$55 per 100 GB** (i.e., $0.55/GB, $550/TB), which matches 190 TB ≈ $104,500.
- Netlify billing support told the OP the traffic came from particular user agents, i.e., a DDoS, and offered to discount the bill to **5%**, leaving about **$5,000**. The OP also reported receiving only an "Extra usage package purchased for bandwidth" email and no useful spend-cap warning.
- The OP followed up on Netlify's own forum, confirming ongoing communication with Netlify support and requesting attack data (source IPs, request headers, egress chart). A contemporaneous Hacker News summary (Aug 2024) states Netlify waived the bill completely after the posts went viral. That waiver is reported in discussion rather than in a primary Netlify statement I could retrieve; treat "waived after backlash" as reported, while the **$104,500.00 invoice, 190 TB, DDoS finding, and 95% discount offer are directly documented by the OP**.

**Sources:**
- Reddit r/webdev, "Netlify just sent me a $104K bill for a simple static site" (Feb 24, 2024; OP text preserved via Arctic Shift archive): https://www.reddit.com/r/webdev/comments/1b14bty/netlify_just_sent_me_a_104k_bill_for_a_simple/
- Hacker News discussion (Feb 27, 2024): https://news.ycombinator.com/item?id=39520776
- Netlify forum, "I am the OP of that $104K bill post and I have some follow-up questions" (Feb 28–Mar 3, 2024): https://answers.netlify.com/t/i-am-the-op-of-that-104k-bill-post-and-i-have-some-follow-up-questions/113472
- Reported waiver summary on HN (Aug 24, 2024): https://news.ycombinator.com/item?id=41336150

---

## 2. "Over 5,000 accessibility lawsuits last year, mostly against smaller companies"

**Claim:** "That's an accessibility lawsuit, and over 5,000 were filed last year, mostly against companies smaller than you think."

**Verdict: Mostly true, definition-dependent.** "Over 5,000" is correct for 2025 **if state-court filings in New York and California are included** (UsableNet's count). Federal-court website-accessibility filings alone were far fewer (3,117). The "mostly smaller companies" characterization is supported if "smaller" means under $25M in annual revenue (64%).

**Real numbers for 2025:**
- **UsableNet** (vendor that tracks ADA digital-accessibility filings): final 2025 total **5,114** lawsuits — **3,210 in federal courts + 1,904 in New York and California state courts** (editor's note dated Dec 2026). UsableNet reported "more than 5,000" as of its Jan 2026 year-end analysis.
- **Seyfarth Shaw (ADA Title III blog):** **3,117** federal-court website-accessibility lawsuits in 2025, up 27% from 2,452 in 2024; that was 36% of the **8,667** total federal ADA Title III suits in 2025.
- **Company size (UsableNet, 2025):** **64%** of sued companies had annual revenue under **$25 million**; **36%** had revenue over $25M. So "mostly" is accurate for the under-$25M bucket, but a third of defendants are larger.
- **Industry:** e-commerce was nearly **70%** of 2025 digital-accessibility suits; food service ~21%. UsableNet's 2026 midyear report shows 68% of 2026 sued companies under $50M revenue and 32% over $50M — consistent with smaller businesses remaining frequent targets, though the share of larger defendants is creeping up.
- Caveat: the video's examples ("can't be used with a keyboard, no image alt text") are common accessibility barriers, but not every inaccessible site is sued, and litigation risk is concentrated in e-commerce and businesses with US customers/nexus.

**Sources:**
- UsableNet, "ADA Web Lawsuit Trends for 2026: What 2025 Filings Reveal" (Jan 8, 2026; Dec 2026 editor's note with 5,114 final): https://blog.usablenet.com/ada-web-lawsuit-trends-2026
- Seyfarth Shaw, "Federal Court Website Accessibility Lawsuit Filings Bounce Back in 2025" (Mar 25, 2026): https://www.adatitleiii.com/2026/03/federal-court-website-accessibility-lawsuit-filings-bounce-back-in-2025/
- UsableNet, "Inside the 2026 Midyear Numbers" (Jul 8, 2026): https://blog.usablenet.com/inside-the-2026-midyear-numbers-where-digital-accessibility-litigation-is-going

---

## 3. Supabase RLS off / "1 in 10 vibe-coded apps" / public key reads users table

**Claim:** "Apps built with AI often ship with Supabase row-level security off. So anyone can read your whole users table with the public key that's already in your JavaScript. 1 in 10 vibe-coded apps has this."

**Verdict: Mixed — the technical mechanism is real and documented; the "1 in 10" prevalence figure is unverified and is the weakest part of the claim.**

**What Supabase's own documentation says:**
- Row Level Security page: *"Danger: A table in an exposed schema without RLS is readable and writable by any role with a grant on it. Enable RLS on every table in an exposed schema."* Adding policies does not remove table grants. (https://supabase.com/docs/guides/database/postgres/row-level-security)
- Securing your API page: *"Tables created through the Supabase Dashboard have RLS enabled by default. Enable RLS explicitly for tables created in the SQL Editor or through another tool."* It also warns that on existing projects new objects in `public` have historically received default grants to `anon`/`authenticated`, making them reachable through the Data API unless privileges are revoked or RLS is enabled. Supabase says it is changing the platform default so exposure is opt-in for new objects. (https://supabase.com/docs/guides/api/securing-your-api)
- API keys page: publishable keys (`sb_publishable_...`, legacy `anon`) are **designed to be public** and shipped in browser/mobile/desktop code; they only reach what RLS allows. Secret keys (`sb_secret_...`, legacy `service_role`) **bypass RLS** and must never be in a browser, shipped app, or source control. (https://supabase.com/docs/guides/getting-started/api-keys)

So: **if** AI/CLI-created tables in an exposed schema lack RLS (and keep default grants), **then** anyone with the publishable/`anon` key from front-end JavaScript can read or write those rows. That is a genuine, common failure mode. It is conditional, not universal: RLS-on tables, Dashboard-created tables, revoked grants, or non-exposed schemas prevent it.

**On "often" and "1 in 10":**
- **Wiz Research (Sep 18, 2025)** studied vibe-coded (mainly Lovable) apps and said it found **1 in 5 organizations** exposing themselves to at least one of four systemic risks; one of the four is "Database Tables Wide-Open to the World" — overly permissive or missing RLS on Supabase tables. That is **1 in 5 organizations**, not 1 in 10 apps, and it covers four risk classes, not RLS alone. (https://www.wiz.io/blog/common-security-risks-in-vibe-coded-apps)
- **SupaExplorer "Vibe Coding Cybersecurity Insight Report" (Jan 2026)** scanned **20,052** URLs from five indie launch directories and reported **2,217 exposed domains (11.04%)** plus 2,325 "critical exposures." Its own description says it found apps exposing the `service_role` key **or** using the `anon` key against tables with no RLS policies. This is a self-interested, non-peer-reviewed vendor scan with a non-random sample; it is **not** a measurement of "share of vibe-coded apps with RLS off." It is, however, the closest public data point to "1 in 10" (11% ≈ 1 in 9). (https://supaexplorer.com/cybersecurity-insight-report-january-2026)
- In the Hacker News thread on that report, Supabase's CEO acknowledged: *"People disabling RLS, or making RLS a simple pass-through, is a battle we are constantly fighting,"* and listed mitigations (event triggers, lints, dashboard warnings, security advisors, requiring vibe-coding platforms to surface advisors). That is qualitative confirmation of a real pattern, not a prevalence rate. (story: https://news.ycombinator.com/item?id=46662304 ; specific CEO comment: https://news.ycombinator.com/item?id=46676584)

**Bottom line:** True that missing/permissive RLS on exposed Supabase tables exposes data to the public key; plausible and well-documented that AI-generated/CLI-created Supabase apps frequently have this. The precise **"1 in 10 vibe-coded apps"** statistic has **no reliable source**; the available figures are 1 in 5 organizations (Wiz, any of four risks) and an 11% vendor-scan exposure rate (SupaExplorer, credentials/unprotected tables, non-random sample).

---

## 4. TCPA: "without written consent, $500 per text; 10,000 texts = $5 million"

**Claim:** "You texted your waitlist about the launch. Without written consent, that's $500 per text under federal law. 10,000 texts is $5 million."

**Verdict: Partly true, misleading as a blanket statement.** The $500 figure is real, the arithmetic is real, but "written consent or $500 per text" applies specifically to autodialed/prerecorded **telemarketing/advertising** texts to mobile numbers — not to every text.

**The law:**
- **47 U.S.C. § 227(b)(3)(B):** a private action may recover actual loss **or $500 in damages for each violation, whichever is greater**; if the court finds a **willful or knowing** violation, it may increase the award to **not more than 3×** (i.e., up to **$1,500 per violation**). (https://www.law.cornell.edu/uscode/text/47/227)
- **47 C.F.R. § 64.1200(a)(2):** prohibits initiating any call/text that *"includes or introduces an advertisement or constitutes telemarketing"* using an automatic telephone dialing system or artificial/prerecorded voice to mobile/other covered lines without the **prior express written consent** of the called party. Paragraph (f)(9) defines prior express written consent (signed writing, clear and conspicuous disclosure, phone number, not conditioned on purchase). (https://www.law.cornell.edu/cfr/text/47/64.1200)
- **FCC consumer guide:** *"Commercial texts require written consent; for informational texts, your consent may be oral."* It also states FCC rules require oral or written consent before autodialed or prerecorded calls/texts to wireless numbers, and (in the political-call section) *"Autodialed political texts need consent; manually sent texts do not."* (https://www.fcc.gov/consumers/guides/stop-unwanted-robocalls-and-texts)
- Post-*Facebook v. Duguid* (2021), the statutory "automatic telephone dialing system" definition is narrow (requires stored/reproduced numbers using a random or sequential number generator); mass texting platforms using uploaded lists may or may not qualify depending on how they dial. The FCC guide's manual-vs-autodialed distinction reflects that.

**Applying it to a waitlist launch text:**
- A "we're launching" broadcast to a waitlist is likely **advertising/telemarketing**. If sent via an autodialer or prerecorded system to US mobile numbers, **prior express written consent is required** under 47 CFR 64.1200(a)(2); oral consent is not enough for that category.
- If the texts are purely **informational/transactional** (e.g., a one-time confirmation or service update with no marketing), oral consent may suffice under FCC guidance.
- If texts are sent **manually one at a time** from a phone/person (not an autodialer), the TCPA autodialer prohibition may not apply, though other federal/state rules and carrier rules can.
- **$5 million:** 10,000 texts × $500 = $5,000,000 is correct arithmetic and each unlawful text can be a separate violation, so a class action over a 10,000-person list can plead exposure in that range. But it is a **statutory maximum/aggregate exposure claim**, not an automatic or fixed $5M fine; courts can award less, willfulness can treble it, and damages depend on proving each violation and class certification. The video omits these conditions.

**Bottom line:** "Written consent required" and "$500 per text" are correct for automated commercial/marketing texts to mobiles; stating it for all waitlist texts is **overbroad**. For a launch broadcast, the video's practical advice (get written consent, keep records, honor opt-outs) is prudent, but the legal rule is narrower than phrased.

---

## 5. "$72,000 bill from an AI-written self-calling function; budget alerts don't stop it"

**Claim:** "Claude wrote a function that calls itself. Budget alerts don't stop anything, so a startup that tested one woke up to a $72,000 bill."

**Verdict: Mixed — the $72,000 bill and the useless-budget-alert point are real; the "Claude wrote it" attribution is false, and the mechanism was a human-written scraping loop in 2020.**

**What actually happened:**
- **The Register, 10 Dec 2020**, "Google Cloud (over)Run: How a free trial experiment ended with a $72,000 bill overnight": Sudeep Chauhan, founder of startup **Milkie Way**, built a web-scraping system on **Google Cloud Run + Firebase/Firestore**. To avoid Cloud Run timeouts, his team had instances send **POST requests with URLs as data** to other instances in parallel. Pages that **linked back to each other** caused **infinite recursion**.
- Google Cloud Run defaults (max instances **1,000**, concurrency **80**) plus Firestore default behavior produced **116 billion Firestore reads and 33 million writes**, plus ~16,000 hours of Cloud Run compute.
- He had set a **$7 billing budget** and thought the worst case was free-tier Firestore limits. Google Cloud billing budgets **do not automatically cap or stop usage/spending** (quoted from Google's docs). Billing data lagged about a day; by the time he checked, he saw ~$5,000 growing to just under **$72,000** after about two hours.
- The incident was **December 2020**, human-written code, no AI coding assistant. Claude was first released in 2023, so "Claude wrote a function that calls itself" is **false**. The company was a startup testing its own scraper, and Google **waived the bill as a one-time gesture**.
- The underlying lesson is accurate: budget alerts are notifications, not hard kill switches; recursive/self-triggering cloud jobs and auto-scaling defaults can generate huge bills, and cost data often lags.

**Source:**
- The Register (Tim Anderson), "Google Cloud (over)Run: How a free trial experiment ended with a $72,000 bill overnight," 10 Dec 2020: https://www.theregister.com/2020/12/10/google_cloud_over_run/
- Original founder write-up referenced by The Register: https://blog.tomilkieway.com/72k-1/ (not retrieved in this check; The Register article reports its contents)

---

## Relevance: what applies to an offline Tauri desktop media player with a GitHub repo and a website/landing page

**Project profile assumed:** an **offline Tauri desktop media player** (local playback, no hosted app backend of its own), source on **GitHub**, plus a **website or landing page** (project site/docs/download page, possibly a waitlist).

### What actually applies

| Topic | Applies to your project? | Why / what to do |
|---|---|---|
| **Netlify-style DDoS/bandwidth bills** | **Only to the website/landing page**, and only if hosted on a metered platform like Netlify/Vercel with overage billing | A purely offline desktop app cannot generate a Netlify bandwidth invoice. But a static landing page on a free tier does not mean $0: Netlify's 2024 overage rate was $55/100 GB regardless of the 100 GB free allowance. If the site is on **GitHub Pages**, there is no per-GB invoice, but there is a **soft 100 GB/month bandwidth limit** and sites can be throttled/disabled if abused; GitHub Releases have no stated total bandwidth cap for release binaries (file-size limits still apply). Mitigation: check the host's overage terms; prefer hosts without surprise overage (GitHub Pages/Cloudflare Pages) or configure spend alerts/hard limits if available. |
| **Accessibility / ADA lawsuits** | **Yes for the website/landing page**; also good practice for the Tauri app UI | The 5,114 (2025) suits are overwhelmingly e-commerce/consumer websites (~70% e-commerce); a free, open-source desktop tool's landing page is far lower risk than an online store, but still a public-facing website. Make the site keyboard-navigable, give images meaningful `alt` text, headings/labels, visible focus, and accessible download links. Tauri uses the OS webview for UI, so keyboard tab order, focus, labels, and captions/controls in the player matter for usability and for accessibility obligations if distributing in the US/EU (ADA Title III/Title I contexts; European Accessibility Act in force since June 2025 for many consumer products/services). Not legal advice; fix the basics, especially if you later sell or take payments. |
| **Supabase RLS / public API key** | **No, unless you add a hosted backend/Supabase** | An offline app with no remote database exposes no Supabase URL/table and has no RLS to misconfigure. It **does** apply if the landing page adds a waitlist/accounts/sync backed by Supabase, or if the app later adds cloud sync. If you do: enable RLS on **every** table in an exposed schema; tables created by SQL migrations/CLI do **not** have RLS by default (Dashboard-created tables do); test with the publishable/`anon` key; never put `service_role`/`sb_secret` keys in the app, landing page, or public repo. For a public GitHub repo, keep `.env` out of git, enable secret scanning/push protection, and treat the publishable key as public only with correct RLS. |
| **TCPA / waitlist texts** | **Only if you send marketing texts to a waitlist** | If the waitlist is email-only, TCPA SMS rules do not apply (CAN-SPAM and related email rules do). If you collect phone numbers and send launch texts via a mass-texting/automation platform to US numbers, that is likely telemarketing: get prior **express written consent** with clear disclosure, log consent, identify the sender, and honor STOP/opt-outs. The $5M figure is theoretical aggregate exposure, not an automatic penalty, but it is the reason to either get proper written consent or use email only. |
| **Runaway recursive cloud bill / budget alerts** | **No for the offline Tauri app itself** | No cloud functions or serverless backend = no self-triggering function bill. It becomes relevant only if the website uses serverless functions, metered APIs, AI calls, or a future cloud sync/backend. If so, remember budget alerts don't stop spend: set hard caps/max instances/concurrency, separate API keys with low limits, and monitor usage. |

### What does not apply

- **The $104,500 Netlify invoice and DDoS bandwidth risk** do not apply to the Tauri executable or the GitHub repo itself; they apply only to a hosted website if it sits on a metered host.
- **Supabase RLS, the public key, and the "1 in 10" figure** do not apply to an offline app with no Supabase/hosted database. If someone asks Claude to "fix the Supabase RLS issue," there is nothing to fix unless a backend exists.
- **TCPA's $500-per-text rule** does not apply if there is no SMS campaign; email waitlists are outside the TCPA autodialer/text rules.
- **The $72,000 recursive AI function bill** does not apply to an offline local app; there is no cloud function to recurse.
- **E-commerce-focused ADA litigation exposure** is minimal for a free desktop utility with no online checkout, though keeping the landing page and app accessible is still worthwhile and low-cost.

### Practical checklist for this project

1. **Website host:** confirm whether the landing page host bills bandwidth overages or enforces free-tier limits; GitHub Pages has a soft 100 GB/month limit and no per-GB invoice, GitHub Releases have no stated bandwidth cap for binaries.
2. **Landing page accessibility:** keyboard test, alt text on screenshots/logos, semantic headings, focus styles, captions/transcripts for any media on the page.
3. **Repo hygiene:** no `.env`, tokens, `service_role`/`sb_secret_` keys, or signing secrets in the public repo; enable GitHub secret scanning/push protection.
4. **Waitlist:** email-only unless you are prepared to collect and document prior express written consent for marketing texts; never use a scraped or pre-checked phone list.
5. **Only if you add cloud features later:** enable RLS on every exposed Supabase table, test with the publishable key, and set hard spending/instance caps rather than relying on budget alerts.

---

### Source list (all retrieved for this check)

1. Reddit r/webdev post on the $104,500 Netlify bill: https://www.reddit.com/r/webdev/comments/1b14bty/netlify_just_sent_me_a_104k_bill_for_a_simple/
2. Hacker News thread on the Netlify bill: https://news.ycombinator.com/item?id=39520776
3. Netlify forum follow-up by the OP: https://answers.netlify.com/t/i-am-the-op-of-that-104k-bill-post-and-i-have-some-follow-up-questions/113472
4. HN comment reporting the waiver: https://news.ycombinator.com/item?id=41336150
5. UsableNet, 2025 lawsuit trends / final 5,114 count: https://blog.usablenet.com/ada-web-lawsuit-trends-2026
6. Seyfarth Shaw, federal website accessibility filings 2025 (3,117): https://www.adatitleiii.com/2026/03/federal-court-website-accessibility-lawsuit-filings-bounce-back-in-2025/
7. UsableNet, 2026 midyear numbers: https://blog.usablenet.com/inside-the-2026-midyear-numbers-where-digital-accessibility-litigation-is-going
8. Supabase RLS documentation: https://supabase.com/docs/guides/database/postgres/row-level-security
9. Supabase, Securing your API: https://supabase.com/docs/guides/api/securing-your-api
10. Supabase API keys documentation: https://supabase.com/docs/guides/getting-started/api-keys
11. Wiz Research, common security risks in vibe-coded apps (1 in 5 organizations): https://www.wiz.io/blog/common-security-risks-in-vibe-coded-apps
12. SupaExplorer January 2026 vendor report (20,052 URLs, 11.04% exposure): https://supaexplorer.com/cybersecurity-insight-report-january-2026
13. HN thread on SupaExplorer report, including Supabase CEO comment: https://news.ycombinator.com/item?id=46662304 and https://news.ycombinator.com/item?id=46676584
14. 47 U.S.C. § 227 (TCPA statute, $500/$1,500 damages): https://www.law.cornell.edu/uscode/text/47/227
15. 47 C.F.R. § 64.1200 (prior express written consent for telemarketing): https://www.law.cornell.edu/cfr/text/47/64.1200
16. FCC consumer guide, "Stop Unwanted Robocalls and Texts": https://www.fcc.gov/consumers/guides/stop-unwanted-robocalls-and-texts
17. The Register, Google Cloud $72,000 bill overnight (Dec 10, 2020): https://www.theregister.com/2020/12/10/google_cloud_over_run/
18. GitHub Pages limits (100 GB/month soft bandwidth, 1 GB site size): https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
19. GitHub large-file/release notes (no stated release bandwidth cap): https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github
