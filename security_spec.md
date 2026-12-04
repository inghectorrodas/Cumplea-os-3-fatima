# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Path & ID Integrity**: Every document in `/guests/{guestId}` must have a valid `guestId` matching `^[a-zA-Z0-9_\-]+$` (1 to 128 chars), and `incoming().id == guestId`.
2. **Event Scope Invariant**: Every document in `/guests/{guestId}` must belong to `eventId == 'fatima-belen-3anos'`, and `allow list` enforces `resource.data.eventId == 'fatima-belen-3anos'`.
3. **Strict Schema & Volumetric Bounds**:
   - Required keys: `id`, `eventId`, `group`, `orderNumber`, `name`, `phone`, `adults`, `boys`, `girls`, `unspecifiedKids`, `status`.
   - Allowed optional keys: `notes`, `confirmedAt`, `deleted`.
   - `adults`, `boys`, `girls`, `unspecifiedKids` must be integers between `0` and `50`.
   - `status` must be one of `'pending'`, `'confirmed'`, or `'declined'`.
4. **Immutable Core Fields on Update**: `id` and `eventId` cannot be altered after creation (`incoming().id == existing().id && incoming().eventId == existing().eventId`).

## 2. The "Dirty Dozen" Payloads
1. **Shadow Field Injection**: Adding `isAdmin: true` to `/guests/guest-1` -> `PERMISSION_DENIED`.
2. **ID Mismatch**: Writing `id: "guest-2"` to `/guests/guest-1` -> `PERMISSION_DENIED`.
3. **Oversized Document ID**: Writing to `/guests/` with a 200-char ID -> `PERMISSION_DENIED`.
4. **Invalid Event Scope**: Creating `/guests/guest-1` with `eventId: "other-event"` -> `PERMISSION_DENIED`.
5. **Negative Count Poisoning**: Setting `adults: -5` -> `PERMISSION_DENIED`.
6. **Excessive Count Poisoning**: Setting `boys: 9999` -> `PERMISSION_DENIED`.
7. **Invalid Status Enum**: Setting `status: "hacked"` -> `PERMISSION_DENIED`.
8. **Oversized Name String**: Setting `name` to a 500-char string (`> 140`) -> `PERMISSION_DENIED`.
9. **Oversized Notes String**: Setting `notes` to a 2000-char string (`> 500`) -> `PERMISSION_DENIED`.
10. **Type Confusion on Numeric Field**: Setting `girls: "two"` -> `PERMISSION_DENIED`.
11. **Missing Required Field**: Creating a guest without `status` or `phone` -> `PERMISSION_DENIED`.
12. **Unscoped List Query**: Attempting to list documents where `eventId != 'fatima-belen-3anos'` -> `PERMISSION_DENIED`.
