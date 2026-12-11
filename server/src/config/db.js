const { PrismaMariaDb } = require('@prisma/adapter-mariadb');
const { PrismaClient } = require('@prisma/client');
const env = require('./env');

const adapter = new PrismaMariaDb(env.databaseUrl);
const prisma = new PrismaClient({ adapter });

async function pingDatabase() {
  await prisma.$connect();
  return true;
}

module.exports = {
  prisma,
  pingDatabase,
};
