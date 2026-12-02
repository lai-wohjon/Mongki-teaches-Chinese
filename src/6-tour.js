
/* ---------- pop-ins, bigger chatter, tutorial ---------- */
BANTER.push(
  ['今天有什么新词？','What new words today?','先看卡片，再谈新词。','Cards first, new words after.'],
  ['我的香蕉不见了！','My banana is missing!','我已经立案调查。','I have opened an investigation.'],
  ['老猴总，什么是“客套话”？','Boss, what is 客套话?','就是你现在不会说的那种话。','The kind of thing you cannot say yet.'],
  ['我今天要早睡！','I’m sleeping early today!','先复习。睡觉可以排在议程最后。','Review first. Sleep goes last on the agenda.'],
  ['这个字怎么读？','How do you read this character?','点它。每个字都能点。','Tap it. Every word is tappable.'],
  ['我觉得我进步了！','I think I’m improving!','数据支持你的看法。','The data supports your view.'],
  ['要不要来一杯咖啡？','Want a kopi?','我只喝“咖啡乌”。专业。','Only kopi-O for me. Professional.'],
  ['我们今天开会吗？','Do we have a meeting today?','每天都有。议程：你。','Every day. Agenda: you.'],
  ['我会说“你好”和“谢谢”！','I can say 你好 and 谢谢!','继续。下一步是“麻烦您了”。','Continue. Next is 麻烦您了.'],
  ['为什么汉字那么多？','Why are there so many characters?','每一个都是一个小故事。','Each one is a small story.'],
  ['下雨了，我的毛湿了！','It rained, my fur is wet!','肉松遇水会结块。别出门。','Pork floss clumps in water. Stay in.'],
  ['我要做五分钟，不多不少。','I’ll do five minutes, no more, no less.','五分钟，足够维持连续天数。','Five minutes keeps the streak alive.'],
  ['老猴总，你会唱歌吗？','Boss, can you sing?','会议室里不唱歌。','No singing in the boardroom.'],
  ['“慢慢来”是什么意思？','What does 慢慢来 mean?','别急。你已经在进步了。','No rush. You are already progressing.'],
  ['我想吃香蕉。','I want a banana.','先完成今日任务。','Finish the daily quest first.'],
  ['学中文像爬树！','Learning Chinese is like climbing trees!','树很高。但是一天爬一格就够了。','The tree is tall. One branch a day is enough.']);
let banterShift = 0;
function banterNow(){ const d = Math.floor(Date.now()/DAY); return BANTER[(d * 7 + 3 + banterShift) % BANTER.length]; }

/* pop-in lines: [who, zh, en, action] */
const POPS = [
  ['m','点任何一个汉字，就能看意思！','Tap any Chinese word to see what it means!'],
  ['j','点“打开页面”，可以一直点下去。','Press “Open page” and keep tapping through words.', {tab:'lib', label:'Words'}],
  ['m','猴子聊天，不怕说错。','Chat with a monkey. Mistakes are free.', {tab:'use', label:'Practice'}],
  ['j','五分钟，保持连续天数。','Five minutes keeps your streak.', {tab:'today', label:'Today'}],
  ['m','今天的任务宝箱开了吗？','Opened today’s chest yet?', {tab:'today', label:'Today'}],
  ['m','拼音看烦了？右上角“拼”可以关。','Pinyin too much? The 拼 button up top hides it.'],
  ['j','例句太难？按“更简单”换一句。','Example too hard? Tap ◂ Easier for another.'],
  ['m','香蕉在这里！完成练习就有。','Bananas here! Finish a task to earn them.', {tab:'today', label:'Today'}],
  ['j','成语练习：一个成语，胜过十句话。','An idiom beats ten sentences.', {tab:'use', label:'Practice'}],
  ['m','喝口水，伸伸懒腰～','Sip water, stretch a little~'],
  ['j','记得备份进度。在“我”里。','Remember to back up progress, under Me.', {tab:'me', label:'Me'}],
  ['m','错了没关系，猴子也会掉下树。','Wrong is fine. Monkeys fall out of trees too.'],
  ['j','今天的议程：复习，然后新词。','Agenda: review first, then new words.', {tab:'today', label:'Today'}],
  ['m','想听慢一点？点“½”喇叭。','Want it slower? Tap the ½ speaker.'],
  ['j','徽章在“我”里面。解锁几个了？','Badges live under Me. How many unlocked?', {tab:'me', label:'Me'}],
  ['m','点我的脸，我讲我的故事！','Tap my face and I’ll tell my story!']
];
let popLast = -1, popT = 0, popHide = 0, popAct = Date.now();
['pointerdown','keydown','scroll'].forEach(ev => addEventListener(ev, () => { popAct = Date.now(); }, {passive:true, capture:true}));
function popBusy(){
  if (document.hidden || session || S.prof.pop === false || !S.prof.ob) return true;
  if (document.querySelector('#peek, #tut, #pop, .toast')) return true;
  const a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return true;
  if (Date.now() - popAct > 120000) return true;
  return false;
}
function popShow(){
  let i; do { i = Math.floor(Math.random()*POPS.length); } while (i === popLast && POPS.length > 1); popLast = i;
  const [who, zh, en, act] = POPS[i], side = Math.random() < 0.5 ? 'l' : 'r';
  const close = () => { clearTimeout(popHide); const e = $('#pop'); if (e){ e.classList.remove('on'); setTimeout(() => e.remove(), 300); } };
  const el = h('div',{id:'pop', class:'side-'+side},
    mk(who, 58, 'hop', true),
    h('div',{class:'pbub '+(who === 'j' ? 'j' : 'm')}, h('div',{class:'who'}, T[who].name), h('div',{class:'zh'}, zh), h('div',{class:'small mute noann'}, en),
      h('div',{class:'row',style:'margin-top:6px;gap:6px'},
        act ? h('button',{class:'btn soft noann',style:'padding:4px 10px;font-size:13px', onclick:()=>{ close(); go(act.tab); }}, 'Go · ' + act.label) : null,
        h('button',{class:'btn ghost noann',style:'padding:4px 10px;font-size:13px', onclick:close}, 'OK'))));
  document.body.append(el); requestAnimationFrame(() => el.classList.add('on'));
  popHide = setTimeout(close, 15000);
}
function popSchedule(){
  clearTimeout(popT);
  popT = setTimeout(() => { if (popBusy()){ popT = setTimeout(popSchedule, 30000); return; } popShow(); popSchedule(); }, 150000 + Math.random()*150000);
}
function initPop(){ popSchedule(); }

