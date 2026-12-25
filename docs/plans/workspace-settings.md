# Workspace settings

## Goal

Let visitors personalize Jobify and manage resumes and application tracking from one workspace section.

## Approach

- Store a display name, selected color palette and a small profile image in the current browser.
- Reuse the existing resume upload and deletion flow. Keep the list of uploaded resumes in the current page session.
- Link to the existing application tracker, which already stores statuses on this device.
- Keep first-run browsing available without an account.

## Risks

Browser preferences and tracker entries are visible to other people using the same browser. Resume sessions are not restored after a page reload. Account sign-in and cross-device synchronization are outside this implementation.

## Done criteria

Preferences can be changed and reset, resumes can be added and removed during the session, and the tracker remains reachable. Verify keyboard navigation, mobile layout, lint, types and tests.
