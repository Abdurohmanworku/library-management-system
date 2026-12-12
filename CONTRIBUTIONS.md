# Contributions

Each entry is written by the team member it describes, and every claim can be checked with:

```bash
git shortlog -sn --all                       # commits per author
git log --author="<name>" --oneline          # that person's commits
git log --author="<name>" --stat             # files they changed
```



---

## `<Full name>` (GitHub: `<username>`)

**Role:** `<e.g. Backend lead / Frontend lead / Full-stack>`

**What I built**
- `<e.g. The Prisma schema and migrations for User, Genre, Book, BorrowRequest, Space and Booking (api/prisma/)>`
- `<e.g. Auth: register/login endpoints, bcrypt hashing, JWT strategy, RolesGuard (api/src/auth/)>`
- `<e.g. Borrow-request workflow and the pure calculateFine function with its tests (api/src/borrow-requests/)>`
- `<e.g. Booking conflict check inside a Serializable transaction (api/src/bookings/)>`

**What I learned / a decision I'm proud of**
`<one or two sentences, e.g. why the overlap check and the insert must share a transaction>`

**Commits:** `<number>`  ·  **Pull requests:** `<number>`

---

## `<Full name>` (GitHub: `<username>`)

**Role:** `<role>`

**What I built**
- `<e.g. Catalog UI: BookGrid, BookCard, debounced SearchBar, genre filter, loading/error/empty states (client/src/components/)>`
- `<e.g. ReadingListContext reducer with localStorage persistence and guest-list merge on login>`
- `<e.g. Admin pages for borrow requests and bookings>`

**What I learned / a decision I'm proud of**
`<...>`

**Commits:** `<number>`  ·  **Pull requests:** `<number>`

---

## Shared work

`<e.g. Capstone idea and SDG alignment, README, deployment and debugging sessions: done together.>`