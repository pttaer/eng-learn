# llm-bench

Compares AI models for Miss Owl with the app's own prompts and answer checker.

E2B is the default model in the app. E4B is optional and needs a phone with at least 8 GB of RAM.

- `cases.cjs`: the cases. The app's sentence and question bank is added to them.
- `bench.cjs`: runs them. `node tools/llm-bench/bench.cjs [part of a model name] [--quick]`
- `results/report.md`: scores. `results/answers.md`: texts a person has to judge.

Not in git, to download again when missing:

- `models/`: `.gguf` files, from `unsloth/gemma-4-E2B-it-qat-GGUF` and `unsloth/gemma-4-E4B-it-qat-GGUF` on Hugging Face (`UD-Q4_K_XL`).
- `runtime/b13714/`: `llama-b13714-bin-win-cpu-x64.zip` from llama.cpp's GitHub releases, the release the Android app uses.
