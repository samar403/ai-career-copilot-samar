import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyze, finalize} from '../lib/analysis.js';

const input = {
  resume:'Built a REST API using Node.js for a campus events project.',
  jobDescription:'Backend intern. Required: Node.js and SQL. Preferred: Docker.',
};
const report = {
  summary:'You have backend development experience.',
  requirements:[
    {term:'Node.js', importance:'required', status:'matched', evidence:'Built a REST API using Node.js'},
    {term:'SQL', importance:'required', status:'matched', evidence:'Wrote production SQL queries'},
    {term:'Docker', importance:'preferred', status:'missing', evidence:''},
    {term:'Kubernetes', importance:'required', status:'missing', evidence:''},
    {term:'node.js', importance:'required', status:'missing', evidence:''},
  ],
  improvements:[{action:'Name your framework.', example:'Built a Node.js API for campus events.'}],
};

test('uses the posting, deduplicates requirements and rejects invented evidence', () => {
  const result = finalize(report, input.resume, input.jobDescription);
  assert.equal(result.ats_score, 40);
  assert.deepEqual(result.missing_keywords, ['SQL','Docker']);
  assert.equal(result.requirements[1].evidence, '');
});

test('credits partial matches at half weight and handles no requirements', () => {
  const partial = {...report.requirements[0], status:'partial'};
  assert.equal(finalize({...report, requirements:[partial]}, input.resume, input.jobDescription).ats_score, 50);
  assert.equal(finalize({...report, requirements:[]}, input.resume, input.jobDescription).ats_score, null);
});

test('sends the key only in the upstream header and requests structured JSON', async () => {
  const result = await analyze(input, {
    env:{GEMINI_API_KEY:'fixture-key'},
    fetcher:async (url, options) => {
      assert.match(url, /gemini-3\.5-flash-lite:generateContent$/);
      assert.equal(options.headers['x-goog-api-key'], 'fixture-key');
      assert.equal(options.body.includes('fixture-key'), false);
      const body = JSON.parse(options.body);
      assert.match(body.systemInstruction.parts[0].text, /EXAMPLE 2/);
      assert.equal(body.generationConfig.responseMimeType, 'application/json');
      assert.equal(JSON.parse(body.contents[0].parts[0].text).resume, input.resume);
      return Response.json({candidates:[{finishReason:'STOP', content:{parts:[{thought:true,text:'ignore'}, {text:JSON.stringify(report)}]}}]});
    },
  });
  assert.equal(result.prompt_version, 'v3');
  assert.match(result.improvements[0].example, /^Verify before using: /);
  assert.equal(result.ats_score, 40);
});

test('rejects bad inputs before calling Gemini', async () => {
  await assert.rejects(analyze({...input, resume:{trim:1}}, {env:{}}), {status:400});
  await assert.rejects(analyze({...input, version:'constructor'}, {env:{}}), {status:400});
  await assert.rejects(analyze(input, {env:{}}), {status:503});
});

test('reports quota exhaustion and invalid model JSON', async () => {
  const env = {GEMINI_API_KEY:'fixture-key'};
  await assert.rejects(analyze(input, {env, fetcher:async () => new Response(null, {status:429})}), {status:429});
  const wrong = {candidates:[{finishReason:'STOP', content:{parts:[{text:'broken JSON'}]}}]};
  await assert.rejects(analyze(input, {env, fetcher:async () => Response.json(wrong)}), {status:502});
});

test('keeps both prompt versions selectable and handles a timeout', async () => {
  const env = {GEMINI_API_KEY:'fixture-key'};
  const result = await analyze({...input, version:'v1'}, {
    env,
    fetcher:async (_url, options) => {
      assert.doesNotMatch(JSON.parse(options.body).systemInstruction.parts[0].text, /EXAMPLE 2/);
      return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(report)}]}}]});
    },
  });
  assert.equal(result.prompt_version, 'v1');
  await assert.rejects(analyze(input, {env, fetcher:async () => { throw new DOMException('timeout', 'TimeoutError'); }}), {status:504});
});
