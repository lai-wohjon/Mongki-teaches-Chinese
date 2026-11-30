# Mongki Teaches Chinese 华语

## ▶ [**Try it live**](https://claude.ai/artifact/BYpaYpA5wC2LxsWjSAJCoC)

Open the link and start learning. On a phone, use your browser menu → "Add to Home screen" for an app icon. Prefer an offline copy? See the [`try-it`](try-it) folder.

A single-file, offline-first Mandarin learning web app taught by two plush monkeys, Mongki (猴宝) and Jumbongki (老猴总). Spaced repetition flashcards, word network pages, graded example sentences, pinyin everywhere, a guided tour, and a bit of monkey chatter.

## For developers: run from source

You don't need this to use the app. It's only for running the source files locally. The app loads `deck.json` and `dict.json` with `fetch`, so it needs a web server (opening `index.html` directly from disk won't load the word list). From this folder:

    python3 -m http.server 8000

then open http://localhost:8000.

## Notes

- **AI features:** detailed word explanations, conversation practice and similar features need Claude's artifact runtime (`window.claude`). Outside Claude the app shows a friendly message for those buttons, and cards, dictionary, tones, quizzes and the word network still work offline. To enable the AI parts elsewhere, provide your own implementation of the `sample` capability (see `ask()` in `index.html`) backed by an LLM API.
- **Audio:** `audio/` holds pre-generated pronunciation clips made with Microsoft's neural text-to-speech voices (for example `zh-CN-XiaoxiaoNeural`). If a clip is missing, the app falls back to the browser's built-in speech synthesis. If you redistribute or reuse the clips, check Microsoft's current terms for those voices.
- Learner progress is stored in the browser only.

## Data credits

- Dictionary: CC-CEDICT, licensed CC BY-SA 4.0 (https://cc-cedict.org).
- Word frequency and segmentation data: jieba dictionary (MIT).
- HSK word lists and idiom data: open community datasets.

`deck.json` and `dict.json` are derived from the sources above and are shared under CC BY-SA 4.0 accordingly.

## License

Code: MIT. Characters and artwork (`art/`): all rights reserved.
