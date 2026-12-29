---
title: What holds the process up
summary: Support activities, process flows and the difference between verifying and validating.
sources: [pressman, swebok, ariane]
---
The five activities move forward in turns. But some work doesn’t wait for its turn: it happens during the **whole** project. Pressman calls these *umbrella activities*, because they cover all the others.

## Support activities

- **Tracking and control:** compare the plan with reality and correct the course.
- **Risk management:** think about what can go wrong before it does.
- **Quality assurance:** define how the work is done so that the result is good.
- **Technical reviews:** have someone else look at the work before moving on.
- **Configuration management:** know what changed, who changed it, and be able to go back.
- **Measurement:** collect data, to decide with something more than intuition.

## How the work flows

The same activities can be gone through in several ways:

| Flow | How it is gone through |
|---|---|
| Linear | Once, from start to finish |
| Iterative | An activity is repeated before moving on to the next |
| Evolutionary | Full laps, each of which leaves a version |
| Parallel | Several activities happen at the same time |

## Verifying is not validating

They are two different questions, and both are needed:

- **Verify:** are we building the product right? It does what the specification says.
- **Validate:** are we building the right product? It is useful to the people who use it.

::: case Ariane 5, flight 501, 1996
On June 4, 1996, the Ariane 5 rocket veered off its path and destroyed itself about 40 seconds after starting its flight sequence. Part of the navigation software came from Ariane 4. When a 64-bit number was converted into a 16-bit integer, the value didn’t fit and the system shut down.

On Ariane 4 that value never grew so large, so nobody had protected that conversion. Ariane 5 flew differently. The function that failed wasn’t even needed after liftoff. **Reusing also means validating again:** the code was the same, but the problem had changed.
:::

=== practice ===
?1 classify: Process activity or support activity?
# Process activity: Construction | Modeling | Communication
# Support activity: Risk management | Technical reviews | Measurement
! Support activities have no turn: they are done from the first day to the last.

?2 choice: Why did the Ariane 5 software fail, according to the inquiry board?
- A cyberattack altered the flight data
* A number that was too large didn’t fit when it was converted into a 16-bit integer
- The programmers used a language that had no error handling
- The rocket took off with an old version of the flight plan
! The conversion came from Ariane 4, where the value always fit. With the path of Ariane 5, it no longer did.

?3 fill: Asking “are we building the right product?” is ___.
= Validating | validation | validate | to validate
~ The other word, verifying, asks whether the product is being built right.
! Validating looks at what people need. Verifying looks at the specification.

?4 match: Match each process flow with the way it is gone through.
- Linear => A single pass, from start to finish
- Iterative => Repeat an activity before moving on
- Evolutionary => Full laps, each one with a version
- Parallel => Several activities at once
! Most teams today combine the evolutionary flow with some work in parallel.

?5 choice: A program meets every written requirement, but nobody uses it because it doesn’t solve their problem. What happened?
- Verification failed, and so did validation
- Verification failed
* It passed verification, but failed validation
- Nothing failed: it does what was written
! It was built right according to the document, but the document didn’t describe what people needed.

?6 fill: Knowing what changed, who changed it, and being able to go back is ___ management.
= Configuration | software configuration
~ Git is the most widely used tool for this support activity.
! It includes code, documents, settings and anything else needed to rebuild a version.

?7 choice: A team is going to reuse a module that has gone years without failing. What is the wisest thing to do?
- Use it as it is, because it has already proved that it works
- Always rewrite it from scratch
* Test it under the conditions of the new system
- Remove its checks so that it runs faster
! Working in one context doesn’t guarantee that it works in another. That is the lesson of Ariane 5.

?8 match: Match each support activity with an example.
- Risk management => Plan what to do if the only person who understands the payments leaves
- Measurement => Count how long a change takes to reach production
- Technical review => Ask a teammate to read the design
- Tracking => Compare what was done with what was planned, every week
! None of these tasks produces code, but without them the code arrives late or arrives broken.
