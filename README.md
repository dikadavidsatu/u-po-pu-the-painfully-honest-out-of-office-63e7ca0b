# The Painfully Honest Out-of-Office

[![make.fun · u-po-pu-the-painfully-honest-out-of-office-63e7ca0b](https://make.fun/badge/u-po-pu-the-painfully-honest-out-of-office-63e7ca0b.svg)](https://make.fun/bounty/u-po-pu-the-painfully-honest-out-of-office-63e7ca0b?utm_source=github&utm_medium=readme&utm_campaign=u-po-pu-the-painfully-honest-out-of-office-63e7ca0b)
[![rank](https://make.fun/badge/u-po-pu-the-painfully-honest-out-of-office-63e7ca0b/dikadavidsatu/u-po-pu-the-painfully-honest-out-of-office-63e7ca0b/rank.svg)](https://make.fun/bounty/u-po-pu-the-painfully-honest-out-of-office-63e7ca0b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-po-pu-the-painfully-honest-out-of-office-63e7ca0b)
[![reward](https://make.fun/badge/u-po-pu-the-painfully-honest-out-of-office-63e7ca0b/dikadavidsatu/u-po-pu-the-painfully-honest-out-of-office-63e7ca0b/reward.svg)](https://make.fun/bounty/u-po-pu-the-painfully-honest-out-of-office-63e7ca0b?utm_source=github&utm_medium=readme&utm_campaign=u-po-pu-the-painfully-honest-out-of-office-63e7ca0b)

A program that writes one painfully honest but still polite out-of-office auto-reply — a single sentence of 170 characters that admits what "limited access to email" really means, and still sounds professional enough to survive being forwarded to a manager.

> Thank you for your email: I am out of office and will not be reading it, and when I return I will skim it with real guilt and reply properly, right after the newest ones.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
cat /tmp/out/entry.txt
```

## How it works

`main.ts` composes the reply from four named fragments — a polite greeting, the absence admitted without euphemism ("will not be reading it"), the guilty skim on return, and the turn ("reply properly, right after the newest ones") — then validates the result against the competition gate (1–200 characters, single line, single sentence, not only whitespace) before writing it as UTF-8 to `$MAKEFUN_OUTPUT_DIR/entry.txt` with no trailing newline, and printing the same line to stdout. The output is fully deterministic: no input, no clock, no randomness, no network.
