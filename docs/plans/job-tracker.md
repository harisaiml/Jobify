# Job bookmarks and application tracking

## Goal

Let people save a role from search results and track their application progress on the same device.

## Approach

- Save a listing snapshot only when the person chooses to bookmark it.
- Show saved roles on the home page and link to them from search results.
- Let people move each role through Saved, Applied, Interview, Offer and Closed, reopen the listing, or remove it.
- Store only listing details and the selected status in browser storage. Keep the list bounded and validate stored entries.
- Keep demo listings out of the tracker. Handle unavailable browser storage with a clear message.

## Risks

Browser storage can be cleared or shared with other people using the device. Listings may expire, so saved links can stop working. Status changes are manual and do not submit applications.

## Done criteria

- A real result can be saved once, viewed after reload, updated and removed.
- Saved roles remain visible even when a listing disappears from search results.
- The interface works at mobile and desktop widths with keyboard access.
