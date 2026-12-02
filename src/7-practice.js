
/* ---------- examples + character breakdowns (Claude, cached) ---------- */
const EXSPEC = [null,
  {n:8,  t:'HSK 1–2 only: the simplest everyday words, a very short plain sentence, no idioms, no 把/被 structures'},
  {n:12, t:'HSK 3–4 words, one simple clause, everyday situation'},
  {n:16, t:'HSK 5–6 words, may include a 把/被 pattern or a connector like 因为/所以, work or opinion setting'},
  {n:22, t:'business register, natural workplace sentence, may include a common 成语'},
  {n:28, t:'formal written register (书面语), polished, may include a rarer 成语'}];
const exKey = (c, lv) => c.k + '|' + (lv || dl());
const exGet = (c, lv) => (S.cust.ex || {})[exKey(c, lv)];
async function getExample(c, lv){
  lv = lv || dl(); const sp = EXSPEC[lv];
  const r = await ask(sysPrompt(ownerOf(c), `Write ONE natural example sentence using 「${c.h}」 (${c.e}) pitched at difficulty ${lv}/5 (${LV[lv].en}). Rules: at most ${sp.n} Chinese characters; ${sp.t}. Every other word in the sentence must be at or below that level, so an easy level never gets hard vocabulary.${c.t === 'b' ? ' Business setting.' : c.t === 'c' ? ' Show how this 成语 is really used.' : ''} Reply {"zh":"...","py":"pinyin with tone marks","en":"English"}`), 'fast');
  const o = (r && typeof r === 'object') ? r : {};
  const zh = String(o.zh || o.sentence || o.chinese || o.example || '').trim();
  if (!zh) throw {code:'empty', message:'Claude sent no sentence'};
  const x = {zh, py:String(o.py || o.pinyin || ''), en:String(o.en || o.english || o.translation || '')};
  S.cust.ex = S.cust.ex || {}; S.cust.ex[exKey(c, lv)] = x; touch('cust'); return x;
}
function exampleUI(c, lv){
  lv = Math.max(1, Math.min(5, lv || dl()));
  const box = h('div');
  const draw = (l, x) => {
    box.replaceChildren(exampleView(x),
      h('div',{class:'row',style:'margin-top:6px'}, h('span',{class:'small mute noann'}, 'Level '+l+' · '+LV[l].en),
        l > 1 ? h('button',{class:'btn ghost noann',style:'padding:4px 10px;font-size:13px', onclick:()=>step(l-1)}, '◂ Easier') : null,
        l < 5 ? h('button',{class:'btn ghost noann',style:'padding:4px 10px;font-size:13px', onclick:()=>step(l+1)}, 'Harder ▸') : null));
  };
  const step = async l => {
    const cached = exGet(c, l); if (cached) return draw(l, cached);
    box.replaceChildren(h('p',{class:'small mute'}, 'Writing a level '+l+' example…'));
    try { draw(l, await getExample(c, l)); } catch(err){ box.replaceChildren(h('p',{class:'small'}, claudeErr(err))); }
  };
  step(lv); return box;
}
function exampleView(x){
  x = x || {zh:'', py:'', en:''};
  const showPy = dl() <= 3 && S.prof.py === false;
  return h('div',{class:'res'}, h('div',{class:'row'}, h('span',{class:'zh',style:'font-size:18px'}, x.zh), icon('spk','Play', ()=>speakText(x.zh))),
    x.py && S.prof.py === false ? (showPy ? h('div',{class:'small mute'}, x.py) : h('details',null, h('summary',{class:'small'},'pinyin'), h('div',{class:'small mute'}, x.py))) : null,
    x.en ? h('div',{class:'small',style:'margin-top:4px'}, x.en) : null);
}
async function getBreakdown(c){
  if (S.cust.br[c.k]) return S.cust.br[c.k];
  const r = await ask(sysPrompt(ownerOf(c), `Break down 「${c.h}」 (${c.n}; ${c.e}) for memory: for each character give its meaning and the components/radicals that help remember it, then ONE vivid mnemonic tying sound + meaning together.${S.prof.canto ? ' Add the Cantonese reading (Jyutping) of the word and whether it helps.' : ''}${c.t === 'c' ? ' Also the literal meaning and a one-line origin story.' : ''} Keep it under 90 words total. Reply {"chars":[{"c":"字","m":"meaning","parts":"components"}],"mnemonic":"...","canto":"... or empty","origin":"... or empty"}`), 'fast');
  S.cust.br[c.k] = r; touch('cust'); return r;
}
function breakdownView(r){
  return h('div',{class:'res'}, (r.chars||[]).map(x => h('div',{class:'row'}, h('b',{class:'zh',style:'font-size:20px'}, x.c), h('span',null, x.m), h('span',{class:'small mute'}, x.parts))),
    r.origin ? h('p',{class:'small'}, '📜 ', r.origin) : null, r.mnemonic ? h('p',{class:'small'}, '💡 ', r.mnemonic) : null, r.canto ? h('p',{class:'small'}, '粤 ', r.canto) : null);
}

/* ---------- practice hub ---------- */
const SCEN = [
  {id:'intro', zh:'自我介绍', en:'Networking intro at an event', role:'a director you meet at a Singapore trade networking event'},
  {id:'client', zh:'第一次见客户', en:'First meeting with a client', role:'王总, a potential client from Shanghai visiting your office'},
  {id:'price', zh:'报价与砍价', en:'Quotation and bargaining', role:'a tough procurement manager who wants 15% off your quotation'},
  {id:'report', zh:'开会汇报', en:'Reporting progress in a meeting', role:'your department head asking about project progress and risks'},
  {id:'complain', zh:'处理客户投诉', en:'Handling a complaint', role:'an unhappy customer whose order arrived late and damaged'},
  {id:'dinner', zh:'应酬饭局', en:'Business dinner and toasts', role:'a senior partner hosting a dinner, expecting toasts and small talk'},
  {id:'call', zh:'电话会议', en:'Conference call', role:'a supplier on a call with a bad connection, discussing delivery dates'},
  {id:'raise', zh:'跟老板谈加薪', en:'Asking for a raise', role:'your boss, friendly but budget-conscious'},
  {id:'interview', zh:'面试', en:'Job interview', role:'an interviewer for a role related to the learner’s field'},
  {id:'delay', zh:'项目延期', en:'Explaining a delay', role:'a client unhappy that the project will be two weeks late'},
  {id:'contract', zh:'谈合同条款', en:'Negotiating contract terms', role:'a partner’s legal counterpart discussing payment terms and exclusivity'},
  {id:'results', zh:'季度业绩汇报', en:'Presenting quarterly results', role:'the regional CEO listening to your quarterly results'}
];
const TOPICS = [
  {zh:'在小贩中心点餐', en:'Ordering at a hawker centre'}, {zh:'周末计划', en:'Weekend plans'}, {zh:'坐地铁问路', en:'Asking the way on the MRT'},
  {zh:'聊家人', en:'Talking about family'}, {zh:'买东西', en:'Shopping'}, {zh:'看医生', en:'At the clinic'}, {zh:'聊工作', en:'Talking about your work'},
  {zh:'聊爱好', en:'Your hobbies'}, {zh:'去中国旅行', en:'A trip to China'}, {zh:'过年', en:'Chinese New Year visiting'}];
