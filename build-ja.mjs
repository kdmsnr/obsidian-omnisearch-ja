import { execSync } from 'node:child_process'

// Retain the original entry point for existing installation scripts.
execSync('pnpm run build', { cwd: new URL('.', import.meta.url), stdio: 'inherit' })
