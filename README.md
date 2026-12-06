## API Endpoints

| Method | Route | Access |
|---|---|---|
| POST | `/auth/register` | Public (creates a PATRON) |
| POST | `/auth/login` | Public, rate limited (5/min) |
| GET | `/users/profile` | Any logged-in user |
| GET | `/genres`, `/genres/:id` | Public |
| POST / PATCH / DELETE | `/genres`, `/genres/:id` | LIBRARIAN |
| GET | `/books?genreId=&search=&page=&limit=` | Public |
| GET | `/books/:id` | Public |
| POST / PATCH / DELETE | `/books`, `/books/:id` | LIBRARIAN |

Demo accounts (from the seed script, password `Password123!`):
`librarian@library.test` (LIBRARIAN) and `patron@library.test` (PATRON).

Import `docs/postman_collection.json` into Postman and run **Login (Librarian)** first;
it saves the JWT to the `token` variable used by every other request.