const MODES = {
  chat:   {who:'m', zh:'跟猴宝聊天', en:'Chat with Mongki', tag:'Speaking', run:()=>pickTopic()},
  role:   {who:'j', zh:'商务情景', en:'Business role-play', tag:'生意华语', run:()=>pickScenario()},
  up:     {who:'j', zh:'升级表达', en:'Say it better', tag:'Expression', run:()=>vUpgrade()},
  idiom:  {who:'j', zh:'成语故事', en:'Idiom story', tag:'成语', run:()=>vIdiom()},
  email:  {who:'j', zh:'商务邮件', en:'Write an email', tag:'Writing', run:()=>{ const r = vEmail(); addQuip('email'); return r; }},
  write:  {who:'m', zh:'造句', en:'Use today’s words', tag:'Writing', run:()=>{ const r = vWrite(); addQuip('write'); return r; }},
  tones:  {who:'m', zh:'听声调', en:'Tone trainer', tag:'Offline', run:()=>{ const r = vTones(); addQuip('tones'); return r; }},
  dict:   {who:'m', zh:'听写', en:'Dictation', tag:'Offline', run:()=>{ const r = vDict(); addQuip('dict'); return r; }},
  read:   {who:'m', zh:'阅读', en:'Graded reading', tag:'Reading', run:()=>{ const r = vRead(); addQuip('read'); return r; }}
};
const QUIPS = {
  email: ['j', [['邮件要短、要清楚、要有行动项。','Emails: short, clear, one action item. Like me.'],['先写结论，再写原因。','Conclusion first, reasons second. Efficiency.']]],
  write: ['m', [['造句最好玩了！写错也没关系～','Sentence time! Mistakes are free (bananas are not).'],['用今天的新词写一句吧！','Let’s write one with today’s new words!']]],
  tones: ['m', [['妈麻马骂！来，听一听～','mā má mǎ mà! Let’s train those ears 🙉']]],
  dict:  ['m', [['我念，你写。不要偷看哦！','I read, you write. No peeking!']]],
  read:  ['m', [['来读一个小故事吧。','Story time! Tap any word you don’t know.']]]
};
function addQuip(id){
  const q = QUIPS[id]; if (!q || !view.firstElementChild || view.querySelector('.say')) return;
  const l = q[1][new Date().getDate() % q[1].length]; view.firstElementChild.after(say(q[0], h('p',null, l[0]), h('p',{class:'small mute'}, l[1])));
}
function tileEl(id){ const m = MODES[id]; return h('button',{class:'tile', onclick:()=>{ go('use', id); }}, h('span',{class:'tag'}, m.tag), h('span',{class:'zh'}, m.zh), h('b',null, m.en), h('img',{src:T[m.who].img, alt:''})); }
function suggestPractice(){
  const out = [], D = dl();
  out.push(D <= 2 ? 'write' : wants('biz') ? 'role' : 'chat');
  if (wants('biz') && D >= 2 && !out.includes('role')) out.push('role');
  else if (wants('idiom') && D >= 3) out.push('idiom');
  else out.push(D >= 3 ? 'up' : 'chat');
  out.push(D <= 3 ? 'tones' : 'read');
  return [...new Set(out)].slice(0,3);
}
function vUse(){
  if (sub && MODES[sub]) return MODES[sub].run();
  if (sub === 'chatview') return vChat();
  view.append(h('h1',null,'练习 Practice'),
    say('m', h('p',null,'Cards put words in your head. This is where they come out of your mouth (and fingers)!')),
    h('h2',null,'With Mongki 猴宝'), h('div',{class:'tiles'}, ['chat','write','read','tones','dict'].map(tileEl)),
    h('h2',null,'With Jumbongki 老猴总'), h('div',{class:'tiles'}, ['role','up','idiom','email'].map(tileEl)),
    !sample ? h('p',{class:'small mute'}, 'Chat, role-play, writing and reading need Claude (open on claude.ai or the Claude app). Tones and dictation work anywhere.') : null);
}
function doneTask(kind){ const k = kind || (sub === 'chatview' ? (chat && chat.id ? 'role' : 'chat') : sub); if (k) bump('k_'+k); logDay('u'); S.prof.bananas += 1; touch('prof'); gameCheck(); }
function recentWords(n=4){
  const now = Date.now(), last = new Set(S.prof.lastNew || []);
  let pool = DECK.filter(c => { const st = stOf(c.k+'r'); return st && (last.has(c.k) || (now - st[5] < 3*DAY && st[3] <= 3)); });
  if (pool.length < n) pool = DECK.filter(c => seen(c));
  if (pool.length < n) pool = pool.concat(DECK.filter(c => c.L === dl() && !c.src).slice(0, 20));
  return shuffle(pool).slice(0, n);
}

/* ---------- chat + role-play engine ---------- */
let chat = null;
let chatLv = 0;
const CHAT_STYLE = [null,
  'Chat level 1 (very easy): at most 6–8 Chinese characters per line, HSK 1–2 words only, always with pinyin, English gloss on every line. Ask yes/no or either-or questions.',
  'Chat level 2 (easy): short sentences, HSK 3–4 words, pinyin given, brief English hint only where needed. Ask simple open questions.',
  'Chat level 3 (medium): natural spoken sentences, HSK 5–6 words, a casual 成语 now and then, explain mostly in simple Chinese with English only for tricky points. Ask for opinions and reasons.',
  'Chat level 4 (hard): fluent natural Chinese with idiomatic phrases and a business-capable register, explain in Chinese, English only for nuance. Push the learner to give longer answers.',
  'Chat level 5 (expert): sophisticated, written-style Chinese with 成语 and nuance, like a sharp native friend; explain in Chinese only. Debate and challenge ideas.'];
