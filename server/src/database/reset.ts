import { seed } from './seed.js';

async function reset() {
  console.log('Resetting database...');
  await seed();
  console.log('Database reset complete.');
}

reset().catch((err) => {
  console.error('Failed to reset database:', err);
  process.exit(1);
});
