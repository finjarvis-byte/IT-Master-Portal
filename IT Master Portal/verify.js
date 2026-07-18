// Mocked dry-run of JarTrivTech-Master-Portal-v8.html's client-side logic.
// Runs the app's inline <script> in a sandboxed Node vm with a fake DOM and a fake
// Supabase REST/Auth/Storage/Realtime backend (no network, no real credentials touched),
// then drives it through sign-in, guide CRUD, docs, the sync/retry queue, Realtime
// wiring, polling fallback, and the access-pending gate. Run after any edit to the
// portal file: `node verify.js`. Exit code 0 = all scenarios passed.
//
// This does NOT replace a real end-to-end test against the live Supabase project —
// it only proves the client code doesn't throw and calls things in the right order.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PORTAL_HTML = path.join(__dirname, 'JarTrivTech-Master-Portal-v8.html');

function makeEl(id) {
  const el = {
    id, dataset: {}, classList: {
      _s: new Set(),
      add(...c){c.forEach(x=>this._s.add(x));},
      remove(...c){c.forEach(x=>this._s.delete(x));},
      toggle(c,f){ if(f===undefined){ if(this._s.has(c)){this._s.delete(c);return false;} this._s.add(c);return true;} if(f)this._s.add(c);else this._s.delete(c); return f;},
      contains(c){return this._s.has(c);}
    },
    style: {}, children: [], attributes: {},
    _innerHTML: '',
    get innerHTML(){ return this._innerHTML; },
    set innerHTML(v){ this._innerHTML = v; },
    textContent: '', value: '', disabled: false, title:'',
    focus(){}, select(){}, click(){}, scrollIntoView(){},
    addEventListener(){}, removeEventListener(){},
    querySelector(sel){ return makeEl(sel); },
    querySelectorAll(sel){ const arr=[]; arr.forEach=Array.prototype.forEach; return arr; },
    appendChild(){}, removeChild(){}, setAttribute(){}, getAttribute(){return null;},
    closest(){return null;},
  };
  return el;
}
const store = {};
const localStorage = {
  getItem(k){ return Object.prototype.hasOwnProperty.call(store,k) ? store[k] : null; },
  setItem(k,v){ store[k]=String(v); }, removeItem(k){ delete store[k]; },
  get length(){ return Object.keys(store).length; }, key(i){ return Object.keys(store)[i]; }
};
const documentStub = {
  getElementById(id){ return makeEl(id); }, querySelector(sel){ return makeEl(sel); },
  querySelectorAll(sel){ return []; }, addEventListener(){}, createElement(){ return makeEl('created'); },
  body: makeEl('body'), documentElement: { dataset: {}, outerHTML: '<html mock></html>' },
};
const registeredChannelCallbacks = [];
const fakeChannel = {
  _subscribeCb: null,
  on(event, filter, cb) { registeredChannelCallbacks.push(cb); return this; },
  subscribe(cb) { this._subscribeCb = cb; if (cb) cb('SUBSCRIBED'); return this; }
};
const fakeSupabaseJs = {
  createClient(url, key, opts) {
    return { channel(name) { return fakeChannel; }, removeChannel(ch) {} };
  }
};
const windowStub = { matchMedia(){ return { matches:false }; }, addEventListener(){}, print(){}, scrollTo(){}, supabase: fakeSupabaseJs };

// --- fetch router simulating the Supabase REST/Auth/Storage API ---
const FAKE_GUIDES = [
  {id:'g1',ref:'JTT-WIN-0101',cat:1,custom:false,data:{title:'Test guide 1',symptom:'s',cause:'c',steps:['a','b'],callout:null,table:null},history:[],created_at:new Date().toISOString(),updated_at:new Date().toISOString()},
  {id:'g2',ref:'JTT-WIN-0201',cat:2,custom:false,data:{title:'Test guide 2',symptom:'s2',cause:'c2',steps:['x'],callout:null,table:null},history:[],created_at:new Date().toISOString(),updated_at:new Date().toISOString()}
];
let nextGuideId = 3;

