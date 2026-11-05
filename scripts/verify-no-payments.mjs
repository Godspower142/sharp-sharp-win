import fs from 'node:fs';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const forbidden = ['paystack', 'flutterwave', 'stripe', 'monnify', 'remita', 'interswitch'];
const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });

const found = deps.filter((d) =>
  forbidden.some((f) => d.toLowerCase().includes(f))
);

if (found.length > 0) {
  console.error(
    `BLOCKED: Forbidden payment package detected in package.json: ${found.join(', ')}`
  );
  process.exit(1);
}

console.log('Payments dependency check passed: no forbidden payment libraries found.');

