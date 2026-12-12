import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createPortfolioServerApp } from './app.ts';

// Load local env file in development when not already injected by host or --env-file
const localEnvPath = resolve(process.cwd(), '.env.local');
const fallbackEnvPath = resolve(process.cwd(), '.env');
if (typeof process.loadEnvFile === 'function') {
  if (existsSync(localEnvPath)) {
    process.loadEnvFile(localEnvPath);
  } else if (existsSync(fallbackEnvPath)) {
    process.loadEnvFile(fallbackEnvPath);
  }
}

const port = Number(process.env.PORT || 4000);
const app = createPortfolioServerApp();

app.listen(port, '0.0.0.0', () => {
  console.log(`Portfolio Express backend listening on http://0.0.0.0:${port}`);
});
