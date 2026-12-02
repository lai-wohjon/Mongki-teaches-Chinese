
/* ---------- game layer: XP, ranks, badges, quests, time spent ---------- */
const G = () => { const p = S.prof; return p.g || (p.g = {xp:0, tt:0, ach:{}, cnt:{}, q:{d:'', c:0}, maxL:1, last:''}); };
const cnt = k => G().cnt[k] || 0;
const bump = (k, n=1) => { G().cnt[k] = cnt(k) + n; };
const dayRec = () => { const k = dayKey(); return S.prof.days[k] || (S.prof.days[k] = {r:0,n:0,u:0,p:0,t:0}); };
const fmtT = s => s < 60 ? Math.round(s)+'s' : s < 3600 ? Math.round(s/60)+' min' : (s/3600).toFixed(1)+' h';
const RANKS = [
  [0,'实习生','Intern','🐒'], [100,'助理','Assistant','📎'], [300,'专员','Specialist','📋'], [700,'主管','Supervisor','🧾'],
  [1500,'经理','Manager','💼'], [3000,'总监','Director','🏢'], [6000,'副总','Vice President','🥈'], [12000,'首席香蕉官','Chief Banana Officer','🍌👑']];
const rankIdx = xp => { let r = 0; RANKS.forEach((x,i) => { if (xp >= x[0]) r = i; }); return r; };
function addXp(n){
  const g = G(), before = rankIdx(g.xp); g.xp += n; const after = rankIdx(g.xp);
  if (after > before){ const r = RANKS[after]; banner('📈', `晋升 Promoted: ${r[1]} ${r[2]}`, after >= 6 ? '老猴总：……我为你骄傲。哼。' : '老猴总：晋升通知已发出。别骄傲。', 'j'); confetti('📈✨🍌'); }
}
/* badges: [id, group, icon, zh, en, how, test, progress, bananas] */
const lrn = () => DECK.filter(seen).length;
const BADGES = [];
const B = (id, group, icon, zh, en, how, cur, goal, bn=1) => BADGES.push({id, group, icon, zh, en, how, cur, goal, bn});
[[3,'连三天','Three in a Row','🔥'],[7,'尊敬前辈','Respect Your Elder','🐒'],[14,'稳如香蕉指数','Steady Banana Index','📊'],[30,'月度最佳员工','Employee of the Month','🏅'],[60,'六十天攀树','Sixty-Day Climb','🌴'],[100,'百日树王','King of the Tree','👑']]
  .forEach(([n,zh,en,ic]) => B('st'+n, 'Consistency', ic, zh, en, `Study ${n} days in a row`, () => streakInfo().s, n, n >= 30 ? 5 : n >= 7 ? 3 : 1));
[[600,'热身','Warm-up','⏱️'],[3600,'第一小时','First Hour','⌛'],[18000,'五小时','Five Hours','🕔'],[36000,'十小时轮班','Ten-Hour Shift','🕙'],[90000,'二十五小时','Twenty-Five Hours','🌓'],[180000,'五十小时','Half a Hundred','🌗'],[360000,'百小时','Centurion','💯']]
  .forEach(([s,zh,en,ic],i) => B('tt'+s, 'Time spent', ic, zh, en, `Spend ${fmtT(s)} actively learning`, () => G().tt, s, i < 2 ? 1 : i < 4 ? 3 : 5));
B('day30m','Time spent','🧠','深度工作','Deep Work','Learn for 30 minutes in one day',() => dayRec().t || 0, 1800, 2);
[[10,'种子','Seedling','🌱'],[50,'嫩芽','Sprout','🌿'],[100,'小树','Sapling','🌳'],[250,'香蕉串','Banana Bunch','🍌'],[500,'香蕉堆','Banana Stash','🧺'],[1000,'千词会员','Thousand Club','🏆'],[2500,'词海','Word Ocean','🌊']]
  .forEach(([n,zh,en,ic],i) => B('w'+n, 'Words', ic, zh, en, `Start learning ${n} words`, lrn, n, i < 2 ? 1 : i < 4 ? 3 : 5));
