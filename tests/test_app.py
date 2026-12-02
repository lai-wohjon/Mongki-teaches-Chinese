"""Regression tests: one per bug we have actually hit. Run with `pytest`.

They load index.html in a real browser with a fake `window.claude` (the cloud
storage Claude provides), so they cover the cloud-loading race too.
"""
import hashlib, http.server, json, os, pathlib, re, threading
import pytest
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent


# ---------- fixtures ----------
@pytest.fixture(scope="session")
def server():
    class Q(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k): super().__init__(*a, directory=str(ROOT), **k)
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Q)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{s.server_address[1]}/index.html?test"
    s.shutdown()


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        exe = os.environ.get("CHROME")
        b = p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else p.chromium.launch(args=["--no-sandbox"])
        yield b
        b.close()


FAKE_CLOUD = """
window.__writes = [];
const DOCS = %s, DELAY = %d;
window.claude = { use: async n => {
  if (n === 'user') return { id: async () => 'u1' };
  if (n === 'db') return { collection: () => ({ doc: name => ({
    get: async () => { await new Promise(r => setTimeout(r, DELAY)); const d = DOCS[name]; return d ? { exists: true, data: () => d } : { exists: false }; },
    set: async v => { window.__writes.push([name, v]); } }) }) };
  return null; } };
"""

PROFILE = {"ob": True, "name": "Test Learner", "goals": ["daily"], "bg": "none", "role": "", "canto": False, "dl": 3, "lo": 3, "hi": 3,
           "placed": 3, "newPerDay": 10, "maxRev": 150, "colour": True, "bananas": 11, "fed": 3, "cards": {}, "acc": [], "lastNew": [],
           "lastSug": 0, "days": {}, "ts": 5, "tutDone": 1}


@pytest.fixture
def open_app(browser, server):
    """open_app(cloud=None, delay=0) -> page. cloud=None means no Claude at all (plain browser)."""
    pages = []
    def _open(cloud=None, delay=0, sample=None):
        page = browser.new_page(viewport={"width": 400, "height": 900})
        page.errors = []
        page.on("pageerror", lambda e: page.errors.append(str(e)))
        if cloud is not None:
            page.add_init_script(FAKE_CLOUD % (json.dumps(cloud), delay))
        if sample is not None:   # fake Claude replies: JS function body taking `input`, returning an object
            page.add_init_script("window.claude = { use: async n => n === 'sample' ? async input => ({ text: JSON.stringify((input => { %s })(String(input))) }) : null };" % sample)
        page.goto(server)
        pages.append(page)
        return page
    yield _open
    for p in pages:
        assert not p.errors, p.errors
        p.close()


def hanzi(locator):
    """The visible text of an element without the pinyin the annotator inserts above it."""
    return locator.evaluate("e => { const c = e.cloneNode(true); c.querySelectorAll('rt, rp, .py').forEach(n => n.remove()); return c.textContent; }")


def t(page, expr):  # evaluate against the test hook
    return page.evaluate(f"(() => {{ const T = window.__t(); return ({expr}); }})()")


def ready(page, **prof):
    """Skip onboarding with a ready-made profile (plain browser, no cloud)."""
    page.wait_for_function("window.__t && window.__t().pulled")
    page.evaluate("p => { const T = window.__t(); Object.assign(T.S.prof, p); T.touch('prof'); T.render(); }", {**PROFILE, **prof})
    page.wait_for_timeout(200)


# ---------- 1. cloud-loading race (the 'it asked for my name again' bug) ----------
def test_existing_user_sees_loading_then_own_profile_never_onboarding(open_app):
    page = open_app(cloud={"prof": PROFILE}, delay=1500)
    page.wait_for_timeout(500)
    assert "Loading your progress" in page.inner_text("#view")
    assert "Welcome" not in page.inner_text("#view")
    page.wait_for_function("document.querySelector('#view').innerText.includes('Test Learner')", timeout=8000)
    assert not [w for w in page.evaluate("window.__writes") if w[0] == "prof" and not w[1].get("ob")]


def test_an_early_save_cannot_overwrite_cloud_progress(open_app):
    # Reproduces the original bug: something saves the (still blank) profile while the cloud is loading.
    page = open_app(cloud={"prof": PROFILE}, delay=1500)
    page.evaluate("() => window.__t().touch('prof')")
    page.wait_for_function("document.querySelector('#view').innerText.includes('Test Learner')", timeout=8000)
    page.wait_for_timeout(1500)
    assert not [w for w in page.evaluate("window.__writes") if w[0] == "prof" and not w[1].get("ob")]


