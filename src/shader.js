import { RAMP } from './pix.js'

export const LIGHTS = 24, LEDGES = 12
export const ZONE = 2000 // art pixels per zone (1,000 m)

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const ramp = (s) => s.split(' ').map((c) => '#' + c)
// One wall ramp per zone: reef, kelp, wrecks, ruins, crystal, vents, hadal
const WALLS = [
  ramp('1d1540 46306e 7d4f8f c27a8f f3ad86 ffe2ae'), ramp('071b26 0d3338 17533f 3a7a3f 7fae4a cfe07a'),
  ramp('0c1430 1b2b50 324a70 587088 92a698 dcd6b0'), RAMP.ruin,
  ramp('120a2e 2a1458 4c2590 8244c8 c07cf0 f6d8ff'), ramp('0a0610 1d1018 3a1c22 61302c a8543a f7a45e'),
  ramp('050514 0f1028 1f2145 3c4070 6d78a4 c0cbe6'),
].flat().flatMap(rgb)
const WATER = ['#5fe6d4', '#1c8fae', '#175c7c', '#174a70', '#22306e', '#3b1a63', '#3d1138', '#2c1548'].flatMap(rgb)
const TOPS = ['#ffe9b8', '#b9e06a', '#d8c79a', '#9fd08a', '#9df5e0', '#ff8757', '#9fb0e8'].flatMap(rgb)

const FRAG = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uScene, uGlow, uBack;
uniform vec2 uRes; uniform vec2 uCam; // world position of the top-left art pixel
uniform float uTime, uHalf, uSpeed, uFlash, uPanic;
uniform vec4 uLights[${LIGHTS}]; uniform vec3 uTint[${LIGHTS}]; uniform int uCount;
uniform vec4 uLedges[${LEDGES}]; // y, side, reach, thickness
uniform vec3 uWalls[42]; uniform vec3 uWater[8]; uniform vec3 uTops[7];
out vec4 frag;

float hash(ivec2 p) { uvec2 q = uvec2(p) * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; n ^= n >> 15; n *= 2246822519u; n ^= n >> 13; return float(n >> 8) / 16777216.0; }
float hash(vec2 p) { return hash(ivec2(floor(p))); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float bayer(ivec2 p) { int x = p.x & 3, y = p.y & 3; int b = ((x ^ y) & 1) * 8 + (y & 1) * 4 + (((x ^ y) >> 1) & 1) * 2 + ((y >> 1) & 1); return (float(b) + .5) / 16.; }

// Must match edge() in world.js
float edge(float y, float side) {
  float k = uHalf / 150.;
  return uHalf + k * (11. * sin(y * .0131 + side * 2.1) + 7. * sin(y * .037 + side * 4.) + 3. * sin(y * .091 + side)) + max(0., 90. - y) * 1.6;
}
// xy: vector from the cell centre, z: distance to the border, w: cell id
vec4 cells(vec2 p) {
  vec2 i = floor(p), f = p - i; float a = 9., b = 9.; vec2 best; float id;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), o = vec2(hash(i + g), hash(i + g + 91.)) * .8 + .1, r = g + o - f; float d = dot(r, r);
    if (d < a) { b = a; a = d; best = -r; id = hash(i + g + 47.); } else if (d < b) b = d;
  }
  return vec4(best, sqrt(b) - sqrt(a), id);
}

