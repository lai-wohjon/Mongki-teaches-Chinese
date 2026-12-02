
/* ---------- small pinyin on Chinese text + tappable words ---------- */
let DICTW = {}, DICTC = {};
const GOLINK = {today:['today'], practice:['use'], library:['lib'], me:['me']};
function goLink(id){
  if (GOLINK[id]) return go(GOLINK[id][0]);
  if (MODES[id]) return go('use', id);
}
function linkLabel(id){ const m = MODES[id]; return m ? m.zh + ' ' + m.en : ({today:'今天 Today', practice:'练习 Practice', library:'词库 Words', me:'我 Me'}[id] || id); }
function charPy(ch){ const d = DICTC[ch]; return d ? d[0] : ''; }
let DICTF = {}, DICTT = 6e7;
/* best split by word frequency (like jieba), so 我想吃香蕉 -> 我|想|吃|香蕉, not 吃香|蕉 */
function segment(run){
  const n = run.length, best = new Array(n+1).fill(-Infinity), pick = new Array(n+1).fill(1);
  best[n] = 0;
  for (let i = n-1; i >= 0; i--){
    for (let L = Math.min(12, n - i); L >= 1; L--){
      const w = run.substr(i, L), known = BYH[w] || DICTW[w];
      if (!known && L > 1) continue;
      const f = DICTF[w] || (known ? 300 : 1), sc = Math.log(f / DICTT) + best[i+L];
      if (sc > best[i]){ best[i] = sc; pick[i] = L; }
    }
  }
  const out = []; let i = 0;
  while (i < n){
    const L = pick[i], w = run.substr(i, L), c = BYH[w];
    if (c) out.push({w, n:c.n, k:c.k});
    else { const d = DICTW[w]; out.push({w, n: d ? d[0] : (L === 1 ? charPy(w) : '')}); }
    i += L;
  }
  return out;
}
function zwEl(seg, inert){
  const ch = [...seg.w], ss = (seg.n || '').split(/\s+/).filter(Boolean);
  const el = h('span',{class:'zw'+(inert ? ' zi' : ''), 'data-w':seg.w}); el.lang = 'zh';
  const rt = (txt, s) => h('rt',{class:S.prof.colour && s ? 't'+toneOf(s) : ''}, txt);
  if (ss.length === ch.length){
    ch.forEach((x,i) => el.append(h('ruby', null, x, rt(numToMark(ss[i].toLowerCase()), ss[i]))));
  } else if (ss.length){
    el.append(h('ruby', null, seg.w, rt(ss.map(s => numToMark(s.toLowerCase())).join(' '), ss[0])));
  } else el.append(seg.w);
  return el;
}
const ANN_SKIP = '#pyt,.brand,.zw,ruby,rt,.flash,.opt,.opts,.noann,summary,input,textarea,select,option,.pill,.toast,.who,.stat,.sheet-big,script,style,.tonebtns';
const ANN_RE = /(⟦\w+⟧)|([㐀-鿿]+)/g;
const annSkipped = el => { const s = el.closest(ANN_SKIP); if (!s) return false; if (s.matches('.flash') && el.closest('.res')) return false; if (s.matches('.cardpill')) return false; const a = el.closest('.annok'); return !(a && s.contains(a)); };
function annotateNode(root){
  if (!root || !root.nodeType) return;
  const base = root.nodeType === 3 ? root.parentElement : root;
  if (!base || (root.nodeType === 3 && annSkipped(base))) return;
  const nodes = [];
  if (root.nodeType === 3) nodes.push(root);
  else {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode:n => /[㐀-鿿]|⟦/.test(n.nodeValue) && n.parentElement && !annSkipped(n.parentElement) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT});
    while (tw.nextNode()) nodes.push(tw.currentNode);
  }
  for (const n of nodes){
    const s = n.nodeValue; ANN_RE.lastIndex = 0; let last = 0, m; const frag = document.createDocumentFragment();
    while ((m = ANN_RE.exec(s))){
      if (m.index > last) frag.append(s.slice(last, m.index));
      if (m[1]){ const id = m[1].slice(1,-1); if (GOLINK[id] || MODES[id]) frag.append(h('button',{class:'navlink', onclick:e=>{ e.stopPropagation(); goLink(id); }}, '↗ ' + linkLabel(id))); else frag.append(m[1]); }
      else { const inert = !!(n.parentElement && n.parentElement.closest('button,.tile,a,.it,nav,.lv')); for (const sg of segment(m[2])) frag.append(zwEl(sg, inert)); }
      last = m.index + m[0].length;
    }
    if (last < s.length) frag.append(s.slice(last));
    n.replaceWith(frag);
  }
}
let annQ = new Set(), annT = 0;
function annSchedule(n){ annQ.add(n); if (!annT) annT = requestAnimationFrame(() => { annT = 0; const q = [...annQ]; annQ.clear(); for (const x of q) if (x.isConnected !== false) annotateNode(x); }); }
function initAnnotator(){
  document.body.classList.toggle('nopy', S.prof.py === false);
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 || n.nodeType === 3) annSchedule(n); }).observe(document.body, {childList:true, subtree:true});
  document.addEventListener('click', e => { const z = e.target.closest && e.target.closest('.zw:not(.zi)'); if (z){ e.stopPropagation(); if (tab === 'word' && !z.closest('#peek')) openWord(z.dataset.w); else peek(z.dataset.w); } }, true);
  const b = $('#pyt'); if (b){ b.onclick = () => { S.prof.py = S.prof.py === false; touch('prof'); document.body.classList.toggle('nopy', S.prof.py === false); b.setAttribute('aria-pressed', String(S.prof.py !== false)); toast(S.prof.py === false ? 'Pinyin hidden (tap any word for it)' : 'Pinyin on'); }; b.setAttribute('aria-pressed', String(S.prof.py !== false)); }
  annSchedule(document.body);
}