function pickTopic(){
  const cur = chatLv || dl();
  view.append(back(), h('h1',null,'跟猴宝聊天'), say('m', h('p',null,'Chat with me at any level! Pick how hard you want the Chinese, then pick a topic. I’ll adjust my words and my explanations to match, and fix one thing at a time.')),
    h('p',{class:'small mute',style:'margin:8px 0 4px'}, 'Chat level'),
    h('div',{class:'dial', role:'group', 'aria-label':'Chat level'}, [1,2,3,4,5].map(L => h('button',{'aria-pressed':String(cur===L), onclick:()=>{ chatLv = L; render(); }}, h('b',{class:'zh'}, LV[L].zh), LV[L].en))),
    h('p',{class:'small mute'}, CHAT_STYLE[cur].replace(/^Chat level \d \([^)]*\): /,'')),
    h('div',{class:'tiles'}, TOPICS.map(t => h('button',{class:'tile', onclick:()=>startChat({who:'m', lv:cur, title:t.zh, en:t.en, scene:`Casual chat about: ${t.en}. You are Mongki, chatting as a friend. ${CHAT_STYLE[cur]} Keep your own Chinese and your explanations at exactly this level in every turn.`})}, h('span',{class:'zh'}, t.zh), h('b',null, t.en)))));
}
function pickScenario(){
  const got = S.prof.cards || {};
  view.append(back(), h('h1',null,'商务情景 Role-play'),
    say('j', h('p',null,`Choose a scenario. I will play the other party. Complete it and you receive my 名片 (business card). Collected: ${Object.keys(got).length}/${SCEN.length}.`)),
    h('div',{class:'tiles'}, SCEN.map(s => h('button',{class:'tile', onclick:()=>startChat({who:'j', id:s.id, title:s.zh, en:s.en, scene:`Business role-play: ${s.en}. You (Jumbongki) play ${s.role}. Stay in that role, react realistically, push back a little. The learner plays themselves${S.prof.role ? ' ('+S.prof.role+')' : ''}.`})},
      h('span',{class:'tag'}, got[s.id] ? '📇 collected' : 'scenario'), h('span',{class:'zh'}, s.zh), h('b',null, s.en)))));
}
async function startChat(cfg){
  chat = {...cfg, msgs:[], turns:0, busy:true, err:null, mist:[]};
  sub = 'chatview'; render();
  try {
    const r = await ask(sysPrompt(cfg.who, `${cfg.scene}\nOpen the conversation with one or two short lines in Chinese and ask the learner something. Also give an example of how the learner could reply. Reply {"reply":"中文","py":"pinyin","en":"English","suggest":"an example reply the learner could give (Chinese)","suggest_en":"English"}`));
    chat.msgs.push({bot:true, ...r});
  } catch(e){ chat.err = claudeErr(e); }
  chat.busy = false; render();
}
function botMsg(m, who){
  const showPy = lvNow() <= 2 && S.prof.py === false, showEn = lvNow() <= 1;
  const b = h('div',{class:'msg bot'}, h('div',{class:'zh',style:'font-size:17px'}, m.reply),
    m.py && S.prof.py === false ? (showPy ? h('div',{class:'small mute'}, m.py) : null) : null,
    h('div',{class:'row',style:'margin-top:4px'}, icon('spk','Play', ()=>speakText(m.reply)),
      !showPy && m.py && S.prof.py === false ? h('button',{class:'chip', onclick:e=>e.currentTarget.replaceWith(h('div',{class:'small mute'}, m.py))}, 'pinyin') : null,
      !showEn && m.en ? h('button',{class:'chip', onclick:e=>e.currentTarget.replaceWith(h('div',{class:'small'}, m.en))}, 'English') : (m.en ? h('div',{class:'small'}, m.en) : null)));
  return h('div',{class:'botrow'}, mk(who, 38), b);
}
function vChat(){
  const c = chat; if (!c) return go('use');
  const who = c.who, max = 6;
  view.append(h('div',{class:'row'}, back(), h('span',{class:'grow'}), h('span',{class:'small mute'}, `${c.turns}/${max} turns`)),
    h('h2',null, h('span',{class:'zh'}, c.title), ' · ', c.en));
  const log = h('div',{class:'chat'});
  for (const m of c.msgs){
    if (m.bot) log.append(botMsg(m, who));
    else { log.append(h('div',{class:'msg me zh'}, m.text)); if (m.fix) log.append(h('div',{class:'msg fix'}, '✏️ ', h('span',{class:'zh'}, m.fix.better), m.fix.why ? h('div',{class:'small'}, m.fix.why) : null)); }
  }
  if (c.busy) log.append(h('div',{class:'botrow'}, mk(who,38,'wiggle'), h('div',{class:'msg bot mute'}, '…')));
  view.append(log);
  if (c.err) view.append(h('p',{class:'small'}, c.err));
  if (c.summary){
    view.append(say(who, h('p',null, c.summary.verdict || ''),
      c.summary.good ? h('p',{class:'small'}, '👍 ', c.summary.good) : null,
      (c.summary.learn||[]).length ? h('div',null, h('p',{class:'small'}, 'Phrases worth keeping:'), ...(c.summary.learn).map(x => h('div',{class:'row'}, h('span',{class:'zh'}, x.zh), h('span',{class:'small mute'}, x.en), h('button',{class:'chip', onclick:e=>{ if (addCustom(x.zh, x.pinyin_num||'', x.en)) { e.currentTarget.textContent = 'Saved ✓'; e.currentTarget.disabled = true; } }}, '+ deck')))) : null),
      c.id && S.prof.cards[c.id] ? h('div',{class:'card center'}, h('div',{style:'font-size:34px'}, '📇'), h('b',null, 'Jumbongki’s 名片 collected: ', c.title), h('p',{class:'small mute'}, 'Jumbongki 老猴总 · Chief Banana Officer · 猴子集团')) : null,
      h('div',{class:'row'}, h('button',{class:'btn', onclick:()=>go('use')}, 'Done'), h('button',{class:'btn soft', onclick:()=>startChat({...c})}, 'Again')));
    return;
  }
  const last = c.msgs[c.msgs.length-1];
  const ta = h('textarea',{class:'txt zh', id:'say', placeholder: lvNow() <= 2 ? '用中文回答… (pinyin or English words are OK)' : '用中文回答…', enterkeyhint:'send'});
  ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); send(); } };
  view.append(h('div',{class:'compose'}, ta, dict ? icon('mic','Speak', micInto(ta)) : null, icon('send','Send', send)),
    last && last.suggest ? h('details',null, h('summary',{class:'small'}, 'Stuck? See an example reply'), h('div',{class:'zh'}, last.suggest), h('div',{class:'small mute'}, last.suggest_en||'')) : null,
    c.turns >= 2 ? h('button',{class:'btn soft', onclick:()=>wrap()}, 'Finish and get feedback') : null);
  setTimeout(()=>ta.focus(), 30);
  async function send(){
    const text = ta.value.trim(); if (!text || c.busy) return;
    c.msgs.push({text}); c.turns++; c.busy = true; render();
    const hist = c.msgs.slice(-10).map(m => m.bot ? `${who === 'j' ? 'Jumbongki' : 'Mongki'}: ${m.reply}` : `Learner: ${m.text}`).join('\n');
    try {
      const r = await ask(sysPrompt(who, `${c.scene}\nConversation so far:\n${hist}\nRespond to the learner's last message in role. If it has an error (grammar, word choice, tone of voice/register, unnatural phrasing), give ONE fix. If they used English or pinyin, show the Chinese. Reply {"fix":null or {"you":"their phrase","better":"corrected","why":"short reason","meaning":"English meaning of the corrected phrase","pinyin_num":"pinyin with tone numbers"},"reply":"中文","py":"pinyin","en":"English","suggest":"example next reply for learner","suggest_en":"English"}`));
      const me = c.msgs[c.msgs.length-1]; if (r.fix && r.fix.better) { me.fix = r.fix; c.mist.push(r.fix); }
      c.msgs.push({bot:true, ...r}); c.err = null;
    } catch(e){ c.err = claudeErr(e); }
    c.busy = false;
    if (c.turns >= max) return wrap();
    render();
  }
  async function wrap(){
    c.busy = true; render();
    const hist = c.msgs.map(m => m.bot ? `${who}: ${m.reply}` : `Learner: ${m.text}`).join('\n');
    try {
      const r = await ask(sysPrompt(who, `${c.scene}\nThe conversation is over:\n${hist}\nGive a short debrief in character${who === 'j' ? ' (like a performance review; comment on register/politeness too)' : ''}. Pick up to 3 useful phrases the learner should keep (from your lines or better versions of theirs). Reply {"verdict":"1-2 sentences","good":"one thing they did well","learn":[{"zh":"...","en":"...","pinyin_num":"tone numbers"}]}`));
      c.summary = r; addMistakes(c.mist, c.id ? 'role-play' : 'chat');
      if (c.id){ S.prof.cards[c.id] = Date.now(); touch('prof'); }
      doneTask(); confetti(who === 'j' ? '📇✨💼' : '🍌✨');
      updateLearner(`${c.id ? 'Role-play '+c.en : 'Chat '+c.en}: ${c.turns} turns. Corrections: ${c.mist.map(m=>m.you+'→'+m.better).join('; ')}`);
    } catch(e){ c.err = claudeErr(e); }
    c.busy = false; render();
  }
}
function micInto(ta){
  return async () => {
    try { const r = await dict.listen({language:'zh-CN'}); if (r && r.text) ta.value = (ta.value ? ta.value + ' ' : '') + r.text; ta.focus(); }
    catch(e){ toast('Dictation isn’t available here.'); }
  };
}

/* ---------- 升级表达: say it better ---------- */
let up = null;
function vUpgrade(){
  up = up || {in:'', r:null, busy:false, err:null, mine:'', fb:null};
  view.append(back(), h('h1',null,'升级表达 Say it better'),
    say('j', h('p',null,'Give me something you want to say at work, in English or simple Chinese. I will show you how a native professional would say it, in three registers.')));
  const ta = h('textarea',{class:'txt', placeholder:'e.g. “Can we push the deadline to next Friday?” or 我觉得这个价格太贵了', value:up.in, oninput:e=>up.in = e.target.value});
  view.append(ta, h('div',{class:'row',style:'margin-top:8px'}, h('button',{class:'btn tie', disabled:up.busy, onclick:run}, up.busy ? '…' : 'Upgrade it'),
    h('button',{class:'btn soft', onclick:()=>{ up.in = pick(['Sorry for the late reply.','Can we push the deadline to next Friday?','The price is too high for us.','I disagree with this plan.','Thank you for your help with this project.','Let me check with my boss and get back to you.','We need to cut costs this quarter.']); render(); }}, 'Give me one')));
  if (up.err) view.append(h('p',{class:'small'}, up.err));
  if (up.r){
    for (const v of up.r.versions || []){
      view.append(h('div',{class:'card'}, h('div',{class:'row'}, h('span',{class:'lv'}, v.label), h('span',{class:'grow'}), icon('spk','Play', ()=>speakText(v.zh)),
          h('button',{class:'chip', onclick:e=>{ if (addCustom(v.zh, v.pinyin_num||'', v.en || up.in, 'mine')) { e.currentTarget.textContent = 'Saved ✓'; e.currentTarget.disabled = true; } }}, '+ deck')),
        h('p',{class:'zh',style:'font-size:19px;margin:8px 0 2px'}, v.zh), h('p',{class:'small mute',style:'margin:0'}, v.py), v.note ? h('p',{class:'small'}, '💡 ', v.note) : null));
    }
    view.append(say('m', h('p',null,'Now hide those and say it yourself! Write your own version using at least one new expression.')),
      h('textarea',{class:'txt zh', placeholder:'你的版本…', value:up.mine, oninput:e=>up.mine = e.target.value}),
      h('button',{class:'btn', style:'margin-top:8px', onclick:check}, 'Check mine'));
    if (up.fb) view.append(say('j', h('p',null, up.fb.ok ? '✓ ' : '✏️ ', up.fb.comment || ''), up.fb.better ? h('p',{class:'zh'}, up.fb.better) : null));
  }
  async function run(){
    if (!up.in.trim()) return; up.busy = true; up.r = null; up.fb = null; up.err = null; render();
    try { up.r = await ask(sysPrompt('j', `The learner wants to say: "${up.in}". Give three Chinese versions: 1) 口语 casual-but-polite spoken, 2) 职场 professional (meetings/emails), 3) 高级 eloquent (书面语 or a fitting 成语). Each at or slightly above the learner's level for 1–2, version 3 can stretch. Reply {"versions":[{"label":"口语 Casual","zh":"...","py":"pinyin with marks","pinyin_num":"tone numbers","en":"English","note":"why/when to use, one line"}, ...3 items]}`)); }
    catch(e){ up.err = claudeErr(e); }
    up.busy = false; render();
  }
  async function check(){
    if (!up.mine.trim()) return; up.fb = {comment:'…'}; render();
    try { up.fb = await ask(sysPrompt('j', `Target meaning: "${up.in}". Model versions: ${(up.r.versions||[]).map(v=>v.zh).join(' / ')}. The learner wrote: "${up.mine}". Judge naturalness and register. Reply {"ok":true/false,"comment":"one or two short sentences","better":"corrected version or empty"}`), 'fast');
      if (up.fb.better && !up.fb.ok) addMistakes([{you:up.mine, better:up.fb.better, why:up.fb.comment}], 'upgrade'); doneTask(); }
    catch(e){ up.fb = {comment:claudeErr(e)}; }
    render();
  }
}

