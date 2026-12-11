const app = require('./app');
const env = require('./config/env');
const { pingDatabase } = require('./config/db');

async function startServer() {
  try {
    await pingDatabase();
    console.log('[DB] Connected to MySQL via Prisma ORM');
  } catch (error) {
    console.warn(
      `[DB] Warning: Could not connect to MySQL via Prisma (${error.message}). API will still start.`
    );
  }

  app.listen(env.port, () => {
    console.log(`[Server] Anachi-AI backend running on http://localhost:${env.port}`);
  });
}

startServer();
