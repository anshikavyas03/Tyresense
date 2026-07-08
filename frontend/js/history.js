/* ── history.js  —  Service log ── */

function renderHistory() {
  const body = document.getElementById('historyBody');
  if (!body) return;
  body.innerHTML = APP.serviceLog.map(r => {
    const cls   = r.status === 'done' ? 'chip-green' : r.status === 'upcoming' ? 'chip-amber' : 'chip-red';
    const label = r.status === 'done' ? 'Done' : r.status === 'upcoming' ? 'Upcoming' : 'Urgent';
    return `<tr>
      <td>${r.date}</td>
      <td>${r.tyre}</td>
      <td>${r.action}</td>
      <td>${r.tread}</td>
      <td>${r.cost > 0 ? '₹' + r.cost.toLocaleString('en-IN') : 'Free'}</td>
      <td><span class="chip ${cls}">${label}</span></td>
    </tr>`;
  }).join('');
}

function bindHistory() {
  document.getElementById('addHistoryBtn')?.addEventListener('click', () => {
    const tyre   = prompt('Tyre (e.g. Front Left, All four):');
    if (!tyre) return;
    const action = prompt('Action performed:');
    if (!action) return;
    const tread  = prompt('Tread depth at service (mm):', '—');
    const costStr= prompt('Cost (₹):', '0');
    APP.serviceLog.unshift({
      date:   new Date().toISOString().slice(0,10),
      tyre, action,
      tread:  tread || '—',
      cost:   parseInt(costStr,10) || 0,
      status: 'done',
    });
    renderHistory();
  });
}