/* ---------- 成语故事 ---------- */
function hlSplit(t, w){ t = String(t||''); const k = t.indexOf(w); if (!w || k < 0) return [t]; return [t.slice(0,k), h('mark',{class:'hl'}, w), t.slice(k+w.length)]; }
let idm = null;
function idHz(c){ const el = hzEl(c, S.prof.colour); el.classList.add('zw','idhz'); el.dataset.w = c.h; el.lang = 'zh'; return el; }
function vIdiom(){
  if (!idm){
    const [rl, rh] = rng(), maxL = Math.max(3, rh), minL = Math.min(Math.max(3, rl), maxL);
    const learning = DECK.filter(c => c.t === 'c' && seen(c) && (stOf(c.k+'r')[0] < 10));
    const fresh = DECK.filter(c => c.t === 'c' && !seen(c) && c.L <= maxL && c.L >= minL);
    idm = {c: pick(learning.length && Math.random() < 0.4 ? learning : (fresh.length ? fresh.slice(0, 40) : DECK.filter(c => c.t === 'c').slice(0,40))), r:null, busy:true, mine:'', fb:null};
    (async () => { try { idm.r = await ask(sysPrompt('j', `Teach the 成语 「${idm.c.h}」 (${idm.c.n}; ${idm.c.e}${idm.c.c ? '; 释义：'+idm.c.c : ''}). Be brief. Reply in English except for the Chinese fields. Reply {"zh":"2 short, simple Chinese sentences (max 45 characters total) giving its meaning and where it comes from, written for a learner at level ${dl()} of 5","origin":"ONE short sentence, max 20 words: who/where it comes from","story":"ONLY if the origin story or connection is truly interesting or surprising: 2–3 vivid English sentences, max 55 words; otherwise empty string","meaning":"max 12 words, plain English","use":"max 15 words: when a professional would say it","avoid":"max 15 words: a common misuse, or empty string","work":"ONE natural Chinese sentence (max 25 characters) that contains 「${idm.c.h}」 exactly as written","work_py":"pinyin","work_en":"English","register":"formal/neutral/casual","j":"ONE in-character line from Jumbongki, max 20 words, dry corporate humour about this idiom (English, may include a 2-4 character Chinese phrase)","m":"ONE in-character line from Mongki, max 20 words, cheerful memory hook or vivid picture to remember it, with an emoji"}`)); } catch(e){ idm.err = claudeErr(e); } idm.busy = false; render(); })();
  }
  const c = idm.c;
  view.append(h('div',{class:'row'}, back(), h('span',{class:'grow'}), h('button',{class:'btn soft', onclick:()=>{ idm = null; render(); }}, 'Another one')),
    h('div',{class:'flash',style:'min-height:0'}, h('div',{class:'kind annok'}, '成语 · ', LV[c.L].zh), idHz(c), pyEl(c), h('div',{class:'en'}, c.e), h('div',{class:'small mute'}, '👆 Tap the word for its character breakdown'),
      h('div',{class:'corner'}, icon('spk','Play', ()=>speakCard(c)))));
  if (idm.busy) view.append(say('j', h('p',null,'Let me tell you a story… 从前…')));
  if (idm.err) view.append(h('p',{class:'small'}, idm.err));
  const r = idm.r;
  if (r){
    const row = (ic, lab, t, zh) => t ? h('div',{class:'idrow'}, h('span',{class:'idl'}, ic+' '+lab), h('span',{class:zh?'zh':''}, t)) : null;
    if (r.j) view.append(say('j', h('p',null, r.j)));
    view.append(h('div',{class:'card idcard'},
      row('🇨🇳','中文', r.zh, true), row('📜','Origin', r.origin), row('✨','Story', r.story), row('💡','Means', r.meaning), row('🧭','Use it', r.use), row('⚠️','Careful', r.avoid || r.misuse)),
      h('div',{class:'card'}, h('div',{class:'row'}, h('span',{class:'lv'}, 'At work · '+(r.register||'')), h('span',{class:'grow'}), icon('spk','Play', ()=>speakText(r.work))), h('p',{class:'zh',style:'font-size:18px'}, ...hlSplit(r.work, c.h)), h('p',{class:'small mute'}, r.work_py), h('p',{class:'small'}, r.work_en)),
      say('m', r.m ? h('p',null, r.m) : null, h('p',null,'Your turn! Write a sentence using it, about your own life or work.')),
      h('textarea',{class:'txt zh', value:idm.mine, oninput:e=>idm.mine = e.target.value, placeholder:`用「${c.h}」造句…`}),
      h('button',{class:'btn tie', style:'margin-top:8px', onclick:check}, 'Check'));
    if (idm.fb){
      const f = idm.fb, wait = f.comment === '…', verdict = f.ok === true ? '✓ natural' : f.ok === false ? '✏️ needs work' : '';
      const sayCard = (label, zh, py, en) => h('div',{class:'card'}, h('div',{class:'row'}, h('span',{class:'lv'}, label), h('span',{class:'grow'}), icon('spk','Play', ()=>speakText(zh))),
        h('p',{class:'zh',style:'font-size:18px;margin:6px 0'}, ...hlSplit(zh, c.h)), py ? h('p',{class:'small mute',style:'margin:0'}, py) : null, en ? h('p',{class:'small',style:'margin:4px 0 0'}, en) : null);
      view.append(h('div',{class:'card mine'}, h('div',{class:'row'}, h('span',{class:'lv'}, 'Your 造句'), h('span',{class:'grow'}), h('b',{class:'small'}, verdict)),
          h('p',{class:'zh',style:'font-size:18px;margin:6px 0 0;white-space:pre-wrap'}, ...hlSplit(idm.sent, c.h))),
        say('j', h('p',null, wait ? 'Reading your sentence…' : f.comment)),
        !wait && f.better ? sayCard('Fixed version', f.better) : null,
        !wait && f.example && f.example.zh ? sayCard('Example 造句 with 「'+c.h+'」', f.example.zh, f.example.py, f.example.en) : null);
    }
  }
  async function check(){
    if (!idm.mine.trim()) return; idm.sent = idm.mine.trim(); idm.fb = {comment:'…'}; render();
    try {
      idm.fb = await ask(sysPrompt('j', `The learner (level ${dl()} of 5) tried to use the 成语 「${c.h}」 (${c.e}) in: "${idm.sent}". Judge meaning, collocation and register. Reply in plain ENGLISH (Chinese only for quoted words). Reply {"ok":true/false,"comment":"max 30 words: what works, or what is off","better":"their sentence fixed, keeping their meaning (keep the 成语 only if it fits; otherwise the natural wording), or empty string if already good","example":{"zh":"ONE natural Chinese sentence (max 25 characters) using 「${c.h}」 exactly as written and correctly, on a topic close to what they wanted to say","py":"pinyin","en":"English"}}`), 'fast');
      if (!seen(c)) { putSt(c.k+'r', initSt(idm.fb.ok ? 3 : 2)); logDay('n'); }
      if (!idm.fb.ok && idm.fb.better) addMistakes([{you:idm.sent, better:idm.fb.better, why:idm.fb.comment}], 'idiom');
      doneTask();
      if (idm.fb.ok) confetti('📜✨');
    } catch(e){ idm.fb = {comment:claudeErr(e)}; }
    render();
  }
}

