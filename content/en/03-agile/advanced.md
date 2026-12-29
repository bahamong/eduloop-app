---
title: Kanban, XP and flow metrics
summary: Limiting work in progress, measuring the flow, and the technical practices that make it possible.
sources: [kanban, xp, scrum]
---
## The commitments of Scrum

Each Scrum artifact has a commitment that says what it aims for:

| Artifact | Commitment |
|---|---|
| Product Backlog | Product Goal |
| Sprint Backlog | Sprint Goal |
| Increment | Definition of Done |

The **Definition of Done** avoids the usual argument: “it’s ready, it just needs testing”. If something doesn’t meet it, it isn’t released or shown at the Sprint Review.

## Kanban

Kanban doesn’t ask for Sprints or new job titles. It asks you to see the work and control how much of it is started at the same time.

::: diagram kanban
Each column has a limit. With “In review” full, what helps is reviewing, not starting another task.
:::

The limit on **work in progress** (WIP) forces you to **finish before starting**. At first it is uncomfortable. Later, tasks come out faster, because nobody is jumping between five things at once.

The Kanban guide asks you to measure four things:

- **Work in progress:** how many tasks are started and not finished.
- **Throughput:** how many are finished per unit of time.
- **Cycle time:** how long a task took from start to finish.
- **Age:** how long a task that isn’t finished yet has been open.

### Little’s law

In a stable flow, this holds:

`average cycle time = average work in progress / average throughput`

A team with 12 open tasks that finishes 3 a week takes 4 weeks on average for each one. If it goes down to 6 open tasks and keeps the pace, it takes 2.

## Extreme Programming (XP)

Scrum and Kanban don’t say how to program. XP does: test-driven development, **pair programming**, continuous integration, simple design and constant refactoring. Without practices like these, delivering every week piles up problems in the code.

=== practice ===
?1 number: A team has 15 open tasks on average and finishes 5 a week. With Little’s law, how many weeks does a task take?
= 3 weeks
~ Divide the work in progress by the throughput.
! 15 / 5 = 3 weeks. To bring that time down, the most direct way is to have fewer open tasks.

?2 match: Match each Scrum artifact with its commitment.
- Product Backlog => Product Goal
- Sprint Backlog => Sprint Goal
- Increment => Definition of Done
! The commitment gives you something to compare against, to know whether you are moving in the right direction.

?3 choice: The “In review” column has reached its limit and you have just finished programming. What does Kanban suggest?
- Starting another task so as not to sit idle
- Raising the limit of the column
* Helping to review what is waiting
- Moving your task to “Done” and reviewing it later
! The limit shows where the bottleneck is. Helping there speeds up the whole flow; starting another task makes it worse.

?4 fill: The three-letter abbreviation for the work that is started and not finished is ___.
= WIP | work in progress
~ It stands for *work in…*
! Limiting WIP is the simplest way to reduce cycle time.

?5 match: Match each flow metric with what it measures.
- Work in progress => Tasks started and not finished
- Throughput => Tasks finished per week
- Cycle time => How long a finished task took
- Age => How long an unfinished task has been open
! Age is the one that warns you in time: it shows which task is getting stuck before it is too late.

?6 classify: Where does each practice come from?
# Scrum: Working in Sprints | Holding a Retrospective
# Kanban: Limiting work in progress | Measuring the age of tasks
# XP: Pair programming | Writing the test first
! They can be combined. Many teams use Sprints, limits on work in progress and XP practices all at once.

?7 choice: A task is programmed, but the tests that the Definition of Done requires are missing. What happens at the Sprint Review?
- It is presented, explaining that it is nearly ready
* It is not presented, and it goes back to the Product Backlog
- It is released and tested in the next Sprint
- The Product Owner decides whether it counts as done
! The guide is clear: whatever doesn’t meet the definition is not released or shown. That way “done” means the same for everyone.

?8 number: At the same pace of 5 tasks a week, how many open tasks should the team have so that each one takes 1 week?
= 5 tasks
~ Solve for the work in progress: cycle time times throughput.
! 1 week times 5 tasks a week = 5 tasks. Going from 15 open tasks to 5 cuts the wait to a third.
