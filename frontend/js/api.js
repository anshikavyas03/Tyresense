/* ── api.js  —  Backend API calls ── */

async function apiPredict(sensor) {
  const r = await fetch(`${APP.backendUrl}/api/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sensor),
  });
  return r.json();
}

async function apiReport(sensor) {
  const r = await fetch(`${APP.backendUrl}/api/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...sensor,
      ollama_url:   APP.ollamaUrl,
      ollama_model: APP.ollamaModel,
    }),
  });
  return r.json();
}

async function apiChat(message, history) {
  const r = await fetch(`${APP.backendUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      history,
      tyres:        APP.tyres,
      vehicle:      APP.vehicle,
      ollama_url:   APP.ollamaUrl,
      ollama_model: APP.ollamaModel,
    }),
  });
  return r.json();
}

async function apiHealth() {
  const r = await fetch(`${APP.backendUrl}/api/health`);
  return r.json();
}

async function apiOllamaStatus() {
  const params = new URLSearchParams({
    url:   APP.ollamaUrl,
    model: APP.ollamaModel,
  });
  const r = await fetch(`${APP.backendUrl}/api/ollama-status?${params}`);
  return r.json();
}

// Check server + update sidebar indicator
async function checkServerStatus() {
  const dot  = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  try {
    const data = await apiHealth();
    if (data.status === 'ok') {
      dot.className  = 'status-dot online';
      text.textContent = 'Backend online';
      // Now check Ollama
      try {
        const o = await apiOllamaStatus();
        if (o.online) {
          dot.className  = 'status-dot online';
          text.textContent = o.model_available
            ? `${APP.ollamaModel} ready`
            : `Ollama on — pull ${APP.ollamaModel}`;
        }
      } catch(e) {}
    }
  } catch(e) {
    dot.className  = 'status-dot error';
    text.textContent = 'Backend offline';
  }
}
