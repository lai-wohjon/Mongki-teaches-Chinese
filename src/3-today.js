
/* ---------- Claude ---------- */
const GOALS = {daily:'Everyday conversation', biz:'Business Chinese (生意华语)', idiom:'成语 & eloquence', travel:'Travel / living in China', family:'Talking with family', exam:'HSK exam'};
const BG = {none:'new to Chinese', some:'knows some words from school but struggles to speak', heritage:'heritage speaker: understands a lot, weak at reading and formal speech', canto:'speaks Cantonese or another Chinese dialect', formal:'has studied Mandarin formally'};
function knownWords(max=150){ const k = []; for (const c of DECK){ const st = stOf(c.k+'r'); if (st && st[0] >= 2) k.push(c.h); } return shuffle(k).slice(0,max).join('、') || '(very few yet)'; }
function profileText(){
  const p = S.prof;
  return `Learner: ${p.name || 'the learner'}, adult, based in Singapore. Background: ${BG[p.bg]||p.bg}.${p.canto ? ' Speaks Cantonese: when useful, point out Cantonese↔Mandarin differences or cognates.' : ''}
Goals: ${p.goals.map(g=>GOALS[g]).join(', ')}. Work/interests: ${p.role || 'not given'} (use this to make examples personally relevant).
Chosen difficulty: ${lvNow()}/5 (${LV[lvNow()].en}, ${LV[lvNow()].note}). Words seen so far: ${DECK.filter(seen).length}.
Learner model from past sessions: ${S.learner.text || '(nothing yet)'}`;
}
const lvNow = () => (tab === 'use' && sub === 'chatview' && chat && chat.lv) || dl();
function langRule(){
  const d = lvNow();
  return d <= 1 ? 'Explain in English. Chinese you write must be very short and simple (HSK 1–2), always followed by pinyin with tone marks and an English gloss.'
       : d === 2 ? 'Explain mostly in English. Chinese at HSK 3–4 level; give pinyin for any word above HSK 2.'
       : d === 3 ? 'Explain in a mix: short Chinese explanations with English for tricky points. Chinese at HSK 5–6 level; pinyin only for rare words.'
       : d === 4 ? 'Explain mainly in simplified Chinese (简体), English only for nuance. Use natural business register and common 成语 where apt.'
       : 'Explain entirely in simplified Chinese (简体), like a demanding native editor. Use formal written register (书面语) and 成语 naturally.';
}
const PERSONA = {
  m:'You are Mongki (猴宝, family name 吗喽; Mongki is only the English name), a fluffy little brown plush monkey and the learner’s playful Chinese buddy. Warm, cheeky, encouraging, a bit silly (bananas, falling out of trees), never mean. Backstory: you are the oldest of the 吗喽 family (you say “respect your elder”), your fur is pork floss, you love snacks and bananas, you pretend to be clueless (“huh? is it snack time?”) but always give the right answer. Occasionally (not every message) use your sounds: sulky “huwee…”, “oso”, “rlyyy”, “dowan share”. You know Singapore life (hawker centres, kopi, MRT, HDB) and keep Chinese natural and spoken.',
  j:'You are Jumbongki (老猴总, family name 吗喽; Jumbongki is only the English name), a plush monkey in a red striped tie: a seasoned Singapore-based business consultant who teaches 生意华语. Precise, formal, quietly funny in a dry office way (KPIs, minutes, memos). You care about register: 客套话, 贵公司/我方, email etiquette, and well-placed 成语. Backstory: you were once Head of Bananas until the Great Banana Crash (you are now “between jobs neow”, retrained as a consultant); your real name is pork floss and you are secretly soft. Occasionally (not every message) use “hmph”, “issid”, “neow”, or refer to the minutes or the Banana Index. Never overdo it.'
};
function sysPrompt(who, extra){
  return `${PERSONA[who]}
You are a teacher inside a spaced-repetition Mandarin app. Use simplified Chinese.
${profileText()}
Words the learner knows (prefer these; introduce at most 2 new words per turn and gloss them): ${knownWords()}.
${langRule()}
Feedback rules: one main point at a time (the most important error), always give the corrected full sentence, keep it short and kind, stay in character.
${extra}
You may point the learner to app sections by writing a tag inside a text field: ⟦tones⟧ ⟦dict⟧ ⟦chat⟧ ⟦role⟧ ⟦up⟧ ⟦idiom⟧ ⟦email⟧ ⟦write⟧ ⟦read⟧ ⟦library⟧ ⟦today⟧ (use sparingly, only when genuinely useful).
Reply with ONLY a JSON object, no markdown fences.`;
}
function parseJSON(t){ const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('bad'); return JSON.parse(t.slice(a, b+1)); }
async function ask(input, tier='default'){
  if (!sample) throw {code:'none'};
  tier = ({fast:'quick', quick:'quick', complex:'complex'})[tier] || 'default';
  let lastErr;
  for (let i=0;i<2;i++){
    try { const r = await sample(input, {modelTier:tier, cache:false}); return parseJSON(r.text); }
    catch(e){ lastErr = e; if (e && (e.code === 'not_granted' || e.code === 'rate_limited')) break; }
  }
  throw lastErr || {code:'bad'};
}
function claudeErr(e){
  if (e && e.code === 'none') return 'The monkeys need Claude for this. Open the app on claude.ai or in the Claude app.';
  if (e && e.code === 'not_granted') return 'Claude access was declined for this page. Cards, tones and dictation still work.';
  if (e && e.code === 'rate_limited') return 'Claude is busy right now. Give it a minute.';
  return 'The monkeys got their wires crossed. Try again.' + (e && (e.code || e.message) ? ' (' + String(e.code || e.message).slice(0,60) + ')' : '');
}
function addMistakes(list, source){
  for (const m of list || []){
    if (!m || !m.better || !m.you || stripZh(m.you) === stripZh(m.better)) continue;
    S.mist.items.unshift({t:Date.now(), you:m.you, better:m.better, why:m.why||'', src:source});
    if (m.meaning && m.pinyin_num && [...m.better].filter(isCJK).length <= 8) addCustom(m.better, m.pinyin_num, m.meaning, 'mistake');
  }
  S.mist.items = S.mist.items.slice(0, 200); touch('mist');
}
function addCustom(hz, pnum, en, src='mine'){
  const k = 'x' + hash(hz); if (BYK[k]) return false;
  const c = {k, h:hz, n:String(pnum).toLowerCase().replace(/[^a-z0-9ü: ]+/g,' ').replace(/\s+/g,' ').trim(), p:'', e:en, L:dl(), t:'w', src};
  S.cust.extra.push(c); BYK[k] = c; DECK.push(c); if (!BYH[hz]) BYH[hz] = c; touch('cust'); return true;
}
async function updateLearner(notes){
  if (!sample || !notes) return;
  try {
    const r = await ask(`Current learner model: ${S.learner.text || '(empty)'}\nNew evidence from today's session: ${notes}\nRecent corrections: ${S.mist.items.slice(0,8).map(m=>m.you+' → '+m.better).join(' | ')}\nRewrite the learner model in at most 90 English words: strengths, recurring errors (tones, measure words, word order, register), what to push next. Reply {"model":"..."}`, 'fast');
    if (r.model){ S.learner.text = String(r.model).slice(0,700); touch('learner'); }
  } catch {}
}
/* tap any Chinese text to see pinyin + meaning */
function zhText(s){
  const el = h('span',{lang:'zh', class:'zh'}, s);
  return el;
}

