import {readFile, writeFile} from 'node:fs/promises';
import {analyze} from '../lib/analysis.js';
import {PROMPTS} from '../lib/prompt.js';

const versions = process.argv.slice(2);
if (!versions.length || versions.some(version => !Object.hasOwn(PROMPTS, version))) {
  console.error('Usage: npm run evaluate -- v3  (or v1 v2 v3 to compare)');
  process.exit(1);
}
if (!process.env.GEMINI_API_KEY?.trim()) {
  console.error('Live evaluation needs GEMINI_API_KEY in the environment or .env.local.');
  process.exit(1);
}
const cases = JSON.parse(await readFile(new URL('../evaluation/cases.json', import.meta.url), 'utf8'));
const results = [];
for (const version of versions) {
  for (const {id, resume, jobDescription, scoreRange, expected} of cases) {
    try {
      const report = await analyze({resume, jobDescription, version});
      const checks = Object.entries(expected).map(([term, statuses]) => {
        const observed = report.requirements.find(item => item.term.toLowerCase().includes(term.toLowerCase()))?.status ?? null;
        return {term, expected:statuses, observed, pass:statuses.includes(observed)};
      });
      const scoreInRange = report.ats_score !== null && report.ats_score >= scoreRange[0] && report.ats_score <= scoreRange[1];
      const passed = scoreInRange && checks.every(check => check.pass) && report.improvements.length > 0;
      results.push({id, version, scoreRange, scoreInRange, checks, passed, report});
      console.log(version + ' ' + id + ' ' + report.ats_score + ' ' + (passed ? 'PASS' : 'REVIEW'));
    } catch (error) {
      results.push({id, version, error:error.message, passed:false});
      console.log(version + ' ' + id + ' ERROR ' + error.message);
    }
  }
}
const filename = 'run-' + new Date().toISOString().replaceAll(':', '-') + '.json';
await writeFile(new URL('../evaluation/' + filename, import.meta.url), JSON.stringify(results, null, 2) + '\n');
console.log('Review actionability and rewrites in evaluation/' + filename);
if (results.some(item => !item.passed)) process.exitCode = 1;