[[10,'热手','Hot Hand'],[25,'火力全开','On Fire'],[50,'势不可挡','Unstoppable']].forEach(([n,zh,en]) => B('run'+n, 'Skill', '🎯', zh, en, `Get ${n} answers right in a row`, () => cnt('best'), n, 2));
B('perfect1','Skill','✨','零失误','Flawless','Finish a session of 10+ answers with none wrong',() => cnt('perfect'),1,2);
B('perfect5','Skill','💎','完美主义','Five Flawless','Five flawless sessions',() => cnt('perfect'),5,4);
B('fix5','Skill','🩹','错题终结者','Mistake Slayer','Get 5 of your own past mistakes right',() => cnt('fix'),5,3);
B('sess10','Consistency','📅','十次开会','Ten Meetings','Finish 10 sessions',() => cnt('sess'),10,2);
B('sess50','Consistency','🗓️','五十次开会','Fifty Meetings','Finish 50 sessions',() => cnt('sess'),50,4);
const PRAC = [['chat','开口','First Words','🗣️','Finish a chat with Mongki'],['role','初次谈判','First Negotiation','🤝','Finish a business role-play'],['up','升级达人','Say It Better','⬆️','Finish a 升级表达'],['idiom','成语入门','Idiom Initiate','📜','Finish a 成语故事'],['email','商务文书','Email Etiquette','✉️','Finish a business email'],['write','造句小能手','Sentence Smith','✍️','Finish a 造句 round'],['tones','耳朵开光','Tuned Ears','👂','Finish a tone trainer round'],['dict','听写达人','Dictation Dynamo','📝','Finish a dictation'],['read','小书虫','Bookworm','📖','Finish a graded reading']];
PRAC.forEach(([k,zh,en,ic,how]) => B('k_'+k,'Practice',ic,zh,en,how,() => cnt('k_'+k),1,1));
B('explorer','Practice','🧭','全能选手','All-Rounder','Finish every kind of practice at least once',() => PRAC.filter(p => cnt('k_'+p[0]) > 0).length, PRAC.length, 5);
B('cards3','Practice','📇','人脉达人','Networker','Collect 3 名片',() => Object.keys(S.prof.cards||{}).length,3,2);
B('cards12','Practice','🗂️','名片大王','Rolodex Master','Collect all 12 名片',() => Object.keys(S.prof.cards||{}).length,12,6);
[[2,'简单','Easy'],[3,'中等','Medium'],[4,'难','Hard'],[5,'专家','Expert']].forEach(([L,zh,en]) => B('lv'+L,'Level',['','','🪜','⛰️','🏔️','🚀'][L],'升到'+zh,'Reached '+en,`Study at ${en} difficulty`,() => G().maxL, L, L*2 - 1));
B('back','Habit','🤝','欢迎回来','Welcome Back','Come back after 3+ days away. No guilt, just bananas.',() => cnt('back'),1,2);
B('early','Habit','🌅','早起的猴','Early Bird','Finish a session before 8am',() => cnt('early'),1,1);
B('night','Habit','🌙','夜猫子','Night Owl','Finish a session after 10pm',() => cnt('night'),1,1);
B('chest7','Habit','🎁','宝箱猎人','Chest Hunter','Open 7 daily chests',() => cnt('chests'),7,4);
let achQ = [], achBusy = false;
function banner(icon, title, sub, who){
  achQ.push({icon, title, sub, who}); if (!achBusy) nextBanner();
}
function nextBanner(){
  const x = achQ.shift(); if (!x){ achBusy = false; return; } achBusy = true;
  const el = h('div',{class:'ach', role:'status'}, h('span',{class:'ic'}, x.icon), h('div',null, h('b',null, x.title), h('div',{class:'small'}, x.sub)), x.who ? mk(x.who, 34) : null);
  document.body.append(el); requestAnimationFrame(() => el.classList.add('on'));
  setTimeout(() => { el.classList.remove('on'); setTimeout(() => { el.remove(); nextBanner(); }, 250); }, 3600);
}
let chkT = 0;
function gameCheck(now=false){ try { gameCheck0(now); } catch(e){ console.warn('game', e); } }
function gameCheck0(now=false){
  if (!S.prof.ob) return;
  if (!now){ if (!chkT) chkT = setTimeout(() => { chkT = 0; gameCheck(true); }, 400); return; }
  const g = G(); g.maxL = Math.max(g.maxL || 1, dl());
  let changed = false;
  for (const b of BADGES){
    if (g.ach[b.id]) continue;
    if (b.cur() >= b.goal){
      g.ach[b.id] = Date.now(); changed = true; S.prof.bananas += b.bn; addXp(20 + b.bn*5);
      banner(b.icon, `徽章 Badge: ${b.zh}`, `${b.en} · +${b.bn} 🍌`, b.group === 'Time spent' || b.group === 'Level' || b.group === 'Habit' ? 'j' : 'm'); confetti(b.icon + '✨🍌');
    }
  }
  if (changed) touch('prof');
}
/* hooks */
function gameAnswer(ok, card){ try { gameAnswer0(ok, card); } catch(e){ console.warn('game', e); } }
function gameAnswer0(ok, card){
  const g = G(); bump('ans'); if (ok){ bump('ok'); g.run = (g.run||0) + 1; if (g.run > cnt('best')) g.cnt.best = g.run; if (card && card.src === 'mistake') bump('fix'); } else g.run = 0;
  addXp(ok ? 2 : 1); gameCheck();
}
function gameDay(field, n){ try { gameDay0(field, n); } catch(e){ console.warn('game', e); } }
function gameDay0(field, n){ addXp(({r:0,n:5,p:3,u:15})[field] * n || 0); const d = dayRec(), g = G(), today = dayKey();
  if (g.last !== today){ if (g.last && (Date.parse(today) - Date.parse(g.last)) / DAY >= 3){ bump('back'); } g.last = today; }
  gameCheck(); }
