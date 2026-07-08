/* ── monitor.js  —  Live Monitor page ── */

const DEFAULTS = {
  FL: { tread_depth:5.2, pressure:32, temperature:38, age_years:2, wear_pattern:0, vibration:2, km_driven:48200 },
  FR: { tread_depth:4.8, pressure:30, temperature:40, age_years:2, wear_pattern:0, vibration:2, km_driven:48200 },
  RL: { tread_depth:3.1, pressure:28, temperature:42, age_years:3, wear_pattern:2, vibration:3, km_driven:48200 },
  RR: { tread_depth:2.4, pressure:26, temperature:45, age_years:3, wear_pattern:2, vibration:4, km_driven:48200 },
};

function statusClass(code) {
  return code === 0 ? 'chip-green' : code === 1 ? 'chip-amber' : 'chip-red';
}
function fillClass(code) {
  return code === 0 ? 'fill-green' : code === 1 ? 'fill-amber' : 'fill-red';
}
function dotClass(code) {
  return code === 0 ? 'dot-green' : code === 1 ? 'dot-amber' : 'dot-red';
}
function circleColor(code) {
  return code === 0 ? 'var(--green)' : code === 1 ? 'var(--amber)' : 'var(--red)';
}

// ── Predict all 4 tyres and cache results ────────
async function predictAll() {
  await Promise.all(
    Object.keys(APP.tyres).map(async pos => {
      try {
        const res = await apiPredict(APP.tyres[pos]);
        if (res.success) APP.predictions[pos] = res.prediction;
      } catch(e) {
        // backend offline — use fallback score
        APP.predictions[pos] = fallbackPrediction(APP.tyres[pos]);
      }
    })
  );
}

function fallbackPrediction(s) {
  const t = s.tread_depth, p = s.pressure, a = s.age_years;
  const ts = Math.max(0, Math.min(100, ((t-1.6)/(8-1.6))*100));
  const ps = Math.max(0, Math.min(100, 100 - Math.abs(p-32)*4));
  const as = Math.max(0, Math.min(100, 100 - a*12));
  const h  = Math.round(ts*0.5 + ps*0.3 + as*0.2);
  const code = h >= 70 ? 0 : h >= 40 ? 1 : 2;
  const labels = ['Safe','Warning','Replace'];
  return { condition: labels[code], condition_code: code,
           failure_type: 'Unknown', failure_code: 0,
           confidence: 0, health_score: h };
}

// ── Render the 4 tyre summary cards ─────────────
function renderTyreGrid() {
  const grid = document.getElementById('tyreGrid');
  if (!grid) return;
  grid.innerHTML = Object.keys(APP.tyres).map(pos => {
    const pred = APP.predictions[pos] || fallbackPrediction(APP.tyres[pos]);
    const s    = APP.tyres[pos];
    const h    = pred.health_score;
    const code = pred.condition_code;
    const isActive = pos === APP.selectedPos ? ' active-tyre' : '';
    return `
      <div class="tyre-card${isActive}" data-pos="${pos}" id="card-${pos}">
        <p class="tyre-card-pos">${POS_LABELS[pos]}</p>
        <p class="tyre-card-score" style="color:${circleColor(code)}">${h}%</p>
        <div class="tyre-card-bar">
          <div class="tyre-card-fill ${fillClass(code)}" style="width:${h}%"></div>
        </div>
        <p class="tyre-card-detail">${s.tread_depth} mm · ${s.pressure} PSI</p>
        <span class="tyre-card-chip chip ${statusClass(code)}">${pred.condition}</span>
      </div>`;
  }).join('');

  // Click to select
  grid.querySelectorAll('.tyre-card').forEach(card => {
    card.addEventListener('click', () => {
      APP.selectedPos = card.dataset.pos;
      syncSlidersToPos();
      renderTyreGrid();
      renderTyreDetail();
      renderAlerts();
    });
  });

  // Overall pill
  const codes  = Object.keys(APP.predictions).map(p => APP.predictions[p]?.condition_code ?? 0);
  const worst  = codes.length ? Math.max(...codes) : 0;
  const dot    = document.getElementById('pillDot');
  const txt    = document.getElementById('pillText');
  if (dot) dot.className = `pill-dot ${dotClass(worst)}`;
  if (txt) txt.textContent = worst === 0 ? 'All tyres good' : worst === 1 ? 'Attention needed' : 'Replacement required';
}

