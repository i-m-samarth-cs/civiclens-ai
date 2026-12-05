import { createApp } from './app.js';
import { assertProductionConfig, config } from './config.js';
import { getFirebaseAdmin, getFirestoreDb } from './services/firebaseAdmin.js';

async function start() {
  assertProductionConfig();
  getFirebaseAdmin();
  getFirestoreDb();

  const app = createApp();
  app.listen(config.port, '0.0.0.0', () => {
    console.log(
      `[CivicLens AI] Listening on http://0.0.0.0:${config.port} (project=${config.firebase.projectId}, bucket=${config.firebase.storageBucket}, geminiModel=${config.geminiModel})`
    );
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
