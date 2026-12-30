import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';
import { readFriends } from './friends.ts';

const port = Number(process.env.PORT ?? 3000);
const app = createApp({
  distDir: fileURLToPath(new URL('../dist', import.meta.url)),
  // Render sets RENDER, and puts every request through its own proxy.
  trustProxy: process.env.RENDER === 'true',
  backupSecret: process.env.BACKUP_SECRET,
  privatePasscode: process.env.NYE_PASSCODE,
  // Render keeps secret files here.
  friends: readFriends(process.env.NYE_FRIENDS_FILE ?? '/etc/secrets/nye-friends.txt'),
  // Set SITE_URL once the site has its own address. Until then, Render's address is the main one.
  siteUrl: process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL,
  redirectToSite: Boolean(process.env.SITE_URL),
});
if (!process.env.BACKUP_SECRET) {
  console.log('BACKUP_SECRET is not set, so a restart will end the games in progress.');
}
app.server.listen(port, () => console.log(`Listening on port ${port}`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => app.close());
}
