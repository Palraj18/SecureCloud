require('dotenv').config();

const connectDatabase = require('./server/config/database');

const port = Number(process.env.PORT) || 3000;

async function startServer() {
  try {
    if (!process.env.SESSION_SECRET) {
      throw new Error('SESSION_SECRET is not configured');
    }

    const app = require('./server/app');
    await connectDatabase();

    app.listen(port, () => {
      console.log(`SecureCloud server is running on port ${port}`);
    });
  } catch (error) {
    console.error('MongoDB connection failed');
    process.exitCode = 1;
  }
}

startServer();