/* ---------- word peek sheet ---------- */
function pieces(w){
  const n = w.length, out = []; let i = 0;
  while (i < n){
    let L = i === 0 ? n - 1 : n - i, hit = 1;
    for (; L >= 2; L--){ const s = w.substr(i, L); if (BYH[s] || DICTW[s]){ hit = L; break; } }
    out.push(w.substr(i, hit)); i += hit;
  }
  return out;
}
function peek(w){
  closePeek();
  const c = BYH[w], d = DICTW[w], chs = [...w].filter(isCJK);
  const num = c ? c.n : d ? d[0] : charPy(w);
  const gloss = c ? c.e : d ? d[1] : (DICTC[w] && DICTC[w][1]) || '';
  const ss = (num || '').split(/\s+/).filter(Boolean);
  const big = h('div',{class:'sheet-big zh', lang:'zh'}); chs.forEach((x,i) => big.append(h('span',{class:'t'+(ss.length === chs.length ? toneOf(ss[i]) : 5)}, x)));
  const sh = h('div',{class:'sheet', role:'dialog', 'aria-label':w},
    h('div',{class:'grab'}),
    h('div',{class:'row'}, big, h('span',{class:'grow'}), icon('spk','Play', ()=>{ c ? speakCard(c) : speakText(w); })),
    h('div',{class:'py'}, ss.map((s,i) => h('span',{class:'t'+toneOf(s)}, numToMark(s.toLowerCase()) + (i < ss.length-1 ? ' ' : '')))),
    h('div',{class:'en'}, gloss || 'No short meaning on file, try Open card or ask a monkey.'),
    c && c.c ? h('p',{class:'small zh noann'}, '释义：', c.c) : null,
    chs.length > 1 ? h('div',{class:'chars'}, (pieces(w).length > 1 ? pieces(w) : chs).map(x => h('button',{class:'cbtn', onclick:()=>peek(x)}, h('b',{class:'zh'}, x), h('span',{class:'small'}, numToMark((wordInfo(x).num||'').toLowerCase())), h('span',{class:'small mute'}, (wordInfo(x).gloss||'').split(';')[0].slice(0,24))))) : null,
    h('div',{class:'row',style:'margin-top:10px'},
      !session ? h('button',{class:'btn', onclick:()=>{ closePeek(); openWord(w); }}, 'Open page →') : null,
      c && !session ? h('button',{class:'btn soft', onclick:()=>{ closePeek(); lastNav = {tab, sub}; go('lib', {detail:c.k}); }}, 'Card') : null,
      !c && num && w.length > 1 ? h('button',{class:'btn soft', onclick:()=>{ if (addCustom(w, num, gloss || '(add meaning)')) toast('Added to your cards'); else toast('Already in your cards'); closePeek(); }}, '+ Add to my cards') : null,
      h('button',{class:'btn ghost', onclick:closePeek}, 'Close')));
  const ov = h('div',{class:'ov', onclick:closePeek});
  const wrap = h('div',{id:'peek'}, ov, sh); document.body.append(wrap);
  requestAnimationFrame(() => wrap.classList.add('on'));
}
function closePeek(){ const p = $('#peek'); if (p) p.remove(); }
let lastNav = null;
let errToastAt = 0;
window.addEventListener('error', e => { if (Date.now() - errToastAt < 5000) return; errToastAt = Date.now(); toast('Hiccup: ' + String(e.message || e).slice(0,90) + (e.lineno ? ' @' + e.lineno + ':' + e.colno : '')); });
window.addEventListener('unhandledrejection', e => { if (Date.now() - errToastAt < 5000) return; errToastAt = Date.now(); const r = e.reason; toast('Hiccup: ' + String((r && (r.message || r.code)) || r).slice(0,90)); });

