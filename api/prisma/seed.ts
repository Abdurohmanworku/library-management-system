import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const catalog: Record<
  string,
  {
    description: string;
    books: { title: string; author: string; isbn: string; year: number; copies: number; description: string }[];
  }
> = {
  'Science Fiction': {
    description: 'Speculative stories about science, technology and the future.',
    books: [
      { title: 'Dune', author: 'Frank Herbert', isbn: '9780441013593', year: 1965, copies: 4, description: 'A desert planet, a prophecy and the politics of spice.' },
      { title: 'Neuromancer', author: 'William Gibson', isbn: '9780441569595', year: 1984, copies: 2, description: 'The novel that defined cyberpunk.' },
      { title: 'Foundation', author: 'Isaac Asimov', isbn: '9780553293357', year: 1951, copies: 3, description: 'A mathematician predicts the fall of a galactic empire.' },
      { title: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin', isbn: '9780441478125', year: 1969, copies: 2, description: 'An envoy visits a world without fixed gender.' },
      { title: 'Snow Crash', author: 'Neal Stephenson', isbn: '9780553380958', year: 1992, copies: 3, description: 'A pizza-delivering hacker meets the metaverse.' },
    ],
  },
  Mystery: {
    description: 'Crime, detection and suspense.',
    books: [
      { title: 'Murder on the Orient Express', author: 'Agatha Christie', isbn: '9780062693662', year: 1934, copies: 3, description: 'Hercule Poirot investigates a murder on a snowbound train.' },
      { title: 'The Hound of the Baskervilles', author: 'Arthur Conan Doyle', isbn: '9780486282145', year: 1902, copies: 2, description: 'Sherlock Holmes confronts a legendary spectral hound.' },
      { title: 'Gone Girl', author: 'Gillian Flynn', isbn: '9780307588371', year: 2012, copies: 4, description: 'A wife disappears and her husband becomes the suspect.' },
      { title: 'The Girl with the Dragon Tattoo', author: 'Stieg Larsson', isbn: '9780307949486', year: 2005, copies: 2, description: 'A journalist and a hacker unravel a decades-old disappearance.' },
      { title: 'And Then There Were None', author: 'Agatha Christie', isbn: '9780062073488', year: 1939, copies: 3, description: 'Ten strangers on an island, and one by one they die.' },
    ],
  },
  Fantasy: {
    description: 'Magic, quests and imagined worlds.',
    books: [
      { title: 'The Hobbit', author: 'J.R.R. Tolkien', isbn: '9780547928227', year: 1937, copies: 5, description: 'Bilbo Baggins joins a company of dwarves to reclaim a treasure.' },
      { title: 'A Wizard of Earthsea', author: 'Ursula K. Le Guin', isbn: '9780547773742', year: 1968, copies: 2, description: 'A young mage must face the shadow he unleashed.' },
      { title: 'The Name of the Wind', author: 'Patrick Rothfuss', isbn: '9780756404741', year: 2007, copies: 3, description: 'The legendary Kvothe tells his own story.' },
      { title: 'Mistborn: The Final Empire', author: 'Brandon Sanderson', isbn: '9780765311788', year: 2006, copies: 3, description: 'A heist crew plots to overthrow an immortal tyrant.' },
    ],
  },
  'Non-Fiction': {
    description: 'History, science and true stories.',
    books: [
      { title: 'Sapiens', author: 'Yuval Noah Harari', isbn: '9780062316110', year: 2011, copies: 4, description: 'A brief history of humankind.' },
      { title: 'Educated', author: 'Tara Westover', isbn: '9780399590504', year: 2018, copies: 2, description: 'A memoir of growing up off-grid and finding education.' },
      { title: 'A Brief History of Time', author: 'Stephen Hawking', isbn: '9780553380163', year: 1988, copies: 3, description: 'Cosmology for the general reader.' },
      { title: 'The Immortal Life of Henrietta Lacks', author: 'Rebecca Skloot', isbn: '9781400052189', year: 2010, copies: 2, description: 'The story behind the HeLa cells.' },
    ],
  },
};

async function main() {
  // upsert keeps the seed idempotent: safe to run repeatedly
  // Demo accounts. Password for both: Password123!
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const users = [
    { email: 'librarian@library.test', name: 'Lena Librarian', role: Role.LIBRARIAN, password: passwordHash },
    { email: 'patron@library.test', name: 'Paul Patron', role: Role.PATRON, password: passwordHash },
  ];
  const createdUsers = [];
  for (const u of users) {
    createdUsers.push(
      await prisma.user.upsert({ where: { email: u.email }, update: {}, create: u }),
    );
  }

  const spaces = [
    { name: 'Study Room A', capacity: 4, description: 'Quiet room with a whiteboard.' },
    { name: 'Study Room B', capacity: 4, description: 'Quiet room near the windows.' },
    { name: 'Group Meeting Room', capacity: 10, description: 'Projector and conference table.' },
    { name: 'Quiet Reading Zone', capacity: 20, description: 'Silent shared reading area.' },
    { name: 'Computer Lab', capacity: 12, description: 'Workstations with internet access.' },
  ];
  for (const space of spaces) {
    await prisma.space.upsert({ where: { name: space.name }, update: {}, create: space });
  }

  let bookCount = 0;
  const firstBookIds: number[] = [];
  for (const [name, { description, books }] of Object.entries(catalog)) {
    const genre = await prisma.genre.upsert({
      where: { name },
      update: { description },
      create: { name, description },
    });

    for (const b of books) {
      const book = await prisma.book.upsert({
        where: { isbn: b.isbn },
        update: {},
        create: {
          title: b.title,
          author: b.author,
          isbn: b.isbn,
          description: b.description,
          publishedYear: b.year,
          totalCopies: b.copies,
          availableCopies: b.copies,
          genreId: genre.id,
        },
      });
      if (bookCount === 0 || firstBookIds.length < 2) firstBookIds.push(book.id);
      bookCount++;
    }
  }

  // Stretch: a couple of sample reviews
  const patron = createdUsers[1];
  await prisma.review.upsert({
    where: { bookId_userId: { bookId: firstBookIds[0], userId: patron.id } },
    update: {},
    create: { bookId: firstBookIds[0], userId: patron.id, rating: 5, comment: 'A masterpiece.' },
  });

  console.log(`Seeded ${Object.keys(catalog).length} genres, ${bookCount} books, ${users.length} users.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());