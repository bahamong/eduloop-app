---
title: Testing with a purpose
summary: What a test can and can’t prove, and at which levels testing is done.
sources: [istqb, swebok]
---
Testing isn’t proving that the program works. It is **looking for where it fails**. A test that finds a bug today keeps a person from finding it tomorrow.

## Error, defect and failure

In everyday speech they get mixed up, but they are three things:

- **Error:** a person’s mistake. *Someone wrote `>` instead of `>=`.*
- **Defect:** what that mistake left in the code. It is also called a *bug*.
- **Failure:** what you see when the defect runs. *The 18-year-old isn’t let in.*

## What to know before testing

The ISTQB syllabus sums up seven principles. Four of them change the way you work:

- Tests show that there **are** defects, not that there are none.
- Testing everything is **impossible**: you have to choose.
- Testing **early** saves time and money.
- Defects **cluster**: where one appeared, there are usually more.

## Test levels

| Level | What it tests |
|---|---|
| Unit | A function or class, on its own |
| Integration | That the pieces understand each other |
| System | The complete application |
| Acceptance | That it is useful to whoever asked for it |

::: diagram pyramid
Many unit tests, fast and cheap; few tests of the complete application, slow and more fragile.
:::

## Regression

When you change something, something else that already worked can break. Running the earlier tests again is called **regression testing**. Doing it by hand is tiring; that is why it is automated.

=== practice ===
?1 match: A person wrote `>` instead of `>=`. Match each term with its example.
- Error => The person got mixed up while typing
- Defect => The `>` that stayed in the code
- Failure => An 18-year-old isn’t let in
! A defect can go years without causing failures, until someone uses exactly that case.

?2 choice: All the tests pass. What can be stated?
- That the program has no defects
* That those cases work; there may be defects in others
- That there is no need to test any more
- That the code is well designed and can be published this very day
! Tests show the presence of defects, never their absence.

?3 order: Put the test levels in order, from the smallest piece to the customer’s view.
1. Unit
2. Integration
3. System
4. Acceptance
! The higher you go, the closer it is to real use, but the slower the test and the harder it is to know what failed.

?4 fill: Testing again what already worked after a change is called ___ testing.
= Regression
~ It looks for places where the program went backward.
! It is the best reason to automate: it is repeated with every change.

?5 classify: Which level does each test belong to?
# Unit: That `addVat(100)` returns 119 | That an empty date gives an error
# Integration: That the order is saved in the database | That the payments module understands the bank’s response
# Acceptance: That the store owner can close out the register for the day
! If only one piece takes part, it is a unit test. If there are two that talk to each other, it is an integration test.

?6 choice: Why does the pyramid have more unit tests?
- Because they are the only ones that find the important defects
* Because they are fast and point exactly to what failed
- Because the customer asks for them
- Because they need no maintenance
! A unit test takes milliseconds and points to one function. A test of the whole application takes seconds and can fail for many reasons.

?7 choice: Five defects appeared in the invoices module this week. What does the clustering principle suggest?
- That all the defects in that module have been found
- That the other modules have to be tested
* That it is worth testing that same module more
- That the team has to be replaced
! Defects aren’t spread evenly: where there were several, others are more likely to be found.

?8 fill: The test that checks whether the software is useful to whoever asked for it is the ___ test.
= Acceptance
~ At the end, the customer says “yes, I’ll take it”.
! It is based on the acceptance criteria of the requirements. That is why it pays to write them from the start.
