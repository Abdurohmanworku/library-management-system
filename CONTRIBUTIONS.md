# Contributions

Each entry is written by the team member it describes, and every claim can be checked with:

```bash
git shortlog -sn --all                       # commits per author
git log --author="<name>" --oneline          # that person's commits
git log --author="<name>" --stat             # files they changed
```



---

## `<Full name>` (GitHub: `<username>`)

**Role:** `< Backend lead / Frontend lead / Full-stack>`

**What I built**
- `< The Prisma schema and migrations for User, Genre, Book, BorrowRequest, Space and Booking (api/prisma/)>`
- `< Auth: register/login endpoints, bcrypt hashing, JWT strategy, RolesGuard (api/src/auth/)>`
- `< Borrow-request workflow and the pure calculateFine function with its tests (api/src/borrow-requests/)>`
- `< Booking conflict check inside a Serializable transaction (api/src/bookings/)>`

**What I learned / a decision I'm proud of**
`< why the overlap check and the insert must share a transaction>`

**Commits:** `<20>`  ·

---




