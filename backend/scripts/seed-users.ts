import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/user.model.js';
import type { UserRole } from '../src/models/user.model.js';

const demoUsers: Array<{
  name: string;
  username: string;
  email: string;
  password: string;
  role: UserRole;
}> = [
  { name: 'Alice', username: 'alice', email: 'alice@example.com', password: 'AliceDemo!2026', role: 'Admin' },
  { name: 'Bob', username: 'bob', email: 'bob@example.com', password: 'BobDemo!2026', role: 'Editor' },
  { name: 'Charlie', username: 'charlie', email: 'charlie@example.com', password: 'CharlieDemo!2026', role: 'Editor' },
  { name: 'David', username: 'david', email: 'david@example.com', password: 'DavidDemo!2026', role: 'Viewer' },
];

async function seedUsers(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed demo users in production');
  }

  await connectDB();
  for (const seed of demoUsers) {
    let user = await User.findOne({ email: seed.email });
    if (!user) user = new User({ email: seed.email });

    user.name = seed.name;
    user.username = seed.username;
    user.email = seed.email;
    user.password = seed.password;
    user.role = seed.role;
    await user.save();
    console.log(`Seeded ${user.name} (${user.role})`);
  }
}

try {
  await seedUsers();
} catch (error) {
  console.error('User seeding failed:', error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