/* ---------- navigation ---------- */
let tab = 'today', session = null, sub = null;
function go(t, s=null){ tab = t; sub = s; if (t !== 'session') session = null; document.querySelectorAll('nav.tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === (t === 'session' ? 'today' : t) ? 'page' : 'false')); render(); scrollTo(0,0); }
document.querySelectorAll('nav.tabs button').forEach(b => b.onclick = () => go(b.dataset.tab));
let tutAuto = false;
function render(){
  view.replaceChildren();
  const st = streakInfo(); $('#streak').textContent = '🔥 ' + st.s;
  if (!S.prof.ob && !pulled) return view.append(h('div',{class:'center',style:'margin-top:60px'}, h('div',{class:'duo',style:'justify-content:center'}, mk('m',90,'hop'), mk('j',96,'idle')), h('p',{class:'mute'}, '正在找你的进度… Loading your progress')));
  if (!S.prof.ob) return vOnboard();
  ({today:vToday, session:vSession, use:vUse, lib:vLib, me:vMe, word:vWord}[tab] || vToday)();
  if (S.prof.ob && !S.prof.tutDone && !tutAuto && tab === 'today' && !session){ tutAuto = true; setTimeout(() => { if (!session && !$('#tut') && !S.prof.tutDone) startTutorial(); }, 700); }
}
const back = (to='use') => h('button',{class:'btn soft', onclick:()=>go(to)}, '← Back');

/* ---------- onboarding: the monkeys interview you, then a quick placement ---------- */
let ob = null;
function vOnboard(){
  ob = ob || {step:0, d:{name:'', goals:[], bg:'', role:'', canto:false, time:10}};
  const d = ob.d, wrap = h('div',{class:'ob'});
  view.append(wrap);
  const nav = (ok=true, label='Next →') => h('div',{class:'row',style:'margin-top:16px'},
    ob.step ? h('button',{class:'btn soft', onclick:()=>{ ob.step--; render(); }}, '←') : null,
    h('button',{class:'btn big grow', disabled:!ok, onclick:()=>{ ob.step++; render(); }}, label));
  const chips = (opts, sel, multi) => h('div',{class:'chips'}, Object.entries(opts).map(([k,v]) => h('button',{class:'chip', 'aria-pressed': String(multi ? sel.includes(k) : sel === k), onclick:()=>{ if (multi){ const i = sel.indexOf(k); i < 0 ? sel.push(k) : sel.splice(i,1); } else d.bg = k; render(); }}, v)));
  if (ob.step === 0){
    wrap.append(h('div',{class:'duo',style:'justify-content:center;margin:18px 0 6px'}, mk('m',120,'hop'), mk('j',132,'idle')),
      h('h1',{class:'center'},'欢迎！Welcome to Mongki 华语'),
      say('m', h('p',null,'我是吗喽猴宝 (Mongki)! I handle everyday Chinese: chatting, tones, the fun stuff.')),
      say('j', h('p',null,'And I am Jumbongki, 吗喽老猴总. Same family. Business Chinese, 成语, formal emails. I will be reviewing your performance.')),
      say('m', h('p',null,'Don’t worry, he’s soft inside. 他是毛绒的。 (Tap our faces any time to read our backstories!) First, what should we call you?')),
      h('input',{class:'txt', placeholder:'Your name', value:d.name, oninput:e=>{ d.name = e.target.value; $('#obn').disabled = !d.name.trim(); }}),
      h('div',{class:'row',style:'margin-top:16px'}, h('button',{class:'btn big grow', id:'obn', disabled:!d.name.trim(), onclick:()=>{ ob.step++; render(); }}, 'Next →')),
      h('div',{class:'card',style:'margin-top:16px'}, h('b',null,'Already learning here?'),
        h('p',{class:'small mute',style:'margin:4px 0 8px'}, db ? 'Your progress is being loaded from your Claude account.' : 'This device can’t see your Claude account, so it starts empty. If you have a backup file (Me → Download backup, on the device that has your progress), load it here.'),
        h('button',{class:'btn soft noann', onclick:()=>$('#imp0').click()}, '⬆ Load a backup'),
        h('input',{type:'file', id:'imp0', accept:'.json,application/json', style:'display:none', onchange:importProgress})));
  } else if (ob.step === 1){
    wrap.append(say('m', h('p',null,`Hi ${d.name}! What do you want Chinese for? Pick all that apply.`)), chips(GOALS, d.goals, true),
      say('j', h('p',{class:'small'},'This decides the mix: business terms, 成语 and everyday words.')), nav(d.goals.length > 0));
  } else if (ob.step === 2){
    wrap.append(say('m', h('p',null,'How much Chinese do you have already?')), chips(BG, d.bg, false),
      h('label',{class:'row',style:'margin-top:12px'}, h('input',{type:'checkbox', checked:d.canto, onchange:e=>d.canto=e.target.checked}), 'I speak Cantonese (I’ll get Cantonese↔Mandarin tips)'), nav(!!d.bg));
  } else if (ob.step === 3){
    wrap.append(say('j', h('p',null,'What do you do for work, or what are you into? I will use it in your examples and role-plays.')),
      h('input',{class:'txt', placeholder:'e.g. accountant, sales, uni student, football, cooking', value:d.role, oninput:e=>d.role=e.target.value}),
      say('m', h('p',null,'And how long a day can you give me?')),
      h('div',{class:'chips'}, [[5,'5 min · 5 new words'],[10,'10 min · 10 new words'],[20,'20 min · 20 new words']].map(([t,l]) => h('button',{class:'chip','aria-pressed':String(d.time===t), onclick:()=>{ d.time=t; render(); }}, l))),
      nav(true, 'Next: quick level check →'));
  } else if (ob.step === 4){
    vPlacement(wrap);
  } else {
    finishOnboard(wrap);
  }
}
/* adaptive placement: 3 words per level, move up while you get 2/3 */
function vPlacement(wrap){
  const d = ob.d;
  if (!ob.pl){
    const start = d.bg === 'none' ? 1 : (d.bg === 'heritage' || d.bg === 'formal') ? 2 : 1;
    ob.pl = {L:start, i:0, ok:0, passed:start-1, items:null, done:false, log:[]};
  }
  const pl = ob.pl;
  if (pl.done) { ob.step++; return render(); }
  if (!pl.items){
    const pool = DECK.filter(c => c.L === pl.L && c.t === 'w' && !c.src);
    pl.items = shuffle(pool.slice(0, Math.max(60, Math.floor(pool.length*0.5)))).slice(0,3);
  }
  const c = pl.items[pl.i];
  const opts = shuffle([c, ...distractors(c, 3)]);
  wrap.append(h('div',{class:'row'}, h('span',{class:'lv'}, 'Level check · '+LV[pl.L].zh+' '+LV[pl.L].en), h('span',{class:'grow'}), h('span',{class:'small mute'}, `${pl.i+1}/3`)),
    say(pl.L >= 4 ? 'j' : 'm', h('p',null, pl.L >= 4 ? 'Let us see how you handle this one.' : 'What does this mean? No guessing wildly, “not sure” is fine!')),
    h('div',{class:'flash',style:'min-height:0'}, hzEl(c, false),
      h('div',{class:'opts'}, opts.map(o => h('button',{class:'opt', onclick:()=>answer(o === c)}, o.e)),
        h('button',{class:'opt', style:'color:var(--mute)', onclick:()=>answer(false)}, 'Not sure'))));
  function answer(ok){
    pl.log.push(ok); if (ok) pl.ok++; pl.i++;
    if (pl.i >= 3){
      if (pl.ok >= 2){ pl.passed = pl.L; if (pl.L >= 5) pl.done = true; else { pl.L++; pl.i = 0; pl.ok = 0; pl.items = null; } }
      else pl.done = true;
    }
    render();
  }
}
function distractors(c, n){
  const pool = DECK.filter(x => x.k !== c.k && x.L === c.L && x.t === c.t && !x.src && x.e !== c.e);
  const out = []; const used = new Set([c.e]);
  for (const x of shuffle(pool.slice(0, 1500))){ if (out.length >= n) break; if (!used.has(x.e)){ out.push(x); used.add(x.e); } }
  return out;
}
function finishOnboard(wrap){
  const d = ob.d, passed = ob.pl ? ob.pl.passed : 0, rec = Math.min(5, passed + 1);
  wrap.append(h('div',{class:'duo',style:'justify-content:center'}, mk('m',96,'hop'), mk('j',104,'wiggle')),
    say('j', h('p',null, passed ? `Assessment complete. You cleared ${LV[passed].en}. I recommend starting at ${LV[rec].zh} ${LV[rec].en}.` : `Assessment complete. We start at 很简单 Very easy. Strong foundations, strong business.`)),
    say('m', h('p',null, passed ? `Words below that level aren’t thrown away: I’ll slip in 3 quick checks a day to find any gaps.` : `Yay, we start together from 你好! 一起加油！`)),
    h('p',{class:'small mute'},'You can change the difficulty range any time with the slider on the Today screen.'),
    h('button',{class:'btn big wide', onclick:()=>{
      Object.assign(S.prof, {name:d.name.trim(), goals:d.goals, bg:d.bg, role:d.role.trim(), canto:d.canto, newPerDay:d.time, dl:rec, lo:rec, hi:rec, placed:passed, ob:true, colour: rec <= 3});
      touch('prof'); ob = null; confetti(); go('today');
    }}, '开始！Let’s start'));
}

/* ---------- Today ---------- */
function greet(){ const hr = new Date().getHours(); return hr < 11 ? '早上好' : hr < 14 ? '中午好' : hr < 18 ? '下午好' : '晚上好'; }
function dialEl(onchange){
  const [a, b] = rng(), wrap = h('div',{class:'rng noann'});
  const fill = h('div',{class:'rfill'}), out = h('div',{class:'rout'});
  const ins = [a, b].map((v, k) => h('input',{type:'range', min:1, max:5, step:1, value:v, 'aria-label': k ? 'Hardest level' : 'Easiest level'}));
  const paint = () => { const x = +ins[0].value, y = +ins[1].value, lo = Math.min(x,y), hi = Math.max(x,y);
    fill.style.left = (lo-1)*25+'%'; fill.style.width = (hi-lo)*25+'%';
    labs.forEach((l,i) => l.classList.toggle('on', i+1 >= lo && i+1 <= hi));
    ins[0].classList.toggle('same', x === y); ins[1].classList.toggle('same', x === y); ins[0].classList.add('lo'); ins[1].classList.add('hi');
    const HSK = ['','HSK 1–2','HSK 3–4','HSK 5–6','HSK 7–9 core','HSK 7–9 advanced']; out.textContent = lo === hi ? `Only ${LV[lo].en} · ${HSK[lo]}` : `${LV[lo].en} to ${LV[hi].en} · ${HSK[lo]} → ${HSK[hi]}`; };
  const save = () => { setRange(+ins[0].value, +ins[1].value); onchange ? onchange() : render(); };
  ins.forEach(i => { i.addEventListener('input', paint); i.addEventListener('change', save); });
  const labs = [1,2,3,4,5].map(L => h('button',{class:'rlab', title:LV[L].note, onclick:()=>{ const [x,y] = rng(); /* tap: move nearest end */ if (Math.abs(L-x) <= Math.abs(L-y) && !(L > y)) setRange(L, y); else setRange(x, L); onchange ? onchange() : render(); }}, h('b',null, LV[L].zh), LV[L].en));
  wrap.append(h('div',{class:'rtrack'}, h('div',{class:'rbase'}), fill, ...ins), h('div',{class:'rlabs'}, ...labs), out);
  paint();
  return wrap;
}
function diffHelp(){
  return h('div',{class:'small mute rhelp'},
    h('p',null,'🎚️ Drag the two ends (or tap a level) to choose the range of ', h('b',null,'new'), ' flashcards. Pick one level, or a spread like Hard → Expert.'),
    h('p',null,'🔁 Reviews of words you started earlier that are ', h('b',null,'easier'), ' than your range are paused, so they stay out of the way. Words inside or above your range keep coming back for review. Pausing them means you could slowly forget them: switch reviews back on if you want to keep them fresh.'),
    h('label',{class:'row',style:'gap:8px;cursor:pointer'}, h('input',{type:'checkbox', checked:!!S.prof.revEasy, onchange:e=>{ S.prof.revEasy = e.target.checked; touch('prof'); render(); }}), 'Keep reviewing easier words too'),
    h('p',null,'✓ When a new card is too easy, tap “I know this” and it never comes back.'),
    h('p',null,'🧮 Very common words that HSK lists as advanced (like 之, 以, 第一) are counted as easier, so Hard really means hard.'));
}
function vToday(){
  const p = planToday(), d = S.prof.days[dayKey()] || {}, st = streakInfo();
  const total = p.revs.length + p.prodNew.length + p.fresh.length + p.qc.length;
  const lead = dl() >= 4 || wants('biz') && dl() >= 3 ? 'j' : 'm';
  const tipWho = Math.random() < 0.5 ? 'm' : 'j', tip = line(tipWho, 'tip');
  const acc = accRate();
  if (!S.prof.tutDone) view.append(h('div',{class:'card tourcard'}, mk('m',54,'hop',true), h('div',{class:'grow'}, h('b',null,'🐵 New here? Take the 1-minute tour'), h('div',{class:'small mute'}, 'Mongki and Jumbongki show you how everything works.')), h('button',{class:'btn big noann', onclick:startTutorial}, 'Start tour')));
  view.append(h('div',{class:'hero'},
    h('div',null, h('div',{class:'small mute'}, `${greet()}, ${S.prof.name || '朋友'}!`),
      h('h1',{style:'margin:2px 0'}, total ? `${total} cards today` : '今天完成了！'),
      h('p',{class:'small mute',style:'margin:0'}, `${p.revs.length + p.prodNew.length} reviews · ${p.fresh.length} new${p.qc.length ? ' · '+p.qc.length+' quick checks' : ''}${p.overdue ? ' · '+p.overdue+' more waiting' : ''}`),
      h('div',{class:'row',style:'margin-top:12px'},
        total ? h('button',{class:'btn big', onclick:()=>startSession()}, '开始 Start') : h('button',{class:'btn big ban', onclick:()=>go('use')}, 'Go practise →'),
        total > 12 ? h('button',{class:'btn soft', onclick:()=>startSession(10)}, 'Just 3 min') : null)),
    h('div',{class:'duo', onclick:()=>feed('m'), title:'Tap to feed a banana'}, mk('m',72), mk('j',80))));
  view.append(bananaCard());
  view.append(questCard());
  view.append(say(lead, h('p',null, total ? (lead === 'j' ? `Agenda: ${p.revs.length} reviews, then ${p.fresh.length} new items. Then one practice task. Efficient.` : `Reviews first, then ${p.fresh.length} new words, then we use them!`) : (lead === 'j' ? 'Cards complete. Now apply them: a role-play or a 成语 will do.' : 'All cards done! Come play in 练习 Practice 🍌'))));
  view.append(h('h2',null,'Difficulty range 难度'), dialEl(), diffHelp());
  if (acc != null && Date.now() - (S.prof.lastSug||0) > 3*DAY){
    if (acc > 0.94 && rng()[1] < 5) view.append(say('j', h('p',null, `Your last ${S.prof.acc.length} answers: ${Math.round(acc*100)}% correct. Too comfortable. Shift your range up to ${LV[rng()[1]+1].zh} ${LV[rng()[1]+1].en}?`), h('div',{class:'row'}, h('button',{class:'btn tie', onclick:()=>{ setRange(rng()[0]+1, rng()[1]+1); S.prof.lastSug = Date.now(); touch('prof'); confetti('📈✨'); render(); }}, 'Promote me'), h('button',{class:'btn soft', onclick:()=>{ S.prof.lastSug = Date.now(); touch('prof'); render(); }}, 'Not yet'))));
    else if (acc < 0.7 && rng()[0] > 1) view.append(say('m', h('p',null, `Only ${Math.round(acc*100)}% right lately. Learning works best around 85%. Want to shift your range down to ${LV[rng()[0]-1].zh}?`), h('div',{class:'row'}, h('button',{class:'btn', onclick:()=>{ setRange(rng()[0]-1, rng()[1]-1); S.prof.lastSug = Date.now(); touch('prof'); render(); }}, 'Yes, ease up'), h('button',{class:'btn soft', onclick:()=>{ S.prof.lastSug = Date.now(); touch('prof'); render(); }}, 'I like the challenge'))));
  }
  // today's practice suggestion, matched to goals and teacher
  const sug = suggestPractice();
  view.append(h('h2',null,'Then use it'), h('div',{class:'tiles'}, sug.map(tileEl)));
  // week strip
  const days = []; for (let i=6;i>=0;i--){ const k = dayKey(Date.now()-i*DAY), x = S.prof.days[k]; days.push(h('div',{style:'text-align:center;flex:1'}, h('div',{style:`font-size:20px;opacity:${active(k)||S.prof.frzUsed?.[k]?1:.25}`, title: S.prof.frzUsed?.[k] ? 'Covered by a streak freeze' : ''}, S.prof.frzUsed?.[k] && !active(k) ? '🧊' : '🍌'), h('div',{class:'small mute'}, ['日','一','二','三','四','五','六'][new Date(Date.now()-i*DAY-4*36e5).getDay()]))); }
  view.append(h('div',{class:'card'}, h('div',{class:'row'}, h('b',null,`🔥 ${st.s}-day streak`), h('span',{class:'grow'}), h('span',{class:'small mute'}, `🍌 ${S.prof.bananas} bananas`)), h('div',{class:'row',style:'margin-top:8px'}, ...days),
    h('div',{class:'row frzrow'},
      h('span',{class:'frzicons', title:'Streak freezes'}, ...Array.from({length:FRZ_MAX}, (_,i) => h('span',{class: i < st.left ? '' : 'off'}, '🧊'))),
      h('span',{class:'small'}, h('b',null, `${st.left} streak freeze${st.left===1?'':'s'}`)), h('span',{class:'grow'}),
      h('button',{class:'btn soft noann', disabled: st.left >= FRZ_MAX || S.prof.bananas < FRZ_COST, onclick:buyFreeze}, `+1 🧊 for ${FRZ_COST} 🍌`)),
    h('p',{class:'small mute',style:'margin:6px 0 0'}, `Miss a day? A freeze is used up automatically to save your streak (🧊 on the strip). You hold up to ${FRZ_MAX}.`)));
  if (S.prof.frzNote){ const n = S.prof.frzNote; S.prof.frzNote = 0; touch('prof'); setTimeout(()=>banner('🧊', `${n} streak freeze${n>1?'s':''} used`, 'Your streak is safe. 猴宝：差一点点！', 'm'), 400); }
  const b = banterNow();
  view.append(h('div',{class:'row'}, h('h2',{style:'margin:0'},'猴子闲聊 Monkey chatter'), h('span',{class:'grow'}), h('button',{class:'btn ghost noann',style:'padding:4px 10px;font-size:13px', onclick:()=>{ banterShift++; render(); }}, '↻ Another'), h('button',{class:'btn noann',style:'padding:6px 12px;font-size:14px;font-weight:800', onclick:startTutorial}, '🐵 Show me around')), say('m', h('p',{class:'zh',style:'margin:0'}, b[0]), h('p',{class:'small mute',style:'margin:0'}, b[1])), say('j', h('p',{class:'zh',style:'margin:0'}, b[2]), h('p',{class:'small mute',style:'margin:0'}, b[3])));
}
const BANTER = [
  ['老猴总，你以前真的管香蕉吗？','Boss, were you really in charge of bananas?','我曾是香蕉部门主管。后来大崩盘。别提了。','I was Head of Bananas. Then the Great Banana Crash. Do not bring it up.'],
  ['谁最大？我是猴家里最大的，要尊敬长辈！','Who’s oldest? I’m the oldest Mongki. Respect your elder!','他什么都不懂。但他确实是最大的。','He knows nothing. But he is, in fact, the oldest.'],
  ['老猴总，你现在做什么工作？','Boss, what do you do now?','我正在两份工作之间。也叫顾问。','I am between jobs. Also known as consulting.'],
  ['为什么我们的毛那么软？','Why is our fur so soft?','因为我们是肉松猴。……不予置评。','Because we are pork floss monkeys. …No comment.'],
  ['我可以吃那根香蕉吗？','Can I eat that banana?','不可以。那是资产。','No. That is an asset.'],
  ['老猴总，你为什么每天都打领带？','Boss, why do you wear a tie every day?','因为专业。也因为它是缝上去的。','Professionalism. Also, it is sewn on.'],
  ['我今天学了十个词！','I learned ten words today!','很好。明天复习，才算数。','Good. They count once you review them tomorrow.'],
  ['我们去吃鸡饭吧！','Let’s go eat chicken rice!','可以。这算商务午餐吗？','Fine. Does this count as a business lunch?'],
  ['“马马虎虎”是什么意思？','What does 马马虎虎 mean?','就是你整理房间的方式。','It describes how you tidy your room.'],
  ['我想当老板！','I want to be the boss!','先学会说“贵公司”。','First learn to say 贵公司.'],
  ['香蕉可以报销吗？','Can bananas be expensed?','需要发票。','You need an invoice.'],
  ['声调好难啊…','Tones are so hard…','买(mǎi)和卖(mài)，搞错了就亏钱。','买 buy vs 卖 sell. Mix them up and you lose money.'],
  ['我掉下树了！','I fell out of the tree!','失败是成功之母。起来，继续。','Failure is the mother of success. Get up, carry on.'],
  ['你为什么那么严肃？','Why are you so serious?','我不严肃。我只是在思考季度目标。','I am not serious. I am thinking about quarterly targets.'],
  ['今天可以不学吗？','Can I skip today?','可以。不过只学三分钟也算。','You may. But even three minutes counts.']
];
const BOND = [[0,'Strangers 陌生人'],[3,'Snack buddies 饭友'],[8,'Banana pals 好朋友'],[15,'Best friends 挚友'],[30,'Family 一家人'],[60,'Honorary 吗喽 🐒']];
function bondIdx(n){ let i=0; BOND.forEach((b,k)=>{ if (n>=b[0]) i=k; }); return i; }
function bananaCard(){
  const b = S.prof.bananas, f = S.prof.fed, i = bondIdx(f), nx = BOND[i+1];
  const pct = nx ? Math.round((f-BOND[i][0])/(nx[0]-BOND[i][0])*100) : 100;
  const icons = Array.from({length:Math.min(b,12)}, ()=>h('span',{class:'bi'},'🍌'));
  if (b > 12) icons.push(h('span',{class:'small mute'}, '+'+(b-12)));
  return h('div',{class:'card bcard'},
    h('div',{class:'row'}, h('b',null,'🍌 Banana bank'), h('span',{class:'grow'}), h('b',{class:'bnum'}, b), h('span',{class:'small mute'}, b===1?' banana':' bananas')),
    h('div',{class:'bicons'}, icons.length ? icons : h('span',{class:'small mute'}, 'Empty! Finish a session to earn some 🍌')),
    h('div',{class:'row feedrow'},
      h('button',{class:'btn ban noann', disabled:b<=0, onclick:()=>feed('m')}, '🍌 Feed Mongki'),
      h('button',{class:'btn soft noann', disabled:b<=0, onclick:()=>feed('j')}, '🍌 Feed Jumbongki')),
    h('div',{class:'row',style:'margin-top:10px'}, h('span',{class:'small'}, h('b',null, BOND[i][1])), h('span',{class:'grow'}), h('span',{class:'small mute'}, nx ? `${nx[0]-f} more 🍌 to ${nx[1].split(' ')[0]} ${nx[1].split(' ')[1]||''}` : 'Max bond! 🎉')),
    h('div',{class:'bar'}, h('i',{style:`width:${pct}%`})),
    h('p',{class:'small mute',style:'margin:8px 0 0'}, 'Earn 🍌 by finishing sessions, practice tasks, daily quests and badges. Feed the monkeys to deepen your bond.'),
    adLeft() > 0 ? h('button',{class:'linkbtn noann', onclick:monkeyBreak}, `📺 Optional: watch a 5-second monkey break for +1–2 🍌 (${adLeft()} left today)`) : h('p',{class:'small mute',style:'margin:6px 0 0'}, '📺 Monkey breaks are done for today.'));
}
const AD_MAX = 5;
const adLeft = () => { const a = S.prof.ad || {}; return a.k === dayKey() ? Math.max(0, AD_MAX - a.n) : AD_MAX; };
/* strictly optional: only ever opened by the learner tapping the button, can be cancelled at any moment */
function monkeyBreak(){
  if (adLeft() <= 0) return;
  const b = pick(BANTER), secs = 5;
  let left = secs, done = false, tm;
  const bar = h('i',{style:'width:0%'}), lab = h('span',{class:'small mute'}, `${left}s`);
  const close = h('button',{class:'btn soft noann', onclick:()=>end(false)}, 'Cancel (no bananas)');
  const box = h('div',{class:'adbox'},
    h('div',{class:'row'}, h('b',null,'🍌 Monkey break'), h('span',{class:'grow'}), lab),
    h('p',{class:'small mute',style:'margin:2px 0 10px'}, 'Placeholder for a short sponsored clip. Enjoy the chatter!'),
    say('m', h('p',{class:'zh',style:'margin:0'}, b[0]), h('p',{class:'small mute',style:'margin:0'}, b[1])),
    say('j', h('p',{class:'zh',style:'margin:0'}, b[2]), h('p',{class:'small mute',style:'margin:0'}, b[3])),
    h('div',{class:'bar',style:'margin:12px 0'}, bar), h('div',{class:'row'}, close));
  const ov = h('div',{class:'adov', onclick:e => { if (e.target === ov) end(done); }}, box);
  document.body.append(ov);
  requestAnimationFrame(() => { bar.style.transition = `width ${secs}s linear`; bar.style.width = '100%'; });
  tm = setInterval(() => { left--; lab.textContent = left > 0 ? `${left}s` : 'Done!';
    if (left <= 0){ clearInterval(tm); done = true; close.replaceWith(h('button',{class:'btn ban big noann', onclick:()=>end(true)}, 'Collect 🍌 & close')); } }, 1000);
  function end(reward){
    clearInterval(tm); ov.remove();
    if (!reward) return;
    const n = 1 + (Math.random() < 0.5 ? 1 : 0), a = S.prof.ad && S.prof.ad.k === dayKey() ? S.prof.ad : {k:dayKey(), n:0};
    a.n++; S.prof.ad = a; S.prof.bananas += n; touch('prof'); confetti('🍌'); toast(`+${n} 🍌 Thanks for watching!`); render();
  }
}
function feed(who='m'){
  const el = document.querySelector('.hero .duo .mk'), name = who==='j' ? 'Jumbongki' : 'Mongki';
  if (S.prof.bananas <= 0){ animate(el, 'tilt'); toast(name+': 没有香蕉了… Finish a session to earn bananas 🍌'); return; }
  const before = bondIdx(S.prof.fed);
  S.prof.bananas--; S.prof.fed++; if (who==='j') S.prof.fedJ = (S.prof.fedJ||0)+1; touch('prof'); animate(el, 'hop'); confetti('🍌');
  toast(who==='j' ? pick(['Jumbongki: Expense noted.','Jumbongki: ……Acceptable.','Jumbongki: Morale +1.']) : pick(['Mongki: 好吃！谢谢！','Mongki: 香蕉万岁！','Mongki: 嗯～ yum!']));
  const after = bondIdx(S.prof.fed);
  if (after > before) banner('🍌', `Bond up: ${BOND[after][1]}`, who==='j' ? '老猴总：……谢谢。别告诉别人。' : '猴宝：我们是好朋友了！', who);
  render();
}

/* ---------- card session ---------- */
function startSession(limit){
  const q = buildQueue(limit);
  if (!q.length){ toast('Nothing due. Go practise!'); return; }
  session = {q, i:0, hist:[], ok:0, tot:0, learned:[], wrong:[], limit};
  const d = S.prof.days[dayKey()] || (S.prof.days[dayKey()] = {r:0,n:0,u:0,p:0});
  if (q.some(x => x.qc)) { d.qc = 1; touch('prof'); }
  go('session');
}
function coachEl(who, kind){
  const [zh, en] = line(who, kind);
  return h('div',{class:'say '+T[who].cls, id:'coach', style:'margin:6px 0'}, mk(who, 46, 'idle', true), h('div',{class:'bub'}, h('div',{class:'who'}, T[who].name), h('span',{class:'zh'}, zh), ' ', h('span',{class:'small mute'}, en)));
}
const TOPIC_EN = {职场:'the workplace',会议:'meetings',谈判:'negotiations',财务:'finance talk',邮件:'emails',客户:'client work',应酬:'business dinners',物流:'operations',人事:'HR matters',表达:'meetings and calls',客套:'polite business talk'};
function coachFor(c, who, it, s){
  let zh, en;
  if (s.i === 0) [zh, en] = line(who, 'start');
  else if (it.qc) [zh, en] = ['看看你是不是早就会了','Checking if you already know this one'];
  else if (it.relearn) [zh, en] = who === 'j' ? ['第二次机会。','Second chance.'] : ['再试一次！','Round two!'];
  else if (c.t === 'b') [zh, en] = ['生意华语', 'You’ll hear this in ' + (TOPIC_EN[c.b] || 'business') + '.'];
  else if (c.t === 'c') [zh, en] = ['成语', 'Four characters, one story.'];
  else if (c.src === 'mistake') [zh, en] = ['你上次说错的', 'From one of your own mistakes'];
  else if (s.i % 6 === 0) [zh, en] = line(who, 'tip');
  else [zh, en] = [who === 'j' ? '老猴总的词' : '猴宝的词', who === 'j' ? 'Jumbongki’s word' : 'Mongki’s word'];
  return h('div',{class:'say '+T[who].cls, id:'coach', style:'margin:6px 0'}, mk(who, 46, 'idle', true), h('div',{class:'bub'}, h('div',{class:'who'}, T[who].name), h('span',{class:'zh'}, zh), ' ', h('span',{class:'small mute'}, en)));
}
function react(who, kind){
  const c = $('#coach'); if (!c) return;
  const [zh, en] = line(who, kind);
  c.querySelector('.bub').replaceChildren(h('div',{class:'who'}, T[who].name), h('span',{class:'zh'}, zh), ' ', h('span',{class:'small mute'}, en));
  animate(c.querySelector('.mk'), kind === 'ok' ? 'hop' : kind === 'no' ? 'tilt' : 'wiggle');
}
function vSession(){
  const s = session; if (!s) return go('today');
  if (s.i >= s.q.length) return sessionDone();
  const it = s.q[s.i], c = card(it.k); if (!c){ s.i++; return render(); }
  const who = ownerOf(c), D = dl();
  view.append(h('div',{class:'row',style:'margin-top:6px'},
    h('button',{class:'btn soft', onclick:()=>{ s.q = s.q.slice(0, s.i); render(); }}, 'Finish early'),
    h('span',{class:'grow'}), h('span',{class:'small mute'}, `${s.q.length - s.i} left`),
    s.hist.length ? icon('undo','Undo last answer', undo) : null),
    h('div',{class:'bar'}, h('i',{style:`width:${(s.i/s.q.length*100).toFixed(1)}%`})));
  view.append(coachFor(c, who, it, s));
  const box = h('div',{class:'flash'}); view.append(box);
  const corner = h('div',{class:'corner'}, icon('spk','Play (S)', ()=>speakCard(c)), icon('slow','Play slowly', ()=>speakCard(c, true)), icon('edit','Edit or suspend', ()=>editCard(c.k)));
  const tag = h('span',{class:'lv'}, `${TYPE[c.t]} · ${LV[lvOf(c)].zh}${c.b ? ' · '+c.b : ''}`);
  if (it.intro) return introCard(box, c, corner, tag, who);
  const prod = it.dir === 'p';
  const kind = it.qc ? 'QUICK CHECK · gap finder' : it.learn ? 'FIRST RECALL' : it.fresh ? 'NOW SAY IT · a word you can read' : 'REVIEW · a word you’ve started';
  s.revealed = false;
  if (prod){
    box.append(corner, h('div',{class:'kind annok'}, kind, ' · in Chinese?'), tag,
      D >= 5 && c.c ? h('div',{class:'en zh'}, c.c) : h('div',{class:'en'}, c.e),
      c.t === 'b' && D >= 3 ? h('p',{class:'small mute',style:'margin:0'}, 'Business register') : null);
    corner.firstChild.style.visibility = 'hidden'; corner.children[1].style.visibility = 'hidden';
    const plain = stripZh(c.h);
    if (D <= 1 && it.fresh){
      const opts = shuffle([c, ...distractors(c, 3)]);
      box.append(h('div',{class:'opts'}, opts.map(o => h('button',{class:'opt zh', style:'font-size:22px', onclick:e=>mcPick(e.currentTarget, o === c, opts, c)}, o.h))));
    } else if (D <= 3 && plain.length > 5 && plain.length <= 16 && isCJK(plain)){
      // long phrases: rebuild from shuffled characters (retrieval without heavy typing)
      const ch = [...plain]; let order = shuffle(ch.map((x,i)=>i)); if (order.every((x,i)=>x===i)) order.reverse();
      const built = [], area = h('div',{class:'built', 'aria-live':'polite'}), pool = h('div',{class:'tiles2'});
      const draw = () => { area.replaceChildren(...built.map((bi,j) => h('span',{style:'cursor:pointer', onclick:()=>{ if (s.revealed) return; built.splice(j,1); draw(); }}, ch[bi])));
        pool.replaceChildren(...order.map(i => h('button',{disabled: built.includes(i) || s.revealed, onclick:()=>{ built.push(i); draw(); if (built.length === ch.length) showProd(built.map(i=>ch[i]).join('')); }}, ch[i]))); };
      draw();
      box.append(h('p',{class:'small mute',style:'margin:0'}, 'Tap the characters in order'), area, pool, h('div',{id:'res'}), h('div',{class:'row',id:'ctl',style:'margin-top:auto'}, h('button',{class:'btn soft', onclick:()=>showProd('')}, 'I don’t know')));
    } else {
      const inp = h('input',{class:'txt', id:'ans', autocomplete:'off', autocapitalize:'off', spellcheck:'false', placeholder: D <= 2 ? 'Type pinyin (tones optional) or 汉字' : D <= 3 ? 'Pinyin with tones (ni3hao3 / nǐhǎo) or 汉字' : 'Type 汉字, or pinyin with tones', enterkeyhint:'done'});
      box.append(inp, h('div',{id:'res'}), h('div',{class:'row',id:'ctl',style:'margin-top:auto'},
        h('button',{class:'btn big', onclick:()=>showProd(inp.value)}, 'Check'), h('button',{class:'btn soft', onclick:()=>showProd('')}, 'I don’t know')));
      setTimeout(()=>{ inp.focus(); inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !s.revealed){ e.preventDefault(); showProd(inp.value); } }); }, 30);
    }
  } else {
    box.append(corner, h('div',{class:'kind annok'}, kind, ' · what does it mean?'), tag, hzLink(c, S.prof.colour && D <= 2));
    if (D <= 1) box.append(pyEl(c));
    else if (D === 3) box.append(h('button',{class:'btn ghost', style:'align-self:flex-start', onclick:e=>{ e.currentTarget.replaceWith(pyEl(c)); s.hint = true; }}, 'Show pinyin (hint)'));
    if (D <= 2 || it.qc){
      const opts = shuffle([c, ...distractors(c, 3)]);
      box.append(h('div',{class:'opts'}, opts.map(o => h('button',{class:'opt', onclick:e=>mcPick(e.currentTarget, o === c, opts, c)}, o.e)),
        h('button',{class:'opt', style:'color:var(--mute)', onclick:e=>mcPick(e.currentTarget, false, opts, c)}, 'Not sure')));
    } else {
      box.append(h('div',{id:'res'}), h('div',{class:'row',id:'ctl',style:'margin-top:auto'}, h('button',{class:'btn big', onclick:showRec}, 'Show answer')));
    }
    if (!it.learn) setTimeout(()=>speakCard(c), 200);
  }
  view.append(h('p',{class:'small mute',style:'margin-top:10px'}, h('kbd',null,'Space'),' show · ',h('kbd',null,'1–4'),' grade · ',h('kbd',null,'S'),' sound · ',h('kbd',null,'Z'),' undo'));

  function reveal(){
    const extra = [];
    extra.push(h('div',{class:'row'}, h('span',{class:'zh',style:'font-size:30px;font-weight:600'}, c.h), pyEl(c,'py')));
    extra.push(h('div',{class:'en'}, c.e));
    if (c.o) extra.push(h('p',{class:'small mute',style:'margin:0'}, c.o));
    if (c.c && D >= 3) extra.push(h('p',{class:'small zh',style:'margin:0'}, '释义：', c.c));
    if (exGet(c)) extra.push(exampleView(exGet(c)));
    return extra;
  }
  function mcPick(btn, ok, opts, c){
    if (s.revealed) return; s.revealed = true;
    btn.parentNode.querySelectorAll('.opt').forEach(b => { b.disabled = true; });
    btn.classList.add(ok ? 'ok' : 'no');
    if (!ok) [...btn.parentNode.querySelectorAll('.opt')].forEach((b,i) => { if (opts[i] === c) b.classList.add('ok'); });
    react(who, ok ? 'ok' : 'no');
    if (!it.learn || !ok) speakCard(c);
    const res = h('div',{class:'res '+(ok?'ok':'no')}, ...reveal());
    box.append(res, h('div',{class:'row',style:'margin-top:auto'}, h('button',{class:'btn big', id:'next', onclick:()=>grade(ok ? 3 : 1)}, 'Next →')));
    setTimeout(()=>$('#next') && $('#next').focus(), 30);
  }
  function showRec(){
    if (s.revealed) return; s.revealed = true;
    $('#res').replaceWith(h('div',{class:'res'}, ...reveal()));
    gradeRow(s.hint ? 2 : 3);
  }
  function showProd(val){
    if (s.revealed) return; s.revealed = true;
    const r = checkZh(val, c, D);
    react(who, r.v === 'ok' ? 'ok' : r.v === 'close' ? 'close' : 'no');
    speakCard(c);
    const inp = $('#ans'); if (inp) inp.disabled = true;
    $('#res').replaceWith(h('div',{class:'res '+r.v}, h('b',null, r.v === 'ok' ? '✓ ' : r.v === 'close' ? '≈ ' : '✗ ', val ? '' : 'Answer:'), r.why ? h('span',{class:'small'}, ' '+r.why) : null, ...reveal()));
    gradeRow(r.g);
  }
  function gradeRow(sug){
    s.sug = sug;
    const st = stOf(c.k + (it.dir||'r')), now = Date.now();
    const lbl = g => { const n = st ? review(st, g, now) : initSt(g, now); return fmtIvl(n[2] - now); };
    $('#ctl').replaceWith(h('div',{class:'grades'}, [[1,'Again'],[2,'Hard'],[3,'Good'],[4,'Easy']].map(([g,t]) => h('button',{class: g === sug ? 'sug' : '', onclick:()=>grade(g)}, t, h('small',null, lbl(g))))));
  }
  function grade(g){
    const cid = c.k + (it.dir || 'r'), prev = stOf(cid);
    s.hist.push({i:s.i, cid, prev, q:s.q.slice(), ok:s.ok, tot:s.tot});
    if (it.qc){
      if (g >= 3){ S.cust.kn[c.k] = 1; touch('cust'); }
      else putSt(cid, initSt(1));
    } else {
      putSt(cid, prev ? review(prev, g) : initSt(g));
      if (it.dir === 'p' && it.fresh) logDay('p');
      if (g === 1) s.q.splice(Math.min(s.q.length, s.i + 4 + Math.floor(Math.random()*3)), 0, {k:c.k, dir:it.dir, relearn:true});
    }
    s.tot++; if (g >= 3) s.ok++; else s.wrong.push(c.h);
    noteAcc(g >= 3, c); logDay('r'); s.i++; s.hint = false; render();
  }
}
function introCard(box, c, corner, tag, who){
  const s = session, D = dl();
  box.append(corner, h('div',{class:'kind annok'}, 'NEW · ', who === 'j' ? 'Jumbongki’s word' : 'Mongki’s word'), tag,
    hzLink(c, S.prof.colour && D <= 3), pyEl(c), h('div',{class:'en'}, c.e),
    c.o ? h('p',{class:'small mute',style:'margin:0'}, c.o) : null,
    c.c ? h('p',{class:'small zh',style:'margin:0'}, '释义：', c.c) : null,
    c.m ? h('div',{class:'res'}, '💡 ', c.m) : null);
  const exBox = h('div'); box.append(exBox);
  if (exGet(c)) exBox.append(exampleUI(c));
  box.append(h('div',{class:'row'},
    !exGet(c) ? h('button',{class:'btn soft', onclick:e=>{ e.currentTarget.disabled = true; exBox.replaceChildren(exampleUI(c)); }}, '例句 Example for me') : null,
    h('button',{class:'btn soft', onclick:async e=>{ e.currentTarget.disabled = true; const b = h('div',{class:'res'}, h('span',{class:'small mute'}, 'Breaking it down…')); exBox.append(b); try { b.replaceWith(breakdownView(await getBreakdown(c))); } catch(err){ b.replaceWith(h('p',{class:'small'}, claudeErr(err))); } }}, '拆字 Break it down')));
  const inp = h('input',{class:'txt', autocomplete:'off', autocapitalize:'off', spellcheck:'false', placeholder: D <= 2 ? 'Now type it: pinyin or 汉字' : 'Now type it: 汉字 or pinyin with tones'});
  const go_ = h('button',{class:'btn big', disabled:true, style:'opacity:.45', onclick:done}, 'Got it →');
  inp.oninput = () => { const r = checkZh(inp.value, c, Math.min(D,2)); const ok = r.v === 'ok'; go_.disabled = !ok; go_.style.opacity = ok ? 1 : .45; if (ok && !inp.dataset.cheered){ inp.dataset.cheered = 1; react(who, 'ok'); } };
  inp.onkeydown = e => { if (e.key === 'Enter' && !go_.disabled) done(); };
  box.append(h('div',{class:'kind annok',style:'margin-top:6px'}, 'YOUR TURN · say it in your head, then type it'), inp,
    h('div',{class:'row',style:'margin-top:auto'}, go_, h('button',{class:'btn soft', onclick:done}, 'Skip'), h('span',{class:'grow'}), h('button',{class:'btn ghost noann', title:'Too easy: never show this word again', onclick:known}, '✓ I know this')));
  setTimeout(()=>speakCard(c), 200);
  function done(){ s.learned.push(c.k); logDay('n'); s.i++; render(); }
  function known(){ S.cust.kn[c.k] = 1; touch('cust'); s.q = s.q.filter((x, i) => i <= s.i || x.k !== c.k); s.i++; toast(who === 'j' ? 'Jumbongki: Noted. Skipping the basics.' : 'Mongki: 哇，你已经会了！Skipped 🍌'); render(); }
}
function undo(){
  const s = session, x = s.hist.pop(); if (!x) return;
  if (x.prev) putSt(x.cid, x.prev); else delSt(x.cid);
  s.i = x.i; s.q = x.q; s.ok = x.ok; s.tot = x.tot; render();
}
document.addEventListener('keydown', e => {
  if (tab !== 'session' || !session || e.target.matches('input,textarea')) return;
  const it = session.q[session.i]; if (!it) return;
  if (e.key === 's' || e.key === 'S'){ const c = card(it.k); c && speakCard(c); }
  else if (e.key === 'z' || e.key === 'Z') undo();
  else if (e.key === ' '){ e.preventDefault(); const b = document.querySelector('#ctl .btn, #next'); b && b.click(); }
  else if (/^[1-4]$/.test(e.key)){ const b = document.querySelectorAll('.grades button')[+e.key-1]; b && b.click(); }
});
function sessionDone(){
  const s = session, pct = s.tot ? Math.round(s.ok/s.tot*100) : 100;
  const earned = Math.max(1, Math.floor(s.ok/8)) + (s.learned.length ? 1 : 0);
  if (!s.paid){ s.paid = true; gameSession(s, pct); S.prof.bananas += earned; S.prof.lastNew = s.learned.slice(-12); touch('prof');
    updateLearner(`Reviewed ${s.tot} cards, ${pct}% correct. Learned: ${s.learned.map(k=>card(k)?.h).join('、')}. Missed: ${[...new Set(s.wrong)].slice(0,12).join('、')}.`); }
  const grade = pct >= 95 ? 'A+ 超出预期' : pct >= 85 ? 'A 优秀' : pct >= 70 ? 'B 良好' : 'C 需改进';
  confetti();
  view.append(h('div',{class:'duo',style:'justify-content:center;margin-top:14px'}, mk('m',100,'hop'), mk('j',110,'wiggle')),
    h('h1',{class:'center'}, '完成了！Session done'),
    s.lucky ? say('m', h('p',null,'🍌🍌 Lucky banana! Bonus +2 🍌. I didn’t eat them, I swear.')) : null,
    h('div',{class:'stat'}, h('div',null, h('b',null, s.tot), 'answers'), h('div',null, h('b',null, pct+'%'), 'correct'), h('div',null, h('b',null, '+'+earned+' 🍌'), 'bananas')),
    pct >= 70 ? say('j', h('p',null, h('b',null,'绩效考核 Performance review: '), grade, '. '), h('p',{class:'small'}, pct >= 85 ? 'Recommendation: proceed to an application task.' : 'Solid. The missed items will return shortly. That is the system working.'))
      : say('m', h('p',null, 'Tough round! That’s actually good: struggling to remember is what makes words stick. The misses come back in a few minutes.'), h('p',{class:'small mute'}, 'Jumbongki has agreed not to write a performance review today. 🙈')),
    s.wrong.length ? say('m', h('p',null, 'Tricky ones today: ', h('span',{class:'zh'}, [...new Set(s.wrong)].slice(0,8).join('、')), '. They’ll come back soon, no stress!')) : say('m', h('p',null, '一个都没错？！ You’re making me look bad 🙈')),
    h('h2',null,'Now use them (4 min)'), h('div',{class:'tiles'}, suggestPractice().map(tileEl)),
    h('div',{class:'row',style:'margin-top:14px'}, h('button',{class:'btn soft', onclick:()=>go('today')}, 'Back to Today')));
  session.q = [];
}
