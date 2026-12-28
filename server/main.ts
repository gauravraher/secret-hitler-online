import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';

const port = Number(process.env.PORT ?? 3000);
const app = createApp({ distDir: fileURLToPath(new URL('../dist', import.meta.url)) });
app.server.listen(port, () => console.log(`Listening on port ${port}`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => app.close());
}
