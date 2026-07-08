/* ── diagnose.js  —  Questionnaire-based diagnosis ── */

let quizAnswers = {};
let currentStep = 0;
const TOTAL = 6;

function initDiagnose() {
  quizAnswers = {};
  currentStep = 0;

  document.querySelectorAll('.q-step').forEach(s => s.classList.remove('active'));
  const first = document.querySelector('.q-step[data-step="0"]');
  if (first) first.classList.add('active');

  updateProgress();
  resetResult();

  document.querySelectorAll('.q-opt').forEach(btn => {
    btn.addEventListener('click', () => handleAnswer(btn));
  });

  document.getElementById('restartQuiz')?.addEventListener('click', () => {
    initDiagnose();
  });
}

function handleAnswer(btn) {
  const key   = btn.dataset.key;
  const val   = btn.dataset.val;
  const score = parseInt(btn.dataset.score);

  quizAnswers[key] = { val, score };

  // Highlight selected
  btn.closest('.q-opts').querySelectorAll('.q-opt').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');

  // Short delay then move to next step
  setTimeout(() => {
    currentStep++;
    updateProgress();
    if (currentStep >= TOTAL) {
      showDiagnosis();
    } else {
      document.querySelectorAll('.q-step').forEach(s => s.classList.remove('active'));
      const next = document.querySelector(`.q-step[data-step="${currentStep}"]`);
      if (next) next.classList.add('active');
    }
  }, 320);
}

function updateProgress() {
  const bar = document.getElementById('quizBar');
  if (bar) bar.style.width = `${((currentStep) / TOTAL) * 100}%`;
}

function showDiagnosis() {
  // Calculate total score (0=good, higher=worse)
  const totalScore = Object.values(quizAnswers).reduce((sum, a) => sum + a.score, 0);
  const maxScore   = TOTAL * 2;
  const healthPct  = Math.round(100 - (totalScore / maxScore) * 100);

  let condition, condCode, actions, kmEst, issues;

  if (healthPct >= 70) {
    condition = 'Safe';    condCode = 0;
    issues  = ['No major issues detected based on your answers'];
    actions = ['Continue monthly tyre pressure checks','Rotate tyres every 10,000 km','Next full inspection in 3 months'];
    kmEst   = '20,000 – 30,000 km remaining';
  } else if (healthPct >= 40) {
    condition = 'Warning'; condCode = 1;
    issues  = buildIssues();
    actions = buildActions(false);
    kmEst   = '5,000 – 15,000 km remaining';
  } else {
    condition = 'Replace'; condCode = 2;
    issues  = buildIssues();
    actions = buildActions(true);
    kmEst   = 'Immediate replacement recommended';
  }

  const colorMap = { Safe:'var(--green)', Warning:'var(--amber)', Replace:'var(--red)' };
  const chipMap  = { Safe:'chip-green',   Warning:'chip-amber',   Replace:'chip-red'   };

  const result = document.getElementById('diagResult');
  result.innerHTML = `
    <div class="diag-score-ring">
      <div class="diag-big-score" style="color:${colorMap[condition]}">${healthPct}%</div>
      <div style="margin-top:8px">
        <span class="chip ${chipMap[condition]}" style="font-size:13px">${condition}</span>
      </div>
      <div class="diag-score-label">Based on your answers</div>
    </div>

    <div class="diag-km">
      <strong>Estimated life:</strong> ${kmEst}
    </div>

    <div class="diag-section">
      <p class="diag-section-title">Issues identified</p>
      <div class="diag-issues">
        ${issues.map(i => `<div class="diag-issue"><span>•</span><span>${i}</span></div>`).join('')}
      </div>
    </div>

    <div class="diag-section">
      <p class="diag-section-title">Recommended actions</p>
      <div class="diag-actions">
        ${actions.map((a,i) => `
          <div class="diag-action">
            <div class="diag-action-num">${i+1}</div>
            <div>${a}</div>
          </div>`).join('')}
      </div>
    </div>

    <button class="ghost-btn" id="diagAskAI" style="margin-top:.5rem">
      <i class="ti ti-robot"></i> Ask TyreAI about this
    </button>`;

  document.getElementById('diagAskAI')?.addEventListener('click', () => {
    switchPage('ai');
    const summary = `Based on my questionnaire answers, my tyre health score is ${healthPct}% (${condition}). Key issues: ${issues.join(', ')}. What should I do?`;
    document.getElementById('chatInput').value = summary;
    document.getElementById('chatInput').focus();
  });
}

function buildIssues() {
  const issues = [];
  const a = quizAnswers;
  if (a.handling?.score >= 1)   issues.push('Vehicle pulling — possible alignment or pressure issue');
  if (a.vibration?.score >= 1)  issues.push('Steering vibration — possible balancing or wear issue');
  if (a.lastCheck?.score >= 1)  issues.push('Tyres overdue for inspection or rotation');
  if (a.braking?.score >= 1)    issues.push('Reduced braking performance — reduced grip');
  if (a.damage?.score >= 1)     issues.push('Visible damage detected — cracks or bulges');
  if (a.roads?.score >= 1)      issues.push('Rough road usage accelerates tyre wear');
  return issues.length ? issues : ['Mild wear detected — monitor regularly'];
}

function buildActions(urgent) {
  const actions = [];
  const a = quizAnswers;
  if (urgent)                    actions.push('Get tyres inspected at a service centre immediately');
  if (a.damage?.score >= 2)      actions.push('Do not drive — bulge detected. Call roadside assistance');
  if (a.braking?.score >= 1)     actions.push('Avoid highway speeds until tyres are inspected');
  if (a.pressure?.score >= 1 || a.handling?.score >= 1)
                                  actions.push('Check and correct tyre pressure to 32 PSI');
  if (a.vibration?.score >= 1)   actions.push('Get wheel balancing done at nearest tyre shop');
  if (a.lastCheck?.score >= 1)   actions.push('Book a tyre rotation and alignment check');
  actions.push('Check tread depth with a coin test or depth gauge');
  return actions.slice(0, 4);
}

function resetResult() {
  const result = document.getElementById('diagResult');
  if (result) result.innerHTML = `
    <div class="diag-empty">
      <i class="ti ti-stethoscope"></i>
      <p>Your diagnosis will appear here as you answer the questions</p>
    </div>`;
}