// Returns a shade from 0 to 1; hot is how much the pixel glows by itself; pick swaps in another zone's ramp
float rock(vec2 p, int z, out float hot, out int pick) {
  hot = 0.; pick = z;
  if (z == 0) { // coral-crusted boulders
    vec4 c = cells(p / vec2(19, 15)); float s = .46 - dot(c.xy, vec2(.45, .75));
    if (c.w > .62) { vec4 k = cells(p / 5.); s += k.z < .16 ? -.2 : .16 - dot(k.xy, vec2(.3, .5)); pick = c.w > .86 ? 4 : c.w > .74 ? 5 : 0; }
    return c.z < .1 ? .06 : s + (hash(p) - .5) * .12;
  }
  if (z == 1) { // mossy boulders with weed hanging from them
    vec4 c = cells(p / vec2(26, 17)); float s = .42 - dot(c.xy, vec2(.4, .85));
    float weed = noise(vec2(p.x * .5, p.y * .06)); if (weed > .66) s = .34 + fract(p.y * .25) * .2;
    return c.z < .08 ? .05 : s + (hash(p) - .5) * .16;
  }
  if (z == 2) { // slate layers, with ribs of old hulls in them
    vec4 c = cells(vec2(p.x / 38., (p.y + sin(p.x * .05) * 5.) / 9.)); float s = .44 - c.y * .8 - c.x * .25;
    float rib = mod(p.y + p.x * .3, 170.); if (rib < 12.) { pick = 5; s = rib < 2. ? .8 : rib > 10. ? .1 : .5 + (hash(vec2(p.x / 6., p.y)) - .5) * .25; if (mod(p.x, 23.) < 2.) s = .85; return s; }
    return c.z < .09 ? .08 : s + (hash(p) - .5) * .1;
  }
  if (z == 3) { // masonry
    float row = floor(p.y / 13.); vec2 b = vec2(mod(p.x + row * 11., 26.), mod(p.y, 13.)); vec2 id = vec2(floor((p.x + row * 11.) / 26.), row); float h = hash(id);
    float s = .44 + h * .16 + (hash(p) - .5) * .12;
    if (b.x < 1. || b.y < 1.) return .06; if (b.x < 2. || b.y < 2.) s += .2; if (b.x > 24. || b.y > 11.) s -= .16;
    if (h > .8) { vec2 g = floor((b - vec2(9, 3)) / 1.); if (g.x >= 0. && g.x < 8. && g.y >= 0. && g.y < 7.) { float m = hash(vec2(min(g.x, 7. - g.x), g.y) + id * 13.); if (m > .52) { hot = h > .92 ? .75 : 0.; s = h > .92 ? .9 : .14; } } }
    if (noise(p / 9.) > .74) { pick = 1; s = .5 + (hash(p) - .5) * .3; }
    return s;
  }
  if (z == 4) { // crystal facets
    vec4 c = cells(p / vec2(15, 24)); vec4 f = cells(p / vec2(6, 9) + c.w * 20.); float s = c.w * .5 + .18 - c.x * .5 + (f.w - .5) * .16;
    if (c.z < .05) return .95; if (c.w > .85) { hot = .55; s += .22; }
    if (hash(floor(p) + floor(uTime * 2.)) > .9985) { hot = 1.; return 1.; }
    return s;
  }
  if (z == 5) { // basalt columns with lava between them
    float cx = floor(p.x / 11.), top = hash(vec2(cx, 3.)) * 40.; vec2 b = vec2(mod(p.x, 11.), mod(p.y + top, 40.)); float h = hash(vec2(cx, floor((p.y + top) / 40.)));
    float s = .52 - b.x * .035 + h * .16 + (hash(p) - .5) * .16; if (b.y < 2.) s = .78;
    if (b.x < 1.5 || b.y > 38.) { float l = noise(p * vec2(.09, .05) + vec2(0, -uTime * .25)); s = .04; if (l > .52) { hot = 1.; s = .55 + (l - .52) * 1.7 + sin(uTime * 2. + p.y * .06) * .06; } }
    return s;
  }
  vec4 c = cells(p / vec2(24, 19)); float s = .4 - dot(c.xy, vec2(.4, .7)); // black rock, bone, gold veins thickening towards 7,000 m
  float vein = smoothstep(${ZONE * 6}., ${ZONE * 7}., p.y);
  if (c.z < .05 + vein * .09) { if (noise(p / 26.) > .62 - vein * .5) { hot = .6; pick = 0; return .72 + hash(p) * .28; } return .05; }
  if (c.w > .9) { pick = 2; float r = mod(length(c.xy) * 22., 5.); return r < 2. ? .85 : .3; }
  return s + (hash(p) - .5) * .12;
}

vec3 water(float y, float b) {
  float t = clamp(y / ${ZONE}., 0., 7.); if (t < 1.) t = pow(t, .55);
  t = floor(t * 9. + b) / 9.; int i = int(min(t, 6.));
  return mix(uWater[i], uWater[i + 1], t - float(i));
}
vec3 sky(vec2 p, float b) {
  float t = clamp(-p.y / (uRes.y * .62), 0., 1.); t = floor(pow(t, .8) * 13. + b) / 13.;
  vec3 c = mix(vec3(1., .85, .52), vec3(1., .55, .42), smoothstep(0., .22, t));
  c = mix(c, vec3(.82, .3, .47), smoothstep(.18, .45, t)); c = mix(c, vec3(.36, .17, .47), smoothstep(.4, .72, t)); c = mix(c, vec3(.12, .09, .3), smoothstep(.68, 1., t));
  if (t > .5 && hash(p) > .9965) c = vec3(1., .95, .85) * (.6 + .4 * sin(uTime * 2. + p.x));
  vec2 s = p - vec2(uHalf * .52, -30.); float d = length(s);
  if (d < 27.) c = vec3(1., .97, .8); else if (d < 34. + b * 5.) c = mix(c, vec3(1., .9, .6), .6); else if (d < 60. + b * 14.) c = mix(c, vec3(1., .75, .5), .25);
  return c;
}

