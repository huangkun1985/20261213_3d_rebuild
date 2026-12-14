import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as write } from 'node:fs'
const { outputFiles } = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  write: false,
  loader: {
    '.bin': 'binary',
    '.mp3': 'dataurl',
    '.jpg': 'dataurl',
    '.webp': 'dataurl',
  },
  legalComments: 'eof',
  target: 'es2022',
})
const html = read('src/page.html', 'utf8')
  .replace('/*STYLE*/', () =>
    (
      read('src/style.css', 'utf8') +
      read('src/studio.css', 'utf8') +
      read('src/timeline.css', 'utf8')
    ).replace('FONT_URL', 'data:font/woff2;base64,' + read('assets/serif.woff2').toString('base64')),
  )
  .replace('/*APP*/', () => outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
const credits = ['three/LICENSE', 'lucide/LICENSE', 'postprocessing/LICENSE.md', 'n8ao/LICENSE']
  .map((p) => p + '\n' + read('node_modules/' + p, 'utf8'))
  .join('\n\n')
write(
  'index.html',
  html +
    '\n<!--\n' +
    (
      credits +
      '\n' +
      read('assets/sfx/CREDITS.md', 'utf8') +
      '\nNoto Serif TC\n' +
      read('assets/OFL.txt', 'utf8')
    ).replaceAll('--', '–') +
    '\n-->',
)
console.log('index.html', Math.round(html.length / 1024), 'KiB')
