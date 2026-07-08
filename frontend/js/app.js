/* ── app.js  —  Navigation & bootstrap ── */

function switchPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link, .bnav').forEach(b => b.classList.remove('active'));

  document.getElementById(`page-${pageId}`)?.classList.add('active');
  document.querySelectorAll(`[data-page="${pageId}"]`).forEach(b => b.classList.add('active'));

  // Close mobile sidebar
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('backdrop')?.classList.remove('show');

  // Page-specific actions
  if (pageId === 'ai')      syncAiDataList();
  if (pageId === 'history') renderHistory();
}

function bindNav() {
  document.querySelectorAll('.nav-link, .bnav').forEach(btn => {
    btn.addEventListener('click', () => switchPage(btn.dataset.page));
  });
  document.getElementById('menuBtn')?.addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('backdrop').classList.toggle('show');
  });
  document.getElementById('backdrop')?.addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('backdrop').classList.remove('show');
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  bindNav();
  bindChat();
  bindHistory();
  bindSettings();
  updateSidebar();
  checkServerStatus();
  setInterval(checkServerStatus, 15000);

  // Init monitor (heaviest — async, predictions fetched)
  await initMonitor();
  initDiagnose();
});
