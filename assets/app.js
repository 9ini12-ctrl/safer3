// UTQ Ambassadors (no DB) - client-side data store
// Data is stored in localStorage. For cross-device sync, use Export/Import JSON in Data Admin page.

const STORE_KEY = "utq_data_v1";
const SESSION_KEY = "utq_session_v1";

const API_DATA = "/api/data";
const API_CLAIM_COUPON = "/api/claim_coupon";
const ADMIN_KEY_SESSION = "utq_admin_key_v1";

function getAdminKey(){
  return sessionStorage.getItem(ADMIN_KEY_SESSION) || "";
}
function setAdminKey(v){
  if(v) sessionStorage.setItem(ADMIN_KEY_SESSION, v);
  else sessionStorage.removeItem(ADMIN_KEY_SESSION);
}

async function loadStoreAsync(){
  // local fallback
  const local = loadStore();
  try{
    const res = await fetch(API_DATA, { method:"GET", headers:{ "accept":"application/json" } });
    if(!res.ok) return local;
    const payload = await res.json();
    if(payload && payload.ok && payload.data){
      saveStore(payload.data);
      return payload.data;
    }
    return local;
  }catch(e){
    return local;
  }
}

async function saveStoreAsync(store){
  // always cache locally
  saveStore(store);

  // push to shared store (requires admin key)
  const adminKey = getAdminKey();
  if(!adminKey) return { ok:false, error:"missing_admin_key" };

  try{
    const res = await fetch(API_DATA, {
      method:"POST",
      headers:{
        "content-type":"application/json",
        "accept":"application/json",
        "x-admin-key": adminKey
      },
      body: JSON.stringify(store)
    });
    const payload = await res.json().catch(()=>({}));
    if(res.ok && payload?.ok) return { ok:true };
    return { ok:false, error: payload?.error || "save_failed", status: res.status };
  }catch(e){
    return { ok:false, error:"network_error" };
  }
}

async function claimCoupon(ambassador_id){
  try{
    const res = await fetch(API_CLAIM_COUPON, {
      method:"POST",
      headers:{ "content-type":"application/json", "accept":"application/json" },
      body: JSON.stringify({ ambassador_id })
    });
    const payload = await res.json().catch(()=>({}));
    if(res.ok && payload?.ok) return payload;
    return { ok:false, error: payload?.error || "claim_failed", status: res.status };
  }catch(e){
    return { ok:false, error:"network_error" };
  }
}

function todayISO(d=new Date()){
  const tzOffset = d.getTimezoneOffset(); // minutes
  const local = new Date(d.getTime() - tzOffset*60000);
  return local.toISOString().slice(0,10);
}
function parseDateISO(s){
  // accepts YYYY-MM-DD or ISO; returns YYYY-MM-DD
  if(!s) return "";
  const m = String(s).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(m) return `${m[1]}-${m[2]}-${m[3]}`;
  // allow dd/mm/yyyy
  const m2 = String(s).trim().match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if(m2){
    const dd = String(m2[1]).padStart(2,"0");
    const mm = String(m2[2]).padStart(2,"0");
    const yy = m2[3];
    return `${yy}-${mm}-${dd}`;
  }
  return "";
}
function fmtSAR(n){
  const v = Number(n||0);
  try{
    return v.toLocaleString("ar-SA",{maximumFractionDigits:0}) + " ﷼";
  }catch{
    return v + " ﷼";
  }
}
function clamp01(x){ return Math.max(0, Math.min(1, x)); }

