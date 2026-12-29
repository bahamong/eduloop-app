---
title: Stories, criteria and priorities
summary: Writing useful user stories, agreeing on when they are ready and deciding what goes first.
sources: [invest, gherkin, swebok, lascad]
---
## User stories

A story is an **invitation to a conversation**, not a contract. The most common format:

> As a **patient**, I want to **get a reminder the day before**, so that I **don’t forget my appointment**.

The “so that” is the most valuable part: it explains the reason and makes it possible to find a better solution.

Bill Wake proposed the word **INVEST** to check whether a story is good:

| Letter | The story is… |
|---|---|
| I | Independent of the others |
| N | Negotiable: the details are talked over |
| V | Valuable to someone |
| E | Estimable by the team |
| S | Small: it fits in one iteration |
| T | Testable: you can check that it is done |

## Acceptance criteria

They say when the story is complete. A clear way to write them is **Given, When, Then**, from Gherkin:

```
Given I have an appointment tomorrow at 8:00 a.m.
When it is 6:00 p.m. today
Then I get a reminder with the time and the place
```

Written like this, they can be turned into automated tests.

## Deciding what goes first

With **MoSCoW**, each requirement falls into a group:

- **Must:** it can’t be delivered without this.
- **Should:** important, but there is a temporary alternative.
- **Could:** desirable, if there is enough time.
- **Won’t:** not this time. Writing it down keeps it from being discussed again every week.

If everything is a *Must*, there are no priorities.

## Traceability

Being able to follow a requirement through to its design, its code and its tests. It helps to answer two questions: “if this changes, what else is affected?” and “why does this code exist?”.

::: case London ambulances, 1992
On October 26, 1992, the London Ambulance Service went live with a system that assigned vehicles by computer. There were long delays, and a few days later the system stopped working.

The official inquiry found that it had been put into use while incomplete, and that management had not heeded the warnings of consultants or the opinions of its own staff. **The people who knew the daily work were not heard**, and they were the best source of requirements.
:::

=== practice ===
?1 choice: Which part of a user story helps you find a better solution?
- The “as a”, because it says who pays
- The “I want”, because it settles the screen
* The “so that”, because it explains the reason
- The title, because it sums it up
! If you know that the reason is not forgetting the appointment, you can suggest a reminder, a calendar or both.

?2 order: Put the parts of an acceptance criterion in Gherkin in order.
1. Given there are two products in the cart
2. When I remove one
3. Then the total is updated
! First the situation, then the action, and finally the result that can be checked.

?3 fill: In INVEST, the T says that the story must be ___.
= Testable | verifiable | checkable
~ Think of what a tester does with it.
! If nobody knows how to check it, nobody will know when it is finished either.

?4 classify: A food delivery app launches in a month. Classify with MoSCoW.
# Must: Place an order | Pay for the order
# Could: Change the color of the profile | Share the order on social media
# Won’t: Drone deliveries
! Without orders or payments there is no product. Drones are written down as “not this time” to close the discussion.

?5 choice: The story “As a user, I want the system to work well” fails mainly because…
- It is too small
- It depends on other stories
* It can’t be estimated or tested
- It doesn’t use the Given, When, Then format
! “Work well” doesn’t say what to do or how to know that it is done. It has to be split into specific needs.

?6 match: Match each letter of INVEST with its question.
- I => Can it be done without waiting for another story?
- V => Is it useful to someone?
- S => Does it fit in one iteration?
- T => Will we know how to check that it is ready?
! The missing ones are N, can it be talked over?, and E, can we estimate it?

?7 fill: Following a requirement through to its design, its code and its tests is called ___.
= Traceability | tracing
~ It comes from *trace*, as in following a trail.
! When a law or a business rule changes, traceability tells you which parts have to be touched.

?8 choice: What lesson about requirements does the case of the London ambulances leave?
- That a critical system must not use computers
- That it is best to hire the cheapest supplier
* That you have to listen to the people who do the work before replacing it
- That requirements should be settled without consulting anyone, so as not to waste time
! The inquiry pointed out that warnings and staff opinions were ignored. Watching and listening are part of requirements work.
