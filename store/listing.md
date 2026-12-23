# Chrome Web Store listing

Text to paste into the [developer dashboard](https://chrome.google.com/webstore/devconsole).

## Store listing

**Name:** Edit Lens for Lokalise

**Summary** (max 132 characters):
> See what changed in a closed Lokalise task, key by key, with post-edit effort scores on every task card.

**Category:** Workflow & Planning

**Language:** English

**Description:**

```
See what your reviewers and translators actually changed.

Edit Lens adds post-edit effort to the Tasks page of your Lokalise projects. Every closed task shows its TER and chrF scores, and "View changes" opens a side panel with each edited key as a red and green diff, like a pull request for translations.

FEATURES
• TER and chrF on every closed task card
• Key-by-key diff, inline or split, including plural forms and source changes
• Who wrote the final text, and the AI score of the text they started from
• Where the edits came from: AI, machine translation, translation memory and more
• A list of all closed tasks, with search, filters and scores
• Language overview for tasks with many languages
• Search, filter, sort by most edited, and export to CSV
• Light and dark theme

WHAT YOU NEED
• A read-only Lokalise API token from a user with access to the project
• Post-edit scoring available in your Lokalise team

PRIVATE BY DESIGN
• Your browser talks directly to Lokalise. There is no other server.
• The extension only reads. It can't change your projects.
• No analytics, no tracking.
• Open source: https://github.com/afranzi/edit-lens-for-lokalise

Not affiliated with, endorsed or sponsored by Lokalise. Lokalise is a trademark of its owner.
```

## Graphics

| Asset | Size | Status |
|---|---|---|
| Store icon | 128x128 PNG | `extension/icons/128.png` |
| Screenshots | 1280x800 | `store/screenshots/`, taken from the demo with invented data. Replace with the real Tasks page before submitting |
| Small promo tile | 440x280 PNG | `store/promo-small-440x280.png` |

## Privacy practices tab

**Single purpose:**
> Shows what changed in closed Lokalise tasks, and how much editing they needed, on the Lokalise Tasks page.

**Permission justification: `storage`:**
> Saves the user's Lokalise API token, the name and email it belongs to, and display settings, on the user's computer.

**Permission justification: host permissions:**
> `https://api.lokalise.com/*` is the Lokalise API, from which the extension reads tasks and edit metrics with the user's own token. `https://app.lokalise.com/tasks/*` is the only page where it runs, to show those metrics on the task cards.

**Remote code:** No, I am not using remote code.

**Data usage:** the extension handles these, only between the user's browser and Lokalise. Tick:
- Personally identifiable information (names and email from Lokalise)
- Authentication information (the API token)
- Website content (translation texts)

Then tick all three certifications.

**Privacy policy URL** (works once the repo is public):
> https://github.com/afranzi/edit-lens-for-lokalise/blob/main/PRIVACY.md

**Notes for the reviewer:** the extension needs a Lokalise account with closed, scored tasks. Give the reviewer a test account in the dashboard's Test instructions tab, or point them to a video.

## Before submitting
- [ ] Repo is public, so the privacy policy link works
- [ ] Lokalise brand team is fine with the name "for Lokalise"
- [ ] Screenshots from the real page, without customer content
- [ ] Test account for the reviewer
