---
title: Choosing test cases well
summary: Partitions, boundary values, TDD, test doubles and coverage.
sources: [istqb, tdd, therac]
---
## Partitions and boundary values

A movie ticket is cheaper for people **from 0 to 12 years old**. Testing every age makes no sense. Two techniques help you choose:

- **Equivalence partitioning:** group the values that behave the same way and test one per group. Here: less than 0, from 0 to 12, more than 12.
- **Boundary values:** bugs hide at the edges. Here: −1, 0, 12 and 13.

Four well-chosen numbers cover more than a hundred random ones.

## Black box and white box

- **Black box:** the cases come from what the program **must do**. Partitions and boundaries are black box.
- **White box:** the cases come from the **code**: every line or every decision has to run.

**Coverage** measures how much of the code was executed. Low coverage warns you that testing is missing. High coverage **guarantees nothing**: a test can execute a line without checking its result.

## TDD

Test-driven development repeats three very short steps:

1. **Red:** write a test that fails.
2. **Green:** write the minimum to make it pass.
3. **Refactor:** tidy up the code with the test as a safety net.

## Test doubles

To test a payment you don’t want to charge for real. You use a **double**, like a stunt double in a movie:

- **Stub:** returns prepared answers.
- **Mock:** also checks that it was called as expected.
- **Fake:** a simple version that works, like an in-memory database.

::: case Therac-25, 1985 to 1987
The Therac-25 was a radiation therapy machine controlled by software. There were six known accidents in which patients received doses far higher than prescribed, and several died.

One of the causes was a defect that appeared only if the operator corrected the data **very quickly**. The previous model had physical interlocks that prevented the harm; in this one, that job was entrusted to the software. The operators’ reports were dismissed at first. **Tests must also look for rare combinations of timing and use**, and a critical system needs more than one protection.
:::

=== practice ===
?1 choice: A field accepts ages from 18 to 65. Which group of values tests the boundaries best?
- 20, 30, 40, 50
- 18, 40, 65
* 17, 18, 65, 66
- 0, 100, 1000
! On each side of the edge there is one value that is valid and one that isn’t. That is where a `>` that should have been `>=` hides.

?2 number: A discount applies to purchases of 1 to 10 units. How many equivalence partitions are there for a whole quantity, counting the invalid ones?
= 3 partitions
~ Think of what is before, inside and after the range.
! Less than 1, from 1 to 10, and more than 10. With one value from each group you already have the basic cases.

?3 order: Put the TDD cycle in order.
1. Write a test that fails
2. Write the minimum to make it pass
3. Tidy up the code without breaking the test
! Seeing the test fail first matters: it proves that it really checks something.

?4 match: Match each test double with what it does.
- Stub => Returns prepared answers
- Mock => Checks how it was called
- Fake => Really works, in a simple version
! They are used to isolate what you want to test from what is slow, expensive or dangerous.

?5 choice: A project has 100% line coverage. What does it mean?
- That it has no defects
- That every possible combination of data and paths has been tested
* That each line was executed at least once during the tests
- That the customer accepted the product
! Executing isn’t checking. Coverage is for finding what is missing, not for celebrating.

?6 classify: Black-box or white-box technique?
# Black box: Boundary values | Equivalence partitioning
# White box: Decision coverage | Line coverage
! The difference is where the cases come from: the specification or the code.

?7 choice: What does the Therac-25 teach about protections?
- That software must never control machines
- That testing the normal cases is enough
* That a critical system needs more than one protection
- That operators should get more training and work more slowly
! Physical interlocks were removed by trusting the software, and the first warnings weren’t taken seriously.

?8 fill: The values that are right at the edge of a range are called ___ values.
= Boundary | limit | edge | border
~ It is also the word for the line where one country ends and another begins.
! An off-by-one error (`<` instead of `<=`) only shows up at those values.

?9 number: A test suite executes 170 of the 200 lines of a module. What is the line coverage?
= 85 %
~ Executed lines divided by total lines, times a hundred.
! 170 / 200 = 0.85. The useful question is what is in the 30 lines that nobody executed.
