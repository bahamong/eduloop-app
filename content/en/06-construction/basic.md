---
title: Code that people understand
summary: Names, small functions and version control with Git.
sources: [swebok, fowler, progit]
---
Code is written once and read many times. It is read by whoever reviews it, by whoever fixes a bug six months later and, almost always, by the person who wrote it and no longer remembers.

## Names that explain

Compare these two lines. They do the same thing:

```
if (d > 30 && !p) s(u)
if (daysOverdue > 30 && !hasPaymentPlan) suspendAccount(user)
```

The second one needs no comment. A good name says **what something is for**, not what type it is.

## Small functions

A function does **one thing**. If you describe it by saying “it validates **and** saves **and** notifies”, it is probably three functions.

Three short rules that help:

- **DRY** (*don’t repeat yourself*): each business rule lives in a single place.
- **KISS** (*keep it simple*): between two solutions that work, the simpler one.
- **YAGNI** (*you aren’t gonna need it*): don’t build today what might be needed tomorrow.

## Comments

The code already says **what** it does. A comment is worth it when it explains **why**: “the bank rejects amounts with more than two decimals”.

## Git: the memory of the project

Git keeps the history of the changes. The basics:

- **Commit:** a snapshot of the project with a message that explains the change.
- **Branch:** a separate line of work, so as not to get in anyone’s way.
- **Merge:** joining one branch with another.
- **Pull request:** asking someone to review your branch before merging it.

::: diagram branches
The branch leaves main, receives its commits, goes through a review and comes back.
:::

A good commit is small and has a useful message. “Fix the total when there is a discount” helps; “various changes” doesn’t.

=== practice ===
?1 choice: Which name best explains what the variable is for?
- `number2`
- `integerData`
* `remainingAttempts`
- `temporaryVariable`
! It says what it stands for. The others talk about the type or the order, which don’t help you understand.

?2 order: Put the usual journey of a change with Git in order.
1. Create a branch
2. Make small commits
3. Open a pull request
4. Get the review and adjust
5. Merge the branch into main
! The review comes before merging, when corrections don’t affect anyone else yet.

?3 match: Match each acronym with its advice.
- DRY => Each rule in a single place
- KISS => The simplest solution that works
- YAGNI => Don’t build what might be needed some day
! All three point to the same thing: less code to read, test and maintain.

?4 fill: A snapshot of the project saved in Git, with a message, is called a ___.
= Commit
~ You create it with `git ___ -m "message"`.
! Each commit should have a single purpose: that makes it easy to review or undo.

?5 choice: Which comment adds something?
- `// adds one to the counter`
- `// this function receives a user and then saves it in the database`
* `// the bank rejects amounts with more than two decimals`
- `// the loop starts here`
! It explains the why, which can’t be seen in the code. The others repeat what can already be read.

?6 classify: Good commit message, or one that doesn’t help?
# It helps: Fix the total when there is a discount | Allow canceling an appointment from the phone
# It doesn’t help: various changes | final fixes 2 | asdf
! A year from now, the message will be the only clue as to why that line changed.

?7 choice: The VAT calculation is copied in four files and the rate changes. Which principle was broken?
* DRY
- YAGNI
- KISS
- Encapsulation
! With the rule in a single place, the change would be one line. When it is copied, forgetting one is enough to have a bug.

?8 fill: You ask someone to review your branch before merging it with a ___ request.
= Pull | merge
~ On GitHub it is shortened to PR.
! On GitLab, the same step is called a *merge request*.
