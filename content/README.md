# How the content is written

There is a folder for each language, `en` and `es`, with the same files. Inside, each module is a numbered folder with three files: `module.yml`, `basic.md` and `advanced.md`.

**The two languages have to match.** Each question must have the same number, type and order of options in both, because people can change the language halfway through an exam. After changing something, run `npm run content`: it checks everything, compares the languages and says what to fix.

## Lesson

```
---
title: Title of the lesson
summary: One sentence that says what you learn
sources: [scrum, swebok]
---
Text in Markdown. Headings start at ##.

::: case Name of the real case, year
What happened and what it teaches.
:::

::: diagram name-of-the-file
Description that is read under the drawing.
:::

=== practice ===
?1 choice: Question
- Wrong
* Right
- Wrong
! Explanation shown after answering
```

The number of the question (`?1`) identifies each person’s progress: **don’t change it or use it again**.
To remove a question, delete it and leave the gap.

## Types of question

| Type | How to write it |
|---|---|
| `choice` | `- wrong` and a single `* right` (3 or 4 in total) |
| `order` | `1. first`, `2. second`, in the right order |
| `match` | `- left => right` (3 to 5 pairs) |
| `fill` | `___` in the question, `= answer \| another valid one` and `~ hint` |
| `classify` | `# Group: item \| item` (2 to 4 groups) |
| `number` | `= 6.5 days` and `~ hint` |

The options are shuffled by themselves. Every question has a `! explanation` line. The answers of a `fill` question are valid in both languages, so there is no need to repeat the Spanish ones in English.

## Sources, glossary and diagrams

- `sources.yml`: every fact that isn’t common knowledge must have its source.
- `glossary.md`: one line per term, `- **Term** [lesson]: definition`.
- `diagrams/` has the drawings, without words: where one goes, it says `{name}`. The words are in the `diagrams.yml` file of each language.