void main() {
  ivec2 ip = ivec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y); vec2 p = vec2(ip) + uCam; float b = bayer(ip + ivec2(uCam));
  float y = p.y, wave = floor(1.8 * sin(p.x * .06 + uTime * 1.3) + 1.2 * sin(p.x * .13 - uTime * 1.9));
  vec4 sc = texelFetch(uScene, ip, 0), gl = texelFetch(uGlow, ip, 0), bk = texelFetch(uBack, ip, 0);
  bool air = y < wave;
  vec3 col; float deep = clamp(y / ${ZONE * 5}., 0., 1.), amb = mix(1.12, .5, sqrt(deep)); bool lit = true;

  vec3 light = vec3(0);
  for (int i = 0; i < uCount; i++) {
    vec2 d = p - uLights[i].xy; float r = uLights[i].z, a;
    if (uLights[i].w > 0.) { a = d.y > 0. ? max(0., 1. - d.y / r) * smoothstep(1., .55, abs(d.x) / (5. + d.y * uLights[i].w)) : 0.; }
    else { a = max(0., 1. - length(d) / r); a *= a; }
    light += uTint[i] * a;
  }
  float lm = max(light.r, max(light.g, light.b)); if (lm > 0.) light *= floor(lm * 7. + b) / 7. / lm;

  if (air) {
    col = sky(p, b);
    if (bk.a > .5) col = bk.rgb;
    lit = false;
  } else {
    vec3 w = water(y, b);
    float murk = noise(vec2(p.x * .011 + uTime * .02, floor(uCam.y * .5 + float(ip.y)) * .016)) * .7 + noise(vec2(p.x * .03, floor(uCam.y * .5 + float(ip.y)) * .045 - uTime * .03)) * .3;
    w *= 1. + (floor((murk - .5) * 9. + b) / 9.) * .62; // slow clouds of lighter and darker water
    col = w;
    // light shafts and caustics
    float reach = 1. - smoothstep(0., ${ZONE * 1.7}., y);
    if (reach > 0.) { float q = p.x + y * .38, r = noise(vec2(q * .035 + uTime * .08, 1.)) * noise(vec2(q * .09 - uTime * .05, 7.)); col += vec3(.55, .75, .6) * floor(smoothstep(.2, .62, r) * reach * 4. + b) / 4. * .34; }
    // two distant rock faces
    for (int i = 0; i < 2; i++) {
      float par = i == 0 ? .35 : .62; vec2 q = vec2(p.x, floor(uCam.y * par) + float(ip.y));
      float side = p.x < 0. ? -1. : 1., e = uHalf * (i == 0 ? .5 : .76) + 26. * (noise(vec2(q.y * .021, side * 9. + par * 40.)) - .5) * uHalf / 75. + 9. * noise(vec2(q.y * .12, side + par * 9.));
      float m = abs(p.x) - e; if (y < 160.) m -= (160. - y) * .9;
      if (m > 0.) { vec4 c = cells(q / vec2(23, 17)); float s = .5 - dot(c.xy, vec2(.3, .6)) - (c.z < .1 ? .3 : 0.); vec3 f = w * (i == 0 ? .8 : .56); col = f * (.86 + floor(s * 3. + b) * .1); if (m < 2.) col = f * 1.35; }
      if (i == 0 && bk.a > .5) { float lum = dot(bk.rgb, vec3(.33)); col = mix(bk.rgb * (amb + .15), w * 1.05, .44 - lum * .16 + deep * .08); }
    }
    col += light * .2 * (w + .25);
    // the near walls
    float side = p.x < 0. ? -1. : 1., d = abs(p.x) - edge(y, side) + floor(noise(p * .22) * 5. - 2.), top = 99.;
    for (int i = 0; i < ${LEDGES}; i++) {
      vec4 l = uLedges[i]; if (l.y != side || l.z <= 0.) continue; float dy = y - l.x;
      if (dy >= 0. && dy < l.w) { float r = l.z * (1. - pow(dy / l.w, 1.7)) + floor(noise(p * .3) * 4.) - 2.; if (d + r > 0.) { if (d <= 0.) top = min(top, dy); d = max(d, d + r); } }
    }
    if (d > 0.) {
      float zf = y / ${ZONE}. + (noise(p / 14.) - .5) * .09 + (b - .5) * .03; int z = clamp(int(zf), 0, 6), pick; float hot;
      float s = rock(p, z, hot, pick);
      if (d < 2.) s += .26; else if (d < 4.) s += .1;
      s -= smoothstep(6., 90., d) * .55; hot *= 1. - smoothstep(20., 120., d) * .8;
      int k = int(clamp(floor(s * 6. + (b - .5) * .7), 0., 5.));
      vec3 c = uWalls[pick * 6 + k];
      if (top < 3. + noise(vec2(p.x * .4, 2.)) * 3.) c = uTops[z] * (top < 1.5 ? 1. : .72);
      vec3 l = c * (amb * .82 + light * 1.25);
      col = mix(l, c * 1.08, hot);
      if (y < 40.) col = mix(col, w, .25);
    }
    if (y < wave + 2.) col = vec3(.92, 1., .93); else if (y < wave + 4.) col = mix(col, vec3(.6, .95, .88), .6);
  }
  if (sc.a > .5) {
    col = air ? sc.rgb : sc.rgb * (amb * .9 + light * .9);
    if (max(gl.r, max(gl.g, gl.b)) > .02) col = max(col, gl.rgb);
    if (!air) col += light * .05;
  }
  if (!air) { // drifting specks that stretch into streaks at speed
    for (int i = 0; i < 2; i++) {
      float par = i == 0 ? 1.25 : 1.7; vec2 q = vec2(p.x * 1. + uTime * (3. + float(i) * 4.), floor(uCam.y * par) + float(ip.y) - uTime * 5.), g = vec2(41, 57);
      float len = 1. + uSpeed * (i == 0 ? 16. : 30.); vec2 id = floor(q / g), o = floor(vec2(hash(id), hash(id + 9.)) * (g - vec2(2., min(len, 40.) + 2.))), f = floor(q - id * g) - o;
      if (f.x == 0. && f.y >= 0. && f.y < len) col = mix(col, vec3(.8, .95, 1.), (i == 0 ? .3 : .5) * (1. - uSpeed * .35));
    }
  }
  if (uPanic > 0.) { vec2 u = abs(vec2(ip) / uRes - .5) * 2.; float v = smoothstep(.55, 1.15, max(u.x, u.y)) * uPanic; col = mix(col, vec3(.95, .2, .25), floor(v * 4. + b) / 4. * .8); }
  col = mix(col, vec3(1., .97, .88), floor(uFlash * 6. + b) / 6.);
  frag = vec4(col, 1);
}`

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0, 1); }`

