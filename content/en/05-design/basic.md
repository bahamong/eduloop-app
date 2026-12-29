---
title: Parts that fit together
summary: Modularity, cohesion, coupling and the diagrams that help you talk about the design.
sources: [coupling, uml, swebok]
---
Requirements say **what** the software must do. Design decides **how** it is organized to do it. Designing is splitting a big problem into pieces that a person can understand one at a time.

## Two ideas that explain almost everything

**Cohesion:** how closely related the things **inside** a piece are. An `Invoice` class that calculates totals and taxes is cohesive. A `Utilities` class that sends emails, converts dates and calculates taxes is not.

**Coupling:** how much a piece depends **on the others**. If changing the database forces you to touch the screens, there is too much coupling.

The goal is always the same: **high cohesion and low coupling**. That way a change stays in one place.

## Hiding what can change

A good piece shows **what it does** and hides **how it does it**. Whoever calls `save(appointment)` doesn’t need to know whether it is saved in a file or in a database. This is called **encapsulation**.

## Layered architecture

A very common way to organize an application:

::: diagram layers
Each layer talks only to the one below. The business logic doesn’t know how the screen is drawn.
:::

## Diagrams for talking

UML is a language of drawings with shared rules. The most widely used ones:

| Diagram | It answers |
|---|---|
| Use case | Who uses the system, and what for? |
| Class | What things are there, and how are they related? |
| Sequence | Who talks to whom, and in what order? |
| State | Which states does an object go through? |
| Activity | What steps and decisions does a process have? |

There is no need to draw everything. A diagram is worth it if it avoids a misunderstanding.

=== practice ===
?1 choice: Which combination does a good design look for?
- Low cohesion and low coupling
- Low cohesion and high coupling
* High cohesion and low coupling
- High cohesion and high coupling
! Each piece does one well-defined thing and depends little on the rest.

?2 fill: How much a piece depends on the others is called ___.
= Coupling
~ Think of train cars hooked to each other.
! With a lot of coupling, a small change spreads through the whole system.

?3 match: Match each UML diagram with the question it answers.
- Use case => Who uses the system, and what for?
- Class => What things are there, and how are they related?
- Sequence => Who talks to whom, and in what order?
- State => Which situations does an order go through?
! Choosing the diagram is choosing the question you want to clear up.

?4 classify: Sign of good design or of a problem?
# Good design: Switching databases without touching the screens | A class with a clear purpose
# Problem: A Utilities class that does a bit of everything | A change of wording forces you to edit fifteen files
! Both problems have a name: low cohesion in the first and high coupling in the second.

?5 choice: What do you gain by using `save(appointment)` without knowing where it is saved?
- That the program takes up less memory, because it doesn’t load that code
* That the way of saving can change without changing your code
- That there is no need to test any more
- That the data is encrypted
! Hiding the how makes it possible to change it. That is encapsulating.

?6 order: Put the layers in order, from the person to the data.
1. Presentation
2. Business logic
3. Data access
4. Database
! Each layer uses the one below and doesn’t know the one above.

?7 choice: You want to explain to your team in what order the app, the bank and the email talk to each other during a payment. Which diagram do you use?
- Use case
- Class
* Sequence
- State
! The sequence diagram shows the messages from top to bottom, over time.

?8 fill: How closely related the things inside a single piece are is called ___.
= Cohesion | cohesiveness
~ It is also the word for how united a group of people is.
! A quick test: if describing what a class does forces you to say “and” three times, it lacks cohesion.
