# Security Specification for Pokémon KDPZ Market

This document describes the data invariants, validation rules, and threat vectors for the KDPZ Market application database collections.

## 1. Core Data Invariants

### Users Collection (`/users/{userId}`)
- **Invariant:** A user document's ID must match the underlying `request.auth.uid`.
- **Validation:** Creation of user must default to the `'customer'` role. No self-escalation.
- **Access Control:** User profiles are read/write by the owner, or read by admins.

### Wishlists Collection (`/wishlists/{userId}`)
- **Invariant:** A user can only access/modify their own wishlist tracking document.
- **Validation:** The document ID must match the parent user ID.

### Products Collection (`/products/{productId}`)
- **Invariant:** Products can be searched/viewed by anyone, but stock decrement is permitted via order creation by authenticated users, while catalog adjustments (description, price, name, sets) are exclusively for admins.
- **Validation:** Size of fields must be constrained. `price` and `stock` must be non-negative.

### Orders Collection (`/orders/{orderId}`)
- **Invariant:** Orders cannot be created with a mismatching parent userId.
- **Validation:** Items array must be bounded. `totalAmount` must be non-negative.

### Highlights & News Collections (`/highlights/{id}`, `/news/{id}`)
- **Invariant:** Public read access, admin-only write access.

---

## 2. The "Dirty Dozen" Payload Threat Board

| Payload ID | Target Path | Description / Threat Target | Expected Result |
|---|---|---|---|
| P-01 | `/users/attackerId` | Attacker tries to set role to `'admin'` on creation. | **PERMISSION_DENIED** |
| P-02 | `/users/victimId` | Attacker tries to update victim's profile email. | **PERMISSION_DENIED** |
| P-03 | `/wishlists/victimId` | Attacker tries to read victim's wishlist. | **PERMISSION_DENIED** |
| P-04 | `/wishlists/victimId` | Attacker tries to write into victim's wishlist. | **PERMISSION_DENIED** |
| P-05 | `/products/cardRef` | Unauthenticated user tries to add a new Pokémon card. | **PERMISSION_DENIED** |
| P-06 | `/products/cardRef` | Customer tries to change price of a Pokémon card to $1. | **PERMISSION_DENIED** |
| P-07 | `/orders/orderRef` | Attacker posts an order with `userId` referring to a victim. | **PERMISSION_DENIED** |
| P-08 | `/orders/orderRef` | Attacker queries order history without specifying their user filter. | **PERMISSION_DENIED** |
| P-09 | `/highlights/hRef` | Standard user tries to forge a fake pack pull highlight. | **PERMISSION_DENIED** |
| P-10 | `/news/newsRef` | Standard user tries to post a fake discount update. | **PERMISSION_DENIED** |
| P-11 | `/products/cardRef` | Standard user tries to upload an infinite string in product fields. | **PERMISSION_DENIED** |
| P-12 | `/users/attackerId` | Attacker signs up with verification token email unverified but matches admin domain. | **PERMISSION_DENIED** |

---

## 3. Test Runner Design

Under the test framework, we will ensure that these 12 malicious operations are rejected by the Firestore Rules Engine, and valid actions are fully allowed.
