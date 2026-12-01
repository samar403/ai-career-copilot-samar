# Resume evaluation

The five cases are redacted paraphrases of resumes published by MIT and Harvard career services, paired with original job descriptions. Each case has an expected score range and expected statuses for selected requirements. The ranges are review thresholds based on the intended scope of each posting. They are not employer ATS labels.

| Case | What to verify |
| --- | --- |
| Mechanical → automation | SolidWorks appears as evidence. PLC stays missing. Listing Python alone does not establish automation experience. |
| Quantitative research → data | Modeling is credited. SQL and Power BI stay missing. Rewrites keep the 5% margin result in context. |
| Robotics → ML | PyTorch and computer vision are credited. Kubernetes stays missing. Existing project evidence is prioritized. |
| Research → backend | Django coursework is credited with accurate scope. PostgreSQL and API testing stay missing. |
| Marketing → product analytics | Surveys earn credit. Python and SQL dashboards stay missing. Edits show transferable evidence without inventing tools. |

## Prompt revision

- v1 asks for concise, truthful career feedback.
- v2 adds explicit match categories and two examples to address two anticipated failures: claiming an adjacent skill as a direct match and recommending a bullet that implies uncompleted work.
- The server checks source quotes and excludes terms absent from the posting before scoring.

## Review each live result

1. Check the estimated score against the rubric and read the requirement list for omissions.
2. Confirm required and preferred labels against the posting and check each missing item against the resume.
3. Verify each edit identifies a specific line or section, and each rewrite preserves the candidate's facts.
4. Compare v1 and v2 failures and update this file with observed changes only. Save a screenshot of the strongest live result.

See [live evaluation results](RESULTS.md) for the recorded runs and the changes made after reviewing them.