function loadStore(){
  const raw = localStorage.getItem(STORE_KEY);
  if(raw){
    try{ return JSON.parse(raw); }catch(e){}
  }
  // Seed demo data
  const seed = {
    meta:{created_at: new Date().toISOString(), version:1},
    publish:{
      imageUrl:"https://images.unsplash.com/photo-1526378722484-bd91ca387e72?auto=format&fit=crop&w=1200&q=60",
      textTemplate:"مساء الخير 🌿\nشاركنا الأثر اليوم…\nتبرّعك يصنع أثرًا يبقى.\n\nرابط البوابة: #رقم-البوابة\nكود الإحالة: #كود-الإحالة"
    },
    goals:{
      ambassador_daily_boxes: 3,
      ambassador_daily_amount: 2000,
      branch_daily_boxes: 33,
      branch_daily_amount: 30000
    },
    branches:[
      {id:"B001", name:"مجمع أسامة بن زيد", annual_cost:120000, covered:46000, stage1_target_pct:0.65, stage1_current_pct:0.55}
    ],
    ambassadors:[
      {id:"A001", name:"محمد بن خالد", phone:"0500000000", referral:"MK839", branch_id:"B001"},
      {id:"A002", name:"ناصر بن فهد", phone:"0550000000", referral:"NF512", branch_id:"B001"}
    ],
    donations:[
      {amount:7377, date: todayISO(), referral:"MK839"},
      {amount:3737, date: todayISO(), referral:"NF512"}
    ],
    boxes:[
      {amount:300, goal:300, phone:"0500000000", date: todayISO()},
      {amount:300, goal:300, phone:"0500000000", date: todayISO()},
      {amount:300, goal:300, phone:"0550000000", date: todayISO()}
    ],
    coupons:[
      {id:"C001", code:"*******", company:"كوفي", status:"hidden", assigned_to:null, note:"عليك بالعافية 😋"},
      {id:"C002", code:"*******", company:"مطعم", status:"hidden", assigned_to:null, note:"عليك بالعافية 😋"}
    ],
    accessCodes:[
      {code:"ADMIN-2026", role:"admin", target_id:"admin", label:"الإدارة"},
      {code:"BR-0123", role:"branch", target_id:"B001", label:"مجمع أسامة بن زيد"},
      {code:"AMB-83923", role:"ambassador", target_id:"A001", label:"محمد بن خالد"},
      {code:"AMB-51234", role:"ambassador", target_id:"A002", label:"ناصر بن فهد"}
    ]
  };
  saveStore(seed);
  return seed;
}
function saveStore(store){
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}
function getSession(){
  const raw = sessionStorage.getItem(SESSION_KEY);
  if(!raw) return null;
  try{ return JSON.parse(raw); }catch(e){ return null; }
}
function setSession(sess){
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(sess));
}
function clearSession(){
  sessionStorage.removeItem(SESSION_KEY);
}

function requireRole(roles){
  const sess = getSession();
  if(!sess || !roles.includes(sess.role)){
    window.location.href = "index.html";
    return null;
  }
  return sess;
}

function findById(arr,id){ return (arr||[]).find(x=>x.id===id); }

function computeAmbassadorStats(store, ambId){
  const amb = findById(store.ambassadors, ambId);
  if(!amb) return null;
  const t = todayISO();
  const y = (()=>{ const d=new Date(); d.setDate(d.getDate()-1); return todayISO(d); })();

  const donationsToday = store.donations.filter(d=>parseDateISO(d.date)===t && String(d.referral||"").trim()===amb.referral);
  const donationsAll = store.donations.filter(d=>String(d.referral||"").trim()===amb.referral);
  const amountToday = donationsToday.reduce((s,d)=>s+Number(d.amount||0),0);
  const amountAll = donationsAll.reduce((s,d)=>s+Number(d.amount||0),0);

  const boxesToday = store.boxes.filter(b=>parseDateISO(b.date)===t && String(b.phone||"").trim()===amb.phone);
  const boxesAll = store.boxes.filter(b=>String(b.phone||"").trim()===amb.phone);
  const boxesCountToday = boxesToday.length;
  const boxesCountAll = boxesAll.length;

  // streak: consecutive days with >=1 box
  const days = new Set(store.boxes.filter(b=>String(b.phone||"").trim()===amb.phone).map(b=>parseDateISO(b.date)).filter(Boolean));
  const streak = (()=> {
    let d=new Date();
    let count=0;
    while(true){
      const iso = todayISO(d);
      if(days.has(iso)){ count++; d.setDate(d.getDate()-1); }
      else break;
    }
    return count;
  })();

  // progress to unlock coupon: use (amount progress vs goal) OR (boxes progress)
  const gAmt = Number(store.goals.ambassador_daily_amount||0);
  const gBoxes = Number(store.goals.ambassador_daily_boxes||0);
  const pAmt = gAmt>0 ? amountToday/gAmt : 0;
  const pBoxes = gBoxes>0 ? boxesCountToday/gBoxes : 0;
  const progress = Math.max(pAmt, pBoxes);

  // rankings
  const all = store.ambassadors.map(a=>{
    const amtT = store.donations.filter(d=>parseDateISO(d.date)===t && String(d.referral||"").trim()===a.referral)
      .reduce((s,d)=>s+Number(d.amount||0),0);
    const bxT = store.boxes.filter(b=>parseDateISO(b.date)===t && String(b.phone||"").trim()===a.phone).length;
    const score = amtT + bxT*300; // simple blend
    return {id:a.id, amtT, bxT, score, branch_id:a.branch_id};
  }).sort((a,b)=>b.score-a.score);

  const rankAll = all.findIndex(x=>x.id===ambId)+1 || null;
  const peers = all.filter(x=>x.branch_id===amb.branch_id);
  const rankPeers = peers.findIndex(x=>x.id===ambId)+1 || null;

  // compare rank vs yesterday
  const allY = store.ambassadors.map(a=>{
    const amtY = store.donations.filter(d=>parseDateISO(d.date)===y && String(d.referral||"").trim()===a.referral)
      .reduce((s,d)=>s+Number(d.amount||0),0);
    const bxY = store.boxes.filter(b=>parseDateISO(b.date)===y && String(b.phone||"").trim()===a.phone).length;
    const score = amtY + bxY*300;
    return {id:a.id, score, branch_id:a.branch_id};
  }).sort((a,b)=>b.score-a.score);
  const rankAllY = allY.findIndex(x=>x.id===ambId)+1 || null;

  return {
    amb, amountToday, amountAll,
    boxesCountToday, boxesCountAll,
    streak, progress,
    rankAll, rankPeers,
    rankAllDelta: (rankAll && rankAllY) ? (rankAllY - rankAll) : 0, // positive means improved
    t, y
  };
}