// ── Render selected tyre detail panel ───────────
function renderTyreDetail() {
  const pos  = APP.selectedPos;
  const s    = APP.tyres[pos];
  const pred = APP.predictions[pos] || fallbackPrediction(s);
  const h    = pred.health_score;
  const code = pred.condition_code;
  const col  = circleColor(code);

  // Circle visual
  const circle = document.getElementById('tyreCircle');
  const tread  = document.getElementById('tyreTread');
  if (circle) circle.style.borderColor = `${col}33`;
  if (tread)  tread.style.borderColor  = col;

  const hubScore = document.getElementById('hubScore');
  if (hubScore) hubScore.textContent = h;

  const posLabel = document.getElementById('posLabel');
  if (posLabel) posLabel.textContent = POS_LABELS[pos];

  // Pos tabs
  document.querySelectorAll('.pos-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.pos === pos);
  });

  // Metrics
  const set = (id, val) => { const el = document.getElementById(id); if(el) el.textContent = val; };
  set('m-tread',     `${s.tread_depth} mm`);
  set('m-pressure',  `${s.pressure} PSI`);
  set('m-temp',      `${s.temperature}°C`);
  set('m-wear',      WEAR_LABELS[s.wear_pattern] || 'Even');
  set('m-condition', pred.condition);
  set('m-failure',   pred.failure_type);

  // Badge
  const badge = document.getElementById('sliderBadge');
  if (badge) badge.textContent = POS_LABELS[pos];
}

// ── Render alerts for selected tyre ─────────────
function renderAlerts() {
  const pos  = APP.selectedPos;
  const s    = APP.tyres[pos];
  const pred = APP.predictions[pos] || fallbackPrediction(s);
  const list = [];

  if (s.tread_depth < 1.6)
    list.push({dot:'dot-red', title:`Tread critically low — ${s.tread_depth} mm`,
      desc:'Below legal minimum of 1.6 mm. Driving is unsafe. Replace immediately.', when:'Act now'});
  else if (s.tread_depth < 3.0)
    list.push({dot:'dot-amber', title:`Tread low — ${s.tread_depth} mm`,
      desc:'Tread is below 3 mm. Plan for replacement within the next 2–3 weeks.', when:'Within 2–3 weeks'});

  if (s.pressure < 26)
    list.push({dot:'dot-amber', title:`Pressure low — ${s.pressure} PSI`,
      desc:`Recommended is 32 PSI. Inflate at the nearest petrol pump.`, when:'Today'});
  else if (s.pressure > 40)
    list.push({dot:'dot-amber', title:`Pressure high — ${s.pressure} PSI`,
      desc:'Over-inflation reduces grip. Release air to 32 PSI.', when:'Today'});

  if (s.temperature > 75)
    list.push({dot:'dot-red', title:`Tyre overheating — ${s.temperature}°C`,
      desc:'Danger zone. Stop and let the tyre cool. Check pressure and load.', when:'Act now'});

  if (s.age_years > 5)
    list.push({dot:'dot-amber', title:`Tyre aged — ${s.age_years} years`,
      desc:'Beyond recommended 5-year lifespan. Replace even if tread looks okay.', when:'This month'});

  if (s.wear_pattern >= 2)
    list.push({dot:'dot-amber', title:`Uneven wear — ${WEAR_LABELS[s.wear_pattern]}`,
      desc:'Uneven wear indicates alignment or inflation issues. Get a wheel alignment check.', when:'This week'});

  if (list.length === 0)
    list.push({dot:'dot-green', title:'Tyre looks healthy',
      desc:'No issues detected for this tyre. Keep up monthly pressure checks.', when:'Next check: 1 month'});

  const el = document.getElementById('alertList');
  if (el) el.innerHTML = list.map(a => `
    <div class="alert-item">
      <div class="alert-dot ${a.dot}"></div>
      <div>
        <p class="alert-title">${a.title}</p>
        <p class="alert-desc">${a.desc}</p>
        <p class="alert-when">${a.when}</p>
      </div>
    </div>`).join('');
}

// ── Sync sliders to selected tyre values ────────
function syncSlidersToPos() {
  const s = APP.tyres[APP.selectedPos];
  const set = (id, val) => { const el = document.getElementById(id); if(el) el.value = val; };
  set('sl-tread',    s.tread_depth);
  set('sl-pressure', s.pressure);
  set('sl-temp',     s.temperature);
  set('sl-age',      s.age_years);
  set('sl-vibration',s.vibration);
  set('sl-wear',     s.wear_pattern);

  document.getElementById('o-tread').textContent    = `${s.tread_depth} mm`;
  document.getElementById('o-pressure').textContent = `${s.pressure} PSI`;
  document.getElementById('o-temp').textContent     = `${s.temperature}°C`;
  document.getElementById('o-age').textContent      = `${s.age_years} yr`;
  document.getElementById('o-vibration').textContent= `${s.vibration}`;
  document.getElementById('o-wear').textContent     = WEAR_LABELS[s.wear_pattern];
}

