---
title: What the software must do
summary: Types of requirements, how to discover them and how to write them so that nobody misreads them.
sources: [swebok, pressman, iso25010]
---
A **requirement** is something that the software must meet in order to solve a problem. It sounds simple, but a misunderstood requirement can be programmed perfectly and still be useless.

## Two main types

**Functional:** what the system **does**.
“Students can cancel an appointment up to two hours before it.”

**Non-functional**, or quality requirements: **how well** it does it, and within what limits.
“The list of appointments appears in less than a second with 5,000 users connected.”

The ISO/IEC 25010 standard helps you not to forget the second kind. Among others, it covers performance, compatibility, ease of use, reliability, security and maintainability.

## How they are discovered

Asking “what do you want?” is almost never enough. It pays to combine:

- **Interviews:** to learn about goals and problems.
- **Observation:** to see what people really do, which isn’t always what they say.
- **Prototypes:** so that they can give opinions on something they can touch.
- **Document review:** forms, laws and reports that already exist.

Everyone affected by the system is called a **stakeholder**: whoever pays for it, uses it, supports it or has to comply with the law.

## How they are written

A good requirement is clear, can be checked and doesn’t contradict others. Compare:

| Ambiguous | Checkable |
|---|---|
| It must be fast | It responds in less than 1 second in 95% of cases |
| It must be easy to use | A new person books their appointment in less than 2 minutes, without help |
| It must be secure | The account is locked after 5 failed attempts |

The test is simple: if two people can argue about whether it was met, it isn’t precise enough.

=== practice ===
?1 classify: Functional or non-functional requirement?
# Functional: Cancel an appointment | Download the receipt as a PDF | Search for a doctor by specialty
# Non-functional: Respond in less than a second | Work on an old phone | Store passwords encrypted
! Functional ones name an action. Non-functional ones set a quality condition for the whole system.

?2 choice: Which of these requirements can be checked?
- The system must be modern and intuitive
- The search must be very fast
* The report is generated in less than 10 seconds with one year of data
- Most users must like the interface, and it has to be easy to learn from the first day
! It has a number, a condition and a result. Anyone can measure it and reach the same answer.

?3 fill: The people affected by the system, whether they use it or not, are called ___.
= Stakeholders | stakeholder | interested parties
~ They have a *stake* in the result.
! Forgetting a group of stakeholders is one of the most common causes of missing requirements.

?4 match: Match each technique with what it brings.
- Interview => Learn about goals and problems
- Observation => See what people really do
- Prototype => Get opinions on something people can touch
- Document review => Find rules and formats that already exist
! Each technique reveals something that the others don’t show. That is why they are combined.

?5 choice: A cashier says that she always asks for ID. When you watch her, you see that she hardly ever does. What do you do?
- Record what she said, because she is the user
- Record what you saw and not mention it
* Ask her what happens in those cases: there may be a requirement there
- Discard both versions
! The gap between what people say and what they do often hides a real rule, such as “we don’t ask customers we already know”.

?6 fill: “It must be fast” is an ___ requirement, because each person understands it differently.
= Ambiguous | imprecise | vague | unclear
~ It means that something can be understood in several ways. It starts with A.
! It is fixed with a measurement: how long, under what conditions and in what percentage of cases.

?7 choice: Which of these is a non-functional requirement?
- Sending an email when the purchase is confirmed
- Accepting card payments
* Staying available 99.9% of the month
- Showing the order history
! Availability is a quality of the whole system, not a specific action that someone asks for.

?8 order: Put the journey of a requirement in order.
1. Discover it with the stakeholders
2. Analyze it and resolve contradictions
3. Write it in a way that can be checked
4. Validate it with whoever asked for it
! Validating at the end keeps you from building something that was well written but badly understood.