/* ---------- 商务邮件 ---------- */
let em = null;
function vEmail(){
  if (!em){
    em = {brief:null, busy:true, text:'', fb:null};
    (async () => { try { em.brief = await ask(sysPrompt('j', `Create a short, realistic business email task for the learner, relevant to their work if given. Length suited to their level (Very easy: 2–3 sentences; Expert: a full formal email). Reply {"situation":"English description","to":"recipient","must":["2-3 Chinese phrases they should try to use"],"must_en":["English for each"]}`), 'fast'); } catch(e){ em.err = claudeErr(e); } em.busy = false; render(); })();
  }
  view.append(h('div',{class:'row'}, back(), h('span',{class:'grow'}), h('button',{class:'btn soft', onclick:()=>{ em = null; render(); }}, 'New task')), h('h1',null,'商务邮件'));
  if (em.busy) view.append(say('j', h('p',null,'Drafting your assignment…')));
  if (em.err) view.append(h('p',{class:'small'}, em.err));
  if (em.brief){
    view.append(say('j', h('p',null, em.brief.situation), h('p',{class:'small'}, 'To: ', em.brief.to), h('p',{class:'small'}, 'Try to use: ', (em.brief.must||[]).map((x,i) => h('span',{class:'pill zh', title:(em.brief.must_en||[])[i]||'', style:'margin:2px'}, x)))),
      h('textarea',{class:'txt zh', style:'min-height:160px', value:em.text, oninput:e=>em.text = e.target.value, placeholder:'尊敬的…'}),
      h('button',{class:'btn tie', style:'margin-top:8px', onclick:check}, 'Submit for review'));
  }
  if (em.fb){
    const f = em.fb;
    view.append(say('j', h('p',null, h('b',null,'Register: '), '★'.repeat(f.register||3) + '☆'.repeat(5-(f.register||3)), ' · ', f.comment || ''),
        ...(f.fixes||[]).map(x => h('p',{class:'small'}, h('s',{class:'zh'}, x.you), ' → ', h('b',{class:'zh'}, x.better), ' ', x.why))),
      f.polished ? h('div',{class:'card'}, h('div',{class:'row'}, h('span',{class:'lv'}, 'Polished version'), h('span',{class:'grow'}), icon('spk','Play', ()=>speakText(f.polished))), h('p',{class:'zh',style:'white-space:pre-wrap'}, f.polished)) : null);
  }
  async function check(){
    if (!em.text.trim()) return; em.fb = {comment:'…'}; render();
    try { em.fb = await ask(sysPrompt('j', `Email task: ${em.brief.situation} (to ${em.brief.to}). Learner's email:\n${em.text}\nReview it like a senior colleague: register/politeness (客套), structure (结论先行), grammar. Reply {"register":1-5,"comment":"one or two sentences","fixes":[{"you":"...","better":"...","why":"short"}] (max 3),"polished":"a polished version at a level slightly above theirs"}`));
      addMistakes(em.fb.fixes, 'email'); doneTask(); }
    catch(e){ em.fb = {comment:claudeErr(e)}; }
    render();
  }
}

/* ---------- 造句: use today's words ---------- */
let wr = null;
function vWrite(){
  if (!wr) wr = {words:recentWords(3), ans:{}, fb:{}};
  view.append(h('div',{class:'row'}, back(), h('span',{class:'grow'}), h('button',{class:'btn soft', onclick:()=>{ wr = null; render(); }}, 'New words')),
    h('h1',null,'造句 Make sentences'), say('m', h('p',null,'Write one sentence with each word. Make it about YOU, it sticks better! Simple is fine.')));
  for (const c of wr.words){
    const f = wr.fb[c.k];
    view.append(h('div',{class:'card'}, h('div',{class:'row'}, h('b',{class:'zh',style:'font-size:22px'}, c.h), pyEl(c,'small'), h('span',{class:'small mute'}, c.e), h('span',{class:'grow'}), icon('spk','Play', ()=>speakCard(c))),
      h('input',{class:'txt zh', value:wr.ans[c.k]||'', oninput:e=>wr.ans[c.k] = e.target.value, placeholder:`用「${c.h}」…`}),
      f ? h('div',{class:'res '+(f.ok?'ok':'close'), style:'margin-top:8px'}, f.ok ? '✓ ' : '✏️ ', f.comment || '', f.better ? h('div',{class:'zh'}, f.better) : null) : null));
  }
  view.append(h('button',{class:'btn big', onclick:check}, 'Check all'));
  async function check(){
    const items = wr.words.filter(c => (wr.ans[c.k]||'').trim()); if (!items.length) return;
    items.forEach(c => wr.fb[c.k] = {comment:'…'}); render();
    try {
      const r = await ask(sysPrompt('m', `Check each sentence: ${items.map(c => `「${c.h}」(${c.e}): "${wr.ans[c.k]}"`).join(' | ')}. Reply {"results":[{"word":"汉字","ok":true/false,"comment":"short, friendly","better":"corrected sentence or empty"}]}`), 'fast');
      for (const x of r.results || []){ const c = items.find(c => c.h === x.word); if (c){ wr.fb[c.k] = x; if (!x.ok && x.better) addMistakes([{you:wr.ans[c.k], better:x.better, why:x.comment}], 'write'); } }
      doneTask(); if ((r.results||[]).every(x => x.ok)) confetti();
    } catch(e){ items.forEach(c => wr.fb[c.k] = {comment:claudeErr(e)}); }
    render();
  }
}

/* ---------- 听声调: tone trainer (offline) ---------- */
let tn = null;
function vTones(){
  if (!tn){
    let pool = DECK.filter(c => seen(c) && !c.src && syls(c).length <= 3);
    if (pool.length < 15) pool = pool.concat(DECK.filter(c => c.L === Math.min(dl(),3) && !c.src && syls(c).length <= 2).slice(0, 200));
    tn = {items: shuffle(pool).slice(0, 10), i:0, sel:[], ok:0, shown:false};
  }
  const t = tn;
  if (t.i >= t.items.length){
    const pct = Math.round(t.ok/t.items.length*100);
    if (!t.paid){ t.paid = true; doneTask(); }
    view.append(back(), h('div',{class:'center'}, mk('m',110, pct >= 70 ? 'hop' : 'tilt')), h('h1',{class:'center'}, `${t.ok}/${t.items.length} tones right`),
      say('m', h('p',null, pct >= 80 ? '耳朵很灵！Your ears are sharp!' : pct >= 50 ? 'Getting there! Tones 2 and 3 confuse everyone, even me.' : 'Tones are hard at first. A little every day trains your ear.'),
        S.prof.canto ? h('p',{class:'small'}, 'Cantonese tip: Mandarin has fewer tones, but they don’t map one-to-one. Trust the sound, not your Cantonese instinct.') : null),
      h('button',{class:'btn', onclick:()=>{ tn = null; render(); }}, 'Again'));
    return;
  }
  const c = t.items[t.i], ss = syls(c), exp = ss.map(toneOf);
  view.append(h('div',{class:'row'}, back(), h('span',{class:'grow'}), h('span',{class:'small mute'}, `${t.i+1}/${t.items.length}`)),
    h('h1',null,'听声调 Tone trainer'),
    say('m', h('p',null, 'Listen, then tap the tone of each syllable, one by one.')),
    h('div',{class:'flash',style:'min-height:0;align-items:center'},
      h('div',{class:'row'}, h('button',{class:'btn big ban', onclick:()=>speakCard(c)}, '🔊 Play'), h('button',{class:'btn soft', onclick:()=>speakCard(c, true)}, 'Slow')),
      t.shown || dl() <= 2 ? hzEl(c, false) : h('div',{class:'hz zh', style:'opacity:.15'}, '？'.repeat([...c.h].length)),
      h('div',{class:'row', style:'font-size:28px;font-weight:700'}, ss.map((s,i) => h('span',{class: t.sel[i] ? 't'+t.sel[i] : 'mute'}, t.sel[i] ? (t.shown ? numToMark(s.replace(/[1-5]$/,'')+t.sel[i]) : ['','ā','á','ǎ','à','a'][t.sel[i]]) : '＿'))),
      !t.shown ? h('div',{class:'tonebtns', style:'width:100%'}, [1,2,3,4,5].map(n => h('button',{class:'t'+n, onclick:()=>{ t.sel.push(n); if (t.sel.length >= ss.length) mark(); else render(); }}, ['','ā','á','ǎ','à','a'][n], h('div',{class:'small'}, ['','high','rising','dip','falling','neutral'][n])))) : null,
      t.shown ? h('div',{class:'res '+(t.right ? 'ok' : 'no'), style:'width:100%'}, t.right ? '✓ ' : '✗ ', pyEl(c), h('div',null, c.e)) : null,
      t.shown ? h('button',{class:'btn big', onclick:()=>{ t.i++; t.sel = []; t.shown = false; render(); }}, 'Next →') : (t.sel.length ? h('button',{class:'btn soft', onclick:()=>{ t.sel.pop(); render(); }}, 'Undo') : null)));
  setTimeout(()=>{ if (!t.sel.length && !t.shown) speakCard(c); }, 150);
  function mark(){
    const alt = expectedPy(c).alts; const got = t.sel.filter(x => x !== 5).join('');
    t.right = t.sel.join('') === exp.join('') || alt.includes(got) && t.sel.length === exp.length && t.sel.every((x,i) => (x === 5) === (exp[i] === 5));
    if (t.right) t.ok++; noteAcc(t.right); t.shown = true; render();
    react('m', t.right ? 'ok' : 'no');
  }
}