/* ---------- the teachers: backstory ---------- */
const LORE = {
  m:{
    name:'Mongki', zh:'吗喽 · 猴宝', tagline:'Chaotic baby. Oldest of the 吗喽 family. Powered by snacks.',
    bio:[
      'Small, fluffy, golden-brown, with arms that stick out sideways and a face the colour of pork floss. Mongki is the oldest of the 吗喽 family (the family name for both monkeys is 吗喽; Mongki is just the English name), and will tell you so: “Respect your elder.”',
      'He is also a professional at pretending not to know things. Ask him a hard question and he will say “huh? is it snack time?”, then quietly give you the right answer.',
      'His signature moves: a sulky “huwee…” when he’s annoyed, “oso” when he wants a turn, “rlyyy” for emphasis, and “dowan share” when food is involved. He also answers to “curly ongki”.'
    ],
    facts:[['Family name','吗喽'],['Real name','Pork floss Mongki'],['Role','Everyday Chinese: words, tones, chat'],['Weakness','Bananas. Any banana.'],['Says','huwee · oso · rlyyy']]
  },
  j:{
    name:'Jumbongki', zh:'吗喽 · 老猴总', tagline:'Former Head of Bananas. Now “between jobs neow”. Wears the tie.',
    bio:[
      'Big, pear-shaped, caramel-coloured, in a red-and-white striped tie. Jumbongki arrived this year and was a big deal, running the Banana desk, until the Great Banana Crash. The market fell, then the lights fell, then he fell.',
      'He retrained as a business consultant and now teaches 生意华语. Deadpan, precise, allergic to sloppy register. Underneath it, he is soft. Very soft. He will deny this: “Hmph.”',
      'He belongs to the same 吗喽 family as Mongki, and his real name is also pork floss (check the fur). He keeps the minutes of every session, files complaints about unfair word counts, and believes a single well-placed 成语 is worth ten sentences.'
    ],
    facts:[['Family name','吗喽'],['Former title','Head of Bananas'],['Status','Post-crash, between jobs neow'],['Role','生意华语, 成语, formal writing'],['Says','hmph · issid · neow']]
  }
};
function showLore(who){
  closePeek(); const L = LORE[who];
  const sh = h('div',{class:'sheet lore '+who, role:'dialog'},
    h('div',{class:'grab'}),
    h('div',{class:'row'}, mk(who, 84, 'idle'), h('div',{class:'grow'}, h('h2',{style:'margin:0'}, L.name, ' ', h('span',{class:'zh'}, L.zh)), h('p',{class:'small mute',style:'margin:2px 0 0'}, L.tagline))),
    L.bio.map(p => h('p',{class:'small noann',style:'margin:8px 0'}, p)),
    h('div',{class:'facts'}, L.facts.map(([a,b]) => h('div',null, h('span',{class:'small mute'}, a), h('b',{class:'small'}, b)))),
    h('div',{class:'row',style:'margin-top:10px'}, h('button',{class:'btn ghost', onclick:closePeek}, 'Close')));
  const wrap = h('div',{id:'peek'}, h('div',{class:'ov', onclick:closePeek}), sh); document.body.append(wrap); requestAnimationFrame(() => wrap.classList.add('on'));
}

