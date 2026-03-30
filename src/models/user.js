// src/models/user.js
const prisma = require('../prisma');
const bcrypt = require('bcrypt');

const SAFE_USER_SELECT = {
    id: true,
    email: true,
    pseudo: true,
    role: true,
    createdAt: true,
    updatedAt: true,
};

async function createUser({ email, pseudo, password, role = 'user' }) {
    const hashed = await bcrypt.hash(password, 10);
    return prisma.user.create({
        data: { email, pseudo, password: hashed, role },
        select: SAFE_USER_SELECT,
    });
}

async function getUserByEmail(email) {
    return prisma.user.findUnique({ where: { email } });
}

async function listUsers() {
    return prisma.user.findMany({ select: SAFE_USER_SELECT });
}

module.exports = { createUser, getUserByEmail, listUsers, SAFE_USER_SELECT };