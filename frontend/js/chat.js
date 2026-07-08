/* ── chat.js  —  AI Assistant ── */

function syncAiDataList() {
  const el = document.getElementById('aiDataList');
  if (!el) return;

  let html = '';
  Object.keys(APP.tyres).forEach(pos => {
    const s    = APP.tyres[pos];
    const pred = APP.predictions[pos];
    const h    = pred ? pred.health_score : '—';
    const cond = pred ? pred.condition    : '—';
    const chipCls = pred
      ? (pred.condition_code === 0 ? 'chip-green' : pred.condition_code === 1 ? 'chip-amber' : 'chip-red')
      : '';
    html += `
      <div style="padding:8px 0;border-bottom:1px solid var(--gray-100)">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
          <span style="font-size:12px;font-weight:600;color:var(--gray-600)">${POS_LABELS[pos]}</span>
          <span class="chip ${chipCls}" style="font-size:11px">${cond} · ${h}%</span>
        </div>
        <div style="font-size:12px;color:var(--gray-500)">
          ${s.tread_depth}mm · ${s.pressure}PSI · ${s.temperature}°C · ${s.age_years}yr
        </div>
      </div>`;
  });
  el.innerHTML = html;
}

function addMessage(text, role) {
  const msgs = document.getElementById('chatMsgs');
  if (!msgs) return;
  const row = document.createElement('div');
  row.className = `msg ${role}`;
  if (role === 'ai') {
    row.innerHTML = `
      <div class="msg-av"><i class="ti ti-robot"></i></div>
      <div class="msg-bubble">${text}</div>`;
  } else if (role === 'user') {
    row.innerHTML = `<div class="msg-bubble">${text}</div>`;
  } else {
    row.innerHTML = `<div class="msg-bubble">${text}</div>`;
  }
  msgs.appendChild(row);
  msgs.scrollTop = msgs.scrollHeight;
}

function showTyping() {
  const msgs = document.getElementById('chatMsgs');
  const row  = document.createElement('div');
  row.className = 'msg ai';
  row.id = 'typingRow';
  row.innerHTML = `
    <div class="msg-av"><i class="ti ti-robot"></i></div>
    <div class="msg-bubble"><div class="typing-dots"><span></span><span></span><span></span></div></div>`;
  msgs.appendChild(row);
  msgs.scrollTop = msgs.scrollHeight;
  return row;
}

async function sendChat(text) {
  if (!text.trim()) return;
  document.getElementById('chatInput').value = '';
  addMessage(text, 'user');
  APP.chatHistory.push({ role:'user', content:text });

  const typing = showTyping();
  try {
    const res = await apiChat(text, APP.chatHistory.slice(0,-1));
    typing.remove();
    if (res.success) {
      APP.chatHistory.push({ role:'assistant', content:res.reply });
      addMessage(res.reply, 'ai');
    } else {
      addMessage(`Error: ${res.error}`, 'err');
    }
  } catch(e) {
    typing.remove();
    addMessage('Backend offline. Start Flask with: python app.py', 'err');
  }
}

function bindChat() {
  document.getElementById('chatForm')?.addEventListener('submit', e => {
    e.preventDefault();
    sendChat(document.getElementById('chatInput').value.trim());
  });

  document.querySelectorAll('.quick-q').forEach(btn => {
    btn.addEventListener('click', () => sendChat(btn.dataset.q));
  });

  document.getElementById('clearChat')?.addEventListener('click', () => {
    APP.chatHistory = [];
    const msgs = document.getElementById('chatMsgs');
    if (msgs) msgs.innerHTML = `
      <div class="msg ai">
        <div class="msg-av"><i class="ti ti-robot"></i></div>
        <div class="msg-bubble">Chat cleared! Ask me anything about your tyres.</div>
      </div>`;
  });
}
