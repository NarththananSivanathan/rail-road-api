const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const prisma = require('../src/prisma');

require("dotenv").config();

async function upsertUser({ email, pseudo, password, role }) {
    const hash = await bcrypt.hash(password, 10);
    return prisma.user.upsert({
        where: { email },
        update: { pseudo, role, password: hash },
        create: { email, pseudo, role, password: hash },
        select: { id: true, email: true, role: true, pseudo: true },
    });
}

async function main() {
    console.log('Seeding…');
    if (!process.env.PASSWORD_ADMIN || !process.env.PASSWORD_EMPLOYEE || !process.env.PASSWORD_USER) {
        throw new Error('Les variables d\'environnement PASSWORD_ADMIN, PASSWORD_EMPLOYEE et PASSWORD_USER doivent être définies.');
    }

    // 1) Utilisateurs (admin, employee, user)
    const admin = await upsertUser({
        email: 'admin2@example.com',
        pseudo: 'admin2',
        password: process.env.PASSWORD_ADMIN,
        role: 'admin',
    });

    const employee = await upsertUser({
        email: 'employee@example.com',
        pseudo: 'employee',
        password: process.env.PASSWORD_EMPLOYEE,
        role: 'employee',
    });

    const user = await upsertUser({
        email: 'user@example.com',
        pseudo: 'user',
        password: process.env.PASSWORD_USER,
        role: 'user',
    });

    console.log('Users =>', { admin, employee, user });

    // 2) Gares (2 gares par défaut)
    const stParis = await prisma.trainStation.upsert({
        where: { name: 'Paris Nord' },
        update: { open_hour: '05:00', close_hour: '23:30' },
        create: { name: 'Paris Nord', open_hour: '05:00', close_hour: '23:30' },
        select: { id: true, name: true },
    });

    const stTest = await prisma.trainStation.upsert({
        where: { name: 'Test Heure' },
        update: { open_hour: '08:00', close_hour: '20:00' },
        create: { name: 'Test Heure', open_hour: '08:00', close_hour: '20:00' },
        select: { id: true, name: true },
    });

    console.log('Stations =>', { stParis, stTest });

    // 3) Un train (unique par nom)
    const train = await prisma.train.upsert({
        where: { name: 'TGV 7000' },
        update: {
            time_of_departure: new Date('2030-12-20T10:00:00.000Z'),
            startStationId: stParis.id,
            endStationId: stTest.id,
        },
        create: {
            name: 'TGV 7000',
            time_of_departure: new Date('2030-12-20T10:00:00.000Z'),
            startStationId: stParis.id,
            endStationId: stTest.id,
        },
        select: { id: true, name: true, time_of_departure: true },
    });

    console.log('Train =>', train);

    // 4) Une réservation de ce train pour l'user "
    const existing = await prisma.booking.findFirst({
        where: { userId: user.id, trainId: train.id },
        select: { id: true, code: true },
    });

    if (!existing) {
        const booking = await prisma.booking.create({
            data: {
                code: uuidv4(),
                status: 'valid',
                userId: user.id,
                trainId: train.id,
            },
            select: { id: true, code: true, status: true },
        });
        console.log('Booking =>', booking);
    } else {
        console.log('Booking déjà présent =>', existing);
    }

    console.log('Seed terminé');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
