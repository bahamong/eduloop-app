---
title: Legacy code and dependencies
summary: Changing what nobody dares to touch, and looking after what others wrote.
sources: [lehman, feathers, log4j]
---
## Lehman’s laws

Meir Lehman spent years studying how large programs evolve. Two of his laws explain a lot:

- **Continuing change:** a system that is used must adapt, or it will become less and less useful.
- **Increasing complexity:** as it changes it becomes more complex, unless work is done to avoid it.

Adding isn’t enough: you have to spend time tidying up.

## Legacy code

Michael Feathers defines it in a practical way: it is **code without tests**. It doesn’t matter whether it is twenty years old or two weeks old. Changing it is scary because nobody knows what might break.

To touch it safely:

1. Find the point that has to change.
2. Write **characterization tests**: they note down what the code does **today**, right or wrong.
3. Make the change in small steps.
4. Leave that part a little better than it was.

## Replacing in parts

Rewriting everything from scratch is tempting and risky: for months there are two systems and no visible improvement. The **strangler fig** pattern proposes the opposite: put the new around the old, move one function at a time, and switch off the old system when it is empty.

## Dependencies are yours too

A small project can bring in hundreds of packages from other people. Their flaws become your flaws.

- Pin the versions and keep the file that records them (*lockfile*).
- Get security alerts and update often, a little at a time.
- Keep a list of what you use: an **SBOM**, or software bill of materials.

::: case Log4Shell, 2021
In December 2021, a critical flaw was published in Log4j, a Java library for writing logs. A specially prepared text could make the server **run someone else’s code**. It was inside an enormous number of programs, often as a dependency of another dependency.

Many teams took a long time to answer a basic question: **“do we use it?”**. On top of that, the first fix, version 2.15.0, turned out to be incomplete in some configurations, and it was necessary to update again.
:::

=== practice ===
?1 choice: How does Michael Feathers define legacy code?
- Code that is more than ten years old
- Code written in an old language
* Code without tests
- Code by someone who no longer works there
! By that definition, code written yesterday can already be legacy. It also tells you the way out: adding tests.

?2 order: Put the steps for changing legacy code in order.
1. Find the point that has to change
2. Write tests of what it does today
3. Make the change in small steps
4. Leave that part a little better
! The tests come before the change. Afterwards you would no longer know whether it behaved like that from the start.

?3 match: Match each idea with its author or its origin.
- Laws of software evolution => Meir Lehman
- Code without tests => Michael Feathers
- MAJOR.MINOR.PATCH => Semantic versioning
! All three help you talk about maintenance with precision, and not just with complaints.

?4 fill: According to Lehman, when a program changes, its ___ grows if nobody works to avoid it.
= Complexity
~ It is the opposite of simplicity.
! That is why tidying up the code is part of the job and not a luxury.

?5 choice: What made it so hard to respond to Log4Shell?
- That the library had to be paid for
- That nobody published a fix for several months
* That many teams didn’t know whether they used it
- That it only affected phones
! The library came hidden inside other dependencies. An up-to-date list of components turns days of searching into a lookup that takes minutes.

?6 classify: Replacing in parts or rewriting everything?
# In parts: Moving one function at a time | The old system keeps serving in the meantime
# Rewriting everything: Months without visible improvements | Everything changes on the same day
! Replacing in parts lets you stop at any time and keep what you have gained.

?7 fill: The tests that note down what the code does today, right or wrong, are called ___ tests.
= Characterization | characterisation
~ They describe the current *character* of the code.
! They don’t say whether the behavior is right. They warn you if it changed by accident.

?8 choice: A project has gone three years without updating its dependencies. Which strategy is safer?
- Update everything on the same day and publish
- Leave them alone, because they work today
* Update a few at a time, running the tests each time
- Copy the code of the dependencies into the project
! If something fails, you will know which package it was. After that, do it every month so that it doesn’t pile up again.
