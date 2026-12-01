# RoleFit — AI Career Copilot

RoleFit helps students and early-career tech applicants tailor a resume to a specific job. It shows which requirements the resume supports, where it has gaps, and which edits to make first.

## Run locally

Requires Node.js 24. It has no npm dependencies.

1. Run `npm start` and open http://127.0.0.1:3000.
2. **Try a sample** shows an explicitly marked example report without a key.
3. For live results, create a key in [Google AI Studio](https://aistudio.google.com/api-keys), copy `.env.example` to `.env.local`, fill in `GEMINI_API_KEY` there, and restart. Keep the value out of Git and chat.

## Deploy to Vercel

Import this GitHub repository into Vercel with the **Other** preset. In the project’s **Settings → Environment Variables**, save `GEMINI_API_KEY` as a Production secret. Deploy or redeploy after saving it. Open the production URL in a private window, select **Try a sample**, then select **Analyze resume**. A successful live report shows the Gemini model and prompt version beneath the score.

The browser calls `/api/analyze`, and the server calls Gemini. Resume text and the job posting are sent to Gemini for analysis. Use redacted resumes, especially with the Gemini free tier. The app does not save documents or reports. The default model is `gemini-3.5-flash-lite`, configurable as `GEMINI_MODEL`.

## Prompt and scoring

`lib/prompt.js` contains the role, task, format and rules. The baseline (v1) requests general feedback. v2 adds few-shot examples and explicit evidence and match criteria. The default (v3) labels grounded edits and suggestions that require future work. All three are selectable under **Prompt settings**. **Print / Save PDF** exports the report through the browser.

Gemini returns JSON. The server checks that requirements appear in the posting and that supporting quotes appear in the resume. The estimated ATS match score weights required items twice as heavily as preferred items. Matched requirements get full credit and partial matches get half credit.

## Tests and evaluation

- `npm test` covers output validation, score calculation, prompt selection and API error handling using mock responses.
- `npm run evaluate -- v3` calls Gemini on five anonymized, paraphrased public resume samples. `npm run evaluate -- v1 v2 v3` compares the prompt versions. The JSON report records score ranges and expected keyword statuses so you can review each result.
- Read the suggested edits for specificity and check any rewritten bullet for invented skills or metrics. Take submission screenshots from a successful live run.

The samples are linked individually in `evaluation/cases.json`. See `evaluation/README.md` for the review rubric.

## Submission notes

**Prompt style:** Few-shot, evidence-based career coach for students and early-career tech applicants.

**Description:** RoleFit compares a resume with a specific job posting and uses Gemini to produce a match estimate, requirements with supporting evidence, and targeted edits. The report can be saved as a PDF.

**AI usage:** I used ChatGPT to build the app and refine the prompt, scoring rules, and evaluation cases.