/* ---------- tutorial: the monkeys walk you through ---------- */
const TUT = [
  {who:'m', zh:'欢迎！我是吗喽猴宝。', en:'Welcome! I’m Mongki. Let me show you around. It takes about a minute.', tab:'today'},
  {who:'j', zh:'这是“今天”。每天的复习、任务和宝箱都在这里。', en:'This is Today: your daily reviews, quests and chest.', tab:'today', hl:'nav button[data-tab=today]'},
  {who:'m', zh:'试试点这个词：猴子。', en:'Try tapping a Chinese word anywhere. A small sheet shows pinyin and meaning.', tab:'today'},
  {who:'j', zh:'在小窗里点“打开页面”，就进入单词网络。', en:'In the sheet, press Open page. Every word on that page links onward, so you can keep going.', tab:'lib', hl:'nav button[data-tab=lib]'},
  {who:'m', zh:'“练习”里可以聊天、角色扮演、写作和学成语。', en:'Practice has chat, role-play, writing and idioms. Chat adapts to your level.', tab:'use', hl:'nav button[data-tab=use]'},
  {who:'j', zh:'按右上角的“拼”，可以显示或隐藏拼音。', en:'The 拼 button shows or hides pinyin everywhere.', tab:'use', hl:'#pyt'},
  {who:'m', zh:'“我”里有徽章、难度、备份。', en:'Me has badges, difficulty, pop-ins on/off, and backup & restore.', tab:'me', hl:'nav button[data-tab=me]'},
  {who:'j', zh:'每天五分钟就够了。会议结束。', en:'Five minutes a day is enough. Meeting adjourned. Tap my face or Mongki’s any time for our stories.', tab:'today'}
];
let tutI = 0;
function startTutorial(){ tutI = 0; tutStep(); }
function tutEnd(){ const e = $('#tut'); if (e) e.remove(); document.querySelectorAll('.tut-hl').forEach(x => x.classList.remove('tut-hl')); }
function tutStep(){
  tutEnd(); closePeek(); if (session) return toast('Finish this session first, then ask for the tour.');
  const s = TUT[tutI]; if (!s) return;
  if (tab !== s.tab || sub) go(s.tab);
  if (s.hl){ const t = document.querySelector(s.hl); if (t) t.classList.add('tut-hl'); }
  const last = tutI === TUT.length - 1;
  const el = h('div',{id:'tut'},
    h('div',{class:'tbub '+s.who}, mk(s.who, 56, 'hop', true),
      h('div',{class:'grow'}, h('div',{class:'who'}, T[s.who].name + '  ·  ' + (tutI+1) + '/' + TUT.length), h('div',{class:'zh'}, s.zh), h('div',{class:'small mute noann'}, s.en))),
    h('div',{class:'row',style:'margin-top:8px'},
      h('button',{class:'btn ghost noann', onclick:()=>{ tutEnd(); S.prof.tutDone = 1; touch('prof'); render(); }}, 'Skip tour'), h('span',{class:'grow'}),
      tutI ? h('button',{class:'btn soft noann', onclick:()=>{ tutI--; tutStep(); }}, '← Back') : null,
      h('button',{class:'btn noann', onclick:()=>{ if (last){ tutEnd(); S.prof.tutDone = 1; touch('prof'); toast('Tour done! 🍌'); render(); } else { tutI++; tutStep(); } }}, last ? 'Done' : 'Next →')));
  document.body.append(el);
}
