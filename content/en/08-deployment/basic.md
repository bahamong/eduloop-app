---
title: From your computer to people
summary: Environments, automation and a plan for going back.
sources: [humble, swebok, knight]
---
“It works on my machine” is no use to anyone else. Deploying is taking the software to where people use it, and making sure that it works there too.

## The environments

- **Development:** each person’s computer. It breaks without consequences.
- **Staging:** a copy as close as possible to production, for testing.
- **Production:** the real one, with real people and real data.

The more alike staging and production are, the fewer surprises there are. That is why **containers** are used: they package the program with everything it needs to run the same way anywhere.

## The automatic path

A *pipeline* always repeats the same steps, in the same order:

::: diagram pipeline
Each step only starts if the previous one went well. What is tested is exactly what is published.
:::

Two names often get mixed up:

- **Continuous delivery:** every change is left **ready** to be published, and a person decides when.
- **Continuous deployment:** every change that passes the tests is published **by itself**.

## Going back

Before publishing you have to be able to answer: “if it goes wrong, how do we return to the previous version?”. That return is called a **rollback**, and it is a good idea to have rehearsed it.

::: case Knight Capital, 2012
On August 1, 2012, this trading firm released a new version on eight servers. **On one of them the new code was not copied**, and nobody checked. That server activated an old function that had gone unused for years.

In 45 minutes it sent millions of orders by mistake, and the company lost more than 460 million dollars. The system had sent 97 emails with an alert before the market opened, but nobody acted on them. An automated deployment and a check would have detected the difference.
:::

=== practice ===
?1 order: Put the steps of a pipeline in order.
1. Push the change to the repository
2. Build the program
3. Run the tests
4. Deploy to staging
5. Publish to production
! Each step is a filter. If one fails, the change goes no further.

?2 match: Match each environment with its use.
- Development => Trying out ideas without affecting anyone
- Staging => Rehearsing with something almost identical to the real thing
- Production => Serving people
! Production data should never end up in development without being protected first.

?3 choice: The team has every change tested and ready, but the director decides which day it is published. What do they practice?
* Continuous delivery
- Continuous deployment
- Monthly integration
- Rollback
! If a person decides the moment, it is continuous delivery. If it is published by itself, it is continuous deployment.

?4 fill: Returning to the previous version when something goes wrong is called a ___.
= Rollback | rolling back | revert
~ Its two halves mean *to turn like a wheel* and *the opposite of forward*.
! If going back is quick and safe, publishing stops being scary.

?5 choice: What caused Knight Capital’s loss?
- An attack on its servers
- A power cut at the stock exchange
* One server was left without the new code and activated an old function
- A database without a backup
! The manual step was forgotten on one server, and nobody checked that they were all the same.

?6 classify: Does it reduce the risk of a deployment or increase it?
# Reduces it: Automating the steps | Rehearsing how to go back | Publishing small changes
# Increases it: Copying the files by hand | Putting six months of changes into a single version
! Small, frequent changes are easier to review and to undo.

?7 fill: A package with the program and everything it needs to run the same way anywhere is called a ___.
= Container
~ Docker made this word popular. It comes from cargo ships.
! It solves a good part of “it works on my machine”.

?8 choice: Which question is it best to answer before publishing?
- How many lines changed?
- Whose idea was it?
* How do we go back if something goes wrong?
- Which language does the competition use?
! A way back that is written down and rehearsed turns a disaster into a bad moment.
