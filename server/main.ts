import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';

const port = Number(process.env.PORT ?? 3000);
const app = createApp({
  distDir: fileURLToPath(new URL('../dist', import.meta.url)),
  // Render sets RENDER, and puts every request through its own proxy.
  trustProxy: process.env.RENDER === 'true',
  backupSecret: process.env.BACKUP_SECRET,
});
if (!process.env.BACKUP_SECRET) {
  console.log('BACKUP_SECRET is not set, so a restart will end the games in progress.');
}
app.server.listen(port, () => console.log(`Listening on port ${port}`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => app.close());
}
