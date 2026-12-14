import { shots as original } from '../shots.js'
// The state is held for the whole take. The trade-specific rigs perform the work.
const locked = (t, key, p, eye, target, fov) => [t, key, [...eye, ...target, fov], null, p]
export const shots = [
  ...original.slice(0, 2),
  locked(4, 'strip', 0.001, [0.83, 0.67, 2.98], [1.1, 0.04, 2.08], 71),
  [7, 'shell', [1.47, 1.43, 4.91, 1.17, 1.23, 0.44, 79], [1.45, 1.4, 4.78, 1.16, 1.22, 0.44, 79], 1.03],
  locked(8, 'firstFix', 2, [0.78, 0.685, 0.765], [0.02, 0.65, 1.06], 70),
  locked(10, 'pipes', 2.09, [2.91, 0.93, 6.02], [3.61, 0.58, 6.76], 65),
  locked(12, 'membrane', 2.36, [3.71, 1.15, 6.72], [3.6, 0.85, 5.3], 84),
  locked(14, 'ceramic', 3.02, [3.35, 1.42, 6.21], [3.64, 1.27, 5.3], 66),
  locked(16, 'doors', 4.96, [1.19, 1.24, 5.74], [2.4, 1.19, 5.75], 96),
  locked(18, 'white', 4.98, [4.48, 1.37, 4.38], [3.94, 1.31, 2.65], 75),
  locked(20, 'sage', 5.5, [3.98, 1.44, 4.19], [3.86, 1.32, 2.65], 77),
  locked(22, 'oak', 6.24, [1.07, 1.18, 3.23], [1.14, 0, 2.18], 68),
  locked(26, 'lock', 6.24, [1.22, 0.48, 3.32], [1.08, 0.063, 2.752], 56),
  locked(28, 'galley', 7.97, [1.69, 1.86, 5.47], [1.36, 2.19, 6.53], 74),
  [30, 'lights', [1.26, 1.63, 3.08, 1.23, 2.74, 2.37, 61], [1.47, 1.3, 4.45, 1.15, 1.61, 1.81, 87], 8.4],
  locked(32, 'kit', 8.8, [1.75, 1.47, 5.65], [1.53, 0.96, 6.48], 60),
  locked(34, 'slats', 9.25, [3.18, 1.43, 4.97], [4.06, 0.33, 3.87], 79),
  locked(37, 'fasten', 9.25, [3.78, 0.6, 4.96], [3.46, 0.444, 4.43], 52),
  locked(38, 'double', 9.75, [2.96, 1.47, 4.94], [4.12, 0.94, 3.18], 81),
  locked(40, 'rug', 9.55, [1.17, 1.87, 2.72], [1.14, 0, 1.63], 70),
  locked(42, 'table', 9.765, [1.79, 0.84, 2.49], [1.26, 0.35, 1.57], 62),
  ...original
    .slice(original.findIndex((a) => a[1] === 'hall'))
    .map((a) => (a[1] === 'hall' ? [...a.slice(0, 4), 11] : a)),
]
export function state(t) {
  const i = shots.findLastIndex((a) => t >= a[0]),
    [start, key, from, to, progress] = shots[i]
  const dt = t - start,
    d = shots[i + 1][0] - start,
    u = dt / d
  const ease = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x))
  const k = to ? from.map((a, i) => a + (to[i] - a) * (0.23 * u + 0.77 * ease(u))) : [...from]
  return {
    k,
    key,
    t,
    dt,
    d,
    u,
    progress,
    fold: key === 'doors' ? ease((dt - 0.6) / 1.02) : 1,
    day: key === 'home' ? 1 - ease((dt - 0.33) / 2.9) * 0.9 : 1,
  }
}