function gameSession(s, pct){ try { gameSession0(s, pct); } catch(e){ console.warn('game', e); } }
function gameSession0(s, pct){
  bump('sess'); if (s.tot >= 10 && s.wrong.length === 0) bump('perfect');
  const hr = new Date().getHours(); if (hr < 8) bump('early'); if (hr >= 22) bump('night');
  if (Math.random() < 0.2){ s.lucky = 2; S.prof.bananas += 2; }
  addXp(10); gameCheck();
}
/* time spent: counts only while the page is visible and you've touched it in the last 45 s */
let lastAct = Date.now(), tickN = 0;
['pointerdown','keydown','scroll','touchstart'].forEach(e => addEventListener(e, () => { lastAct = Date.now(); }, {passive:true, capture:true}));
setInterval(() => {
  if (!S.prof.ob || document.visibilityState !== 'visible' || Date.now() - lastAct > 45000) return;
  const d = dayRec(); d.t = (d.t || 0) + 1; G().tt += 1; tickN++;
  if (tickN % 15 === 0){ touch('prof'); gameCheck(); }
}, 1000);
/* daily quests + chest */
const QUESTS = [
  {id:'t', zh:'学习五分钟', en:'Study 5 minutes', cur:() => dayRec().t || 0, goal:300, show:v => fmtT(v) + ' / 5 min'},
  {id:'r', zh:'回答今天的卡', en:'Answer up to 15 cards', cur:() => dayRec().r || 0, goal:15, cap:() => (dayRec().r || 0) + cardsLeft(), show:(v,g) => g ? Math.min(v,g) + ' / ' + g : 'all caught up ✓'},
  {id:'u', zh:'一个练习', en:'One practice task', cur:() => dayRec().u || 0, goal:1, show:(v,g) => Math.min(v,g) + ' / ' + g}];
