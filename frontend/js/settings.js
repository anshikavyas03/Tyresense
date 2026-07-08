/* ── settings.js  —  Settings page ── */

function bindSettings() {
  // Populate fields
  document.getElementById('v-model').value   = APP.vehicle.model;
  document.getElementById('v-year').value    = APP.vehicle.year;
  document.getElementById('v-km').value      = APP.vehicle.km;
  document.getElementById('v-fuel').value    = APP.vehicle.fuel;
  document.getElementById('t-size').value    = APP.tyreSpecs.size;
  document.getElementById('t-pressure').value= APP.tyreSpecs.recPressure;
  document.getElementById('t-replace').value = APP.tyreSpecs.replaceBelow;
  document.getElementById('t-age').value     = APP.tyreSpecs.maxAge;
  document.getElementById('backend-url').value  = APP.backendUrl;
  document.getElementById('ollama-url').value   = APP.ollamaUrl;
  document.getElementById('ollama-model').value = APP.ollamaModel;

  // Save
  document.getElementById('saveBtn')?.addEventListener('click', () => {
    APP.vehicle.model   = document.getElementById('v-model').value   || APP.vehicle.model;
    APP.vehicle.year    = parseInt(document.getElementById('v-year').value)  || APP.vehicle.year;
    APP.vehicle.km      = parseInt(document.getElementById('v-km').value)    || APP.vehicle.km;
    APP.vehicle.fuel    = document.getElementById('v-fuel').value;
    APP.tyreSpecs.size          = document.getElementById('t-size').value;
    APP.tyreSpecs.recPressure   = parseFloat(document.getElementById('t-pressure').value) || 32;
    APP.tyreSpecs.replaceBelow  = parseFloat(document.getElementById('t-replace').value)  || 2;
    APP.tyreSpecs.maxAge        = parseFloat(document.getElementById('t-age').value)      || 5;
    APP.backendUrl   = document.getElementById('backend-url').value   || APP.backendUrl;
    APP.ollamaUrl    = document.getElementById('ollama-url').value    || APP.ollamaUrl;
    APP.ollamaModel  = document.getElementById('ollama-model').value  || APP.ollamaModel;

    saveSettings();
    updateSidebar();

    const toast = document.getElementById('saveToast');
    if (toast) { toast.classList.add('show'); setTimeout(()=>toast.classList.remove('show'),2000); }
  });

  // Test connection
  document.getElementById('testBtn')?.addEventListener('click', async () => {
    const resultEl = document.getElementById('testResult');
    resultEl.className = 'test-result';
    resultEl.textContent = 'Testing…';
    try {
      const health = await apiHealth();
      if (health.status === 'ok') {
        // Also check Ollama
        try {
          const ollama = await apiOllamaStatus();
          if (ollama.online) {
            const models = ollama.models.join(', ') || 'none pulled yet';
            resultEl.textContent = `✓ Backend online. Ollama online. Models: ${models}`;
            resultEl.className = 'test-result ok';
          } else {
            resultEl.textContent = '✓ Backend online. Ollama offline — run: ollama serve';
            resultEl.className = 'test-result ok';
          }
        } catch(e) {
          resultEl.textContent = '✓ Backend online. Could not reach Ollama.';
          resultEl.className = 'test-result ok';
        }
      }
    } catch(e) {
      resultEl.textContent = '✗ Backend offline. Run: python app.py';
      resultEl.className = 'test-result err';
    }
  });
}

function updateSidebar() {
  const v = APP.vehicle;
  const name = document.getElementById('sideVehicle');
  const meta = document.getElementById('sideMeta');
  if (name) name.textContent = v.model.replace('Maruti Suzuki ','').replace('Maruti ','');
  if (meta) meta.textContent = `${v.year} · ${Number(v.km).toLocaleString('en-IN')} km`;
}
