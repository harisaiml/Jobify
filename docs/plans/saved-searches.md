# v1.1: Saved searches

## Goal

Let people return to a job search on the same device without uploading their resume again.

## Approach

- Save a user named search only when the person chooses to save it.
- Store reviewed skills, minimum match and remote filter in browser storage. Do not store the resume, name or resume ID.
- Show saved searches on the landing page and let people open or remove them.
- Validate stored entries and handle unavailable storage gracefully. Limit the list to ten.

## Risks

Skills remain on the device until removed; shared devices may expose them to other users. Browser storage can be cleared or unavailable. Explain both limits in the interface.

## Done criteria

- A search can be saved, reopened after reload and removed.
- Reopened searches use the saved filters and skills to find current listings.
- Demo profiles cannot be saved as real searches.
- Email alerts, additional sources and the unknown skill review queue remain separate roadmap tasks.
