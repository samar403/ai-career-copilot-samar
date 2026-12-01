const find = id => document.getElementById(id);
const form = find('analysis');
const resume = find('resume');
const job = find('job');
const status = find('status');
const result = find('result');
const analyzeButton = find('analyze');
const sample = find('sample');
const clear = find('clear');
const print = find('print');

const demo = {
  resume: 'Computer Science undergraduate\nBuilt a REST API in Node.js for a campus events project.\nWrote SQL queries for a course assignment.\nUsed Git and peer code reviews on a group project.',
  jobDescription: 'Junior backend internship. Required: Node.js, REST APIs, and SQL database design. Preferred: Docker.',
  report: {
    ats_score:71,
    summary:'Your events project shows Node.js and REST API experience. SQL coursework gives you a starting point for showing database design.',
    requirements:[
      {term:'Node.js', importance:'required', status:'matched', evidence:'Built a REST API in Node.js for a campus events project.'},
      {term:'REST APIs', importance:'required', status:'matched', evidence:'Built a REST API in Node.js for a campus events project.'},
      {term:'SQL database design', importance:'required', status:'partial', evidence:'Wrote SQL queries for a course assignment.'},
      {term:'Docker', importance:'preferred', status:'missing', evidence:''},
    ],
    improvements:[
      {action:'Put the campus events project near the top and name the stack.', example:'Built a Node.js REST API for a campus events project.'},
      {action:'Add the tables and relationships you designed if your SQL assignment covered them.', example:'Designed [verified tables and relationships] for a course database.'},
    ],
  },
};

function updateCounts() {
  find('resume-count').textContent = resume.value.length.toLocaleString('en') + ' / 18,000';
  find('job-count').textContent = job.value.length.toLocaleString('en') + ' / 12,000';
}

function setStatus(message, error = false) {
  status.textContent = message;
  status.classList.toggle('error', error);
}

function hideReport() {
  result.hidden = true;
  print.hidden = true;
  find('empty').hidden = false;
}

function listItem(title, detail) {
  const item = document.createElement('li');
  const heading = document.createElement('strong');
  heading.textContent = title;
  item.append(heading);
  if (detail) {
    const description = document.createElement('span');
    description.textContent = detail;
    item.append(description);
  }
  return item;
}

function renderReport(report, isDemo = false) {
  find('score').textContent = report.ats_score === null ? 'Unavailable' : report.ats_score + ' / 100';
  const meter = find('meter');
  meter.hidden = report.ats_score === null;
  if (!meter.hidden) meter.value = report.ats_score;
  find('meta').textContent = isDemo ? 'Illustrative sample · no API call' : report.model + ' · prompt ' + report.prompt_version;
  find('summary').textContent = report.summary;
  const labels = {matched:'Matched', partial:'Partial match', missing:'Missing'};
  const requirements = report.requirements.map(item => (
    listItem(item.term + ' · ' + labels[item.status], item.importance + (item.evidence ? ' · “' + item.evidence + '”' : ''))
  ));
  find('requirements').replaceChildren(...(requirements.length ? requirements : [listItem('No specific requirements could be identified.')]));
  const improvements = report.improvements.map(item => listItem(item.action, item.example));
  find('improvements').replaceChildren(...(improvements.length ? improvements : [listItem('No edits suggested.')]));
  find('empty').hidden = true;
  result.hidden = false;
  print.hidden = false;
  setStatus(isDemo ? 'Sample report. Select Analyze resume to run Gemini on these inputs.' : '');
  find('result-title').focus();
}

resume.addEventListener('input', updateCounts);
job.addEventListener('input', updateCounts);
sample.addEventListener('click', () => {
  resume.value = demo.resume;
  job.value = demo.jobDescription;
  updateCounts();
  renderReport(demo.report, true);
});
clear.addEventListener('click', () => {
  form.reset();
  updateCounts();
  hideReport();
  setStatus('Your report will appear here.');
  resume.focus();
});
print.addEventListener('click', () => window.print());

form.addEventListener('submit', async event => {
  event.preventDefault();
  const input = {resume:resume.value, jobDescription:job.value, version:find('version').value};
  const controls = [analyzeButton, sample, clear, resume, job, find('version')];
  controls.forEach(control => control.disabled = true);
  hideReport();
  find('result-title').focus();
  setStatus('Gemini is comparing your resume with the job description…');
  try {
    const response = await fetch('/api/analyze', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(input),
    });
    const report = await response.json();
    if (!response.ok) throw new Error(report.error);
    renderReport(report);
  } catch (error) {
    setStatus(error instanceof SyntaxError ? 'The server returned an unexpected response.' : error.message || 'Analysis failed. Please try again.', true);
  } finally {
    controls.forEach(control => control.disabled = false);
  }
});
