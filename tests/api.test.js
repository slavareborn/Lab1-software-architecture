const request = require('supertest');
const app = require('../app');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

let token;
const testUser = { email: 'test@kpi.edu', password: 'password123' };

beforeAll(async () => {
    await prisma.book.deleteMany();
    await prisma.user.deleteMany();
});

afterAll(async () => {
    await prisma.$disconnect();
});

describe('Authentication & Invariants', () => {
    it('Помилка 400 при невалідному email', async () => {
        const res = await request(app).post('/api/register').send({ email: 'invalid-email', password: '123' });
        expect(res.statusCode).toBe(400);
    });

    it('Успішна реєстрація', async () => {
        const res = await request(app).post('/api/register').send(testUser);
        expect(res.statusCode).toBe(201);
    });

    it('Помилка 409 при дублюванні email', async () => {
        const res = await request(app).post('/api/register').send(testUser);
        expect(res.statusCode).toBe(409);
    });

    it('Успішний логін та отримання токена', async () => {
        const res = await request(app).post('/api/login').send(testUser);
        expect(res.statusCode).toBe(200);
        token = res.body.token;
        expect(token).toBeDefined();
    });
});

describe('CRUD API & Business Rules', () => {
    it('Помилка 401 для неавторизованих', async () => {
        const res = await request(app).get('/api/books');
        expect(res.statusCode).toBe(401);
    });

    it('Помилка 400: Рік видання в майбутньому (Інваріант)', async () => {
        const res = await request(app)
            .post('/api/books')
            .set('Authorization', `Bearer ${token}`)
            .send({ title: 'Future Book', year: 2050 });
        expect(res.statusCode).toBe(400);
    });

    it('Створення книги', async () => {
        const res = await request(app)
            .post('/api/books')
            .set('Authorization', `Bearer ${token}`)
            .send({ title: 'Software Architecture', year: 2024 });
        expect(res.statusCode).toBe(201);
        expect(res.body.title).toBe('Software Architecture');
    });

    it('Отримання 404 для неіснуючого ресурсу', async () => {
        const res = await request(app)
            .get('/api/books/9999')
            .set('Authorization', `Bearer ${token}`);
        expect(res.statusCode).toBe(404);
    });
});