# Security Spec for SafeRoute Application

## 1. Data Invariants
1. A user's profile can only be read, created, or updated by the verified owner.
2. Emergency contacts under `/users/{userId}/contacts/{contactId}` and custom routes under `/users/{userId}/routes/{routeId}` must only be read, created, or changed by the same authenticated user `{userId}`.
3. Users cannot write fields of other users' domains.
4. Document IDs during creation must be valid alphanumeric formats, preventing ID spoofing or resource poisoning.
5. All system updates (e.g., timestamps) must align with `request.time`.

## 2. The "Dirty Dozen" Payloads
The following payloads will be blocked by Firestore security rules:
- **Payload 1**: Creating a profile where `userId` belongs to another person.
- **Payload 2**: Injecting a massive string (1MB) as user name or addresses.
- **Payload 3**: Modifying immutable timestamps like `createdAt`.
- **Payload 4**: Bypassing format checks by placing non-alphanumeric IDs.
- **Payload 5**: Accessing profiles of other users while authenticated.
- **Payload 6**: Deleting contacts or routes belonging to other users.
- **Payload 7**: Bypassing type checking by sending numeric age as an array.
- **Payload 8**: Overriding `bloodType` with an unregistered enum value.
- **Payload 9**: Sending a custom SOS message template without a length limits check.
- **Payload 10**: Attempting an unauthenticated profile read.
- **Payload 11**: Placing nested fields that mimic shadow admin concepts.
- **Payload 12**: Issuing generic unbounded list queries without user scoping.

## 3. Test Cases (TDD Outlines)
- Tests verify `allow get` rejects non-owner reads.
- Tests verify `allow create` enforces exact field counts and server-provided timestamps.
- Tests verify string boundaries (e.g., name size limits).
