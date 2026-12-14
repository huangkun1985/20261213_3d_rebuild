import * as T from 'three'

// Distance along each directed branch, in metres. Drain paths were authored from appliance to riser.
export function installFlow(links, devices, feeds, live) {
  const byId = new Map(devices.map((d) => [d.id, d]))
  const Y = new T.Vector3(0, 1, 0),
    temp = new T.Object3D()
  const geo = new T.ConeGeometry(0.052, 0.16, 12),
    edge = new T.ConeGeometry(0.067, 0.229, 12)
  // A route can pass behind the eye. Fade it near the camera so that
  // a riser never fills the whole viewport while walking through a wall.
  function proximity(m) {
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float routeZ;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nrouteZ = -mvPosition.z;',
        )
      shader.fragmentShader =
        'varying float routeZ;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'diffuseColor.a *= smoothstep(.16,.57,routeZ);\n#include <opaque_fragment>',
        )
    }
  }
  const paths = links.map((l) => {
    proximity(l.m)
    const points = l.points.map((p) => new T.Vector3(...p))
    const segments = []
    let length = 0
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        len = a.distanceTo(b)
      if (len < 0.004) continue
      segments.push({
        a,
        b,
        start: length,
        len,
        orient: new T.Quaternion().setFromUnitVectors(Y, b.clone().sub(a).normalize()),
      })
      length += len
    }
    const spacing = Math.min(length, 1.48),
      count = Math.max(1, Math.ceil(length / spacing))
    const arrow = (shape, col, order) => {
      const m = new T.MeshBasicMaterial({
        color: col,
        depthWrite: false,
        depthTest: false,
        transparent: true,
        toneMapped: false,
      })
      proximity(m)
      const obj = new T.InstancedMesh(shape, m, count)
      obj.renderOrder = order
      obj.frustumCulled = false
      obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
      l.g.add(obj)
      return obj
    }
    l.m.toneMapped = false
    const color = l.m.color.clone()
    return {
      l,
      length,
      count,
      spacing,
      segments,
      fill: arrow(geo, color.clone().multiplyScalar(1.85), 19),
      outline: arrow(edge, color.clone().multiplyScalar(0.18), 18),
      color,
      phase: 0,
    }
  })
  let last = 0,
    clock = 0
  return (time) => {
    const delta = Math.min(0.07, time - last)
    last = time
    clock += delta
    for (const obj of paths) {
      const { l, length, count, segments, fill, outline, color } = obj
      const d = byId.get(l.id)
      const power = l.type === 'power'
      const supply = power
        ? feeds.main && feeds[d?.feed]
        : l.type === 'wc' || l.id === 'toilet'
          ? feeds.flush
          : feeds.water && (l.type !== 'hot' || (feeds.wet && feeds.main))
      const active =
        l.type === 'hot'
          ? live(byId.get('heater')) && feeds.water && (l.id === 'heater' || live(d))
          : d && live(d)
      const connected = l.id !== 'kettle' || live(d.source)
      const demandingHot = live(byId.get('tap4')) || live(byId.get('shower'))
      const hotDemand = l.id === 'heater' && l.type !== 'power' ? demandingHot : true
      const show = supply && connected && ((active && hotDemand) || l.preview)
      l.m.color.copy(color).multiplyScalar(show ? 1 : 0.56)
      l.m.opacity = (l.focus ? (l.indoor ? 0.9 : 1) : l.indoor ? 0 : 0.055) * (show ? 0.97 : 0.5)
      fill.visible = outline.visible = !!(l.focus && show && length > 0.07)
      if (!fill.visible) continue
      const speed = power ? 1.08 : l.type === 'drain' ? 0.48 : 0.67
      obj.phase = (speed * clock) % obj.spacing
      for (let n = 0; n < count; n++) {
        const dist = obj.phase + n * obj.spacing
        const seg = segments.find((s) => s.start + s.len >= dist) || segments.at(-1)
        temp.position.lerpVectors(seg.a, seg.b, (dist - seg.start) / seg.len)
        temp.quaternion.copy(seg.orient)
        const size =
          Math.min(1, length / 0.3) *
          (l.isolated ? 1.18 : 0.9) *
          (l.indoor ? Math.min(0.63, 0.255 * temp.position.distanceTo(l.eye)) : 1)
        temp.scale.setScalar(size * Math.max(0, Math.min(1, (length - dist) * 12, dist * 12)))
        temp.updateMatrix()
        fill.setMatrixAt(n, temp.matrix)
        outline.setMatrixAt(n, temp.matrix)
      }
      fill.instanceMatrix.needsUpdate = outline.instanceMatrix.needsUpdate = true
    }
  }
}