def test_blank_profile_is_never_uploaded(open_app):
    page = open_app(cloud={}, delay=300)           # new user: cloud is empty
    page.wait_for_timeout(2500)
    assert [w for w in page.evaluate("window.__writes") if w[0] == "prof"] == []


def test_set_up_cloud_profile_beats_blank_local_one(open_app):
    page = open_app(cloud={"prof": {**PROFILE, "ts": 1}}, delay=100)   # old timestamp on purpose
    page.wait_for_function("document.querySelector('#view').innerText.includes('Test Learner')", timeout=8000)


def test_no_cloud_still_offers_backup_restore(open_app):
    page = open_app()                                # plain browser, nothing saved
    page.wait_for_function("document.querySelector('#view').innerText.includes('Welcome')", timeout=8000)
    assert "Load a backup" in page.inner_text("#view")


# ---------- 2. daily quest must always be achievable ----------
def test_quest_never_asks_for_more_cards_than_exist(open_app):
    page = open_app()
    ready(page, newPerDay=0, days={})                # nothing new allowed, nothing due
    page.evaluate("() => { const T = window.__t(); T.S.prof.days[T.dayKey()] = {r: 11, n: 0, u: 0, p: 0, qc: 1}; }")
    assert t(page, "T.cardsLeft()") == 0
    goal = t(page, "T.qGoal(T.QUESTS.find(q => q.id === 'r'))")
    assert goal <= 11, "quest asks for more cards than the learner can possibly answer"


def test_quest_is_capped_at_fifteen(open_app):
    page = open_app()
    ready(page)
    assert t(page, "T.qGoal(T.QUESTS.find(q => q.id === 'r'))") <= 15


# ---------- 3. difficulty range ----------
@pytest.mark.parametrize("lo,hi", [(1, 2), (3, 3), (4, 5)])
def test_new_cards_stay_inside_the_difficulty_range(open_app, lo, hi):
    page = open_app()
    ready(page, newPerDay=15, lo=lo, hi=hi)
    levels = t(page, "T.planToday().fresh.filter(c => !c.src).map(c => T.lvOf(c))")
    assert levels and all(lo <= l <= hi for l in levels), levels


def test_reviews_below_range_are_paused_unless_opted_in(open_app):
    page = open_app()
    ready(page, lo=4, hi=5, revEasy=False)
    easy = t(page, "T.DECK.find(c => c.t === 'w' && T.lvOf(c) === 1)")
    page.evaluate("k => { const T = window.__t(); const n = Date.now() - 1000; T.putSt(k + 'r', [3, 5, n, 3, 0, n]); }", easy["k"])
    assert easy["k"] not in t(page, "T.planToday().revs.map(r => r.k)")
    page.evaluate("() => { const T = window.__t(); T.S.prof.revEasy = true; }")
    assert easy["k"] in t(page, "T.planToday().revs.map(r => r.k)")


# ---------- 4. streak freezes ----------
def test_one_missed_day_spends_one_freeze(open_app):
    page = open_app()
    ready(page, frz=2, frzUsed={}, frzStart="2000-01-01")
    page.evaluate("""() => { const T = window.__t(), K = i => T.dayKey(Date.now() - i * T.DAY);
        T.S.prof.days = {}; for (const i of [0, 2, 3]) T.S.prof.days[K(i)] = {r: 5, n: 0, u: 0, p: 0}; }""")
    info = t(page, "T.streakInfo()")
    assert info["s"] == 3 and info["left"] == 1


def test_gap_bigger_than_freezes_breaks_streak_and_spends_nothing(open_app):
    page = open_app()
    ready(page, frz=1, frzUsed={}, frzStart="2000-01-01")
    page.evaluate("""() => { const T = window.__t(), K = i => T.dayKey(Date.now() - i * T.DAY);
        T.S.prof.days = {}; for (const i of [0, 3, 4]) T.S.prof.days[K(i)] = {r: 5, n: 0, u: 0, p: 0}; }""")
    info = t(page, "T.streakInfo()")
    assert info["s"] == 1 and info["left"] == 1


# ---------- 5. bananas ----------
def test_feeding_spends_a_banana_and_raises_the_bond(open_app):
    page = open_app()
    ready(page, bananas=5, fed=0)
    page.get_by_role("button", name="Feed Mongki").click()
    assert t(page, "[T.S.prof.bananas, T.S.prof.fed]") == [4, 1]


def test_monkey_break_is_optional_and_cancel_pays_nothing(open_app):
    page = open_app()
    ready(page, bananas=5)
    assert t(page, "T.S.prof.bananas") == 5          # nothing opens by itself
    page.locator(".linkbtn").click()
    page.locator(".adov .btn.soft").click()          # cancel
    assert t(page, "T.S.prof.bananas") == 5 and page.locator(".adov").count() == 0


