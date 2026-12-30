# pi-wenyan

English | [简体中文](README.zh-CN.md)

A [pi](https://github.com/earendil-works/pi) extension that makes the model think and write in terse Classical Chinese (文言, wenyan), in Traditional characters.

> [!WARNING]
> **Read this before you install.** The extension applies to every model, and only GLM benefited in my tests.
>
> - **GLM-5.4**: about a quarter fewer output tokens on coding tasks, with all tests still passing.
> - **Small models** such as GLM-5.3 Flash make more mistakes.
> - **Claude** saves nothing, gets slower, and [may refuse to answer](#claude-may-refuse).
> - Other models are untested.
>
> Installing the package means you accept this. There is no per-model switch.

## Install

```bash
pi install npm:pi-wenyan
```

It is active from the next session; there is nothing to configure. To try it for one session with a model of your choice, without installing it:

```bash
pi -e npm:pi-wenyan --model zai/glm-5.4
```

To remove it:

```bash
pi remove npm:pi-wenyan
```

## What it does

- **System prompt**: adds [`wenyan.md`](wenyan.md) as a section of its own, 773 tokens on GLM. It asks for Classical Chinese in thinking, replies, messages between agents, comments, commit messages and documentation. Code, commands, paths, identifiers and search terms stay as they are. Subagents that load extensions get it too.
- **Reminder**: follows each of your messages with one line, “內思以文言，首字書「今」。” (think in Classical Chinese, starting with 今). It is added to the request only and never stored in the session.
- **Summaries**: `/compact`, automatic compaction and `/tree` branch summaries are written in Classical Chinese. If a compaction still fails after your usual pi retries, pi writes its default summary.

It registers no tools or commands.

**Your own rules come first.** The text tells the model to follow your `AGENTS.md` where the two differ, for example on the language of replies. This is not strict: with a rule to reply in Chinese, replies in my tests often came out half classical. Existing repositories keep the language of their comments and commits. The replies assume that you read Classical Chinese: the model is told not to explain them in modern language.

## Results

Small samples: treat differences of a few points as noise. Each run was paired with one without the extension. The brackets are 95% bootstrap intervals.

| Model and tasks | Output tokens | Time | Correct, with / without |
| --- | --- | --- | --- |
| GLM-5.4, 7 small coding tasks, 21 pairs | **76%** [65, 88] | 76% [61, 95] | 18/18, 18/18 |
| GLM-5.4, 30 reasoning problems, no tools | 121% [92, 150] | 107% [85, 127] | 29/30, 28/30 |
| GLM-5.3 Flash, coding, 16 pairs | 77% [60, 101] | 76% [57, 105] | **10/14, 14/14** |

These were measured on pi 1.12.0 with an earlier, 802-token version of the text. The text in 0.1.0 differs in a few words and was checked again on GLM-5.4, without repeating the coding tasks:

- Thinking started in Classical Chinese in 55 of 60 runs with no other packages. With my full setup, nine more packages and their instructions, it did in 101 of 120 runs, and in only 39 of the 56 coding runs among them.
- The same 30 reasoning problems: 28 correct against 24 without the extension, and 93% [63, 158] of the output tokens. GLM-5.4 on its own had scored 28 the day before, so these numbers move from day to day.
- One long session with nine requests, 37 turns and one `/compact`: no turn slipped into English, and the summary kept the pending request. 9 of 11 functional checks passed; the two failures share one cause, new command-line options that only work before the file name, an order the request had not specified.

What to take from this:

- **The saving comes from being terse, not from Classical Chinese.** Terse English saved about as much on the coding tasks (77%).
- **No sign of deeper thinking.** Correctness was level at best.
- **Some sessions still start thinking in English**, and those often stay in English. It happened more often in my full setup.
- **Compaction summaries do not save tokens.** They kept the same facts as pi's own (47/48 against 46/48 questions answered) but took more output to write. The gain is a consistent style.

## Claude may refuse

Some Claude models reject the request as `reasoning_extraction`:

```text
This request was blocked as it seems to violate Anthropic's Terms of Service restrictions on reverse engineering or duplicating model outputs.
```

With earlier versions of the text, Opus 5.5 refused all 5 runs and Sonnet 5.6 refused 8 of 30. Opus 5.6 and Haiku 5.5 refused none of 30, but used 12–14% more output tokens and 21–25% more time. This version has not been tested on Claude.

If it happens, do not retry. Remove the extension, or turn it off in `pi config`, and start a new session.

## Using it with other extensions

- When several extensions provide a compaction summary, pi runs all of them and keeps the last one. If you use another compaction extension, you pay for both summaries.
- An extension that replaces the whole system prompt also drops the section added here.

## License

[MIT](LICENSE)
