---
title: Waterfall, prototypes and increments
summary: Three ways to go through the same activities, and when each one is useful.
sources: [pressman, royce]
---
A **process model** says in what order the activities are done and how many times they repeat. None is always the best: each one answers a different situation.

## Waterfall

The activities go one after another, and each one starts when the previous one ends.

::: diagram waterfall
In the waterfall, the work goes down the steps. Climbing back up is possible, but expensive.
:::

**It works when** the requirements are well known and will hardly change. For example, adapting a payroll system to a law that has already been published.

**Its problems:**

- Real projects almost never move in a straight line.
- Customers find it hard to say everything they need at the start.
- Software that can be used appears very late, and serious errors appear with it.

A curious detail: Winston Royce’s 1970 paper, usually cited as the origin of the waterfall, doesn’t use that word and warns about the risk of doing everything in a single pass.

## Prototypes

When customers know what they want to achieve but not what it should look like, a trial version is built quickly: a **prototype**. It is shown, people are heard, and it is adjusted.

The risk is falling in love with it. A prototype is made in a hurry, without looking after its inner quality. If it goes into production as it is, its shortcuts turn into problems.

## Incremental

The product is delivered **in parts that are already useful**. The first increment of a word processor could be writing and saving; the second, formatting; the third, checking spelling. People start using it from the first delivery.

=== practice ===
?1 choice: In which situation does the waterfall fit best?
- A new application for a market that nobody knows
* An adjustment with clear rules that will hardly change
- A product that the customer wants to try out every week
- A project in which nobody knows yet what to build
! The waterfall bets that the requirements won’t change. If that bet is reasonable, it works.

?2 order: Put the work with prototypes in order.
1. Talk with the customer about their goals
2. Make a quick design
3. Build the prototype
4. Show it and listen
5. Adjust what was misunderstood
! A prototype is a way of asking questions: the answers come when someone uses it.

?3 fill: The model in which each activity starts when the previous one ends is called the ___ model.
= Waterfall | waterfall model | linear sequential
~ The water goes down and doesn’t climb back up.
! It is also called the linear sequential model.

?4 match: Match each model with its main idea.
- Waterfall => One activity after another
- Prototypes => A quick version to learn what is needed
- Incremental => Partial deliveries that can already be used
! The difference between a prototype and an increment: the prototype is for learning, the increment is for working.

?5 choice: A team puts into production the prototype it made in three days. What is the main risk?
- That the customer doesn’t recognize the product
- That the prototype is too slow to build
* That the shortcuts taken to go fast stay inside the product
- That no more screens can be added to it
! A prototype is made to learn, not to last. Before using it seriously, whatever was done in a hurry has to be done again.

?6 classify: Advantage or problem of the waterfall?
# Advantage: It is easy to explain | Each stage has clear deliverables
# Problem: Serious errors appear late | The customer sees the product at the very end | Changes are hard to accept
! The waterfall puts the work in good order. What it doesn’t do well is learn along the way.

?7 choice: What did Royce say in his 1970 paper?
- That the waterfall was the only serious way to work
* That doing everything in a single pass was risky
- That there was no need to document
- That the customer should not take part
! Royce drew the stages in sequence and immediately pointed out the risk. He proposed going back and building a first trial version.

?8 choice: A store needs to sell online within a month. The catalog and the payments are urgent; the reviews can wait. Which model helps the most?
- Waterfall, to have everything ready at the same time
- Prototypes, to show screens without selling anything until it is all there
* Incremental, to deliver the catalog and the payments first
! The incremental model lets you deliver what is most valuable sooner and leave the rest for the next delivery.
