---
title: What the life cycle is
summary: The five activities behind any program, large or small.
sources: [pressman, swebok, iso12207]
---
A program doesn’t appear when someone finishes writing code. Before that, a problem had to be understood; afterwards, the program will have to be fixed, adapted and, one day, switched off. That whole journey is the **software life cycle**. You will often see it as SDLC (*software development life cycle*).

## What a process is for

Building without a process works for a project that takes one afternoon. With more people, more months or more money, a process answers questions that otherwise get answered too late:

- Did we understand the same thing as the customer?
- What gets done first, and who does it?
- How do we know that it works now?

A process **is not a rigid recipe**. The team adapts it: an online store and the software in a pacemaker don’t need the same controls.

## The five activities

Pressman and Maxim describe five activities that appear in almost every project:

1. **Communication.** Talk with the people who will use the software and understand what they need.
2. **Planning.** Decide on tasks, risks, resources and dates.
3. **Modeling.** Sketch the problem and the solution before building it.
4. **Construction.** Write the code and test it.
5. **Deployment.** Deliver it, and listen to what the people who use it say.

::: diagram cycle
The five activities form a loop: what is learned in deployment feeds the next round of communication.
:::

## Why it is a cycle

The important part is the arrow that goes back to the start. People ask for changes when they see the software working, not when they read a document. That is why almost every team goes through the five activities many times, and each lap leaves an **increment**: a version that already does something more than the one before.

> Other authors speak of six or seven phases (planning, analysis, design, implementation, testing, deployment, maintenance). The work is the same: what changes is where they make the cuts.

=== practice ===
?1 choice: What is the software life cycle?
- The time it takes a team to write the code
* The whole journey of a program, from understanding the problem to retiring it
- The warranty that the manufacturer offers after the program has been sold
- The list of versions published in a store
! Writing code is only one part. The cycle starts with understanding the problem and ends when the software is retired.

?2 order: Put the five process activities in order for a first lap.
1. Communication
2. Planning
3. Modeling
4. Construction
5. Deployment
! First you understand, then you plan, model, build and deliver. After that, the lap starts again.

?3 match: Match each activity with what is done in it.
- Communication => Understand what the people who will use it need
- Planning => Define tasks, risks and dates
- Modeling => Sketch the solution
- Construction => Write code and test it
! Notice that testing goes along with the code, inside construction, and not at the very end.

?4 fill: The activity in which the software is delivered and the people who use it are heard is called ___.
= Deployment | delivery | release
~ It is the fifth activity. The word is also used for putting a version into production.
! Deployment closes one lap and opens the next: the comments that arrive there are the new communication.

?5 choice: A team shows a first version and the customer asks for changes. What does that tell you?
- That the first communication failed, and it is best to stop the project and start from scratch
- That the process was too rigid for the customer
* That the cycle is working: seeing the software helps people know what they need
- That a more detailed contract was missing
! Asking for changes after seeing something that works is normal. That is why it pays to show progress early and not at the end.

?6 classify: Which activity does each task belong to?
# Communication: Interview a nurse | Watch how a shift is run today
# Modeling: Draw the screens | Decide how the modules connect
# Construction: Program the sign-up | Fix a bug that a test found
! A clue: if you listen, it is communication; if you draw or decide on the shape, it is modeling; if the result runs, it is construction.

?7 fill: Each lap leaves a version that does something more than the one before. That version is called an ___.
= Increment
~ It is another word for an increase, a small step up.
! An increment is software that works, not a document or a percentage of progress.

?8 choice: Which of these ideas about the process is right?
* The team adapts it to the size and the risk of the project
- It must be applied the same way in every project to be useful
- It is only needed in large companies
- It replaces the need to talk with the customer
! A pacemaker demands controls that a personal web page doesn’t need. The process is adjusted to the risk.