/* ---------- 听写: dictation (offline) ---------- */
let dc = null;
function vDict(){
  if (!dc){ let pool = DECK.filter(c => seen(c) && !c.src); if (pool.length < 10) pool = pool.concat(DECK.filter(c => c.L === dl() && !c.src).slice(0, 80)); dc = {items: shuffle(pool).slice(0,8), i:0, ok:0, r:null, val:''}; }
  const d = dc;
  if (d.i >= d.items.length){
    if (!d.paid){ d.paid = true; doneTask(); }
    view.append(back(), h('h1',{class:'center'}, `${d.ok}/${d.items.length} correct`), say('m', h('p',null, d.ok >= 6 ? '听力不错！Great listening!' : 'Listening grows slowly, then suddenly. Keep going!')), h('button',{class:'btn', onclick:()=>{ dc = null; render(); }}, 'Again'));
    return;
  }
  const c = d.items[d.i];
  const inp = h('input',{class:'txt', id:'dct', autocomplete:'off', autocapitalize:'off', spellcheck:'false', placeholder: dl() >= 4 ? 'Type the 汉字' : 'Type pinyin (with tones if you can) or 汉字', value:d.val, oninput:e=>d.val = e.target.value});
  inp.onkeydown = e => { if (e.key === 'Enter') d.r ? next() : check(); };
  view.append(h('div',{class:'row'}, back(), h('span',{class:'grow'}), h('span',{class:'small mute'}, `${d.i+1}/${d.items.length}`)), h('h1',null,'听写 Dictation'),
    h('div',{class:'flash',style:'min-height:0'}, h('div',{class:'row'}, h('button',{class:'btn big ban', onclick:()=>speakCard(c)}, '🔊 Play'), h('button',{class:'btn soft', onclick:()=>speakCard(c, true)}, 'Slow')), inp,
      d.r ? h('div',{class:'res '+d.r.v}, d.r.v === 'ok' ? '✓ ' : d.r.v === 'close' ? '≈ ' : '✗ ', h('span',{class:'zh',style:'font-size:24px'}, c.h), ' ', pyEl(c,'small'), h('div',null, c.e), d.r.why ? h('div',{class:'small'}, d.r.why) : null) : null,
      h('button',{class:'btn big', onclick:()=> d.r ? next() : check()}, d.r ? 'Next →' : 'Check')));
  setTimeout(()=>{ inp.focus(); if (!d.r && !d.val) speakCard(c); }, 100);
  function check(){ d.r = checkZh(d.val, c, dl()); if (d.r.v === 'ok') d.ok++; noteAcc(d.r.v === 'ok'); render(); }
  function next(){ d.i++; d.r = null; d.val = ''; render(); }
}

/* ---------- 阅读: graded reading ---------- */
let rd = null;
function vRead(){
  if (!rd){
    rd = {busy:true, ans:{}};
    (async () => { try { rd.r = await ask(sysPrompt(dl() >= 4 ? 'j' : 'm', `Write a short graded reading passage for the learner (Very easy: 40–60 characters; Easy: 80–120; Medium: 150–200; Hard/Expert: 220–300, business or current-affairs register for Hard/Expert). Topic tied to their interests/work/goals and Singapore life. Mostly known words; at most 5 new words, listed in a glossary. Then 2 comprehension questions. Reply {"title":"中文标题","text":"中文","py":"pinyin of the whole text (only if difficulty ≤ 2, else empty)","en":"English translation","glossary":[{"zh":"","py":"","en":"","num":"tone numbers"}],"questions":[{"q":"question (Chinese for Medium+, else English)","options":["","",""],"answer":0}]}`)); } catch(e){ rd.err = claudeErr(e); } rd.busy = false; render(); })();
  }
  view.append(h('div',{class:'row'}, back(), h('span',{class:'grow'}), h('button',{class:'btn soft', onclick:()=>{ rd = null; render(); }}, 'New text')), h('h1',null,'阅读 Read'));
  if (rd.busy) return view.append(say(dl() >= 4 ? 'j' : 'm', h('p',null, 'Writing something just for you…')));
  if (rd.err) return view.append(h('p',{class:'small'}, rd.err));
  const r = rd.r;
  view.append(h('div',{class:'card'}, h('div',{class:'row'}, h('h2',{class:'zh',style:'margin:0'}, r.title), h('span',{class:'grow'}), icon('spk','Play', ()=>speakText(r.text))),
    h('p',{class:'zh',style:'font-size:19px;line-height:1.9'}, r.text), r.py ? h('details',null, h('summary',{class:'small'},'pinyin'), h('p',{class:'small'}, r.py)) : null,
    h('details',null, h('summary',{class:'small'},'English'), h('p',{class:'small'}, r.en))),
    h('h3',null,'New words'), h('div',{class:'list'}, (r.glossary||[]).map(g => h('div',{class:'it'}, h('span',{class:'zh'}, g.zh), h('span',{class:'small mute'}, g.py), h('span',{class:'grow small'}, g.en), h('button',{class:'chip', onclick:e=>{ if (addCustom(g.zh, g.num||'', g.en)) { e.currentTarget.textContent = 'Saved ✓'; e.currentTarget.disabled = true; } }}, '+ deck')))));
  (r.questions||[]).forEach((q,qi) => view.append(h('div',{class:'card'}, h('p',{class:'zh'}, q.q), h('div',{class:'opts'}, (q.options||[]).map((o,oi) => h('button',{class:'opt zh'+(rd.ans[qi] != null ? (oi === q.answer ? ' ok' : rd.ans[qi] === oi ? ' no' : '') : ''), onclick:()=>{ if (rd.ans[qi] != null) return; rd.ans[qi] = oi; noteAcc(oi === q.answer); if (Object.keys(rd.ans).length === r.questions.length) doneTask(); render(); }}, o))))));
}

