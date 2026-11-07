## Schema Decisions

### Why `Book` references `Genre`

The library catalog uses a relational design in which each `Book` stores a `genreId` foreign key that references the `Genre` model.

```prisma
model Book {
  id      Int   @id @default(autoincrement())
  genreId Int
  genre   Genre @relation(fields: [genreId], references: [id])
}

model Genre {
  id    Int    @id @default(autoincrement())
  books Book[]
}
```

This approach was chosen instead of embedding genre information directly inside each book record for several reasons:

- **Avoids duplicated data:** A genre such as “Fantasy” is stored once rather than repeated across many book records.
- **Keeps genre data consistent:** If a genre name changes, it can be updated in one place.
- **Supports efficient filtering:** The application can query all Fantasy books by filtering on `genreId`. An index on `Book.genreId` makes this lookup efficient.
- **Preserves referential integrity:** A book cannot point to a genre that does not exist. The `Restrict` delete rule prevents accidental deletion of a genre that still has books.
- **Models the real relationship:** A genre can have many books, while each book belongs to one primary genre. This is naturally represented by a one-to-many relationship.

Embedding genre details directly in `Book` could be reasonable if genres were highly dynamic, book-specific, or rarely reused. In a library catalog, genres are stable categories reused by many titles, so normalization is the better choice.

### Optional: `Review`

The schema also includes an optional `Review` model:

```prisma
model Review {
  id      Int  @id @default(autoincrement())
  rating  Int
  comment String?

  bookId Int
  book   Book @relation(fields: [bookId], references: [id])

  userId Int
  user   User @relation(fields: [userId], references: [id])

  @@unique([bookId, userId])
}
```

A review belongs to exactly one book and one user. The composite unique constraint on `bookId` and `userId` prevents a user from submitting multiple reviews for the same book.

### Prisma versus a document database

One difference between modeling in Prisma and a document database such as MongoDB is that Prisma makes relationships and foreign keys explicit in the schema. In a document database, it is common to embed related data directly inside a document, such as storing genre details inside each book document. With Prisma and PostgreSQL, the `Book` model uses a `genreId` foreign key and a typed relation, which helps enforce consistency and makes queries across related collections more structured.
