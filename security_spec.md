# Usama Motors & Rent a Car — Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: No collection or subcollection is accessible unless explicitly permitted.
2. **Fleet Integrity**: Public visitors may read (`get`, `list`) `vehicles`. Only verified `admin` or `staff` users (`status == 'active'`) may create, update, or delete vehicles. Every vehicle requires bounded fields, valid enum values, and `ownerId == request.auth.uid` on creation. Uploaded image data URLs or paths are bounded to <= 250,000 characters.
3. **RBAC Anti-Escalation**: Users can create their own profile at `/users/{userId}` only when `userId == request.auth.uid`, `email_verified == true`, and `role == 'customer'` (unless the user is the bootstrapped admin email `mehararif210@gmail.com`). Users can only update their own `displayName`, `phone`, and `updatedAt` — they can NEVER self-modify `role`, `status`, or `permissions`. Only `isAdmin()` can assign or revoke roles.
4. **PII Isolation on Bookings**: `/users/{userId}` and `/bookings/{bookingId}` contain PII (`phone`, `pickupLocation`, `destination`). Public booking creation is strictly schema-validated with `status == 'Pending'` and server timestamps, and read/list/update/delete operations on bookings are restricted exclusively to verified `admin`/`staff` or the matching verified booking owner.
5. **Booking Lifecycle**: Bookings transition through `'Pending'`, `'Confirmed'`, `'Completed'`, and `'Cancelled'`. Once `'Completed'` or `'Cancelled'`, only an admin can reopen or alter a booking.
6. **Notification Scoping**: Verified users can read/list notifications where `resource.data.recipientUid == request.auth.uid`, and can only update `read` and `updatedAt`. Staff/Admins can read/list/update `targetScope == 'admin'` notifications.
7. **Temporal Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update; `createdAt` and `ownerId`/`userId`/`uid` are immutable after creation.
8. **Immutable Audit Logs**: `audit_logs` are append-only for verified staff/admins and cannot be updated or deleted by anyone.
