import { db } from '../db/client.js';
import { leads } from '../db/schema.js';
import { intro, outro, confirm } from '@clack/prompts';

export async function runClear() {
  intro('Clear Database');
  
  const shouldClear = await confirm({
    message: 'Are you sure you want to delete ALL leads from the database? This cannot be undone.',
    initialValue: false
  });

  if (!shouldClear) {
    outro('Operation cancelled.');
    return;
  }

  try {
    await db.delete(leads);
    outro('✅ Database cleared successfully.');
  } catch (error: any) {
    outro(`❌ Failed to clear database: ${error.message}`);
  }
}
