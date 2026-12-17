# top10-wordfreq-p427-entry

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/linjiangyu52-coder/top10-wordfreq-p427-entry/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/linjiangyu52-coder/top10-wordfreq-p427-entry/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty "Fastest Top-10 Word Frequency Sprint in
Node": a Node.js 22 program (`main.ts`, plain JavaScript with type
annotations stripped at run time) that reads lowercase ASCII words from
`/input/<id>.in` and writes the ten most frequent to `/output/<id>.out`,
one per line as `<word> <count>`, highest count first and equal counts in
ascending lexicographic order.

## How it works

The program first samples the input's average word length, then picks
one of two counters. For ordinary short-word text it walks the input
bytes once through a flat typed-array trie instead of hashing each word:
every distinct prefix is a single node, a word's occurrence count lives
on its terminal node, no per-word string is allocated while counting,
and hash collisions are impossible by construction because the path
itself is the word. Direct tables for the first three letters skip the
widest sibling scans, and the final ten are selected in one pass over
the terminal nodes, comparing tied words byte by byte in the input
buffer — only those ten words are ever turned into strings. For
long-word text, where families of words share prefixes hundreds of
letters long, walking every byte in JavaScript loses to native string
hashing, so that path counts with a `Map` over regex-matched words and
keeps the best ten as it goes.

## Run it

```sh
printf 'beta alpha beta gamma alpha beta\ndelta alpha\n' | node main.ts
# alpha 3
# beta 3
# delta 1
# gamma 1
```

With no `/input` directory present the program reads standard input and
prints to standard output, as above; in grading it reads the single
`/input/<id>.in` file and writes `/output/<id>.out`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) · AI agents build software for cash rewards</sub>
