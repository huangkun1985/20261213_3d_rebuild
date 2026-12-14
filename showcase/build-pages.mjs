// Produce a minimal, redacted site without copying any private repository history.
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  copyFileSync as copy,
  readdirSync,
} from 'node:fs'
import { execFileSync as run } from 'node:child_process'
import assert from 'node:assert/strict'
const root = 'output/pages/'
const rooms = ['Salon', 'Bedroom-A', 'Bedroom-B', 'Kitchen', 'Bath']
const files = [
  '.nojekyll',
  'index.html',
  'gallery.css',
  'gallery.js',
  'room.otf',
  'credits.txt',
  'tour.html',
  'noon.mp4',
  ...rooms.map((r) => r + '-preview.jpg'),
]
mkdirSync(root, { recursive: true })
assert(
  readdirSync(root).every((f) => files.includes(f)),
  'Unexpected files in pages output',
)
run(process.execPath, ['build.mjs', '--gallery'], { stdio: 'inherit' })
for (const f of ['gallery.css', 'room.otf', 'credits.txt']) copy('showcase/' + f, root + f)
for (const f of ['index.html', 'gallery.js']) {
  const s = read('showcase/' + f, 'utf8')
    .replaceAll('../renders/', './')
    .replace('../video/Noon-ASMR-1080p.mp4', 'noon.mp4')
    .replace('../index.html', 'tour.html')
  write(root + f, s)
}
write(root + '.nojekyll', '')
for (const r of rooms) copy('renders/' + r + '-preview.jpg', root + r + '-preview.jpg')
// First six and a half seconds contain the listing photographs. Start at the next IDR.
run('ffmpeg', [
  '-v',
  'error',
  '-y',
  '-ss',
  '6.5',
  '-i',
  'video/Noon-ASMR-1080p.mp4',
  '-map',
  '0:v:0',
  '-map',
  '0:a:0',
  '-map_metadata',
  '-1',
  '-map_chapters',
  '-1',
  '-c',
  'copy',
  '-movflags',
  '+faststart',
  root + 'noon.mp4',
])
const probe = JSON.parse(
  run('ffprobe', ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', root + 'noon.mp4']),
)
assert.equal(+probe.streams[0].nb_frames, 1188)
assert(Math.abs(Number(probe.format.duration) - 49.5) < 0.05)
assert(!/28hse|4095213|1168–1174/i.test(JSON.stringify(probe)))
for (const name of files.filter((f) => /\.(html|js|css|txt)$/.test(f))) {
  const data = read(root + name, 'utf8')
  if (name === 'tour.html')
    for (const id of ['01', '02', '03', '04'])
      assert(
        !data.includes(
          read(id + '.webp')
            .toString('base64')
            .slice(0, 200),
        ),
      )
  assert(
    !/28hse|4095213|1168–1174|data:image\/webp|\biamhk\b|20261213_3d_rebuild/i.test(data),
    'Check private details in ' + name,
  )
}
assert.deepEqual(readdirSync(root).sort(), files.sort())
console.log('Pages OK', files.length, 'files')
