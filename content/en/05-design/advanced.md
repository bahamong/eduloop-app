---
title: SOLID, patterns and architecture
summary: Principles that help code accept changes, and how to compare architectures.
sources: [martin, gof, mco, swebok]
---
## SOLID

Five principles for object-oriented design, popularized by Robert C. Martin:

| Letter | Principle | In a few words |
|---|---|---|
| S | Single responsibility | One class, one reason to change |
| O | Open/closed | It is extended without modifying what already works |
| L | Liskov substitution | A subclass can replace its base class without surprises |
| I | Interface segregation | Several small interfaces are better than a huge one |
| D | Dependency inversion | Depend on abstractions, not on details |

An example of the D: if `Order` receives "something that can charge" instead of creating a specific card inside, tomorrow another payment method can be added without touching `Order`. And the tests can use a fake one.

## Design patterns

They are solutions with a name for problems that keep coming back. The classic book, from 1994, gathers 23 in three families:

- **Creational:** how objects are created. *Factory Method*, *Builder*, *Singleton*.
- **Structural:** how they are put together. *Adapter*, *Decorator*, *Facade*.
- **Behavioral:** how they work together. *Observer*, *Strategy*, *State*.

A pattern is used when the problem shows up. Adding them “just in case” only adds pieces.

## Choosing an architecture

| | Modular monolith | Microservices |
|---|---|---|
| It is deployed | All together | Each service on its own |
| It suits | A small team or a new product | Several teams that need independence |
| Cost | Scaling only one part is hard | Networks, monitoring and partial failures |

Every architecture decision trades some advantages for others. That is why it is worth writing it down in an **ADR** (*architecture decision record*): the context, what was decided and its consequences.

::: case Mars Climate Orbiter, 1999
NASA’s probe was lost on arrival at Mars. A program on the ground delivered the impulse of the thrusters in **pound-force seconds** (lbf·s); the one that received the data expected **newton seconds** (N·s), as the interface specification said.

Each piece worked on its own. What failed was the agreement between the two. **An interface is a contract**: units, formats and limits are written down and tested.
:::

=== practice ===
?1 match: Match each letter of SOLID with its idea.
- S => A single reason to change
- O => Extend without modifying what works
- I => Several small interfaces
- D => Depend on abstractions
! The missing one is L: a subclass must be usable wherever its base class is used.

?2 choice: What failed in the Mars Climate Orbiter?
- The rocket didn’t have enough fuel
- A sensor was damaged during the trip
* Two programs exchanged the impulse in different units
- The probe received orders from another mission
! The specification asked for newton seconds (N·s), and one program delivered pound-force seconds (lbf·s).

?3 classify: Which family does each pattern belong to?
# Creational: Builder | Factory Method
# Structural: Adapter | Facade
# Behavioral: Observer | Strategy
! Creating, putting together and working together: those are the three families.

?4 fill: A short document with the context, the decision and its consequences is known by the abbreviation ___.
= ADR | architecture decision record
~ Three letters: the *record* of an *architecture decision*.
! When someone asks a year from now “why did they do it like this?”, the ADR answers.

?5 choice: A `Report` class queries data, calculates totals and sends emails. Which principle does it break first?
* Single responsibility
- Liskov substitution
- Interface segregation
- Open/closed
! It has three reasons to change: the query, the calculation and the sending. It is better to separate them.

?6 choice: Three people are starting a new product. Which architecture is more reasonable?
- Microservices, to be ready in case it grows
* A modular monolith, with clear boundaries inside
- One service for each screen
- It makes no difference: architecture doesn’t affect a small team
! With well-separated modules, it can be split later, when there is a reason. Microservices charge their cost from day one.

?7 fill: The pattern that lets you swap one algorithm for another while the program is running is called ___.
= Strategy | strategy pattern
~ It is also the word for a general’s plan to win a battle.
! For example, calculating standard or express shipping behind the same interface.

?8 choice: When is it a good idea to use a design pattern?
- Whenever the project is object-oriented
- When the code looks too simple
* When the problem that the pattern solves shows up
- Before knowing the requirements
! A pattern without its problem is free complexity.
