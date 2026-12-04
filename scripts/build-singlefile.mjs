import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import esbuild from 'esbuild';

const root = process.cwd();

// 1. Run Vite build to compile Tailwind CSS cleanly
execSync('npm run build', { stdio: 'inherit' });

// 2. Find compiled CSS in dist/assets
const assetsDir = path.join(root, 'dist', 'assets');
const cssFile = fs
  .readdirSync(assetsDir)
  .find((f) => f.endsWith('.css'));
if (!cssFile) {
  throw new Error('Could not find compiled CSS in dist/assets');
}
const cssContent = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');

// 3. Bundle src/main.tsx into a self-contained IIFE JS bundle using esbuild
const jsResult = await esbuild.build({
  entryPoints: [path.join(root, 'src', 'main.tsx')],
  bundle: true,
  minify: true,
  format: 'iife',
  jsx: 'automatic',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  plugins: [
    {
      name: 'ignore-css',
      setup(build) {
        build.onResolve({ filter: /\.css$/ }, (args) => ({
          path: args.path,
          namespace: 'ignore-css',
        }));
        build.onLoad({ filter: /.*/, namespace: 'ignore-css' }, () => ({
          contents: '',
          loader: 'js',
        }));
      },
    },
  ],
  write: false,
});

const jsContent = jsResult.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

// 4. Read index.html template and inline CSS + JS
const htmlTemplate = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const safeCssContent = cssContent.replace(/<\/style/gi, '<\\/style');

const singleFileHtml = htmlTemplate
  .replace('</head>', () => `  <style>\n${safeCssContent}\n  </style>\n  </head>`)
  .replace(
    /<script type="module" src="\/src\/main\.tsx"><\/script>/,
    () => `<script>\n${jsContent}\n    </script>`
  );

const outPath = path.join(root, 'public', 'springleaf-phoenix.html');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, singleFileHtml, 'utf8');

const sizeKb = Math.round((Buffer.byteLength(singleFileHtml, 'utf8') / 1024) * 10) / 10;
console.log(`Generated standalone HTML: ${outPath} (${sizeKb} KB)`);
