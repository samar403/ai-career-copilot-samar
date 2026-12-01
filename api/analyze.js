import {AnalysisError, analyze} from '../lib/analysis.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.statusCode = 405;
    return res.end(JSON.stringify({error:'Use POST to analyze a resume.'}));
  }
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    res.statusCode = 415;
    return res.end(JSON.stringify({error:'Send a JSON request.'}));
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    res.end(JSON.stringify(await analyze(body)));
  } catch (error) {
    if (error instanceof AnalysisError) {
      res.statusCode = error.status;
      return res.end(JSON.stringify({error:error.message}));
    }
    res.statusCode = error instanceof SyntaxError ? 400 : 500;
    return res.end(JSON.stringify({error:res.statusCode === 400 ? 'Invalid JSON request.' : 'Analysis failed. Please try again.'}));
  }
}
