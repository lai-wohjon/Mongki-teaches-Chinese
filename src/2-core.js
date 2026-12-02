<script>
{
/* ---------- tiny DOM helpers ---------- */
{ const ap = Element.prototype.append; Element.prototype.append = function(...a){ return ap.apply(this, a.filter(x => x != null && x !== false)); }; }
const $ = s => document.querySelector(s);
const view = $('#view');
function h(tag, props, ...kids){
  const el = document.createElement(tag);
  if (props) for (const [k,v] of Object.entries(props)){
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style') el.setAttribute('style', v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value' && tag === 'textarea') el.value = v;   /* an attribute would be ignored: text vanished on every redraw */
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(3)) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
const ICON = {
  spk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>',
  slow:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9v6h4l5 4V5L8 9z"/><text x="15" y="17" font-size="9" fill="currentColor" stroke="none">½</text></svg>',
  mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  undo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12"/></svg>',
  send:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12 20 4l-6 16-3-7z"/></svg>',
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 5 8 12l7 7"/></svg>'
};
const icon = (name, label, onclick) => h('button', {class:'iconbtn', 'aria-label':label, title:label, onclick, html:ICON[name]});
let toastT;
function toast(msg){ document.querySelectorAll('.toast').forEach(t=>t.remove()); const t = h('div',{class:'toast',role:'status'},msg); document.body.append(t); clearTimeout(toastT); toastT=setTimeout(()=>t.remove(),2800); }
const pad = n => String(n).padStart(2,'0');
const DAY = 864e5;
const dayKey = (t=Date.now()) => { const d = new Date(t - 4*36e5); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); };
const endOfDay = () => { const d = new Date(Date.now() - 4*36e5); d.setHours(0,0,0,0); return d.getTime() + DAY + 4*36e5; };
const shuffle = a => { for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random()*a.length)];
const hash = s => { let x=5381; for (const c of s) x=((x<<5)+x+c.charCodeAt(0))|0; return (x>>>0).toString(36); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const isCJK = s => /[\u3400-\u9fff]/.test(s);
const normEn = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function lev(a,b){ const m=a.length,n=b.length; if(!m) return n; if(!n) return m; let p=Array.from({length:n+1},(_,i)=>i); for(let i=1;i<=m;i++){ const c=[i]; for(let j=1;j<=n;j++) c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1)); p=c; } return p[n]; }

/* ---------- levels + teachers ---------- */
const LV = [null,
  {zh:'很简单', en:'Very easy', note:'HSK 1–2 · survival words, greetings, numbers'},
  {zh:'简单',   en:'Easy',      note:'HSK 3–4 · everyday conversation'},
  {zh:'中等',   en:'Medium',    note:'HSK 5–6 · opinions, work talk, first 成语'},
  {zh:'难',     en:'Hard',      note:'HSK 7–9 core · business register, common 成语'},
  {zh:'专家',   en:'Expert',    note:'HSK 7–9 advanced · formal writing, rarer 成语'}];
