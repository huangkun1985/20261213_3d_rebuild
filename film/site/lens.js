import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { Vector2 } from 'three'
// Depth from the beauty pass. Focus is fixed for each take to avoid pulsing as tools pass the lens.
export function lens(ao, width, height) {
  const effect = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      zBuffer: { value: null },
      size: { value: new Vector2(width, height) },
      focus: { value: 2 },
      iris: { value: 1 },
      seed: { value: 0 },
    },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv;
  uniform sampler2D tDiffuse,zBuffer;
  uniform vec2 size;
  uniform float focus,iris,seed;
  float hash(vec2 p){vec3 v=fract(p.xyx*vec3(.1231,.1631,.1415));v+=dot(v,v.yzx+19.19);return fract((v.x+v.y)*v.z);}
  float depth(vec2 uv){return 2.375/(95.-94.975*texture2D(zBuffer,uv).x);}
  void main(){
    vec2 xy=2.*vUv-1.;
    float r=dot(xy,xy);
    vec2 uv=.5+xy*(.491+.0041*r);
    float z=depth(uv),noise=hash(gl_FragCoord.xy);
    float radius=clamp((abs(1.-focus/z)-.064)*iris,0.,.013);
    vec3 src=texture2D(tDiffuse,uv).rgb;
    vec3 sum=src*src;float weight=1.;
    vec3 scatter=vec3(0.);
    float theta=noise*6.283;
    for(int i=0;i<24;i++){
      float q=(float(i)+.5)/24.;
      theta+=2.399963;
      vec2 ray=vec2(cos(theta),sin(theta)*.5625);
      if(radius>.00024){
        vec2 pt=uv+ray*radius*sqrt(q);
        float nz=depth(pt);
        float w=nz<z-.08?max(.08,min(1.,abs(focus/nz-1.)*1.6)):1.;
        vec3 s=texture2D(tDiffuse,pt).rgb;
        sum+=s*s*w;weight+=w;
      }
      vec3 c=texture2D(tDiffuse,uv+ray*(.0006+.048*q*q)).rgb;
      scatter+=c*smoothstep(.68,.99,dot(c,vec3(.25,.65,.1)));
    }
    vec3 col=sqrt(sum/weight);
    col+=scatter*.0035*(1.-col*.73);
    col=(col*.995+vec3(.01,.011,.014))*(1.-.076*r);
    float y=dot(col,vec3(.23,.68,.09));
    col=mix(vec3(y),col,.936);
    col+=vec3(-.009,.001,.01)*(1.-y)+vec3(.014,.004,-.011)*y;
    col+=(hash(gl_FragCoord.xy+seed)-.5)*.024;
    gl_FragColor=vec4(col,1.);
  }`,
  })
  const u = effect.uniforms
  return {
    effect,
    set({ k, key, t, dt }, frame) {
      u.zBuffer.value = ao.beautyRenderTarget.depthTexture
      u.focus.value =
        {
          strip: 1.07,
          firstFix: 0.68,
          pipes: 0.98,
          membrane: 1.39,
          ceramic: 0.935,
          doors: 1.26,
          white: 1.89,
          sage: 1.45,
          oak: 1.97 - dt * 0.175,
          lock: 0.68,
          galley: 1.1,
          lights: 1.26,
          kit: 0.93,
          slats: 2.08 - 0.27 * dt,
          fasten: 0.58,
          double: 2,
          rug: 1.43,
          table: 1.04,
        }[key] || Math.min(2.6, Math.hypot(k[0] - k[3], k[1] - k[4], k[2] - k[5]))
      u.iris.value =
        t < 4 || t >= 44
          ? 0.0019
          : ['fasten', 'lock', 'table', 'firstFix', 'ceramic', 'kit'].includes(key)
            ? 0.014
            : 0.0074
      u.seed.value = Math.floor(frame) * 0.131
    },
  }
}
