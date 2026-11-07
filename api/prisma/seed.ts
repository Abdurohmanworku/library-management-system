import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

const genres = [
  { name: "Fantasy", slug: "fantasy" },
  { name: "Science Fiction", slug: "science-fiction" },
  { name: "Mystery", slug: "mystery" },
  { name: "Non-fiction", slug: "non-fiction" },
  { name: "Historical Fiction", slug: "historical-fiction" },
];

type SeedBook = {
  title: string;
  author: string;
  isbn?: string;
  publishedAt?: string;
  description?: string;
  genreSlug: string;
};

const books: SeedBook[] = [
  {
    title: "The Hobbit",
    author: "J.R.R. Tolkien",
    isbn: "9780547928227",
    publishedAt: "1937-09-21",
    description:
      "Bilbo Baggins joins a company of dwarves on a journey to reclaim their mountain home.",
    genreSlug: "fantasy",
  },
  {
    title: "A Game of Thrones",
    author: "George R. R. Martin",
    isbn: "9780553103540",
    publishedAt: "1996-08-06",
    description:
      "Noble families compete for power in the fictional continent of Westeros.",
    genreSlug: "fantasy",
  },
  {
    title: "The Name of the Wind",
    author: "Patrick Rothfuss",
    isbn: "9780756404741",
    publishedAt: "2007-03-27",
    description:
      "A legendary musician and magician recounts the story of his rise from orphan to hero.",
    genreSlug: "fantasy",
  },
  {
    title: "Dune",
    author: "Frank Herbert",
    isbn: "9780441013593",
    publishedAt: "1965-08-01",
    description:
      "On the desert planet Arrakis, political intrigue surrounds the most valuable substance in the universe.",
    genreSlug: "science-fiction",
  },
  {
    title: "The Martian",
    author: "Andy Weir",
    isbn: "9780553418026",
    publishedAt: "2014-02-11",
    description:
      "An astronaut stranded on Mars must use science and ingenuity to survive.",
    genreSlug: "science-fiction",
  },
  {
    title: "Neuromancer",
    author: "William Gibson",
    isbn: "9780441569595",
    publishedAt: "1984-07-01",
    description:
      "A washed-up computer hacker is hired for one last job in a cyberpunk future.",
    genreSlug: "science-fiction",
  },
  {
    title: "Project Hail Mary",
    author: "Andy Weir",
    isbn: "9780593135204",
    publishedAt: "2021-05-04",
    description:
      "A lone astronaut must save Earth from an existential threat.",
    genreSlug: "science-fiction",
  },
  {
    title: "The Girl with the Dragon Tattoo",
    author: "Stieg Larsson",
    isbn: "9780307454546",
    publishedAt: "2005-09-01",
    description:
      "A journalist and a hacker investigate a wealthy family's dark secrets.",
    genreSlug: "mystery",
  },
  {
    title: "Gone Girl",
    author: "Gillian Flynn",
    isbn: "9780307588364",
    publishedAt: "2012-06-05",
    description:
      "A husband becomes the prime suspect after his wife disappears.",
    genreSlug: "mystery",
  },
  {
    title: "The Silent Patient",
    author: "Alex Michaelides",
    isbn: "9781250301697",
    publishedAt: "2019-02-05",
    description:
      "A psychotherapist tries to understand why a woman stopped speaking after a violent crime.",
    genreSlug: "mystery",
  },
  {
    title: "Sapiens: A Brief History of Humankind",
    author: "Yuval Noah Harari",
    isbn: "9780062316097",
    publishedAt: "2011-01-01",
    description:
      "An exploration of how humans came to dominate the planet.",
    genreSlug: "non-fiction",
  },
  {
    title: "Thinking, Fast and Slow",
    author: "Daniel Kahneman",
    isbn: "9780374533557",
    publishedAt: "2011-10-25",
    description:
      "A study of the two systems that shape human judgment and decision-making.",
    genreSlug: "non-fiction",
  },
  {
    title: "The Body: A Guide for Occupants",
    author: "Bill Bryson",
    isbn: "9780385539215",
    publishedAt: "2019-10-15",
    description:
      "An accessible tour of human anatomy, health, and biology.",
    genreSlug: "non-fiction",
  },
  {
    title: "The Book Thief",
    author: "Markus Zusak",
    isbn: "9780375842207",
    publishedAt: "2005-09-01",
    description:
      "A young girl shares books and stories during Nazi Germany.",
    genreSlug: "historical-fiction",
  },
  {
    title: "All the Light We Cannot See",
    author: "Anthony Doerr",
    isbn: "9781476746586",
    publishedAt: "2014-05-06",
    description:
      "The lives of a blind French girl and a German soldier intersect during World War II.",
    genreSlug: "historical-fiction",
  },
  {
    title: "The Nightingale",
    author: "Kristin Hannah",
    isbn: "9780312577460",
    publishedAt: "2015-02-03",
    description:
      "Two sisters resist German occupation in France during World War II.",
    genreSlug: "historical-fiction",
  },
];

async function main() {
  console.log("Seeding library data...");

  const genreBySlug = new Map<string, number>();

  for (const genre of genres) {
    const createdGenre = await prisma.genre.upsert({
      where: { slug: genre.slug },
      update: { name: genre.name },
      create: genre,
    });

    genreBySlug.set(genre.slug, createdGenre.id);
  }

  for (const book of books) {
    const genreId = genreBySlug.get(book.genreSlug);

    if (!genreId) {
      throw new Error(`Missing genre: ${book.genreSlug}`);
    }

    await prisma.book.upsert({
      where: {
        isbn: book.isbn ?? "",
      },
      update: {
        title: book.title,
        author: book.author,
        publishedAt: book.publishedAt ? new Date(book.publishedAt) : null,
        description: book.description ?? null,
        genreId,
      },
      create: {
        title: book.title,
        author: book.author,
        isbn: book.isbn,
        publishedAt: book.publishedAt ? new Date(book.publishedAt) : null,
        description: book.description,
        genreId,
      },
    });
  }

  const librarian = await prisma.user.upsert({
    where: { email: "librarian@library.test" },
    update: {},
    create: {
      email: "librarian@library.test",
      name: "Library Librarian",
      role: Role.LIBRARIAN,
    },
  });

  const patron = await prisma.user.upsert({
    where: { email: "patron@library.test" },
    update: {},
    create: {
      email: "patron@library.test",
      name: "Example Patron",
      role: Role.PATRON,
    },
  });

  const dune = await prisma.book.findUniqueOrThrow({
    where: { isbn: "9780441013593" },
  });

  await prisma.review.upsert({
    where: {
      bookId_userId: {
        bookId: dune.id,
        userId: patron.id,
      },
    },
    update: {
      rating: 5,
      comment:
        "A foundational science-fiction novel with an unforgettable setting.",
    },
    create: {
      bookId: dune.id,
      userId: patron.id,
      rating: 5,
      comment:
        "A foundational science-fiction novel with an unforgettable setting.",
    },
  });

  console.log(`Seeded ${books.length} books across ${genres.length} genres.`);
  console.log(`Created users: ${librarian.email}, ${patron.email}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });