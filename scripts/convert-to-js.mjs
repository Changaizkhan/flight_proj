import esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const files = [
  'server.ts',
  'vite.config.ts',
  'server/config/db.ts',
  'server/config/mongoUri.ts',
  'server/controllers/authController.ts',
  'server/controllers/bookingController.ts',
  'server/controllers/dashboardController.ts',
  'server/middleware/auth.ts',
  'server/middleware/error.ts',
  'server/models/activityLog.ts',
  'server/models/booking.ts',
  'server/models/user.ts',
  'server/routes/authRoutes.ts',
  'server/routes/bookingRoutes.ts',
  'server/routes/dashboardRoutes.ts',
  'server/routes/trackRoutes.ts',
  'server/services/dbFallback.ts',
  'server/utils/asyncHandler.ts',
  'server/utils/migrateFallbackToMongo.ts',
  'server/utils/numToWords.ts',
  'server/utils/pdfGenerator.ts',
  'server/validators/bookingValidator.ts',
  'src/App.tsx',
  'src/main.tsx',
  'src/components/CreateBookingModal.tsx',
  'src/components/StatsCards.tsx',
];

function toOutPath(file) {
  if (file.endsWith('.tsx')) return file.replace(/\.tsx$/, '.jsx');
  return file.replace(/\.ts$/, '.js');
}

function fixImports(code, isServer) {
  let out = code.replace(/from ['"](\.\.?\/[^'"]+)\.ts['"]/g, "from '$1.js'");
  out = out.replace(/from ['"](\.\.?\/[^'"]+)\.tsx['"]/g, "from '$1.jsx'");
  if (!isServer) {
    out = out.replace(/from ['"]\.\/types['"]/g, '');
    out = out.replace(/import\s*\{\s*IBooking[^}]*\}\s*from\s*['"]\.\/types['"];\s*\n?/g, '');
    out = out.replace(/import\s*\{\s*[^}]*\}\s*from\s*['"]\.\.\/types['"];\s*\n?/g, '');
  }
  return out;
}

for (const file of files) {
  const abs = path.join(root, file);
  const src = fs.readFileSync(abs, 'utf8');
  const { code } = await esbuild.transform(src, {
    loader: file.endsWith('.tsx') ? 'tsx' : 'ts',
    format: 'esm',
    target: 'es2022',
    jsx: 'automatic',
  });
  const outPath = path.join(root, toOutPath(file));
  const isServer = !file.startsWith('src/') && file !== 'vite.config.ts';
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, fixImports(code, isServer));
  console.log('Wrote', toOutPath(file));
}

console.log('Done');
