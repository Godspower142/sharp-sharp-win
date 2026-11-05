import { execSync } from 'node:child_process';

const PROTECTED = /^(src\/server\/payments\/|src\/app\/api\/payments\/|src\/app\/api\/webhooks\/|src\/app\/api\/pass\/|src\/contracts\/payments\.ts|supabase\/migrations\/.*payments)/;

if (process.env.ALLOW_PAYMENTS_EDIT === '1') {
  console.log('ALLOW_PAYMENTS_EDIT is 1, skipping guard check.');
  process.exit(0);
}

try {
  let changedFiles = '';
  try {
    const cached = execSync('git diff --cached --name-only', { encoding: 'utf8' });
    const working = execSync('git diff --name-only', { encoding: 'utf8' });
    const status = execSync('git status --porcelain', { encoding: 'utf8' });
    changedFiles = `${cached}\n${working}\n${status}`;
  } catch {
    // If not in a git repo or no git
  }

  const lines = changedFiles
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/^[MADRCU?!]{1,2}\s+/, ''))
    .filter(Boolean);

  const violators = lines.filter((file) => PROTECTED.test(file));

  if (violators.length > 0) {
    console.error(
      `BLOCKED: Protected payment paths changed:\n  ${violators.join('\n  ')}`
    );
    process.exit(1);
  }

  console.log('Guard check passed: no protected payment paths modified.');
} catch (err) {
  console.error('Error running protected paths guard:', err);
  process.exit(1);
}

