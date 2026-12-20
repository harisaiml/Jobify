# M1 Resume Pipeline

## Goal

Accept pasted resume text or a PDF/DOCX, extract readable text, remove direct identifiers before model processing, and return a typed profile with skills the user can review.

## Approach

1. Validate file size and inspect magic bytes before selecting a parser.
2. Parse PDFs and DOCX files on the server; support pasted text directly.
3. Remove email, phone, and street address data before skill extraction.
4. Use structured output with a Zod schema for name, headline, skills, and evidence.
5. Keep raw resume text out of logs and encrypt the complete payload before database storage.
6. Save an encrypted profile and original resume text in the selected Supabase project; allow the user to persist skill edits and hard-delete the row.

## Review screen design

- **Colors:** paper `#F5F3EE`, white `#FFFFFF`, lime `#C4F04D`, pink `#FF7A9C`, purple `#7A4DFF`, black `#000000`.
- **Type:** Archivo Black for the headline and panel titles; Space Mono for instructions, fields, buttons, and skills.
- **Layout:** a top brand bar, then a two-column hero with upload/text entry on the left and a pink bordered file card on the right. After extraction, the right panel becomes an editable skill list.
- **Alignment:** left aligned copy and controls; center the file icon and short empty-state prompt inside its drop area.
- **Principle:** make the user's next action visible, then replace upload chrome with the skills they can review.
- **Wireframe:** `NAV | JOBIFY` → `COPY + FORM | PINK FILE PANEL` → on success `COPY + FORM | EDITABLE SKILLS`.
- **Critique:** the large progress/status panel from M0 is useful during scaffold setup but adds noise in the upload flow, so replace it with the file drop panel.

## Risks

- Regex redaction can miss unusual addresses or phone formats; users need an extraction preview.
- Scanned PDFs have no text layer; OCR is outside this slice and must fall back to pasted text.
- Skill extraction requires a configured server key and costs per request.
- Local persistence verification needs the configured storage connection and extraction key in `.env.local`.

## Done criteria

- PDF, DOCX, and text parsing enforce the 5 MB file cap and inspect signatures.
- PII stripping runs before every LLM call.
- Structured output is Zod-validated, with no raw resume text in logs.
- Resume upload, editable skills, persistence, deletion, and required tests pass before M1 is complete.
