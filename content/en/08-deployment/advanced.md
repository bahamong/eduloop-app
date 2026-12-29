---
title: Releasing in parts and measuring
summary: Deployment strategies, observability, the DORA metrics and the error budget.
sources: [dora, sre, humble]
---
## Strategies for risking less

| Strategy | How it works | Going back |
|---|---|---|
| Blue-green | Two identical environments; traffic is switched from one to the other | Immediate |
| Canary | A small group first; if all goes well, everyone else | Fast, with few people affected |
| Rolling | The servers are replaced a few at a time | Slower |

A **feature flag** separates releasing from turning on: the code arrives switched off and is turned on when someone decides.

## Observing

Three kinds of signals help you understand what is going on inside:

- **Metrics:** numbers over time, such as requests per second.
- **Logs:** what happened and when.
- **Traces:** the path of a request through several services.

A good alert warns of something that **affects people** and that someone can fix. If it goes off for everything, it ends up being ignored.

## The DORA metrics

The DORA research program measures software delivery from two angles:

- **Speed:** time from commit to production, deployment frequency and recovery time after a failed deployment.
- **Stability:** percentage of changes that fail and percentage of deployments made to fix something urgent.

Its most cited finding is that speed and stability **are not opposites**: the best teams tend to have both.

## How much failure is acceptable

An **SLO** is a service level objective, for example “available 99.9% of the month”. What is left up to 100% is the **error budget**. In a 30-day month there are 43,200 minutes, so 0.1% is 43.2 minutes.

While there is budget left, the team releases new things. If it runs out, the team works on stability. That way the discussion is settled with a number.

=== practice ===
?1 match: Match each strategy with its idea.
- Blue-green => Switching traffic between two identical environments
- Canary => Starting with a small group
- Rolling => Replacing the servers a few at a time
- Feature flag => Releasing it off and turning it on later
! They can be combined: a feature flag turned on for only 5% of people is a canary.

?2 number: A team made 40 deployments this month, and 6 caused a problem in production. What percentage of changes failed?
= 15 %
~ Failed ones divided by the total, times a hundred.
! 6 / 40 = 0.15. It is one of the DORA stability metrics.

?3 number: A service promises to be available 99.5% of a 30-day month (43,200 minutes). How many minutes of failure fit in the budget?
= 216 minutes
~ Calculate 0.5% of 43,200.
! 43,200 × 0.005 = 216 minutes, about three and a half hours.

?4 classify: What kind of signal is it?
# Metric: 320 requests per second | Memory at 71%
# Log: 10:42 payment 881 was rejected | 10:43 the service restarted
# Trace: Path of a purchase through three services
! Metrics warn you that something is going on, logs say what it was, and traces show where.

?5 choice: What advantage does a feature flag give?
- It makes the code run faster
- It saves you from writing tests
* It lets you release the code without turning it on yet
- It replaces version control when there are several teams
! You also have to remove them when they are no longer used. A forgotten flag is technical debt.

?6 fill: What is left to reach 100% in a service level objective is called the ___ budget.
= Error
~ It is the amount of failure that the team allows itself.
! If there is budget left, you can take risks; if it has run out, you stabilize first.

?7 choice: According to DORA’s research, how are speed and stability related?
- Whoever releases more often always fails more
* They are not opposites: the best teams tend to have both
- Only a large company can have both
- Stability depends above all on the programming language
! Releasing small changes with automated tests improves both at the same time.

?8 choice: The team gets 200 alerts a day and nobody looks at them any more. What is the best thing to do?
- Add an alert that warns when nobody reads them
- Send them to more people
* Keep only the ones that affect people and can be acted on
- Turn off all the monitoring
! An alert that doesn’t call for action is noise, and noise covers up the one that does matter. At Knight Capital, 97 warnings went unattended.
