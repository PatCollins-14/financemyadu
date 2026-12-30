# FinanceMyADU landing page (After ARV HELOC)

One static page. Actions: "Get Pre-qualified" (opens the pre-qualification modal), call or text (626) 658-3929. The form itself is a GoHighLevel embed that is still a placeholder. This page's own code never reads or stores form fields.

## Files
- `index.src.html`: the page source (edit this one)
- `build.mjs`: run `node landing/build.mjs` after every edit. It writes `index.html` and:
  - adds "(ARV)" after every "after renovation" / "after-renovation" in the text
  - joins the last two words of every text block (no orphan words), except the thank-you sentence
  - fails on banned phrases, dollar figures or percentages outside `<article data-scenario>` blocks, the program source company's names, Pat's name outside the footer, a missing "(ARV)", a leftover `{{field}}`, a native form or input, a leftover LendingPad link, leftover "loan advisor" wording, a missing GHL placeholder, or a missing thank-you sentence
- `index.html`: built page (do not edit by hand)
- `img/`: Higgsfield-generated 3D illustrations (WebP): hero, four ADU types, two renovation types
- `assets/`: Equal Housing Opportunity logo, favicons

## GoHighLevel form embed
Every "Get Pre-Qualified" button opens `#prequal-modal`. Paste the LeadConnector embed into `landing/index.src.html` at the comment `<!-- GHL_FORM_EMBED: paste iframe/script here -->` inside `#ghl-form-embed`, replacing the "Form coming soon" stand-in. Typical embed:

```html
<iframe src="https://api.leadconnectorhq.com/widget/form/FORM_ID" style="width:100%;height:100%;border:none" id="inline-FORM_ID" data-layout="{'id':'INLINE'}" data-trigger-type="alwaysShow" data-activation-type="alwaysActivated" data-deactivation-type="neverDeactivate" data-form-name="FinanceMyADU pre-qualification" data-height="undefined" data-layout-iframe-id="inline-FORM_ID" data-form-id="FORM_ID" title="FinanceMyADU pre-qualification"></iframe>
<script src="https://link.msgsndr.com/js/form_embed.js"></script>
```

Then run `node landing/build.mjs`. After a successful GHL submit the page listens for the iframe `postMessage` (`set-sticky-contacts`) and shows: "Check your inbox, and your spam folder, for your next 3 steps." If that message cannot be confirmed on the live form, set the GHL form's own on-submit message or redirect to show the same sentence. Do not add site code that reads or stores the form fields.

## Analytics
Google Tag Manager (`GTM-TQ8C7WLM`, in the `page-config` block) loads only after the visitor presses Accept. Clicks are pushed as `apply_click` with `cta_position` (hero, what, examples, advisor, final, sticky, header-call, advisor-call, sticky-call).

## Preview locally
Any static file server pointed at `landing/`, for example the "fmadu-landing" entry in the Claude preview config (port 5181).
