---
title: Software is still alive
summary: Types of maintenance, how to deal with a bug and how to number versions.
sources: [iso14764, semver, swebok]
---
A program doesn’t wear out like a shoe, but the world around it changes: new laws come out, along with new phones and new ways of using it. Maintaining is keeping it useful.

## Four types of maintenance

| Type | Why it is done | Example |
|---|---|---|
| Corrective | Something fails | The total doesn’t add the shipping |
| Preventive | It could fail later on | Fixing a defect that nobody has run into yet |
| Adaptive | The environment changed | A new version of Android |
| Perfective | It can be improved | A faster search |

Only the first one is “fixing what broke”. A good part of maintenance is **adapting and improving**.

## Dealing with a bug

1. **Reproduce it.** If you can’t make it happen, you won’t know whether you fixed it.
2. **Understand the cause,** not just the symptom.
3. **Write a test** that fails because of that bug.
4. **Fix it** and see the test pass.
5. **Publish** and tell whoever reported it.

Step 3 keeps the same bug from coming back in a few months.

## What a version number says

**Semantic versioning** uses three numbers: `MAJOR.MINOR.PATCH`. For example, 2.4.1.

::: diagram version
Each number answers a different question about what changed.
:::

- **PATCH:** something was fixed and everything else stays the same.
- **MINOR:** there are new features and everything from before still works.
- **MAJOR:** something changed in an incompatible way; check before updating.

When a number goes up, the ones to its right go back to zero: after 2.4.1, a new feature gives 2.5.0.

=== practice ===
?1 classify: What type of maintenance is it?
# Corrective: The receipt comes out without a date | The application closes when you pay
# Adaptive: The invoicing law changed | A new version of iOS came out
# Perfective: Making the search faster | Simplifying the sign-up form
! The key question is the reason: something fails, something changed outside, or something can be better.

?2 order: Put the steps for dealing with a bug in order.
1. Reproduce it
2. Find the cause
3. Write a test that fails because of that bug
4. Fix it
5. Publish and tell people
! Writing the test before fixing proves that it catches the bug, and it stays there to make sure that it doesn’t come back.

?3 choice: Your library is at 2.4.1 and you add a feature without breaking anything. Which version comes next?
- 2.4.2
* 2.5.0
- 3.0.0
- 2.5.1
! A new, compatible feature: the middle number goes up and the one on the right goes back to zero.

?4 fill: Fixing a defect before it causes a failure is ___ maintenance.
= Preventive | preventative
~ As doctors say, it is better than cure.
! It is hard to defend because its result can’t be seen: it is the failure that never happened.

?5 choice: You update a library from 4.9.3 to 5.0.0. What do you expect, according to semantic versioning?
- Only fixes
- New features and nothing else
* Incompatible changes: read the notes first
- That the library is no longer maintained and has to be replaced
! The first number warns you that something you use may have changed or disappeared.

?6 match: Match each change with the number that goes up.
- Removing a function that others use => MAJOR
- Adding a new option => MINOR
- Fixing a wrong calculation => PATCH
! The number is a promise to whoever uses your code. Breaking it costs other people time.

?7 fill: The first thing to do with a bug is to ___ the failure: get it to happen again.
= Reproduce | replicate | repeat | recreate
~ It starts with *re-*, and it is also what a photocopier does with a page.
! Ask for specifics: what the person did, on which device, and what they expected to see.

?8 choice: A bug was fixed in March and came back in June. What was most likely missing?
- A faster programmer
- Raising the major number of the version when the fix was published
* A test that stayed there to watch over that case
- Hiding the error message
! Without that test, any later change can bring the bug back without anyone noticing.
