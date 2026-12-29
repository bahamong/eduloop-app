---
title: Refactoring and integrating without fear
summary: Technical debt, complexity, continuous integration and error handling.
sources: [fowler, ci, mccabe, heartbleed]
---
## Refactoring

Refactoring is changing the structure of the code **without changing what it does**. It isn’t rewriting or adding features. It is small steps: changing a name, extracting a function, removing a copy.

The condition is having **tests** that warn you if something broke. Without them it isn’t refactoring, it is gambling.

## Smells and technical debt

A **smell** is a sign that something is wrong: a function of 300 lines, seven parameters, the same `if` repeated everywhere.

**Technical debt** is the extra work you leave for later when you choose the quick solution. Like any debt, it can make sense if it is taken on deliberately and paid back. If nobody writes it down, interest is charged on every change.

## Measuring complexity

**Cyclomatic complexity**, by Thomas McCabe, counts the independent paths of a function. A simple way to calculate it: **decisions + 1**.

```
function shipping(weight, express)
  if weight > 20  → reject       (1)
  if express      → charge 15    (2)
  if weight > 5   → charge 10    (3)
  charge 5
```

It has 3 decisions, so its complexity is 4. That is also the number of tests needed to go through each independent path.

## Continuous integration

Integrating is joining your work with everyone else’s. If it is done once a month, it hurts. **Continuous integration** proposes doing it **at least once a day**, with a machine that builds and runs the tests on every change. If something fails, fixing it comes first.

::: case Heartbleed, 2014
OpenSSL protects a large part of the connections on the Internet. One function received a message and its length, and returned that same amount of data. **It didn’t check that the length was true.** Lying was enough to receive up to 64 KB of the server’s memory, possibly with keys and passwords in it.

The fix in version 1.0.1g consisted of checking the bounds. **Never trust data that comes from outside.**
:::

=== practice ===
?1 choice: Which of these actions is refactoring?
- Adding payment by bank transfer
- Correcting a total that was calculated wrong
* Extracting a function from a very long one without changing the result
- Rewriting the application in another language
! Refactoring improves the shape and leaves the behavior alone. The tests keep passing without being touched.

?2 number: A function has 2 `if` statements and 1 `while` loop, and no other decisions. What is its cyclomatic complexity?
= 4
~ Decisions plus one. A loop is a decision too.
! 3 decisions + 1 = 4 independent paths.

?3 fill: The extra work left for later by choosing the quick solution is called ___ debt.
= Technical | tech
~ It is a comparison with money, applied to code.
! Writing it down in the backlog is the difference between a decision and an oversight.

?4 order: Put the steps for refactoring safely in order.
1. Check that the tests pass
2. Make a small change
3. Run the tests again
4. Save a commit
! Small steps let you go back right away if something stops working.

?5 choice: Which mistake made Heartbleed possible?
- A password written in the code
- An old encryption algorithm
* Not checking the length sent by the other side
- A server that had gone several years without updates
! The program believed data that came from outside and read memory it shouldn’t have.

?6 classify: Is it a code smell or a good practice?
# Smell: A function of 300 lines | The same if copied in eight places | Seven parameters in a row
# Good practice: Validating data that comes from outside | Integrating every day
! A smell isn’t always a mistake, but it tells you where to look first.

?7 choice: The team merges its work once a month, and each merge takes three days. What does continuous integration propose?
- Merging every three months, to suffer fewer times
- Having a single expert take care of all the merges of the whole team
* Merging small steps at least once a day, with automated tests
- Giving up branches forever
! Small differences almost never clash. And if something fails, you only have to look at today’s changes.

?8 number: A function has a cyclomatic complexity of 7. How many decisions does it contain?
= 6 decisions
~ Use the same rule the other way around.
! 7 − 1 = 6. If the number keeps growing, it is a good idea to split the function.