# ---------- 6. flashcards ----------
def test_flashcard_headword_opens_the_breakdown_sheet(open_app):
    page = open_app()
    ready(page, newPerDay=5, lo=1, hi=5)
    page.locator(".hero .btn.big").click()
    page.locator(".hzlink").first.click()
    page.wait_for_selector("#peek")


# ---------- 6b. idiom practice: the learner's own sentence stays visible, with an example ----------
IDIOM_REPLIES = r"""
  const w = (input.match(/「(.+?)」/) || [])[1] || '';
  if (input.includes('tried to use')) return {ok: false, comment: 'Too grand for a wedding.', better: '我和女朋友结了婚。', example: {zh: '两种文化在这座城市' + w + '。', py: 'py', en: 'Two cultures become one here.'}};
  return {zh: '简单介绍。', origin: 'o', story: '', meaning: 'm', use: 'u', avoid: '', work: '两家公司' + w + '。', work_py: 'p', work_en: 'e', register: 'neutral', j: 'j', m: 'm'};
"""


def test_idiom_feedback_shows_my_sentence_first_then_an_example(open_app):
    page = open_app(sample=IDIOM_REPLIES)
    ready(page)
    page.evaluate("() => window.__t().go('use', 'idiom')")
    page.wait_for_selector("textarea")
    idiom = page.evaluate("() => window.__t().S && document.querySelector('.idhz').dataset.w")
    mine = "我和女朋友结了婚，生了一个可爱的孩子。"
    page.fill("textarea", mine)
    page.get_by_role("button", name="Check").click()
    page.wait_for_selector(".card.mine")
    page.wait_for_function("document.querySelectorAll('#view .card').length > 0 && document.body.innerText.includes('Example')")
    assert mine in hanzi(page.locator(".card.mine p.zh")), "learner's own sentence must be shown"
    assert page.input_value("textarea") == mine, "text box must keep what the learner typed"
    feedback = page.locator("#view .say", has_text="Too grand")
    assert feedback.count() == 1
    assert page.evaluate("() => { const m = document.querySelector('.card.mine'), f = [...document.querySelectorAll('#view .say')].find(e => e.innerText.includes('Too grand')),"
                         " x = [...document.querySelectorAll('#view .card')].find(e => e.innerText.includes('Example'));"
                         " const after = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING); return after(m, f) && after(f, x); }"), \
        "order must be: my sentence, then Jumbongki's feedback, then the example"
    example = page.locator("#view .card", has_text="Example").last
    assert idiom in hanzi(example.locator("p.zh")), "the example must use the target idiom"
    assert example.locator("mark.hl").count() == 1


# ---------- 7. privacy: nothing personal may ever be committed ----------
# Tokens are stored as hashes so this file doesn't itself contain what it forbids.
BLOCKED = {"699bf96a8d3413b06aedf016ccfeb739f475de8364efe21f08c8746097f36f3b",
           "0245c411c1136a9a478522f008b03bd3dbd0499e69856f6793586e356e8d47e1"}
PATTERNS = [r"claude\.ai/code", r"session_[0-9A-Za-z]{10,}", r"/home/claude", r"[A-Z]:\\[A-Za-z ]+\\",
            r"[\w.+-]+@(?!users\.noreply\.github\.com)[\w-]+\.[a-z]{2,}"]


def _text_files():
    skip = {"tests", "audio", "art", ".git"}
    for p in ROOT.rglob("*"):
        if p.is_file() and p.stat().st_size < 5_000_000 and not (set(p.relative_to(ROOT).parts) & skip) and p.suffix in {".html", ".js", ".json", ".md", ".yml", ".py", ".txt"}:
            yield p


def test_no_personal_identifiers_in_repo():
    for p in _text_files():
        s = p.read_text(encoding="utf-8", errors="ignore")
        for tok in set(re.findall(r"[A-Za-z0-9]+", s.lower())):
            assert hashlib.sha256(tok.encode()).hexdigest() not in BLOCKED, f"blocked token in {p.relative_to(ROOT)}"
        for pat in PATTERNS:
            assert not re.search(pat, s), f"{pat!r} found in {p.relative_to(ROOT)}"


def test_index_html_is_built_from_src():
    built = "".join(p.read_text(encoding="utf-8") for p in sorted((ROOT / "src").glob("[0-9]-*")))
    assert (ROOT / "index.html").read_text(encoding="utf-8") == built, "run `python build.py`"
