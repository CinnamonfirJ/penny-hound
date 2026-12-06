// Vercel: copy this build to ./dist in the folder the build was started from (npm passes it as INIT_CWD),
// so the Output Directory "dist" is found whatever Root Directory the project uses.
const fs = require('fs'), path = require('path');
const to = path.resolve(process.env.INIT_CWD || process.cwd(), 'dist');
const from = path.resolve(__dirname, 'dist');
console.log(`vercel-out: ${from} -> ${to}`);
if (to !== from) fs.cpSync(from, to, { recursive: true });
