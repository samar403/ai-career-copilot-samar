# Live Gemini evaluation

Tested on December 1, 2026 using the deployed RoleFit UI and Gemini 3.5 Flash-Lite. Each prompt version analyzed five anonymized, paraphrased public resume samples. The expected ranges and selected keyword statuses are in [cases.json](cases.json), and the displayed results are in [live-results.json](live-results.json).

| Resume → target role | v1 baseline | v2 evidence-based | v3 labeled edits |
| --- | ---: | ---: | ---: |
| Mechanical engineering → automation intern | 0 | 64 | 64 |
| Quantitative research → data analyst intern | 0 | 57 | 57 |
| Robotics → machine learning intern | 0 | 86 | 86 |
| CS research → junior backend developer | 29 | 29 | 29 |
| Marketing → product analytics intern | 29 | 57 | 57 |
| Cases meeting the score and keyword checks | 1/5 | 5/5 | 5/5 |

The checks require a score within the case's expected range, correct match statuses for selected requirements, and at least one suggested edit. Scores estimate coverage of each posting's requirements.

## What changed

- **v1 to v2.** The baseline omitted usable resume quotes for several skills, including SolidWorks and PyTorch. RoleFit rejects unsupported matches before scoring. The evidence-based prompt required a verbatim quote for every full or partial match and restored credit for these skills.
- **v2 to v3.** Some v2 examples implied experience the resume did not establish, including Python automation. One example combined separate survey and profitability work. v3 explicitly preserves the original context and labels suggestions **Use now** or **After completing**. All 14 v3 suggestions used one of these labels. The marketing rewrite kept the survey count and omitted the unsupported profitability claim.
- **Remaining limitation.** The checks cover these five cases. They do not establish that every future Gemini rewrite will preserve every detail. Applicants should verify any suggested bullet before using it.