// Returns draw(layers, uniforms), or null when WebGL2 is missing.
export function createShader(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' })
  if (!gl) return null
  const prog = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const sh = gl.createShader(type)
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); return null }
    gl.attachShader(prog, sh)
  }
  gl.linkProgram(prog)
  gl.useProgram(prog)
  const u = (name) => gl.getUniformLocation(prog, name)
  const loc = Object.fromEntries(['uRes', 'uCam', 'uTime', 'uHalf', 'uSpeed', 'uFlash', 'uPanic', 'uLights', 'uTint', 'uCount', 'uLedges'].map((n) => [n, u(n)]))
  gl.uniform3fv(u('uWalls'), WALLS)
  gl.uniform3fv(u('uWater'), WATER)
  gl.uniform3fv(u('uTops'), TOPS)
  ;['uScene', 'uGlow', 'uBack'].forEach((name, i) => {
    gl.uniform1i(u(name), i)
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST)
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE)
  })

  return (layers, v) => {
    gl.viewport(0, 0, canvas.width, canvas.height)
    layers.forEach((c, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
    })
    gl.uniform2f(loc.uRes, canvas.width, canvas.height)
    gl.uniform2f(loc.uCam, v.x, v.y)
    for (const n of ['uTime', 'uHalf', 'uSpeed', 'uFlash', 'uPanic']) gl.uniform1f(loc[n], v[n])
    gl.uniform1i(loc.uCount, v.count)
    gl.uniform4fv(loc.uLights, v.lights)
    gl.uniform3fv(loc.uTint, v.tints)
    gl.uniform4fv(loc.uLedges, v.ledges)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