const TYPE = {w:'词语', c:'成语', b:'生意华语'};
const T = {
  m:{name:'Mongki', zh:'猴宝', img:'art/mongki.webp', cls:'m', voice:'zh-CN-XiaoxiaoNeural'},
  j:{name:'Jumbongki', zh:'老猴总', img:'art/jumbo.webp', cls:'j', voice:'zh-CN-YunyangNeural'}
};
const ownerOf = c => (c.t === 'b' || c.t === 'c' || c.L >= 4) ? 'j' : 'm';
function mk(who, size=64, anim='idle', lore=false){ const el = h('div',{class:'mk '+anim, style:`width:${size}px`}, h('img',{src:T[who].img, alt:T[who].name, draggable:'false'})); if (lore){ el.dataset.lore = who; el.title = 'Who is '+T[who].name+'?'; el.addEventListener('click', e => { e.stopPropagation(); showLore(who); }); } return el; }
function say(who, ...content){ return h('div',{class:'say '+T[who].cls}, mk(who, 52, 'idle', true), h('div',{class:'bub'}, h('div',{class:'who'}, T[who].name), ...content)); }
function animate(el, a){ if (!el) return; el.classList.remove('hop','tilt','wiggle','idle'); void el.offsetWidth; el.classList.add(a); setTimeout(()=>{ el.classList.remove(a); el.classList.add('idle'); }, 800); }
function confetti(chars='🍌✨🍌🎉'){ const c = h('div',{class:'conf'}); for (let i=0;i<18;i++) c.append(h('span',{style:`left:${Math.random()*100}vw;animation-delay:${Math.random()*.5}s`}, pick([...chars]))); document.body.append(c); setTimeout(()=>c.remove(), 2400); }
/* what the monkeys say: short, varied, by situation. [zh, en] */
const LINES = {
  m:{
    ok:[['对了！','Yes!'],['好棒！','Nice one!'],['厉害！','Steady!'],['完全正确！','Spot on!'],['太好了！','Shiok!'],['你很会嘛！','Look at you go!'],['对了！Yayyy～','Yayyy, correct!'],['你比我还聪明，huwee…','Smarter than me, huwee…']],
    close:[['差一点点！','So close!'],['声调再看看～','Check the tones~'],['几乎对了！','Almost there!']],
    no:[['没关系，再来！','No worries, again!'],['猴子也会掉下树～','Even monkeys fall out of trees~'],['记住它，下次就会了','Got it now, next time for sure'],['慢慢来','Take it slow'],['呜…huwee…没关系','Huwee… it’s okay'],['我也常常搞错，别告诉老猴总','I get it wrong too. Don’t tell Jumbongki.']],
    start:[['准备好了吗？','Ready?'],['我们开始吧！','Let’s go!'],['今天也一起加油！','Let’s do this together!'],['尊敬前辈，我们开始吧！','Respect your elder. Let’s begin!'],['学完才有零食！','Snacks after studying!']],
    tip:[['听不清楚就按喇叭，多听几次。','Can’t hear it? Tap the speaker again.'],['说出来，哪怕小声说也好。','Say it out loud, even a whisper helps.'],['错了才记得牢！','Mistakes make it stick!'],['先猜，再看答案。','Guess first, then check.'],['声调老是错？','Tones slipping? Drill them in ⟦tones⟧.'],['想马上用刚学的词？','Want to use today’s words right away? Try ⟦write⟧.']]
  },
  j:{
    ok:[['很好，记一功。','Good. Noted in your file.'],['非常专业。','Very professional.'],['这个表现，可以加薪。','That performance merits a raise.'],['准确无误。','Accurate.'],['不错，继续保持。','Good, keep it up.'],['记入会议纪要。','Entered into the minutes.'],['香蕉指数上升。','The Banana Index is up.']],
    close:[['方向对了，细节再调整。','Right direction, fix the details.'],['声调有误，客户会听错的。','Tone’s off; a client would mishear.'],['接近了。','Close.']],
    no:[['这次不算，下次补上。','This one doesn’t count. Make it up next time.'],['我已经记在会议记录里了。','I’ve noted it in the minutes.'],['没事，失败是成功之母。','Failure is the mother of success.'],['我们复盘一下。','Let’s review.'],['这就像当年的香蕉大崩盘。','This is my Great Banana Crash all over again.'],['哼。再来。','Hmph. Again.']],
    start:[['会议开始。','Meeting begins.'],['今天的议程很清楚。','Today’s agenda is clear.'],['时间就是金钱，开始吧。','Time is money. Begin.'],['哼，开会。','Hmph. Meeting begins.']],
    tip:[['生意场上，礼貌用语比单词更重要。','In business, polite formulas matter more than vocabulary.'],['用一个成语，比说十句话更有分量。','One well-placed 成语 outweighs ten sentences.'],['正式场合，多用“贵公司”“我方”。','Formally, say 贵公司 and 我方.'],['写邮件，先结论，后细节。','In emails: conclusion first, details after.'],['想练真实场合？','Want a real scene? Run a ⟦role⟧.'],['邮件写好了吗？','Draft your email with ⟦email⟧.']]
  }
};
const line = (who, kind) => pick(LINES[who][kind]);

