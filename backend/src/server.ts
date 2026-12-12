import 'dotenv/config';
import app from './app.js';
import connectDB from "./config/db.js";

async function start(): Promise<void> {
  await connectDB();
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => console.log(`API listening on port ${port}`));
}

start().catch((error: unknown) => {
  console.error('Failed to start API:', error);
  process.exit(1);
});
