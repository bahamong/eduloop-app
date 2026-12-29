---
title: Estimating, planning and foreseeing
summary: Three values, points and velocity, the critical path and risk exposure.
sources: [pmbok, cohn, gao]
---
## Estimating with three values

An estimate made of a single number hides the doubt. **PERT** uses three: optimistic (O), most likely (M) and pessimistic (P).

`estimate = (O + 4M + P) / 6`

If a task can take 2, 4 or 12 days: (2 + 16 + 12) / 6 = **5 days**. The pessimistic case pushes the result above the “most likely” one.

## Points and velocity

Many teams compare tasks with each other instead of counting hours. A 5-point task costs more than a 2-point one. **Velocity** is how many points the team finishes in each iteration.

With 60 points left and a velocity of 20, there are about 3 iterations to go. Velocity helps a team make its own plans; **it is no use for comparing teams**, because each one measures in its own way.

## The critical path

It is the **longest** chain of dependent tasks. It sets the minimum length of the project: if one of its tasks is a day late, everything is a day late.

::: diagram critical-path
A, B and D add up to 9 days; A, C and D add up to 6. The critical path is the first one, and C can be up to 3 days late.
:::

The leeway that the other tasks have is called **slack**.

## Risks

A risk is something that **could** happen. Risks are compared by their **exposure**:

`exposure = probability × impact`

A 30% probability of losing 10 million gives an exposure of 3 million. For each risk there are four ways out: **avoid it, reduce it, transfer it** (with insurance, for example) or **accept it** on purpose.

::: case HealthCare.gov, 2013
On October 1, 2013, the website for buying health insurance in the United States opened, and many people couldn’t use it. The Government Accountability Office (GAO), which audits for Congress, pointed to **ineffective planning and oversight**.

The cost committed to the main system went from about 56 million dollars to more than 209 million between September 2011 and February 2014. The date was fixed and the requirements kept changing: the triangle broke on the side of cost, and on quality.
:::

=== practice ===
?1 number: A task can take 1 day (optimistic), 3 days (most likely) or 11 days (pessimistic). What is the PERT estimate?
= 4 days
~ (O + 4M + P) / 6
! (1 + 12 + 11) / 6 = 24 / 6 = 4 days, one more than the “most likely” value.

?2 number: There are 84 points left and the team finishes 28 per iteration. How many iterations are left?
= 3 iterations
~ Points left divided by velocity.
! 84 / 28 = 3. It is better to give a range, for example 3 to 4, because velocity changes.

?3 number: There is a 20% probability that a supplier fails, and it would cost 15 million. What is the exposure, in millions?
= 3 million
~ Probability times impact. 20% is 0.2.
! 0.2 × 15 = 3 million. It is useful for comparing risks and for knowing how much it is worth spending to reduce them.

?4 fill: The chain of tasks that sets the minimum length of the project is called the ___ path.
= Critical
~ If it is late, everything is late.
! It is the longest chain, even though it sounds odd that the longest one sets the minimum.

?5 match: A store is afraid that its server will go down in December. Match each way out with its example.
- Avoid => Launching nothing new in December
- Reduce => Adding a second server
- Transfer => Taking out insurance
- Accept => Writing it down and doing nothing else
! Accepting is valid too, if it is decided on purpose and put in writing.

?6 choice: Team A has a velocity of 40 and team B, 25. What can you conclude?
- That A is better
- That B needs more hours or more people to catch up with A
* Nothing: each team measures its points in its own way
- That people should move from B to A
! Points compare tasks within a single team. Using them to compete only gets them inflated.

?7 number: A takes 3 days. Then come B, which takes 5, and C, which takes 2, at the same time. When both are finished, D starts, which takes 4. What is the minimum number of days for the project?
= 12 days
~ Add up the longest chain.
! A + B + D = 3 + 5 + 4 = 12 days. C can be up to 3 days late without moving the end.

?8 classify: Sign of good or bad management?
# Good: Writing down the risks and reviewing them | Reporting when the cost changes
# Bad: Requirements that change while the date is fixed | Nobody oversees the spending
! A date that can’t move demands being able to cut the scope. If nothing can give, quality gives.
