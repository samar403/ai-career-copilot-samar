import {DEFAULT_PROMPT, PROMPTS, schema} from './prompt.js';

export class AnalysisError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const normalize = text => text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const isText = value => typeof value === 'string' && value.trim().length > 0;
const invalidResponse = () => new AnalysisError(502, 'Gemini returned an incomplete report. Please try again.');

export function finalize(report, resume, jobDescription) {
  if (!isText(report?.summary) || !Array.isArray(report.requirements) || !Array.isArray(report.improvements)) {
    throw invalidResponse();
  }

  const posting = normalize(jobDescription);
  const resumeText = normalize(resume);
  const seen = new Set();
  const requirements = [];

  for (const item of report.requirements.slice(0, 10)) {
    if (!isText(item?.term) || !['required','preferred'].includes(item.importance)
        || !['matched','partial','missing'].includes(item.status) || typeof item.evidence !== 'string') {
      throw invalidResponse();
    }
    const term = normalize(item.term);
    if (!posting.includes(term) || seen.has(term)) continue;
    seen.add(term);
    const evidence = normalize(item.evidence);
    const hasEvidence = evidence && resumeText.includes(evidence);
    const status = item.status !== 'missing' && hasEvidence ? item.status : 'missing';
    requirements.push({
      term:item.term.trim(), importance:item.importance, status,
      evidence:status === 'missing' ? '' : item.evidence.trim(),
    });
  }

  const improvements = report.improvements.slice(0, 3).map(item => {
    if (!isText(item?.action) || !isText(item?.example)) throw invalidResponse();
    return {action:item.action.trim(), example:item.example.trim()};
  });
  let earned = 0;
  let possible = 0;
  for (const item of requirements) {
    const weight = item.importance === 'required' ? 2 : 1;
    possible += weight;
    earned += weight * ({matched:1, partial:0.5, missing:0}[item.status]);
  }
  return {
    ats_score: possible ? Math.round(100 * earned / possible) : null,
    summary: report.summary.trim(),
    requirements,
    missing_keywords: requirements.filter(item => item.status === 'missing').map(item => item.term),
    improvements,
  };
}

export async function analyze(body, {fetcher = fetch, env = process.env} = {}) {
  const resume = typeof body?.resume === 'string' ? body.resume.trim() : '';
  const jobDescription = typeof body?.jobDescription === 'string' ? body.jobDescription.trim() : '';
  const version = body?.version ?? DEFAULT_PROMPT;

  if (!isText(resume) || !isText(jobDescription) || resume.length < 30 || jobDescription.length < 30) {
    throw new AnalysisError(400, 'Enter at least 30 characters in each field.');
  }
  if (resume.length > 18000 || jobDescription.length > 12000) {
    throw new AnalysisError(400, 'Shorten the resume to 18,000 characters and the job description to 12,000 characters.');
  }
  if (typeof version !== 'string' || !Object.hasOwn(PROMPTS, version)) {
    throw new AnalysisError(400, 'Unknown prompt version.');
  }
  const key = env.GEMINI_API_KEY?.trim();
  if (!key) throw new AnalysisError(503, 'Live analysis is unavailable until GEMINI_API_KEY is configured on the server.');
  const model = env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';

  let response;
  try {
    response = await fetcher(endpoint, {
      method:'POST',
      signal:AbortSignal.timeout(30000),
      headers:{'content-type':'application/json', 'x-goog-api-key':key},
      body:JSON.stringify({
        systemInstruction:{parts:[{text:PROMPTS[version]}]},
        contents:[{role:'user', parts:[{text:JSON.stringify({resume, job_description:jobDescription})}]}],
        generationConfig:{responseMimeType:'application/json', responseJsonSchema:schema, maxOutputTokens:4096},
      }),
    });
  } catch (error) {
    if (error.name === 'TimeoutError') throw new AnalysisError(504, 'Gemini took too long. Please try again.');
    throw new AnalysisError(502, 'Could not reach Gemini. Please try again.');
  }

  if (response.status === 429) throw new AnalysisError(429, 'Gemini’s usage limit was reached. Retry later or check the project quota.');
  if ([400, 401, 403, 404].includes(response.status)) {
    throw new AnalysisError(502, 'Gemini rejected the request. Check the server API key and model configuration.');
  }
  if (!response.ok) throw new AnalysisError(502, 'Gemini is temporarily unavailable. Please try again.');

  try {
    const data = await response.json();
    const candidate = data.candidates?.[0];
    if (candidate?.finishReason !== 'STOP') throw invalidResponse();
    const output = candidate.content.parts.filter(part => !part.thought).map(part => part.text || '').join('');
    const report = finalize(JSON.parse(output), resume, jobDescription);
    if (version === 'v3') {
      for (const edit of report.improvements) {
        if (!/^(Use now|After completing): /.test(edit.example)) {
          edit.example = 'Verify before using: ' + edit.example;
        }
      }
    }
    return {...report, model, prompt_version:version};
  } catch (error) {
    if (error instanceof AnalysisError) throw error;
    throw invalidResponse();
  }
}
