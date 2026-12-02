# Working on the app

The app is one page, `index.html`, **built from the files in `src/`**. Edit `src/`, never `index.html`.

```
python build.py          # rebuild index.html from src/
pip install pytest playwright && playwright install chromium
pytest                   # run the regression tests (about 1 minute)
```

Rules that keep changes from breaking things:
1. **Change `src/`, run `python build.py`, run `pytest`, then commit.** CI re-checks all three.
2. **Fix a bug = add a test first.** Every test in `tests/` is a bug that actually happened.
3. **Never save the learner's profile before cloud progress has loaded** (`pulled` in `src/2-core.js`).
4. **Quests must be achievable.** Anything with a target must be capped by what exists.
5. **No personal data in the repo.** A test scans for names, emails, paths and session links.
6. Make changes on a branch and open a pull request; merge only when CI is green.