/* ---------- 词库: library, search, progress ---------- */
let libQ = '', libL = 0, libT = '', libN = 60;
function vLib(){
  if (sub && sub.detail) return vDetail(sub.detail);
  view.append(h('h1',null,'词库 Words'));
  const prog = h('div',{class:'card'});
  for (let L=1; L<=5; L++){ const {n, s} = lvlCount(L); prog.append(h('div',{class:'row'}, h('b',{class:'zh',style:'width:52px'}, LV[L].zh), h('span',{class:'small grow'}, LV[L].en), h('span',{class:'small mute'}, `${s}/${n}`)), h('div',{class:'bar'}, h('i',{style:`width:${n ? s/n*100 : 0}%`}))); }
  view.append(prog);
  const inp = h('input',{class:'txt', placeholder:'Search 汉字, pinyin or English', value:libQ, oninput:e=>{ libQ = e.target.value; libN = 60; draw(); }});
  view.append(inp, h('div',{class:'chips',style:'margin:8px 0'},
    [0,1,2,3,4,5].map(L => h('button',{class:'chip','aria-pressed':String(libL===L), onclick:()=>{ libL = L; libN = 60; render(); }}, L ? LV[L].zh : 'All')),
    [['','All types'],['w','词语'],['c','成语'],['b','生意'],['mine','Mine']].map(([t,l]) => h('button',{class:'chip','aria-pressed':String(libT===t), onclick:()=>{ libT = t; libN = 60; render(); }}, l))));
  const list = h('div',{class:'list'}); view.append(list);
  draw();
  function draw(){
    const q = libQ.trim().toLowerCase(), qb = parsePy(q).base;
    const res = DECK.filter(c => (!libL || c.L === libL) && (!libT || (libT === 'mine' ? !!c.src : c.t === libT)) &&
      (!q || c.h.includes(q) || (qb && syls(c).map(s=>s.replace(/[1-5]/,'')).join('').toLowerCase().startsWith(qb)) || c.e.toLowerCase().includes(q)));
    list.replaceChildren(h('p',{class:'small mute'}, `${res.length} items`), ...res.slice(0, libN).map(c => {
      const st = stOf(c.k+'r');
      return h('div',{class:'it', style:'cursor:pointer', onclick:()=>go('lib', {detail:c.k})}, h('span',{class:'zh'}, c.h), h('span',{class:'small grow'}, c.e), h('span',{class:'lv'}, S.cust.kn[c.k] ? 'known' : st ? fmtIvl(Math.max(0, st[2]-Date.now())) : TYPE[c.t]));
    }), res.length > libN ? h('button',{class:'btn soft wide', onclick:()=>{ libN += 100; draw(); }}, 'Show more') : null);
  }
}
function vDetail(k){
  const c = card(k); if (!c) return go('lib');
  const st = stOf(k+'r'), sp = stOf(k+'p'), who = ownerOf(c);
  view.append(h('button',{class:'btn soft', onclick:()=>{ const b = lastNav; lastNav = null; b && b.tab !== 'session' && !(b.tab === 'lib' && b.sub && b.sub.detail) ? go(b.tab, b.sub) : go('lib'); }}, lastNav && lastNav.tab !== 'lib' ? '← Back' : '← Words'),
    h('div',{class:'flash',style:'min-height:0'}, h('div',{class:'corner'}, icon('spk','Play', ()=>speakCard(c)), icon('slow','Slow', ()=>speakCard(c,true))),
      h('div',{class:'kind annok'}, TYPE[c.t], ' · ', LV[c.L].zh, c.b ? ' · '+c.b : ''), hzLink(c, S.prof.colour), pyEl(c), h('div',{class:'en'}, c.e), c.c ? h('p',{class:'small zh annok'}, '释义：', c.c) : null,
      h('p',{class:'small mute'}, st ? `Meaning: next in ${fmtIvl(Math.max(0,st[2]-Date.now()))} · ${st[3]} reviews` : S.cust.kn[k] ? 'Marked known' : 'Not learned yet', sp ? ` · Saying it: next in ${fmtIvl(Math.max(0,sp[2]-Date.now()))}` : '')));
  const ex = h('div'); view.append(ex);
  if (exGet(c)) ex.append(exampleUI(c));
  if (S.cust.br[k]) ex.append(breakdownView(S.cust.br[k]));
  view.append(say(who, h('p',null, who === 'j' ? 'Want it in context, or dissected?' : 'Want an example or a memory trick?')),
    h('div',{class:'row'},
      h('button',{class:'btn soft', onclick:async e=>{ e.currentTarget.disabled = true; ex.prepend(exampleUI(c)); e.currentTarget.disabled = false; }}, '例句 Example'),
      h('button',{class:'btn soft', onclick:async e=>{ e.currentTarget.disabled = true; try { ex.append(breakdownView(await getBreakdown(c))); } catch(err){ toast(claudeErr(err)); } }}, '拆字 Break it down'),
      !st ? h('button',{class:'btn', onclick:()=>{ putSt(k+'r', [0.3,5,Date.now(),0,0,Date.now()]); delete S.cust.kn[k]; touch('cust'); toast('Added. It’s in today’s reviews.'); render(); }}, 'Learn this now') : null,
      h('button',{class:'btn ghost', onclick:()=>{ if (S.cust.sus[k]) delete S.cust.sus[k]; else S.cust.sus[k] = 1; touch('cust'); render(); }}, S.cust.sus[k] ? 'Unsuspend' : 'Suspend')),
    h('details',null, h('summary',null,'Edit this card'),
      h('input',{class:'txt', id:'ed-e', value:c.e, style:'margin:6px 0'}), h('input',{class:'txt', id:'ed-m', value:c.m||'', placeholder:'Your own memory hook', style:'margin-bottom:6px'}),
      h('button',{class:'btn soft', onclick:()=>{ S.cust.edits[k] = {...(S.cust.edits[k]||{}), e:$('#ed-e').value.trim() || c.e, m:$('#ed-m').value.trim()}; touch('cust'); toast('Saved'); render(); }}, 'Save')));
}
function editCard(k){ session = null; go('lib', {detail:k}); }