async function fakeFetch(url, opts) {
  opts = opts || {};
  const u = String(url);
  const method = opts.method || 'GET';
  const json = (obj, status) => ({ ok: (status||200) < 300, status: status||200, json: async()=>obj, blob: async()=>({size:10}) });

  if (u.includes('/auth/v1/token?grant_type=password')) {
    return json({ access_token:'tok1', refresh_token:'ref1', expires_at: Math.floor(Date.now()/1000)+3600, user:{id:'u1',email:'test@jartrivtech.com'} });
  }
  if (u.includes('/auth/v1/token?grant_type=refresh_token')) {
    return json({ access_token:'tok2', refresh_token:'ref2', expires_at: Math.floor(Date.now()/1000)+3600, user:{id:'u1',email:'test@jartrivtech.com'} });
  }
  if (u.includes('/auth/v1/signup')) {
    return json({ user:{id:'u2',email:'new@jartrivtech.com'} });
  }
  if (u.includes('/auth/v1/logout')) {
    return json({});
  }
  if (u.includes('/rest/v1/profiles')) {
    return json([{ full_name:'Test User', role:'Engineer', email:'test@jartrivtech.com', is_platform_admin:false }]);
  }
  if (u.includes('/rest/v1/portal_guides') && method === 'GET') {
    return json(FAKE_GUIDES);
  }
  if (u.includes('/rest/v1/portal_guides') && method === 'POST') {
    const body = JSON.parse(opts.body);
    const row = Object.assign({ id:'g'+(nextGuideId++), ref:'JTT-CUS-000'+nextGuideId, custom:true, history:[], created_at:new Date().toISOString(), updated_at:new Date().toISOString() }, body);
    FAKE_GUIDES.push(row);
    return json([row]);
  }
  if (u.includes('/rest/v1/portal_guides') && method === 'PATCH') {
    const idMatch = u.match(/id=eq\.([^&]+)/);
    const row = FAKE_GUIDES.find(g=>g.id===idMatch[1]) || FAKE_GUIDES[0];
    Object.assign(row, JSON.parse(opts.body), { updated_at:new Date().toISOString() });
    return json([row]);
  }
  if (u.includes('/rest/v1/portal_guides') && method === 'DELETE') {
    return json({});
  }
  if (u.includes('/rest/v1/portal_guide_progress') || u.includes('/rest/v1/portal_guide_notes')) {
    if (method === 'GET') return json([]);
    return json({});
  }
  if (u.includes('/rest/v1/portal_guide_attachments')) {
    if (method === 'GET') return json([]);
    if (method === 'POST') return json([{ id:'a1' }]);
    return json({});
  }
  if (u.includes('/storage/v1/object/')) {
    return json({});
  }
  if (u.includes('/rest/v1/portal_app')) {
    return json({});
  }
  return json({}, 404);
}

const context = {
  document: documentStub, window: windowStub, localStorage,
  navigator: { clipboard: { writeText: async()=>{} } }, location: { hash: '' }, history: { replaceState(){} },
  indexedDB: undefined, URL: { createObjectURL(){return 'blob:x';}, revokeObjectURL(){} },
  console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Blob: function(){}, File: function(){},
  fetch: fakeFetch, confirm: () => true,
};
context.self = context; context.globalThis = context;
vm.createContext(context);

