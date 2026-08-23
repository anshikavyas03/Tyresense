/* ── state.js  —  Global app state ── */

const WEAR_LABELS = ['Even','Centre wear','Edge wear','Patchy wear'];
const POS_LABELS  = {FL:'Front Left',FR:'Front Right',RL:'Rear Left',RR:'Rear Right'};

const APP = {
  backendUrl:   ['localhost', '127.0.0.1'].includes(window.location.hostname) ? 'http://localhost:5000' : window.location.origin,
  ollamaUrl:    'http://localhost:11434',
  ollamaModel:  'llama3.2:1b',

  vehicle: { model:'Maruti Suzuki Swift', year:2019, km:48200, fuel:'Petrol' },

  tyreSpecs: { size:'175/65 R14', recPressure:32, replaceBelow:2.0, maxAge:5 },

  selectedPos: 'FL',

  // Sensor values for all 4 tyres
  tyres: {
    FL: { tread_depth:5.2, pressure:32, temperature:38, age_years:2, wear_pattern:0, vibration:2, km_driven:48200 },
    FR: { tread_depth:4.8, pressure:30, temperature:40, age_years:2, wear_pattern:0, vibration:2, km_driven:48200 },
    RL: { tread_depth:3.1, pressure:28, temperature:42, age_years:3, wear_pattern:2, vibration:3, km_driven:48200 },
    RR: { tread_depth:2.4, pressure:26, temperature:45, age_years:3, wear_pattern:2, vibration:4, km_driven:48200 },
  },

  // ML predictions cache { FL:{...}, FR:{...}, ... }
  predictions: {},

  chatHistory: [],

  serviceLog: [
    { date:'2026-03-10', tyre:'All four', action:'Rotation & balancing',     tread:'5.8 mm', cost:800,  status:'done'     },
    { date:'2026-01-22', tyre:'Front Left', action:'Puncture repair',        tread:'5.5 mm', cost:350,  status:'done'     },
    { date:'2025-09-14', tyre:'All four',   action:'New tyres installed',    tread:'8.0 mm', cost:18000,status:'done'     },
    { date:'2025-06-01', tyre:'All four',   action:'Pressure check',         tread:'6.2 mm', cost:0,    status:'done'     },
    { date:'2026-08-15', tyre:'Rear Right', action:'Replacement due',        tread:'2.4 mm', cost:4500, status:'upcoming' },
    { date:'2026-07-20', tyre:'Rear Left',  action:'Inspection recommended', tread:'3.1 mm', cost:0,    status:'urgent'   },
  ],
};

function saveSettings() {
  try {
    localStorage.setItem('ts_settings', JSON.stringify({
      backendUrl:  APP.backendUrl,
      ollamaUrl:   APP.ollamaUrl,
      ollamaModel: APP.ollamaModel,
      vehicle:     APP.vehicle,
      tyreSpecs:   APP.tyreSpecs,
    }));
  } catch(e) {}
}

function loadSettings() {
  try {
    const s = localStorage.getItem('ts_settings');
    if (!s) return;
    const p = JSON.parse(s);
    if (p.backendUrl)  APP.backendUrl  = p.backendUrl;
    if (p.ollamaUrl)   APP.ollamaUrl   = p.ollamaUrl;
    if (p.ollamaModel) APP.ollamaModel = p.ollamaModel;
    if (p.vehicle)     Object.assign(APP.vehicle,   p.vehicle);
    if (p.tyreSpecs)   Object.assign(APP.tyreSpecs, p.tyreSpecs);
  } catch(e) {}
}

loadSettings();