/* a quest must always be achievable: never ask for more cards than there are today */
const cardsLeft = () => { const p = planToday(); return p.revs.length + p.prodNew.length + p.fresh.length + p.qc.length; };
const qGoal = q => q.cap ? Math.max(0, Math.min(q.goal, q.cap())) : q.goal;
function claimChest(){
  const g = G(); if (g.q.d === dayKey() && g.q.c) return;
  g.q = {d:dayKey(), c:1}; const n = 2 + Math.floor(Math.random()*3), gold = Math.random() < 0.25;
  S.prof.bananas += n + (gold ? 5 : 0); bump('chests'); addXp(gold ? 40 : 15); touch('prof');
  confetti(gold ? '🌟🍌✨' : '🎁🍌'); toast(gold ? `Golden banana! 🌟 +${n+5} 🍌` : `Chest opened: +${n} 🍌`); gameCheck(); render();
}
function questCard(){
  const g = G(), goals = QUESTS.map(qGoal), done = QUESTS.map((q,i) => q.cur() >= goals[i]), all = done.every(Boolean), claimed = g.q.d === dayKey() && g.q.c;
  const ri = rankIdx(g.xp), r = RANKS[ri], nx = RANKS[ri+1], pct = nx ? (g.xp - r[0]) / (nx[0] - r[0]) * 100 : 100;
  return h('div',{class:'card quest'},
    h('div',{class:'row'}, h('b',null, '今日任务 Daily quests'), h('span',{class:'grow'}), h('span',{class:'small mute'}, `${done.filter(Boolean).length}/3`)),
    QUESTS.map((q,i) => h('div',{class:'q'+(done[i] ? ' ok' : '')}, h('span',{class:'ck'}, done[i] ? '✓' : ''), h('span',{class:'grow'}, h('span',{class:'zh'}, q.zh), ' ', h('span',{class:'small mute'}, q.en)), h('span',{class:'small mute'}, q.show(q.cur(), goals[i])), h('div',{class:'bar'}, h('i',{style:`width:${goals[i] ? Math.min(100, q.cur()/goals[i]*100) : 100}%`})))),
    all ? (claimed ? h('p',{class:'small mute',style:'margin:8px 0 0'}, '🎁 Chest opened today. See you tomorrow!') : h('button',{class:'btn big ban',style:'margin-top:8px;width:100%', onclick:claimChest}, '🎁 Open today’s chest')) : h('p',{class:'small mute',style:'margin:8px 0 0'}, 'Finish all three for a surprise chest. Surprises are part of the fun.'),
    h('div',{class:'rank'}, h('span',{class:'ri'}, r[3]), h('div',{class:'grow'}, h('div',{class:'small'}, h('b',null, r[1]), ' ', r[2], nx ? h('span',{class:'mute'}, `  ·  ${g.xp} / ${nx[0]} XP to ${nx[1]}`) : h('span',{class:'mute'}, `  ·  ${g.xp} XP (top rank!)`)), h('div',{class:'bar'}, h('i',{style:`width:${pct}%`})))));
}
function weekTime(){ let s = 0; for (let i=0;i<7;i++){ const d = S.prof.days[dayKey(Date.now()-i*DAY)]; if (d) s += d.t || 0; } return s; }
function achSection(){
  const g = G(), got = BADGES.filter(b => g.ach[b.id]).length, bestDay = Math.max(0, ...Object.values(S.prof.days).map(d => d.t || 0));
  const nextUp = BADGES.filter(b => !g.ach[b.id]).map(b => ({b, p:Math.min(1, b.cur()/b.goal)})).sort((a,b) => b.p - a.p).slice(0,3);
  const tile = b => { const has = g.ach[b.id], p = Math.min(1, b.cur()/b.goal);
    return h('button',{class:'badge'+(has ? ' on' : ''), onclick:()=>badgeSheet(b)}, h('span',{class:'bi'}, has ? b.icon : '🔒'), h('b',{class:'zh'}, b.zh), h('span',{class:'small mute'}, b.en), has ? null : h('div',{class:'bar'}, h('i',{style:`width:${p*100}%`}))); };
  const groups = [...new Set(BADGES.map(b => b.group))];
  return h('div',null,
    h('h2',null,'🏆 徽章 Achievements'),
    h('div',{class:'stat'}, h('div',null, h('b',null, fmtT(g.tt)), 'total time'), h('div',null, h('b',null, fmtT(weekTime())), 'last 7 days'), h('div',null, h('b',null, `${got}/${BADGES.length}`), 'badges')),
    h('p',{class:'small mute'}, `Time counts only while you’re actively using the app. Best day: ${fmtT(bestDay)}. Badges reward effort and showing up, not perfection.`),
    h('div',{class:'card'}, h('b',null,'Next up'), nextUp.map(({b,p}) => h('div',{class:'q'}, h('span',{class:'bi2'}, b.icon), h('span',{class:'grow'}, h('span',{class:'zh'}, b.zh), ' ', h('span',{class:'small mute'}, b.how)), h('span',{class:'small mute'}, Math.min(b.goal, Math.floor(b.cur())) + '/' + b.goal), h('div',{class:'bar'}, h('i',{style:`width:${p*100}%`}))))),
    groups.map(gr => h('div',null, h('p',{class:'small',style:'margin:12px 0 4px'}, h('b',null, gr)), h('div',{class:'badges'}, BADGES.filter(b => b.group === gr).map(tile)))));
}
function badgeSheet(b){
  closePeek(); const g = G(), has = g.ach[b.id];
  const sh = h('div',{class:'sheet', role:'dialog'}, h('div',{class:'grab'}),
    h('div',{class:'row'}, h('span',{class:'sheet-big',style:'font-size:46px'}, has ? b.icon : '🔒'), h('div',{class:'grow'}, h('h2',{style:'margin:0'}, b.zh), h('div',{class:'small mute'}, b.en))),
    h('p',null, b.how), has ? h('p',{class:'small'}, `Unlocked ${new Date(has).toLocaleDateString()} · +${b.bn} 🍌`) : h('p',{class:'small'}, `Progress: ${Math.min(b.goal, Math.floor(b.cur()))} / ${b.goal} · reward +${b.bn} 🍌`),
    h('div',{class:'row'}, h('button',{class:'btn ghost', onclick:closePeek}, 'Close')));
  const wrap = h('div',{id:'peek'}, h('div',{class:'ov', onclick:closePeek}), sh); document.body.append(wrap); requestAnimationFrame(() => wrap.classList.add('on'));
}
