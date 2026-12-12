## Borrowing, Fines & Space Booking

### Schema decisions
- **One `BorrowRequest` row per book.** A reading list with 3 books becomes 3 requests, so each loan has its own status, due date, return date and fine. Creating them happens in one transaction, so it is all or nothing.
- **Status lifecycle (`BorrowStatus`).** `PENDING → APPROVED → RETURNED`, or `PENDING → REJECTED`. The service rejects any other transition. `APPROVED` means the book is checked out.
- **Stock stays correct.** Approving decrements `Book.availableCopies` with a conditional update (`availableCopies > 0`), so the last copy cannot be handed out twice. Returning increments it again.
- **`fineAmount` is a `Decimal(8,2)`**, not a float, because it is money. It is calculated by the pure function `calculateFine(dueDate, returnDate, ratePerDay)`: returning on the due date is free; each full calendar day late adds the daily rate (default 0.50, set with `FINE_RATE_PER_DAY`; loan length with `LOAN_PERIOD_DAYS`, default 14).
- **`Booking` stores real timestamps** (`startTime`, `endTime`) for a `Space`. The client sends ISO timestamps so timezones are unambiguous.
- **Conflict check.** Two bookings overlap when each starts before the other ends. `POST /bookings` runs `findFirst` for a confirmed booking in the same space with `startTime < newEnd` and `endTime > newStart`, and throws `ConflictException` (409) if one exists. The check and the insert run in one Serializable transaction, so simultaneous requests for the same slot cannot both succeed. An index on `(spaceId, startTime, endTime)` keeps the lookup fast.
- **Deleting is protected.** `onDelete: Restrict` on `BorrowRequest.book` and `Booking.space` means a book or space with history cannot be deleted by accident.

### Endpoints
| Method | Route | Access |
|---|---|---|
| POST | `/borrow-requests` body `{ "bookIds": [1,2] }` | Logged in |
| GET | `/borrow-requests/mine` | Logged in |
| GET | `/borrow-requests?status=PENDING` | LIBRARIAN |
| PATCH | `/borrow-requests/:id` body `{ "status": "APPROVED" \| "REJECTED" \| "RETURNED" }` | LIBRARIAN |
| GET | `/spaces`, `/spaces/:id` | Public |
| POST | `/bookings` body `{ spaceId, startTime, endTime, purpose? }` | Logged in |
| GET | `/bookings/mine` | Logged in |
| GET | `/bookings?spaceId=&status=` | LIBRARIAN |
| PATCH | `/bookings/:id/cancel` | Owner or LIBRARIAN |

Admin screens: `/admin/borrow-requests` and `/admin/bookings` (librarians only).

### Run the tests
```bash
cd api
npm test
```