function computeBranchStats(store, branchId){
  const br = findById(store.branches, branchId);
  if(!br) return null;
  const t = todayISO();
  const y = (()=>{ const d=new Date(); d.setDate(d.getDate()-1); return todayISO(d); })();

  const ambs = store.ambassadors.filter(a=>a.branch_id===branchId);

  const amountToday = ambs.reduce((sum,a)=>{
    return sum + store.donations.filter(d=>parseDateISO(d.date)===t && String(d.referral||"").trim()===a.referral)
      .reduce((s,d)=>s+Number(d.amount||0),0);
  },0);
  const amountYesterday = ambs.reduce((sum,a)=>{
    return sum + store.donations.filter(d=>parseDateISO(d.date)===y && String(d.referral||"").trim()===a.referral)
      .reduce((s,d)=>s+Number(d.amount||0),0);
  },0);
  const boxesToday = ambs.reduce((sum,a)=>{
    return sum + store.boxes.filter(b=>parseDateISO(b.date)===t && String(b.phone||"").trim()===a.phone).length;
  },0);

  const gAmt = Number(store.goals.branch_daily_amount||0);
  const gBoxes = Number(store.goals.branch_daily_boxes||0);
  const pAmt = gAmt>0 ? amountToday/gAmt : 0;
  const pBoxes = gBoxes>0 ? boxesToday/gBoxes : 0;

  const topAmbs = ambs.map(a=>{
    const amt = store.donations.filter(d=>parseDateISO(d.date)===t && String(d.referral||"").trim()===a.referral)
      .reduce((s,d)=>s+Number(d.amount||0),0);
    return {id:a.id, name:a.name, amt};
  }).sort((a,b)=>b.amt-a.amt).slice(0,6);

  // branch rank among branches (by score today)
  const branchScores = store.branches.map(b=>{
    const ambsB = store.ambassadors.filter(a=>a.branch_id===b.id);
    const amt = ambsB.reduce((sum,a)=> sum + store.donations.filter(d=>parseDateISO(d.date)===t && String(d.referral||"").trim()===a.referral)
      .reduce((s,d)=>s+Number(d.amount||0),0), 0);
    const bx = ambsB.reduce((sum,a)=> sum + store.boxes.filter(x=>parseDateISO(x.date)===t && String(x.phone||"").trim()===a.phone).length, 0);
    return {id:b.id, score: amt + bx*300};
  }).sort((a,b)=>b.score-a.score);
  const rank = branchScores.findIndex(x=>x.id===branchId)+1 || null;

  return { br, amountToday, amountYesterday, boxesToday, pAmt, pBoxes, topAmbs, rank, t, y };
}

async function assignCouponIfEligibleAsync(store, ambId, progress){
  if(progress < 1) return {store, coupon:null};
  const amb = findById(store.ambassadors, ambId);
  if(!amb) return {store, coupon:null};

  // If already visible for this ambassador locally
  const existing = (store.coupons || []).find(c=>c.assigned_to===ambId && (c.status==="visible" || c.status==="shown"));
  if(existing) return {store, coupon: existing};

  const result = await claimCoupon(ambId);
  if(!result.ok) return {store, coupon:null, error: result.error};

  const coupon = result.coupon;

  // Merge coupon into store
  store.coupons = Array.isArray(store.coupons) ? store.coupons : [];
  const idx = store.coupons.findIndex(c=>c.id===coupon.id);
  if(idx>=0) store.coupons[idx] = coupon;
  else store.coupons.push(coupon);

  saveStore(store);
  return {store, coupon};
}

// Backward-compatible sync wrapper (returns immediately; UI pages should use async)
function assignCouponIfEligible(store, ambId, progress){
  return {store, coupon:null};
}

function webShareOrCopy(text){
  if(navigator.share){
    return navigator.share({text});
  }
  return navigator.clipboard.writeText(text).then(()=>alert("تم نسخ الرسالة ✅"));
}

