import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
    await prisma.book.createMany({
        data: [
            { title: 'The Hobbit', author: 'J.R.R. Tolkien', price: 12.99, stock: 10, description: 'A fantasy novel about a hobbit' },
            { title: 'The Lord of the Rings', author: 'J.R.R. Tolkien', price: 24.99, stock: 5, description: 'Epic fantasy trilogy' },
            { title: 'Dune', author: 'Frank Herbert', price: 14.99, stock: 8, description: 'Science fiction masterpiece' },
            { title: 'Foundation', author: 'Isaac Asimov', price: 11.99, stock: 15, description: 'Classic sci-fi series' },
            { title: 'Neuromancer', author: 'William Gibson', price: 10.99, stock: 3, description: 'Cyberpunk pioneer novel' },
            { title: 'The Name of the Wind', author: 'Patrick Rothfuss', price: 16.99, stock: 7, description: 'Fantasy adventure' },
            { title: 'Ender\'s Game', author: 'Orson Scott Card', price: 9.99, stock: 12, description: 'Sci-fi classic about a child prodigy' },
        ],
    });
    console.log('Seeded 7 books');
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
