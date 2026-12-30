# FinanceMyADU landing page (After ARV HELOC)

One static page. Actions: "Get Pre-qualified" (opens the pre-qualification modal), call or text (626) 658-3929. The form is the GoHighLevel embed for form ID `cY9CLa5BeXGJlShKDidn`. This page's own code never reads or stores form fields.

## Files
- `index.src.html`: the page source (edit this one)
- `build.mjs`: run `node landing/build.mjs` after every edit. It writes `index.html` and:
  - adds "(ARV)" after every "after renovation" / "after-renovation" in the text
  - joins the last two words of every text block (no orphan words), except the thank-you sentence
  - fails on banned phrases, dollar figures or percentages outside `<article data-scenario>` blocks, the program source company's names, Pat's name outside the footer, a missing "(ARV)", a leftover `{{field}}`, a native form or input, a leftover LendingPad link, leftover "advisor" or "Mortgage Loan Originator" wording, a missing GHL iframe, more than one `form_embed.js`, or a missing thank-you sentence
- `index.html`: built page (do not edit by hand)
- `img/`: Higgsfield-generated 3D illustrations (WebP): hero, four ADU types, two renovation types
- `assets/`: Equal Housing Opportunity logo, favicons

## GoHighLevel form embed
Every "Get Pre-Qualified" button opens `#prequal-modal`. The LeadConnector iframe for form `cY9CLa5BeXGJlShKDidn` and one `form_embed.js` script sit in `#ghl-form-embed` after `<!-- GHL_FORM_EMBED -->`. The modal body is the only scroller; `form_embed.js` may resize the iframe. Directly under the form, the modal links Terms of Use and Privacy Policy. The footer links the same two pages. After a successful GHL submit the page listens for the iframe `postMessage` (`set-sticky-contacts`) and shows the thank-you copy in the modal. On localhost only, `?thanks=1` or `window.fmaduShowPrequalThanks()` shows that state without submitting. If that message cannot be confirmed on the live form, set the GHL form's own on-submit message or redirect to show the same sentence. Do not add site code that reads or stores the form fields. A human should confirm the thank-you with one real submit; do not create extra test leads from this repo.

## Analytics
Google Tag Manager (`GTM-TQ8C7WLM`, in the `page-config` block) loads only after the visitor presses Accept. Clicks are pushed as `apply_click` with `cta_position` (hero, what, examples, advisor, final, sticky, header-call, advisor-call, sticky-call).

## Preview locally
Any static file server pointed at `landing/`, for example the "fmadu-landing" entry in the Claude preview config (port 5181).