/* ---------- pinyin + tones ---------- */
const MARKS = {a:'āáǎà',e:'ēéěè',i:'īíǐì',o:'ōóǒò',u:'ūúǔù',v:'ǖǘǚǜ'};
const MARK2 = {}; for (const [b,s] of Object.entries(MARKS)) [...s].forEach((ch,i)=>MARK2[ch]=[b,i+1]);
function numToMark(syl){
  const m = syl.match(/^([a-zü:]+?)([1-5])?$/i); if (!m) return syl;
  let s = m[1].replace(/u:/g,'v').replace(/ü/g,'v'), t = +(m[2]||5);
  if (t === 5 || t > 4) return s.replace(/v/g,'ü');
  const low = s.toLowerCase(); let idx = -1;
  if (low.includes('a')) idx = low.indexOf('a'); else if (low.includes('e')) idx = low.indexOf('e'); else if (low.includes('ou')) idx = low.indexOf('o');
  else { for (let i=low.length-1;i>=0;i--) if ('aeiouv'.includes(low[i])) { idx = i; break; } }
  if (idx < 0) return s;
  const v = low[idx], mk = MARKS[v][t-1];
  return (s.slice(0,idx) + (s[idx] === s[idx].toUpperCase() && s[idx] !== v ? mk.toUpperCase() : mk) + s.slice(idx+1)).replace(/v/g,'ü');
}
const syls = c => (c.n || '').split(/\s+/).map(x => x.replace(/[^a-zü:0-9]/gi,'')).filter(x => /[a-z]/i.test(x));
const toneOf = s => { const m = s.match(/([1-5])$/); return m ? +m[1] : 5; };
function pyEl(c, cls='py'){
  return h('div',{class:cls}, syls(c).map((s,i,a) => h('span',{class:'t'+toneOf(s)}, numToMark(s.toLowerCase()) + (i < a.length-1 ? ' ' : ''))));
}
/* big headword that opens the character-breakdown sheet when tapped */
function hzLink(c, colour){ const el = hzEl(c, colour); el.classList.add('zw','hzlink'); el.dataset.w = c.h; el.title = 'Tap for the character breakdown'; return el; }
function hzEl(c, colour){
  const ch = [...c.h], ss = syls(c), han = ch.filter(isCJK);
  const big = h('div',{class:'hz zh'+(ch.length > 4 ? ' long' : ''), lang:'zh'});
  if (colour && han.length === ss.length){ let j = 0; for (const x of ch) big.append(isCJK(x) ? h('span',{class:'t'+toneOf(ss[j++])}, x) : x); }
  else big.textContent = c.h;
  return big;
}
function parsePy(input){
  let tones = [], base = '';
  const s = input.toLowerCase().replace(/u:/g,'v').replace(/ü/g,'v');
  for (const ch of s.normalize('NFC')){
    if (MARK2[ch]) { base += MARK2[ch][0]; tones.push(MARK2[ch][1]); }
    else if (/[1-4]/.test(ch)) tones.push(+ch);
    else if (/[a-z]/.test(ch)) base += ch;
  }
  return {base, tones};
}
function expectedPy(c){
  const ss = syls(c).map(x => x.toLowerCase().replace(/u:/g,'v'));
  const base = ss.map(x => x.replace(/[1-5]$/,'')).join('');
  const raw = ss.map(toneOf);
  const alts = [raw];
  // tone sandhi: 一/不 and 3+3 → 2+3, so either form is accepted
  const ch = [...c.h].filter(isCJK);
  if (ch.length === raw.length){
    const s = raw.slice();
    for (let i=0;i<s.length-1;i++){
      if (ch[i] === '不' && s[i+1] === 4) s[i] = 2;
      if (ch[i] === '一') s[i] = s[i+1] === 4 ? 2 : 4;
      if (s[i] === 3 && s[i+1] === 3) s[i] = 2;
    }
    alts.push(s);
  }
  return {base, alts: alts.map(a => a.filter(t => t !== 5).join(''))};
}
const stripZh = s => s.replace(/[\s，。、！？,.!?；;：:“”"'…]/g,'');
function checkZh(input, c, dl){
  const a = input.trim(); if (!a) return {v:'no', g:1};
  if (isCJK(a)){
    const x = stripZh(a), y = stripZh(c.h);
    if (x === y) return {v:'ok', g:3};
    if (y.length >= 4 && lev(x,y) <= 1) return {v:'close', g:2, why:'One character off.'};
    return {v:'no', g:1};
  }
  const p = parsePy(a), e = expectedPy(c);
  if (p.base !== e.base){
    if (e.base.length >= 6 && lev(p.base, e.base) <= 1) return {v:'close', g:2, why:'Spelling slightly off.'};
    return {v:'no', g:1};
  }
  if (!p.tones.length) return dl <= 2 ? {v:'ok', g:3, why:'Add tones next time for full marks.'} : {v:'close', g:2, why:'Right syllables. Now add the tones (e.g. ni3hao3).'};
  if (e.alts.includes(p.tones.join(''))) return {v:'ok', g:3};
  return {v:'close', g:2, why:'Syllables right, tones off.'};
}
function checkEn(answer, c){
  const a = normEn(answer); if (!a) return {v:'no', g:1};
  const vs = c.e.split(/[;,/]/).map(x => normEn(x.replace(/\([^)]*\)/g,'').replace(/^to /,''))).filter(Boolean);
  const a2 = a.replace(/^to /,'');
  if (vs.some(v => v === a2 || (v.length > 3 && (v.includes(a2) && a2.length >= v.length*0.6)))) return {v:'ok', g:3};
  if (vs.some(v => lev(a2, v) <= (v.length >= 8 ? 2 : 1))) return {v:'close', g:2};
  return {v:'no', g:1};
}

/* ---------- state + persistence ---------- */
const NB = 16;
const S = {
  srs: Array.from({length:NB},()=>({ts:0,c:{}})),
  prof: {ts:0, days:{}, ob:false, name:'', goals:['daily'], bg:'none', role:'', canto:false, dl:1, placed:0,
         newPerDay:10, maxRev:150, colour:true, bananas:0, fed:0, cards:{}, acc:[], lastNew:[], lastSug:0},
  mist: {ts:0, items:[]},
  learner: {ts:0, text:''},
  cust: {ts:0, edits:{}, sus:{}, extra:[], ex:{}, br:{}, kn:{}, wp:{}}
};
const DOCS = ['prof','mist','learner','cust',...Array.from({length:NB},(_,i)=>'srs'+i)];
const getDoc = n => n.startsWith('srs') ? S.srs[+n.slice(3)] : S[n];
const thaw = v => { try { return v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; } catch { return v; } };
const setDoc = (n,v) => { v = thaw(v); if (n.startsWith('srs')) S.srs[+n.slice(3)] = v; else S[n] = v; };
let db = null, uid = null, sample = null, tts = null, dict = null;
const dirty = new Set(); const chains = {}; let saveT;
const LS = 'mongki-hy-v1:';
function lsGet(n){ try { return JSON.parse(localStorage.getItem(LS+n)); } catch { return null; } }
function lsSet(n,v){ try { localStorage.setItem(LS+n, JSON.stringify(v)); } catch {} }
function touch(n){ getDoc(n).ts = Date.now(); dirty.add(n); lsSet(n, getDoc(n)); clearTimeout(saveT); saveT = setTimeout(flush, 1200); }
function flush(){
  if (!db || !uid) return;
  for (const n of [...dirty]){
    if (n === 'prof' && (!pulled || !S.prof.ob)) continue;
    dirty.delete(n);
    const body = JSON.parse(JSON.stringify(getDoc(n)));
    chains[n] = (chains[n] || Promise.resolve()).then(() => db.collection('data/users/'+uid).doc(n).set(body))
      .then(() => setSync('Saved ✓'))
      .catch(e => { setSync(e && e.code === 'quota_exceeded' ? 'Storage full' : 'Save failed, retrying'); dirty.add(n); if (e && e.code !== 'invalid_argument') setTimeout(flush, 8000); });
  }
}
const setSync = t => { const s = $('#sync'); if (s) s.textContent = t; };
function mergeSrs(a,b){ const c = {...a.c}; for (const [k,v] of Object.entries(b.c||{})) if (!c[k] || (v[5]||0) > (c[k][5]||0)) c[k] = v; return {ts:Math.max(a.ts||0,b.ts||0), c}; }
function mergeIn(n, remote){
  if (!remote) return false;
  const local = getDoc(n);
  if (n.startsWith('srs')) { const m = mergeSrs(local, remote); const changed = JSON.stringify(m.c) !== JSON.stringify(remote.c||{}); setDoc(n, m); return changed; }
  if (n === 'prof' && remote.ob && !local.ob) { setDoc(n, {...local, ...remote}); return false; }
  if ((remote.ts||0) >= (local.ts||0)) { setDoc(n, {...local, ...remote}); return false; }
  return true;
}
async function pull(){
  if (!db || !uid) return;
  const snaps = await Promise.all(DOCS.map(n => db.collection('data/users/'+uid).doc(n).get().catch(()=>null)));
  snaps.forEach((s,i) => { const n = DOCS[i]; if (s && s.exists) { if (mergeIn(n, s.data())) touch(n); else lsSet(n, getDoc(n)); } else if (getDoc(n).ts) touch(n); });
}

/* ---------- deck ---------- */
let DECK = [], BYK = {}, BYH = {};
function card(k){ const b = BYK[k]; if (!b) return null; const e = S.cust.edits[k]; return e ? {...b, ...e} : b; }
function rebuildDeck(base){
  DECK = [...base, ...S.cust.extra]; BYK = {}; BYH = {};
  for (const c of DECK){ BYK[c.k] = c; if (!BYH[c.h]) BYH[c.h] = c; }
}
const bucket = cid => parseInt(hash(cid),36) % NB;
const stOf = cid => S.srs[bucket(cid)].c[cid];
function putSt(cid, st){ const b = bucket(cid); S.srs[b].c[cid] = st; touch('srs'+b); }
function delSt(cid){ const b = bucket(cid); delete S.srs[b].c[cid]; touch('srs'+b); }
const seen = c => !!stOf(c.k+'r');

/* ---------- scheduler (FSRS-style, ~90% target recall) ---------- */
const S0 = [0.3, 1, 2.5, 6];
function ivl(s){ const days = Math.max(s < 1 ? s : Math.round(s * (0.95 + Math.random()*0.1)), 0.007); return days * DAY; }
function initSt(g, now=Date.now()){ const s = S0[g-1], d = Math.min(10, Math.max(1, 5 - 1.2*(g-3))); return [s, d, now + ivl(s), 1, 0, now]; }
function review(st, g, now=Date.now()){
  let [s,d,,r,l,last] = st;
  const t = Math.max(0, (now - last)/DAY), R = Math.pow(1 + t/(9*s), -1);
  if (g === 1){ s = Math.max(0.2, Math.min(s*0.25, 2*Math.pow(d,-0.2)*(Math.pow(s+1,0.3)-1)*Math.exp(2*(1-R)) + 0.2)); l++; }
  else { const bonus = g===2 ? 0.55 : g===4 ? 1.5 : 1; s = s * (1 + Math.exp(1.5) * (11-d) * Math.pow(s,-0.2) * (Math.exp((1-R)*1.2) - 1 + 0.06) * bonus); }
  d = Math.min(10, Math.max(1, 0.9*(d - 0.8*(g-3)) + 0.5));
  const due = g === 1 ? now + 10*60e3 : now + ivl(s);
  return [s, d, due, r+1, l, now];
}
const fmtIvl = ms => { const d = ms/DAY; return d < 1/24 ? Math.max(1,Math.round(d*1440))+'m' : d < 1 ? Math.round(d*24)+'h' : d < 30 ? Math.round(d)+'d' : d < 365 ? (d/30).toFixed(1)+'mo' : (d/365).toFixed(1)+'y'; };

/* ---------- day log, streak, accuracy ---------- */
function logDay(field, n=1){ const k = dayKey(); const d = S.prof.days[k] || (S.prof.days[k] = {r:0,n:0,u:0,p:0}); d[field] = (d[field]||0) + n; touch('prof'); gameDay(field, n); }
const active = k => { const d = S.prof.days[k]; return d && ((d.r||0) + (d.n||0) + (d.u||0)) > 0; };
/* streak freezes: an inventory (starts at 2, buy more with bananas). A missed day is covered automatically
   if you have enough freezes for the whole gap. Days before this feature existed keep the old free weekly freeze. */
const FRZ_COST = 10, FRZ_MAX = 5;
let pulled = false;   /* true once cloud progress has loaded (or there is no cloud): never write the profile before that */
function frzInit(){ const P = S.prof; if (P.frz == null){ P.frz = 2; P.frzUsed = P.frzUsed || {}; P.frzStart = P.frzStart || dayKey(); } return P; }
function streakInfo(){
  const P = frzInit(), t = Date.now(), cov = k => active(k) || !!P.frzUsed[k];
  let s = 0, lastFreeze = -99, i = 0, froze = 0;
  if (!active(dayKey(t))) i = 1;
  for (; i < 800; i++){
    const k = dayKey(t - i*DAY);
    if (active(k)) { s++; continue; }
    if (P.frzUsed[k]) { froze++; continue; }
    if (k >= P.frzStart && pulled && P.ob){
      let g = 0; while (g <= P.frz && !cov(dayKey(t - (i+g)*DAY))) g++;
      if (g >= 1 && g <= P.frz && cov(dayKey(t - (i+g)*DAY))){
        for (let j = 0; j < g; j++) P.frzUsed[dayKey(t - (i+j)*DAY)] = 1;
        P.frz -= g; P.frzNote = g; touch('prof'); i--; continue;
      }
      break;
    }
    if (i - lastFreeze >= 7 && active(dayKey(t-(i+1)*DAY))) { lastFreeze = i; froze++; continue; }
    break;
  }
  return {s, froze, left: P.frz};
}
function buyFreeze(){
  const P = frzInit();
  if (P.frz >= FRZ_MAX) return toast(`You can hold at most ${FRZ_MAX} freezes.`);
  if (P.bananas < FRZ_COST) return toast(`A freeze costs ${FRZ_COST} 🍌. You have ${P.bananas}.`);
  P.bananas -= FRZ_COST; P.frz++; touch('prof'); confetti('🧊❄️🍌');
  toast('Jumbongki: Insurance purchased. Prudent.'); render();
}
function noteAcc(ok, card){ gameAnswer(ok, card); S.prof.acc = [...(S.prof.acc || []), ok ? 1 : 0].slice(-60); }
const accRate = () => { const a = S.prof.acc; return a.length < 25 ? null : a.reduce((x,y)=>x+y,0)/a.length; };

/* ---------- planning ---------- */
/* difficulty is a range [lo, hi]: new cards come from inside it; dl() is the middle, used for chat/prompt pitch */
const rng = () => { const p = S.prof, a = p.lo || p.dl || 1, b = p.hi || p.dl || a; return [Math.min(a,b), Math.max(a,b)]; };
const dl = () => { const [a,b] = rng(); return Math.round((a+b)/2); };
const lvOf = c => c.E || c.L;   /* effective level: very common words listed high in HSK (之, 以, 第一) count as easy */
const inRng = c => { const [a,b] = rng(), l = lvOf(c); return l >= a && l <= b; };
function setRange(a, b){ a = Math.max(1, Math.min(5, a)); b = Math.max(1, Math.min(5, b)); if (a > b) [a,b] = [b,a]; S.prof.lo = a; S.prof.hi = b; S.prof.dl = dl(); touch('prof'); }
const rngLabel = () => { const [a,b] = rng(); return a === b ? `${LV[a].zh} ${LV[a].en}` : `${LV[a].zh} ${LV[a].en} → ${LV[b].zh} ${LV[b].en}`; };
const wants = g => S.prof.goals.includes(g);
function lvlCount(L){ let n = 0, s = 0; for (const c of DECK) if (c.L === L && !c.src){ n++; if (seen(c) || S.cust.kn[c.k]) s++; } return {n, s}; }
const longCustom = c => !!c.src && [...c.h].filter(isCJK).length > 10;
function freshPool(n){
  const [lo, hi] = rng(), D = dl(), taken = new Set();
  const unseen = c => !longCustom(c) && !S.cust.sus[c.k] && !S.cust.kn[c.k] && !seen(c) && !taken.has(c.k);
  const grab = (pred, k) => { const g = []; for (const c of DECK){ if (g.length >= k) break; if (unseen(c) && pred(c)) { g.push(c); taken.add(c.k); } } return g; };
  const mine = grab(c => c.src === 'mistake' || c.src === 'mine', Math.ceil(n/3));
  const biz = grab(c => c.t === 'b' && inRng(c), Math.round(n*(wants('biz') ? 0.4 : D >= 3 ? 0.1 : 0)));
  const idi = grab(c => c.t === 'c' && inRng(c), Math.round(n*(wants('idiom') && hi >= 3 ? (D >= 4 ? 0.35 : 0.25) : D >= 4 ? 0.15 : 0)));
  const rest = Math.max(0, n - mine.length - biz.length - idi.length);
  // spread new words evenly across every level in the range, hardest first
  const lv = []; for (let L = hi; L >= lo; L--) lv.push(L);
  const per = lv.map(L => grab(c => lvOf(c) === L && c.t === 'w' && !c.src, rest));
  let words = [];
  for (let i = 0; words.length < rest && per.some(p => i < p.length); i++) for (const p of per) if (i < p.length && words.length < rest) words.push(p[i]);
  for (const p of per) for (const c of p) if (!words.includes(c)) taken.delete(c.k);
  const out = [], srcs = [words, biz, mine, idi];
  for (let i = 0; out.length < n && srcs.some(s => i < s.length); i++) for (const s of srcs) if (i < s.length && out.length < n) out.push(s[i]);
  // range used up: step outward (harder first, then easier)
  for (let L = hi+1; L <= 5 && out.length < n; L++) out.push(...grab(c => lvOf(c) === L && !c.src, n - out.length));
  for (let L = lo-1; L >= 1 && out.length < n; L--) out.push(...grab(c => lvOf(c) === L && !c.src, n - out.length));
  return out;
}
function quickChecks(n=3){
  if (S.prof.placed < 1) return [];
  const pool = DECK.filter(c => lvOf(c) <= S.prof.placed && lvOf(c) >= rng()[0] && !c.src && !seen(c) && !S.cust.kn[c.k] && !S.cust.sus[c.k] && c.t !== 'c');
  return shuffle(pool.slice(0, 900)).slice(0, n);
}
function planToday(){
  const eod = endOfDay(), today = S.prof.days[dayKey()] || {};
  const due = [], prodNew = [];
  const lo = rng()[0], keepEasy = S.prof.revEasy;
  for (const c of DECK){
    if (S.cust.sus[c.k] || longCustom(c)) continue;
    if (!keepEasy && !c.src && lvOf(c) < lo) continue;   /* below your range: reviews paused (toggle in difficulty help) */
    for (const dir of ['r','p']){ const st = stOf(c.k+dir); if (st && st[2] <= eod) due.push({k:c.k, dir, due:st[2]}); }
    if (!stOf(c.k+'p')) { const r = stOf(c.k+'r'); if (r && r[0] >= 2 && r[3] >= 2 && (c.src || inRng(c))) prodNew.push({k:c.k, dir:'p', fresh:true}); }
  }
  due.sort((a,b)=>a.due-b.due);
  const revs = due.slice(0, S.prof.maxRev);
  const nLeft = Math.max(0, S.prof.newPerDay - (today.n||0));
  const pLeft = Math.max(0, S.prof.newPerDay - (today.p||0));
  const qc = (today.qc ? [] : quickChecks(3));
  return {revs, fresh: freshPool(nLeft), prodNew: prodNew.slice(0, pLeft), qc, overdue: Math.max(0, due.length - S.prof.maxRev)};
}
function buildQueue(limit){
  const p = planToday();
  let revs = shuffle([...p.revs, ...p.prodNew]);
  let fresh = p.fresh;
  if (limit){ revs = revs.slice(0, limit); fresh = revs.length >= limit ? [] : fresh.slice(0, Math.max(0, Math.min(3, limit - revs.length))); }
  const q = p.qc.map(c => ({k:c.k, dir:'r', qc:true}));
  let fi = 0;
  revs.forEach((r,i) => { q.push(r); if (i % 4 === 3 && fi < fresh.length) q.push({k:fresh[fi++].k, intro:true}); });
  while (fi < fresh.length) q.push({k:fresh[fi++].k, intro:true});
  for (let i = 0; i < q.length; i++) if (q[i].intro && !q[i].queued){ q[i].queued = true; q.splice(Math.min(q.length, i+3), 0, {k:q[i].k, dir:'r', learn:true}); }
  return q;
}

/* ---------- audio: bundled recordings per level, device voice as fallback ---------- */
let AIDX = null, AUD = {}, curAudio = null, voices = [];
const audLoading = {};
let idxP = null;
const loadIdx = () => idxP || (idxP = fetch('audio/index.json').then(r => r.json()).then(m => { AIDX = m; }).catch(() => { idxP = null; }));
function loadChunk(n){
  if (AUD[n]) return Promise.resolve();
  return audLoading[n] || (audLoading[n] = fetch('audio/a'+n+'.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { AUD[n] = b; }).catch(() => { audLoading[n] = null; }));
}
function loadLevel(L){ return loadIdx(); }
async function playRec(c, slow){
  if (!c) return false;
  await loadIdx(); if (!AIDX) return false;
  const e = AIDX[c.k]; if (!e) return false;
  await loadChunk(e[0]); const b = AUD[e[0]]; if (!b) return false;
  try {
    const url = URL.createObjectURL(new Blob([b.slice(e[1], e[1]+e[2])], {type:'audio/mpeg'}));
    if (curAudio) curAudio.pause();
    const a = new Audio(url); a.playbackRate = slow ? 0.7 : 1; curAudio = a; a.onended = () => URL.revokeObjectURL(url);
    await a.play(); return true;
  } catch { return false; }
}
try { speechSynthesis.onvoiceschanged = () => { voices = speechSynthesis.getVoices(); }; voices = speechSynthesis.getVoices(); } catch {}
async function speakText(text, slow){
  text = String(text).replace(/\([^)]*\)/g,'').trim(); if (!text) return;
  const c = BYH[text]; if (c && await playRec(c, slow)) return;
  if (tts){ try { await tts.speak(text, {language:'zh-CN', rate: slow ? 0.75 : 1}); return; } catch(e){ if (e && e.code === 'not_granted') tts = null; else if (e && (e.code === 'busy' || e.code === 'viewer_stopped')) return; } }
  try {
    const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; u.rate = slow ? 0.7 : 0.95;
    const v = voices.find(v => /zh[-_]CN/i.test(v.lang)) || voices.find(v => /^zh/i.test(v.lang)); if (v) u.voice = v;
    if (!voices.length && !speakText.warned){ speakText.warned = true; toast('No Chinese voice here for this sentence. Recorded words still play.'); }
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch { if (!speakText.dead){ speakText.dead = true; toast('This view can’t play generated speech. Recorded words still play.'); } }
}
const speakCard = (c, slow) => playRec(c, slow).then(ok => ok || speakText(c.h, slow));