// ── Bind slider inputs ───────────────────────────
function bindSliders() {
  const SLIDERS = [
    { id:'sl-tread',     out:'o-tread',     key:'tread_depth',  fmt:v=>`${parseFloat(v).toFixed(1)} mm` },
    { id:'sl-pressure',  out:'o-pressure',  key:'pressure',     fmt:v=>`${Math.round(v)} PSI`           },
    { id:'sl-temp',      out:'o-temp',      key:'temperature',  fmt:v=>`${Math.round(v)}°C`             },
    { id:'sl-age',       out:'o-age',       key:'age_years',    fmt:v=>`${Math.round(v)} yr`            },
    { id:'sl-vibration', out:'o-vibration', key:'vibration',    fmt:v=>`${parseFloat(v).toFixed(1)}`    },
    { id:'sl-wear',      out:'o-wear',      key:'wear_pattern', fmt:v=>WEAR_LABELS[parseInt(v)]         },
  ];

  SLIDERS.forEach(({ id, out, key, fmt }) => {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener('input', async () => {
      const v = parseFloat(input.value);
      APP.tyres[APP.selectedPos][key] = key === 'wear_pattern' ? parseInt(v) : v;
      document.getElementById(out).textContent = fmt(v);
      // Re-predict selected tyre
      try {
        const res = await apiPredict(APP.tyres[APP.selectedPos]);
        if (res.success) APP.predictions[APP.selectedPos] = res.prediction;
      } catch(e) {
        APP.predictions[APP.selectedPos] = fallbackPrediction(APP.tyres[APP.selectedPos]);
      }
      renderTyreGrid();
      renderTyreDetail();
      renderAlerts();
      syncAiDataList();
    });
  });

  // Reset
  document.getElementById('resetBtn')?.addEventListener('click', () => {
    APP.tyres[APP.selectedPos] = { ...DEFAULTS[APP.selectedPos] };
    syncSlidersToPos();
    APP.predictions[APP.selectedPos] = fallbackPrediction(APP.tyres[APP.selectedPos]);
    renderTyreGrid();
    renderTyreDetail();
    renderAlerts();
  });

  // Pos tabs
  document.querySelectorAll('.pos-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      APP.selectedPos = tab.dataset.pos;
      syncSlidersToPos();
      renderTyreGrid();
      renderTyreDetail();
      renderAlerts();
    });
  });
}

// ── AI Report modal ──────────────────────────────
function bindReportModal() {
  const modal    = document.getElementById('reportModal');
  const closeBtn = document.getElementById('closeModal');
  const reportBtn= document.getElementById('getReportBtn');

  reportBtn?.addEventListener('click', async () => {
    modal.classList.add('show');
    const body = document.getElementById('reportBody');
    body.innerHTML = '<div class="report-loading"><div class="spinner"></div><p>Generating AI report…</p></div>';

    try {
      const res = await apiReport(APP.tyres[APP.selectedPos]);
      if (res.success) {
        body.innerHTML = `
          <div style="margin-bottom:1rem">
            <span class="chip ${statusClass(res.prediction.condition_code)}" style="font-size:13px">
              ${res.prediction.condition} — Health ${res.prediction.health_score}%
            </span>
          </div>
          <div style="white-space:pre-wrap;line-height:1.8">${res.report}</div>`;
      } else {
        body.innerHTML = `<p style="color:var(--red)">${res.error}</p>`;
      }
    } catch(e) {
      body.innerHTML = `<p style="color:var(--red)">Backend offline. Start Flask: <code>python app.py</code></p>`;
    }
  });

  closeBtn?.addEventListener('click', () => modal.classList.remove('show'));
  modal?.addEventListener('click', e => { if(e.target === modal) modal.classList.remove('show'); });
}

// ── Init monitor page ────────────────────────────
async function initMonitor() {
  await predictAll();
  renderTyreGrid();
  renderTyreDetail();
  renderAlerts();
  syncSlidersToPos();
  bindSliders();
  bindReportModal();
}
