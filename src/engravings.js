// Miniature section drawings. A common brass edge, dark walnut core and opal highlights.
const plates = {
  rooms: `<path d="M6 40 32 44 56 35 31 31Z" fill="url(#veneer)"/>
 <path d="M14 39V8l25 3v29l-3-1V13l-19-2v27Z" fill="url(#gold)"/>
 <path d="M18 11 34 5v32l-16 2Z" fill="url(#gold)"/>
 <path d="M20 13 31 9v11l-11 3zm0 13 11-2v11l-11 1Z" fill="url(#veneer)"/>
 <path d="M21 15 30 12M21 29l9-2M34 6l2 2v29l-2 1" fill="none"/>
 <circle cx="31" cy="23" r="1.6" fill="#ffefbc"/><path d="M39 13 49 15v18l-10 5" fill="none"/>`,
  control: `<path d="M31 1v8m-4 1v-3h8v3" fill="url(#gold)"/>
 <path d="M12 26C13 6 47 3 50 26L31 31Z" fill="url(#gold)"/>
 <path d="M31 9Q16 9 18 26m13-17q14 0 14 17M31 9v16" fill="none"/>
 <ellipse cx="31" cy="26" rx="19.5" ry="4.2" fill="#473428"/><ellipse cx="31" cy="26" rx="16" ry="3" fill="#f8e7c2"/>
 <circle cx="31" cy="29" r="5.1" fill="url(#pearl)"/><path d="m16 35-5 5m13-3-2 6m17-6 2 6m6-8 5 5" stroke="#efd0a1"/>`,
  feeds: `<path d="M10 38v-8q0-7 7-7h21q5 0 5-4V9" fill="none" stroke="#181511" stroke-width="9"/><path d="M10 38v-8q0-7 7-7h21q5 0 5-4V9" fill="none" stroke="url(#gold)" stroke-width="7"/><path d="M9 37V29q0-8 8-8h21q4 0 4-4" stroke="#f1dcb1" fill="none"/><path d="M5 34h10v5H5zM37 7h12v5H37zM22 17h7v12h-7zM18 12h15v3H18z" fill="url(#gold)"/><path d="M26 17v-5" stroke="#fff1d0"/><path d="M42 40c8 0 8-7 0-15-7 8-7 15 0 15Z" fill="url(#pearl)"/>`,
  section: `<g fill="url(#gold)"><path d="m6 30 25-10 25 10-25 11z"/><path d="m6 19 25-11 25 11-25 10z"/><path d="M6 19v-4l25 10 25-10v4L31 30z"/></g><path d="m6 15 25-11 25 11-25 10z" fill="url(#pearl)"/><path d="M13 16 31 8l17 7m-32 2 10-4 16 6m-11 6v5M16 23v7m30-7v7" fill="none"/>`,
  measure: `<path d="m6 30 40-21 9 7-40 22z" fill="url(#pearl)"/><path d="M6 30v3l9 8v-3l40-22v3L15 41" fill="url(#gold)"/>${Array.from({ length: 15 }, (_, i) => `<path d="M${10 + 2.4 * i} ${28 - 1.26 * i}l${i % 4 ? 2 : 5} ${i % 4 ? 2 : 4}"/>`).join('')}<path d="M10 23 41 6M8 21l4 4M39 4l4 5" stroke="#e7ce9e"/>`,
  photo: `<path d="M19 15V7l34 3v22l-34-4Z" fill="url(#gold)"/><path d="m7 17 36-5 3 24-36 5Z" fill="url(#pearl)"/><path d="m11 20 29-4 2 16-29 4Z" fill="url(#veneer)"/><path d="M13 33 22 24l7 5 5-5 8 8-29 4Z" fill="url(#gold)"/><circle cx="33" cy="20" r="2.5" fill="#f9e9c1"/>`,
  iso: `<path d="M5 29 32 17l25 11-26 14Z" fill="url(#gold)"/><path d="M5 29V16L32 4l25 11v13L32 17Z" fill="url(#pearl)"/><path d="M5 16 31 28v14L5 30Z" fill="url(#veneer)"/><path d="M31 28 57 15v13L31 42Z" fill="url(#gold)"/><path d="m10 21 15 7v7l-15-7zm25 8 10-5v8l-10 5Zm13-7 6-3v8l-6 3Z" fill="url(#pearl)"/><path d="M32 4v13M18 10l24 12m-26 2v7m5-5v8m19-7v7" fill="none"/>`,
  plan: `<path d="M14 4h34v38H14z" fill="url(#gold)"/><path d="M17 7h28v32H17z" fill="url(#pearl)"/><path d="M30 7v9m0 5v6m0 5v7M30 19h15M17 29h7m3 0h3m2 0h13" stroke-width="2.1"/><path d="M30 16a5 5 0 0 1 5 5h-5m0 6a5 5 0 0 1 5 5h-5M20 8v2h8V8m6 0v2h8V8" fill="none"/>`,
  walk: `<path d="m8 18 6-8 10-1 4-5h12l5 5h6l6 5v21l-40 5-9-6Z" fill="url(#veneer)"/><path d="m16 18 40-4v21l-40 5Z" fill="url(#gold)"/><path d="m16 21 40-4v14l-40 5Z" fill="#584737"/><ellipse cx="37" cy="27" rx="11" ry="12" fill="url(#gold)"/><ellipse cx="36" cy="27" rx="7" ry="8" fill="#302e2b"/><circle cx="34" cy="24" r="2.4" fill="#f7e8c8"/><path d="M19 14h7m6-5h7" stroke="white"/>`,
  fly: `<path d="M5 17 57 6 36 41l-8-16Z" fill="url(#pearl)"/><path d="M28 25 57 6 21 22l1 15Z" fill="url(#gold)"/><path d="m22 37 9-6-3-6Z" fill="url(#veneer)"/><path d="M57 6 31 27l5 14" fill="url(#gold)"/>`,
}
export const definitions = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="gold" x2="1" y2=".6"><stop stop-color="#926c43"/><stop offset=".23" stop-color="#f8dfae"/><stop offset=".45" stop-color="#b38b55"/><stop offset=".82" stop-color="#ebcb91"/><stop offset="1" stop-color="#856245"/></linearGradient>
<linearGradient id="veneer" x2=".35" y2=".95"><stop stop-color="#bd996c"/><stop offset=".48" stop-color="#785136"/><stop offset="1" stop-color="#3b2b22"/></linearGradient>
<radialGradient id="pearl" cx=".4" cy=".3" r=".78"><stop stop-color="#fffdf2"/><stop offset=".82" stop-color="#d8cfb8"/><stop offset="1" stop-color="#a88b65"/></radialGradient>
</defs></svg>`
export const engraving = (k) =>
  plates[k]
    ? `<svg aria-hidden="true" viewBox="0 0 62 46" class="plate" stroke="#3d3027" stroke-width="1.05" stroke-linejoin="round" stroke-linecap="round">${plates[k]}</svg>`
    : ''
