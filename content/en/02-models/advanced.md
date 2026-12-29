---
title: Spiral, Unified Process and how to choose
summary: Models driven by risk, and four questions to help you decide.
sources: [boehm, pressman, swebok]
---
## Spiral

Barry Boehm proposed it for large projects with a lot of uncertainty. The software grows in loops, and before each one a question is answered: **what is the biggest risk right now?**

::: diagram spiral
Every loop goes through the same four quadrants, and the product grows outward.
:::

Each loop has four moments:

1. Define objectives and alternatives.
2. Assess the risks and reduce them, for example with a prototype.
3. Develop and check.
4. Plan the next loop.

The spiral demands that you know how to assess risks. If the team doesn’t spot an important one, the model won’t protect it.

## Unified Process

It organizes the project in four phases, and each one can have several iterations:

| Phase | Question it answers |
|---|---|
| Inception | Is it worth it, and is it feasible? |
| Elaboration | Which architecture solves the hardest part? |
| Construction | How do we complete the product? |
| Transition | Is it ready for the people who will use it? |

It is driven by use cases, puts the architecture at the center and moves forward in iterations.

## Four questions for choosing

- **How clear are the requirements?** If they are clear and stable, a sequential model works. If not, use one that repeats.
- **What happens if it fails?** A high risk calls for more analysis, more tests and more records.
- **Can it be delivered in parts?** A bridge can’t; an application almost always can.
- **Can the customer take part often?** Without their answers, iterating teaches nothing.

In practice, teams **combine**: general requirements at the start, short iterations to build, and strict controls only where the risk calls for them.

=== practice ===
?1 choice: What sets the spiral model apart from the others?
- That it only allows one loop
* That risk analysis steers every loop
- That it replaces documentation with customer meetings
- That the customer directs it
! In the spiral, what is done in each loop depends on the biggest risk that is still unsolved.

?2 order: Put the phases of the Unified Process in order.
1. Inception
2. Elaboration
3. Construction
4. Transition
! First you decide whether it is worth it, then you secure the architecture, complete the product and deliver it.

?3 fill: The spiral was proposed by Barry ___.
= Boehm
~ The surname starts with B and has five letters.
! He published it in 1988 in the magazine IEEE Computer, under the title *A Spiral Model of Software Development and Enhancement*.

?4 match: Match each phase of the Unified Process with its question.
- Inception => Is it worth it, and is it feasible?
- Elaboration => Which architecture solves the hardest part?
- Construction => How do we complete the product?
- Transition => Is it ready for the people who will use it?
! Elaboration is the phase that removes the most risk: that is where you prove that the architecture holds.

?5 order: Put the moments of one loop of the spiral in order.
1. Define objectives and alternatives
2. Assess and reduce risks
3. Develop and check
4. Plan the next loop
! Risk is tackled before developing, which is when correcting is still cheap.

?6 classify: Which approach fits each project best?
# Sequential: Change a rate that is set by law | Migrate data to a format that is already defined
# In iterations: A social network for a new audience | An assistant that nobody has built before
! The key is clarity: what is already known can be planned in one go; what is unknown is explored in loops.

?7 choice: A team uses the spiral, but nobody knows how to identify risks. What will happen?
- Nothing: the model finds them by itself
- The project turns into a waterfall
* It will move in loops, but without the protection that the spiral offers
- The customer will have to take on the analysis
! The spiral depends on the ability to assess risks. Without it, you are just going around in circles.

?8 choice: You are going to create the software for a medical device, and the requirements are still uncertain. Which combination is the most reasonable?
- Deliver quickly and make corrections with the patients
- A strict waterfall, with no prototypes
* Prototypes to clear up the requirements and strict controls before each delivery
- Iterate without leaving documents or records of the tests, to save time and reach the hospitals sooner
! You can iterate to learn and, at the same time, demand tests and records because the risk is high. One approach doesn’t rule out the other.
