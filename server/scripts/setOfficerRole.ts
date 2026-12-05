import { config } from '../config.js';
import { getFirebaseAdmin, getFirestoreDb } from '../services/firebaseAdmin.js';

async function main() {
  const args = process.argv.slice(2);
  const identifier = args[0];
  const action = args[1] === '--revoke' ? 'citizen' : 'officer';
  const department = args[2];

  if (!identifier) {
    console.error(
      'Usage: npx tsx server/scripts/setOfficerRole.ts <email-or-uid> [--grant|--revoke] [department]'
    );
    process.exit(1);
  }

  if (!config.firebase.configured) {
    throw new Error('FIREBASE_PROJECT_ID must be configured in .env');
  }

  const admin = getFirebaseAdmin();
  const userRecord = identifier.includes('@')
    ? await admin.auth().getUserByEmail(identifier)
    : await admin.auth().getUser(identifier);

  const claims: Record<string, string> =
    action === 'officer'
      ? {
          role: 'officer',
          ...(department ? { department } : {}),
        }
      : { role: 'citizen' };

  await admin.auth().setCustomUserClaims(userRecord.uid, claims);

  const db = getFirestoreDb();
  await db
    .collection('users')
    .doc(userRecord.uid)
    .set(
      {
        uid: userRecord.uid,
        displayName: userRecord.displayName || userRecord.email || 'Officer',
        role: action,
        ...(department ? { department } : {}),
      },
      { merge: true }
    );

  console.log(
    `Updated Firebase user ${userRecord.email || userRecord.uid} (${userRecord.uid}) -> role=${action}`
  );
}

main().catch((err) => {
  console.error('Failed to update officer role:', err.message);
  process.exit(1);
});