/* ---------- 我: profile, settings, collection ---------- */
function vMe(){
  const p = S.prof, st = streakInfo(), learned = DECK.filter(seen).length;
  const known = Object.keys(S.cust.kn).length;
  view.append(h('div',{class:'hero'}, h('div',null, h('h1',{style:'margin:0'}, p.name || '我'), h('p',{class:'small mute'}, `${LV[p.dl].zh} ${LV[p.dl].en} · ${p.goals.map(g=>GOALS[g].split(' (')[0]).join(', ')}`)), h('div',{class:'duo'}, mk('m',64), mk('j',70))),
    h('div',{class:'stat'}, h('div',null, h('b',null, learned), 'learning'), h('div',null, h('b',null, '🔥 '+st.s), 'streak'), h('div',null, h('b',null, '🍌 '+p.bananas), `fed ${p.fed}`)),
    known ? h('p',{class:'small mute'}, `${known} lower-level words confirmed as known by quick checks.`) : null);
  view.append(h('h2',null,'认识老师 Meet your teachers'), h('div',{class:'teach'},
    ['m','j'].map(w => h('button',{onclick:()=>showLore(w)}, mk(w,72), h('b',null, LORE[w].name+' '+LORE[w].zh), h('span',{class:'small mute'}, 'Read the backstory')))));
  view.append(achSection());
  view.append(h('h2',null,'📇 名片 collection'), h('div',{class:'card'}, h('p',{class:'small mute',style:'margin-top:0'}, 'Jumbongki hands you his business card for each completed role-play.'),
    h('div',{class:'chips'}, SCEN.map(s => h('span',{class:'pill cardpill', style: p.cards[s.id] ? '' : 'opacity:.35'}, (p.cards[s.id] ? '📇 ' : '▫️ ') + s.zh)))));
  view.append(h('h2',null,'Difficulty range 难度'), dialEl(), diffHelp());
  view.append(h('h2',null,'About you'), h('div',{class:'card'},
    h('label',{class:'small'},'Name'), h('input',{class:'txt', value:p.name, onchange:e=>{ p.name = e.target.value.trim(); touch('prof'); }}),
    h('p',{class:'small',style:'margin-top:10px'},'Goals'), h('div',{class:'chips'}, Object.entries(GOALS).map(([k,v]) => h('button',{class:'chip','aria-pressed':String(p.goals.includes(k)), onclick:()=>{ const i = p.goals.indexOf(k); i < 0 ? p.goals.push(k) : p.goals.length > 1 && p.goals.splice(i,1); touch('prof'); render(); }}, v))),
    h('p',{class:'small',style:'margin-top:10px'},'Background'), h('select',{class:'sel', onchange:e=>{ p.bg = e.target.value; touch('prof'); }}, Object.entries(BG).map(([k,v]) => h('option',{value:k, selected:p.bg===k}, v))),
    h('label',{class:'row small',style:'margin-top:10px'}, h('input',{type:'checkbox', checked:p.canto, onchange:e=>{ p.canto = e.target.checked; touch('prof'); }}), 'I speak Cantonese'),
    h('p',{class:'small',style:'margin-top:10px'},'Work / interests (used in examples and role-plays)'), h('input',{class:'txt', value:p.role, onchange:e=>{ p.role = e.target.value.trim(); touch('prof'); }})));
  view.append(h('h2',null,'Settings'), h('div',{class:'card'},
    h('div',{class:'row'}, h('span',{class:'grow'},'New words per day'), h('select',{class:'sel', onchange:e=>{ p.newPerDay = +e.target.value; touch('prof'); }}, [3,5,8,10,15,20,30].map(n => h('option',{value:n, selected:p.newPerDay===n}, n)))),
    h('div',{class:'row',style:'margin-top:8px'}, h('span',{class:'grow'},'Max reviews per day'), h('select',{class:'sel', onchange:e=>{ p.maxRev = +e.target.value; touch('prof'); }}, [50,100,150,250,400].map(n => h('option',{value:n, selected:p.maxRev===n}, n)))),
    h('label',{class:'row',style:'margin-top:8px'}, h('input',{type:'checkbox', checked:p.py !== false, onchange:e=>{ p.py = e.target.checked; touch('prof'); document.body.classList.toggle('nopy', !p.py); const b = $('#pyt'); if (b) b.setAttribute('aria-pressed', String(p.py)); }}), 'Small pinyin above Chinese text (tap any word for its meaning)'),
    h('label',{class:'row',style:'margin-top:8px'}, h('input',{type:'checkbox', checked:p.pop !== false, onchange:e=>{ p.pop = e.target.checked; touch('prof'); }}), 'Monkey pop-ins (tips every few minutes)'),
    h('button',{class:'btn',style:'margin-top:8px', onclick:startTutorial}, '🐵 Show me around (tutorial)'),
    h('label',{class:'row',style:'margin-top:8px'}, h('input',{type:'checkbox', checked:p.colour, onchange:e=>{ p.colour = e.target.checked; touch('prof'); }}), 'Colour characters by tone (', h('span',{class:'t1'},'1'),h('span',{class:'t2'},' 2'),h('span',{class:'t3'},' 3'),h('span',{class:'t4'},' 4'),h('span',{class:'t5'},' 5'), ')'),
    h('div',{class:'row',style:'margin-top:8px'}, h('span',{class:'grow'},'Test the voices'), h('button',{class:'btn soft', onclick:()=>speakCard(DECK[0])}, '🔊 Mongki'), h('button',{class:'btn soft', onclick:()=>speakCard(DECK.find(c => c.t === 'b' && c.L >= 3) || DECK[0])}, '🔊 Jumbongki')),
    h('p',{class:'small mute'}, 'Mongki reads the everyday words, Jumbongki reads business terms, 成语 and advanced words. Recordings work offline once loaded.')));
  view.append(h('h2',null,'💾 Backup & restore'), h('div',{class:'card'},
    h('p',{class:'small mute',style:'margin-top:0'}, 'Your progress is saved in this browser on this device' + (db ? ' and synced to your Claude account.' : '. Without a Claude account it does not sync, and clearing browser data would erase it. Download a backup now and then, and load it on any other device.')),
    h('div',{class:'row'}, h('button',{class:'btn soft', onclick:exportProgress}, '⬇ Download backup'), h('button',{class:'btn soft', onclick:()=>$('#imp').click()}, '⬆ Load backup'),
      h('input',{type:'file', id:'imp', accept:'.json,application/json', style:'display:none', onchange:importProgress}))));
  if (S.learner.text) view.append(h('h2',null,'What the monkeys know about your Chinese'), say('j', h('p',{class:'small'}, S.learner.text)));
  if (S.mist.items.length) view.append(h('h2',null,'Recent corrections'), h('div',{class:'list'}, S.mist.items.slice(0,12).map(m => h('div',{class:'it'}, h('div',{class:'grow'}, h('s',{class:'zh small mute'}, m.you), ' → ', h('b',{class:'zh'}, m.better), m.why ? h('div',{class:'small mute'}, m.why) : null)))));
  view.append(h('details',{style:'margin-top:20px'}, h('summary',null,'Start over'), h('p',{class:'small'},'Re-runs the welcome and level check. Your progress stays.'), h('button',{class:'btn soft', onclick:()=>{ S.prof.ob = false; touch('prof'); render(); }}, 'Redo welcome + level check')));
}

/* ---------- backup / restore ---------- */
function exportProgress(){
  const out = {app:'mongki-zh', v:1, at:Date.now(), docs:{}};
  for (const n of DOCS){ const d = getDoc(n); if (d) out.docs[n] = d; }
  const a = h('a',{href:URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'})), download:'mongki-progress-'+dayKey()+'.json'});
  document.body.append(a); a.click(); a.remove(); S.prof.lastBackup = Date.now(); touch('prof'); toast('Backup downloaded. Keep it somewhere safe.');
}
function importProgress(e){
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => { try {
    const j = JSON.parse(r.result); if (j.app !== 'mongki-zh' || !j.docs) throw 0;
    if (!confirm('Replace the progress on this device with the backup?')) return;
    for (const [n,v] of Object.entries(j.docs)){ if (!DOCS.includes(n)) continue; setDoc(n, v); touch(n); }
    rebuildDeck(BASE); toast('Backup restored'); render();
  } catch { toast('That file isn’t a Mongki backup.'); } };
  r.readAsText(f);
}

/* ---------- boot ---------- */
let BASE = [];
/* tiny read-only hook for the automated tests (only with ?test in the URL) */
if (/[?&]test\b/.test(location.search)) window.__t = () => ({S, touch, render, go, planToday, rng, lvOf, setRange, streakInfo, dayKey, DAY, DECK, putSt, QUESTS, qGoal, cardsLeft, pulled});
async function boot(){
  for (const n of DOCS){ const v = lsGet(n); if (v) setDoc(n, n.startsWith('srs') ? {ts:v.ts||0, c:v.c||{}} : {...getDoc(n), ...v}); }
  view.replaceChildren(h('div',{class:'center',style:'margin-top:60px'}, h('div',{class:'duo',style:'justify-content:center'}, mk('m',90,'hop'), mk('j',96,'idle')), h('p',{class:'mute'}, '猴子们正在准备… The monkeys are getting ready')));
  try { BASE = await loadDeck(); } catch { view.replaceChildren(h('p',null,'Couldn’t load the word list. Refresh to try again.')); return; }
  try { const D = await loadDict(); DICTW = D.w; DICTC = D.c; DICTF = D.f || {}; DICTT = D.T || 6e7; } catch {}
  rebuildDeck(BASE); render(); setSync('This device'); initAnnotator(); initPop();
  loadLevel(Math.min(dl(), 5));
  const cl = window.claude && window.claude.use ? window.claude : null;
  if (!cl) { pulled = true; setSync('Saved on this device'); render(); return; }
  const [d, u, sm, t, dc_] = await Promise.all(['db','user','sample','tts','dictation'].map(n => cl.use(n).catch(()=>null)));
  sample = sm; tts = t; dict = dc_;
  if (d && u){
    try { uid = await u.id(); } catch {}
    if (uid){
      db = d; setSync('Syncing…');
      const timer = setTimeout(()=>{ setSync('Offline: saved here'); if (!pulled){ pulled = true; render(); } }, 10000);
      try { await pull(); pulled = true; clearTimeout(timer); setSync('Synced ✓'); rebuildDeck(BASE); if (tab !== 'session' && sub !== 'chatview') render(); flush(); }
      catch { clearTimeout(timer); pulled = true; setSync('Offline: saved here'); render(); }
    } else { pulled = true; setSync('Saved on this device'); render(); }
  } else { pulled = true; setSync('Saved on this device'); render(); }
  if (tab === 'use') render();
}
async function loadDeck(){ return await (await fetch('deck.json')).json(); }
async function loadDict(){ return await (await fetch('dict.json')).json(); }
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'hidden') { clearTimeout(saveT); flush(); }
  else if (db && !session && !chat) { try { await pull(); rebuildDeck(BASE); if (tab === 'today' || tab === 'me') render(); } catch {} }
});
boot();
}
</script>
</body>
</html>