function buildPublishText(store, amb){
  let t = store.publish?.textTemplate || "";
  t = t.replaceAll("#كود-الإحالة", amb?.referral || "");
  // #رقم-البوابة could be a generic portal number; we’ll set as branch id for now
  t = t.replaceAll("#رقم-البوابة", amb?.branch_id || "");
  return t;
}

// CSV parsing (simple)
function parseCSV(text){
  const lines = text.replace(/\r/g,"").split("\n").filter(l=>l.trim().length);
  if(!lines.length) return [];
  const sep = lines[0].includes(";") ? ";" : ",";
  const rows = [];
  const headers = splitCSVLine(lines[0], sep).map(h=>h.trim());
  for(let i=1;i<lines.length;i++){
    const vals = splitCSVLine(lines[i], sep);
    const obj = {};
    headers.forEach((h,idx)=> obj[h]= (vals[idx] ?? "").trim());
    rows.push(obj);
  }
  return rows;
}
function splitCSVLine(line, sep){
  const out=[]; let cur=""; let q=false;
  for(let i=0;i<line.length;i++){
    const ch=line[i];
    if(ch === '"' ){ q=!q; continue; }
    if(!q && ch===sep){ out.push(cur); cur=""; continue; }
    cur += ch;
  }
  out.push(cur);
  return out;
}

function mapDonationRow(r){
  // Accept Arabic/English headers
  const amount = r["مبلغ التبرع"] ?? r["amount"] ?? r["Amount"] ?? r["المبلغ"] ?? "";
  const date = r["تاريخ التبرع"] ?? r["date"] ?? r["Date"] ?? r["التاريخ"] ?? "";
  const referral = r["كود الإحالة"] ?? r["referral"] ?? r["Referral"] ?? r["code"] ?? "";
  return {amount:Number(amount||0), date: parseDateISO(date), referral:String(referral||"").trim()};
}
function mapBoxRow(r){
  const amount = r["مبلغ الصندوق"] ?? r["amount"] ?? "";
  const goal = r["هدف الصندوق"] ?? r["goal"] ?? "";
  const phone = r["رقم جوال المنشئ"] ?? r["phone"] ?? r["creator_phone"] ?? "";
  const date = r["تاريخ الانشاء"] ?? r["date"] ?? r["created_at"] ?? "";
  return {amount:Number(amount||0), goal:Number(goal||0), phone:String(phone||"").trim(), date: parseDateISO(date)};
}
function mapAmbRow(r){
  const name = r["اسم السفير"] ?? r["name"] ?? "";
  const phone = r["رقم الجوال"] ?? r["phone"] ?? "";
  const referral = r["كود الإحالة"] ?? r["referral"] ?? "";
  const branch = r["الفرع"] ?? r["branch"] ?? r["branch_id"] ?? "";
  return {name:String(name||"").trim(), phone:String(phone||"").trim(), referral:String(referral||"").trim(), branch_name:String(branch||"").trim()};
}
function mapCouponRow(r, idx){
  const code = r["الكوبون"] ?? r["code"] ?? "";
  const company = r["الشركة"] ?? r["company"] ?? "";
  const status = r["مخفي/ظاهر"] ?? r["status"] ?? "hidden";
  return {id:`C${String(idx+1).padStart(3,"0")}`, code:String(code||"").trim(), company:String(company||"").trim(), status:(String(status||"hidden").includes("ظاهر")||String(status).toLowerCase().includes("vis"))?"visible":"hidden", assigned_to:null, note:"عليك بالعافية 😋"};
}

function normalizeBranchesFromAmbassadors(store){
  // ensure branch ids exist
  const byName = new Map(store.branches.map(b=>[b.name,b]));
  for(const a of store.ambassadors){
    const name = a.branch_name || "";
    if(!name) continue;
    if(!byName.has(name)){
      const id = "B" + Math.random().toString(16).slice(2,6).toUpperCase();
      const br = {id, name, annual_cost:0, covered:0, stage1_target_pct:0.65, stage1_current_pct:0.0};
      store.branches.push(br);
      byName.set(name, br);
    }
    a.branch_id = byName.get(name).id;
    delete a.branch_name;
  }
}

function generateAccessCode(prefix="AMB"){
  const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s=prefix+"-";
  for(let i=0;i<6;i++) s += chars[Math.floor(Math.random()*chars.length)];
  return s;
}

window.UTQ = {
  loadStore, loadStoreAsync, saveStore, saveStoreAsync, getAdminKey, setAdminKey, getSession, setSession, clearSession, requireRole,
  todayISO, parseDateISO, fmtSAR, clamp01,
  computeAmbassadorStats, computeBranchStats,
  assignCouponIfEligible, assignCouponIfEligibleAsync, webShareOrCopy, buildPublishText,
  parseCSV, mapDonationRow, mapBoxRow, mapAmbRow, mapCouponRow,
  normalizeBranchesFromAmbassadors, generateAccessCode
};