/* ---------- word pages: a network of words ---------- */
let wordHist = [], wordBack = null;
function openWord(w){
  w = String(w || '').trim(); if (!w) return;
  closePeek();
  if (tab !== 'word'){ wordBack = {tab, sub}; wordHist = []; }
  else if (sub && sub.w && sub.w !== w) wordHist.push(sub.w);
  go('word', {w});
}
function wordBackBtn(){
  const back = wordHist.length ? '← ' + wordHist[wordHist.length-1] : '← Back';
  return h('button',{class:'btn soft noann', onclick:()=>{
    if (wordHist.length){ const p = wordHist.pop(); go('word', {w:p}); }
    else { const b = wordBack; wordBack = null; b && b.tab !== 'word' && b.tab !== 'session' ? go(b.tab, b.sub) : go('lib'); }
  }}, back);
}
function relatedWords(w){
  const out = []; const seen = new Set([w]);
  for (const k in DICTW){ if (k.length > w.length && k.length <= w.length + 2 && k.includes(w)){ out.push(k); } }
  out.sort((a,b) => a.length - b.length);
  return out.slice(0, 16);
}
function wordInfo(w){
  const c = BYH[w], d = DICTW[w];
  const num = c ? c.n : d ? d[0] : (w.length === 1 ? charPy(w) : [...w].map(charPy).join(' '));
  const gloss = c ? c.e : d ? d[1] : (DICTC[w] && DICTC[w][1]) || '';
  return {c, num, gloss};
}
async function getWordPage(w){
  S.cust.wp = S.cust.wp || {};
  if (S.cust.wp[w]) return S.cust.wp[w];
  const {c, gloss} = wordInfo(w);
  const r = await ask(sysPrompt('m', `Write a mini dictionary entry for 「${w}」 (${gloss}). Keep Chinese at the learner's level; example sentences at most 14 characters each. Reply {"zh":"1-2 simple Chinese sentences explaining the word","en":"1-2 sentence English explanation incl. register/nuance","ex":[{"zh":"...","py":"pinyin with tone marks","en":"English"},{"zh":"...","py":"...","en":"..."}]}`), 'fast');
  const o = (r && typeof r === 'object') ? r : {};
  const ex = (Array.isArray(o.ex) ? o.ex : []).map(x => ({zh:String((x && (x.zh||x.sentence))||'').trim(), py:String((x&&x.py)||''), en:String((x&&(x.en||x.english))||'')})).filter(x => x.zh);
  const e = {zh:String(o.zh||'').trim(), en:String(o.en||'').trim(), ex};
  if (!e.zh && !e.en && !ex.length) throw {code:'empty', message:'Claude sent no entry'};
  S.cust.wp[w] = e; touch('cust'); return e;
}
function wordEntryView(e){
  return h('div',null,
    e.zh ? h('div',{class:'res'}, h('div',{class:'small mute noann'}, '中文'), h('div',{class:'zh'}, e.zh)) : null,
    e.en ? h('div',{class:'res'}, h('div',{class:'small mute'}, 'English'), h('div',null, e.en)) : null,
    (e.ex||[]).map(x => h('div',{class:'res'}, h('div',{class:'row'}, h('span',{class:'zh',style:'font-size:18px'}, x.zh), icon('spk','Play', ()=>speakText(x.zh))), x.en ? h('div',{class:'small',style:'margin-top:4px'}, x.en) : null)));
}
function vWord(){
  const w = sub && sub.w || '', chs = [...w].filter(isCJK);
  const {c, num, gloss} = wordInfo(w);
  const ss = (num || '').split(/\s+/).filter(Boolean);
  const big = h('div',{class:'wbig zh noann', lang:'zh'}); chs.forEach((x,i) => big.append(h('span',{class:'t'+(ss.length === chs.length ? toneOf(ss[i]) : 5)}, x)));
  const chip = (x, extra) => h('button',{class:'cbtn noann', onclick:()=>openWord(x)}, h('b',{class:'zh'}, x), h('span',{class:'small'}, numToMark((wordInfo(x).num||'').toLowerCase())), h('span',{class:'small mute'}, (wordInfo(x).gloss||'').split(';')[0].slice(0,22)));
  const entryBox = h('div',null);
  const cached = S.cust.wp && S.cust.wp[w];
  const load = async btn => {
    if (btn) btn.disabled = true;
    entryBox.replaceChildren(h('p',{class:'small mute'}, 'Mongki is writing the entry…'));
    try { entryBox.replaceChildren(wordEntryView(await getWordPage(w))); }
    catch(err){ entryBox.replaceChildren(h('p',{class:'small'}, claudeErr(err)), h('button',{class:'btn soft', onclick:e=>load(e.currentTarget)}, 'Try again')); }
  };
  if (cached) entryBox.append(wordEntryView(cached));
  else entryBox.append(h('button',{class:'btn', onclick:e=>load(e.currentTarget)}, '✨ Explain it (Chinese + English, with examples)'));
  const pcs = (() => { if (chs.length < 2) return []; const seg = pieces(w); return seg.length > 1 ? seg : []; })();
  const rel = relatedWords(w);
  const card = h('div',{class:'card wpage'},
    wordBackBtn(),
    h('div',{class:'row',style:'margin-top:8px'}, big, h('span',{class:'grow'}), icon('spk','Play', ()=>{ c ? speakCard(c) : speakText(w); })),
    h('div',{class:'py noann'}, ss.map((s,i) => h('span',{class:'t'+toneOf(s)}, numToMark(s.toLowerCase()) + (i < ss.length-1 ? ' ' : '')))),
    h('div',{class:'en'}, gloss || 'No short meaning on file.'),
    c && c.c ? h('p',{class:'small zh'}, '释义：', c.c) : null,
    entryBox,
    chs.length > 1 && !(pcs.length === chs.length) ? h('div',null, h('h3',{class:'small mute',style:'margin:14px 0 4px'}, 'Characters'), h('div',{class:'chars'}, chs.map(x => chip(x)))) : null,
    pcs.length ? h('div',null, h('h3',{class:'small mute',style:'margin:14px 0 4px'}, 'Made of'), h('div',{class:'chars'}, pcs.map(x => chip(x)))) : null,
    rel.length ? h('div',null, h('h3',{class:'small mute',style:'margin:14px 0 4px'}, 'Words with ' + w), h('div',{class:'chars'}, rel.map(x => chip(x)))) : null,
    h('div',{class:'row',style:'margin-top:14px'},
      c ? h('button',{class:'btn soft', onclick:()=>{ lastNav = {tab, sub}; go('lib', {detail:c.k}); }}, 'Open card') : (w.length > 1 && num ? h('button',{class:'btn soft', onclick:()=>{ addCustom(w, num, gloss || '(add meaning)') ? toast('Added to your cards') : toast('Already in your cards'); render(); }}, '+ Add to my cards') : null)));
  view.append(card);
}
