# Security Specification - Hostel Khata

## Data Invariants
1. A user profile MUST match their actual Google Authentication UID.
2. Expenses MUST have a positive amount.
3. The `paidBy` field in an expense MUST match a valid user in the `users` collection (during creation, it must match the authenticated user).
4. `createdAt` must be server-generated.

## The Dirty Dozen Payloads (Rejection Targets)
1. **Identity Spoofing**: Creating a user profile with a different UID than `request.auth.uid`.
2. **Amount Poisoning**: Negative amount in expense.
3. **Ghost Fields**: Adding `isVerified: true` to a user profile to bypass future checks.
4. **ID Poisoning**: Using a 1MB string as an expense ID.
5. **PII Leak**: Non-member attempting to list the `users` collection.
6. **Self-Promotion**: Updating an `isAdmin` field (if we had one) in own profile.
7. **Expense Hijacking**: User A editing User B's expense.
8. **Orphaned Expense**: Creating an expense where `paidBy` doesn't exist.
9. **Timestamp Spoofing**: Setting `createdAt` to a date in the past.
10. **Resource Exhaustion**: Sending 10,000 participants in a single expense (though we use equal split among all users, so we check total user count).
11. **Shadow Update**: Adding a field `balance: 1000000` to a user profile.
12. **Blanket Read Attack**: Unauthenticated user trying to get `expenses`.

## Firestore Test Plan
Tests will verify that these payloads return `PERMISSION_DENIED`.