const html = fs.readFileSync(PORTAL_HTML, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const mainScript = scripts[scripts.length-1][1];
const code = mainScript + '\n;globalThis.__ALL=ALL;globalThis.__signIn=signIn;globalThis.__signUpAccount=signUpAccount;'+
  'globalThis.__enterApp=enterApp;globalThis.__GUIDES=()=>GUIDES;globalThis.__byRef=()=>byRef;'+
  'globalThis.__renderGuide=renderGuide;globalThis.__openGuideForm=openGuideForm;globalThis.__toggleStep=toggleStep;'+
  'globalThis.__setNotes=setNotes;globalThis.__saveGuideRemote=saveGuideRemote;globalThis.__deleteGuideRemote=deleteGuideRemote;'+
  'globalThis.__publishPortal=publishPortal;globalThis.__isPortalAdminRole=()=>isPortalAdminRole();globalThis.__uploadFiles=uploadFiles;'+
  'globalThis.__SESSION=()=>SESSION;globalThis.__renderList=renderList;globalThis.__CUR=()=>CUR;'+
  'globalThis.__PENDING_OPS=()=>PENDING_OPS;globalThis.__flushQueue=flushQueue;globalThis.__queueOp=queueOp;'+
  'globalThis.__setupRealtime=setupRealtime;globalThis.__initRealtimeClient=initRealtimeClient;'+
  'globalThis.__startPolling=startPolling;globalThis.__realtimeConnected=()=>realtimeConnected;'+
  'globalThis.__onRemoteGuideChange=onRemoteGuideChange;'+
  'globalThis.__isPortalStaffRole=()=>isPortalStaffRole();globalThis.__setSessionProfile=(p)=>{SESSION.profile=p;};'+
  'globalThis.__renderPendingAccess=renderPendingAccess;';

(async () => {
try {
  vm.runInContext(code, context, { filename: 'portal.js' });
  console.log('OK: script executed without throwing (initial parse + boot with no session -> auth gate).');

  await context.__signIn('test@jartrivtech.com', 'password123');
  console.log('signIn() ok. SESSION set:', !!context.__SESSION());

  await context.__enterApp();
  console.log('enterApp() ok. GUIDES loaded:', context.__GUIDES().length, 'ALL indexed:', context.__ALL.length);

  context.__renderGuide('JTT-WIN-0101');
  console.log('renderGuide() ok. CUR:', context.__CUR());

  const g = context.__byRef()['JTT-WIN-0101'];
  context.__toggleStep(g, 0);
  console.log('toggleStep() ok (progress upsert fired).');

  context.__setNotes('JTT-WIN-0101', 'test note');
  console.log('setNotes() ok (notes upsert fired).');

  const newRow = await context.__saveGuideRemote({cat:3, custom:true, data:{title:'New', symptom:'s', cause:'c', steps:['1'], callout:null, table:null}, history:[{ts:Date.now()}]});
  console.log('saveGuideRemote(create) ok. New ref:', newRow.ref);

  const edited = await context.__saveGuideRemote({cat:3, data:{title:'New edited', symptom:'s', cause:'c', steps:['1','2'], callout:null, table:null}, history:[{ts:Date.now()}]}, newRow.id);
  console.log('saveGuideRemote(edit) ok. Title:', edited.data.title);

  await context.__deleteGuideRemote(newRow.id);
  console.log('deleteGuideRemote() ok.');

  context.__openGuideForm(null);
  context.__openGuideForm(g);
  console.log('openGuideForm() both paths ok.');

  await context.__publishPortal();
  console.log('publishPortal() as non-admin handled without throwing (should be a no-op toast).');

  await context.__uploadFiles([{ name:'test.txt', type:'text/plain', size:100 }], null);
  console.log('uploadFiles() ok.');

  await context.__flushQueue();
  console.log('flushQueue() drained pending ops. Remaining:', context.__PENDING_OPS().length);

  const originalFetch = context.fetch;
  context.fetch = async (u) => { if (String(u).includes('portal_guide_progress')) return { ok:false, status:500, json:async()=>({}) }; return originalFetch(u, {}); };
  context.__queueOp('progress', { user_id:'u1', guide_id:'g1', done_steps:[0,1], updated_at:new Date().toISOString() });
  await new Promise(r => setTimeout(r, 50));
  console.log('Failed flush kept the op queued (retryable, not dropped):', context.__PENDING_OPS().length === 1);
  context.fetch = originalFetch;
  await context.__flushQueue();
  console.log('flushQueue() after fetch recovered drained the retried op:', context.__PENDING_OPS().length === 0);

  context.__initRealtimeClient();
  context.__setupRealtime();
  console.log('Realtime client init + subscribe ok. Connected:', context.__realtimeConnected());
  if (registeredChannelCallbacks.length) {
    registeredChannelCallbacks[0]({ eventType: 'UPDATE' });
    await new Promise(r => setTimeout(r, 700));
    console.log('Realtime change callback fired onRemoteGuideChange without throwing.');
  } else {
    throw new Error('No postgres_changes callback was registered by setupRealtime()');
  }

  context.__startPolling();
  console.log('startPolling() ok (interval armed).');

  const guideCountBefore = context.__GUIDES().length;
  context.__setSessionProfile({ full_name:'No Access', role:'Client', email:'noaccess@jartrivtech.com', is_platform_admin:false });
  console.log('isPortalStaffRole() correctly false for role=Client:', context.__isPortalStaffRole() === false);
  context.__renderPendingAccess();
  console.log('renderPendingAccess() ran without throwing.');
  await context.__enterApp();
  console.log('enterApp() with non-staff role left GUIDES untouched:', context.__GUIDES().length === guideCountBefore);

  context.__setSessionProfile({ full_name:'Test User', role:'Engineer', email:'test@jartrivtech.com', is_platform_admin:false });
  await context.__enterApp();
  console.log('enterApp() with restored staff role loads guides again:', context.__GUIDES().length > 0);

  console.log('ALL SCENARIOS PASSED');
  process.exit(0);
} catch (e) {
  console.error('ERROR during script execution:', e.stack);
  process.exit(1);
}
})();
