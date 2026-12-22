# Resume Improvement Tips

## Goal

After a resume is uploaded, show three practical, concise suggestions that help the user improve the document without sending extra resume data to an external service.

## Approach

- Render a small accessible tips panel in the skill review state, after upload and before matching.
- Keep advice general and actionable because the current extraction profile does not evaluate resume writing quality.
- Reuse the panel for the sample profile and keep it out of the initial upload state.

## Risks

- Avoid presenting generic advice as personalized critique.
- Keep the panel short and distinct from skill matching.

## Done criteria

- The panel appears after a successful upload or sample profile selection.
- It contains exactly three concise resume/CV improvement tips.
- Copy is keyboard/screen-reader accessible and uses existing design tokens.
- Lint, typecheck, and tests pass.
