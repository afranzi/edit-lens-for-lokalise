# Privacy policy

_Edit Lens for Lokalise. Last updated: 22 December 2026._

**Edit Lens has no server. The developer receives none of your data, and nothing is sold or shared.** Your browser talks directly to Lokalise with your own API token.

## What the extension does
It runs only on `https://app.lokalise.com/tasks/*`. There it reads the task links and labels on the page, asks the Lokalise API for the edit metrics of those tasks, and shows them on the page.

## What it handles
- **Your Lokalise API token**, which you paste in the settings.
- **Your name and email in Lokalise**, to show whose token is connected.
- **Task content from Lokalise**: key names, source and translated texts, scores, and the names of authors and assignees. It is held in memory while you view it.

## What it stores
In Chrome's local storage, on your computer only: the token, the name and email that belong to it, and your display settings. They aren't encrypted, so use a read-only token. They aren't synced. Task content is never stored, unless you export a CSV file yourself.

**Remove token** in the settings deletes the token, name and email. Uninstalling the extension deletes everything.

## What it sends
Requests go only to `https://api.lokalise.com`, with your token, and only read data. There are no analytics, tracking, ads or third-party code.

## Permissions
- `storage`: to save the token and your settings.
- `https://api.lokalise.com/*`: to read tasks and edit metrics.
- Access to `https://app.lokalise.com/tasks/*`: to show them on the Tasks page.

## Contact
Questions or concerns: open an issue at <https://github.com/afranzi/edit-lens-for-lokalise/issues>.
