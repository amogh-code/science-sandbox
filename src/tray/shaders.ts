export const quadVS = `#version 300 es
in vec2 a; out vec2 uv;
void main(){ uv = a*.5+.5; gl_Position = vec4(a,0.,1.); }`;

// A capsule-shaped brush. One instance is one short stroke.
export const brushVS = `#version 300 es
in vec2 a; in vec4 seg; in vec4 shape; in vec4 tint;
uniform vec2 size;
out vec2 p; flat out vec4 s; flat out vec4 k; flat out vec4 c;
void main(){
  vec2 lo = min(seg.xy, seg.zw) - shape.x*2.2 - 2., hi = max(seg.xy, seg.zw) + shape.x*2.2 + 2.;
  p = mix(lo, hi, a*.5+.5); s = seg; k = shape; c = tint;
  vec2 q = p/size*2.-1.; gl_Position = vec4(q.x, -q.y, 0., 1.);
}`;

const capsule = `
float capsule(vec2 p, vec2 a, vec2 b){ vec2 d=b-a, e=p-a; float t=clamp(dot(e,d)/max(dot(d,d),1e-6),0.,1.); return length(e-d*t); }`;

export const carveFS = `#version 300 es
precision highp float; in vec2 p; flat in vec4 s; flat in vec4 k; out vec4 o;
${capsule}
void main(){
  float d = capsule(p, s.xy, s.zw)/k.x;
  float cut = k.y*pow(max(0.,1.-d*d), .8);
  float lip = k.y*k.z*exp(-pow((d-1.18)/.3, 2.));
  o = k.y < 0. ? vec4(0., -cut, 0., 0.) : vec4(cut, lip, 0., 0.);
}`;

export const tintFS = `#version 300 es
precision highp float; in vec2 p; flat in vec4 s; flat in vec4 k; flat in vec4 c; out vec4 o;
${capsule}
void main(){
  float d = capsule(p, s.xy, s.zw)/(k.x*1.12);
  float a = c.a*smoothstep(1.,.45,d);
  o = vec4(c.rgb*a, a);
}`;

// Adds everything that has a height into one map.
export const heapFS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D carve, press, field; uniform vec4 rect; uniform float amp, pressDepth, sweep; uniform vec2 size, calm;
float hush(float y){ return mix(.16,1.,smoothstep(calm.x-26.,calm.x+22.,y))*mix(.22,1.,1.-smoothstep(calm.y-18.,calm.y+22.,y)); }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec2 px = vec2(uv.x, 1.-uv.y)*size;
  vec2 c = texture(carve, uv).rg;
  float h = c.g*(1.-smoothstep(0.,1.2,c.r)) - c.r;
  h += (noise(px*.006+3.)-.5)*9. + (noise(px*.021)-.5)*2.6 + (noise(px*.09+7.)-.5)*.7;
  h += (hash(floor(px*.7))-.5)*.5;
  vec2 f = (px-rect.xy)/(rect.zw-rect.xy);
  if(amp != 0. && px.x>sweep && f.x>0. && f.y>0. && f.x<1. && f.y<1.){
    vec2 e = min(f,1.-f)*(rect.zw-rect.xy); float edge = smoothstep(0.,14.,min(e.x,e.y));
    h += amp*texture(field, f).r*edge*hush(px.y);
  }
  h -= pressDepth*texture(press, vec2(uv.x,1.-uv.y)).a*step(sweep, px.x);
  o = vec4(h,0.,0.,1.);
}`;

export const lightFS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D heap, tint, press, field; uniform vec2 size; uniform vec4 rect; uniform float amp, sweep, time, scale;
uniform vec3 sandA, darkA, sandB, darkB, fieldUp, fieldDown; uniform vec2 fieldInk; uniform float sparkA, sparkB, pressInk; uniform vec2 sun, calm;
float hush(float y){ return mix(.16,1.,smoothstep(calm.x-26.,calm.x+22.,y))*mix(.22,1.,1.-smoothstep(calm.y-18.,calm.y+22.,y)); }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float hash2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float H(vec2 u){ return texture(heap,u).r; }
void main(){
  vec2 px = vec2(uv.x,1.-uv.y)*size, e = 1./size;
  vec2 g = floor(px*scale);
  float h = H(uv);
  float gx = (H(uv+vec2(e.x,0.))-H(uv-vec2(e.x,0.)))*.5, gy = (H(uv+vec2(0.,e.y))-H(uv-vec2(0.,e.y)))*.5;
  float r1 = hash2(g), r2 = hash2(g+17.3);
  vec3 n = normalize(vec3(-gx+(r1-.5)*.42, -gy+(r2-.5)*.42, 1.));
  vec3 L = normalize(vec3(sun, .62));
  float lam = max(0., dot(n,L))/L.z;
  float shade = 0.; vec2 dir = normalize(sun)*e; float rise = L.z/length(L.xy);
  float jitter = .6+.8*r2;
  for(int i=1;i<=12;i++){ float t=float(i)*1.35*jitter; float dh=H(uv+dir*t)-h-rise*t; shade=max(shade, clamp(dh*.45,0.,1.)); }
  float mixed = step(sweep, px.x);
  vec3 sand = mix(sandB, sandA, mixed), dark = mix(darkB, darkA, mixed); float spark = mix(sparkB, sparkA, mixed);
  float tone = noise(px*.004+11.)*.5+noise(px*.03)*.25+r1*.55;
  vec3 col = sand*(.87+.2*tone);
  float speck = step(.93, hash2(g+3.1)); col = mix(col, dark, speck*.35);
  float hollow = clamp(-(h)*.055, 0., .5); col = mix(col, dark, hollow*.8);
  if(amp != 0.){
    vec2 f=(px-rect.xy)/(rect.zw-rect.xy);
    if(px.x>sweep&&f.x>0.&&f.y>0.&&f.x<1.&&f.y<1.){ vec2 v=texture(field,f).rg*hush(px.y); float grain=.35+.65*noise(px*.8)+.3*(r1-.5);
      col = mix(col, fieldUp, clamp(v.r*fieldInk.x*grain*1.5,0.,.95)); col = mix(col, fieldDown, clamp(-v.r*fieldInk.y*grain*1.5,0.,.95)); }
  }
  vec4 pig = texture(tint, uv); float cover = smoothstep(.12, .62, pig.a*(.62+.75*r1)); col = mix(col, pig.rgb/max(pig.a,.001)*(.86+.28*r2), cover*.93);
  vec4 word = texture(press, vec2(uv.x,1.-uv.y)); float w = smoothstep(.22,.7,word.a+(r1-.5)*.35)*mixed; vec3 wc = pow(clamp(word.rgb/max(word.a,.001),0.,1.), vec3(2.2));
  col = mix(col, wc*(.88+.24*r2), w*pressInk);
  float light = .30+.72*lam*(1.-.78*shade);
  col *= light;
  float tw = hash2(g+91.7); float glint = step(.9986, tw)*(.5+.5*sin(time*1.7+tw*6000.)); col += spark*glint*vec3(1.,.97,.9)*(1.-w);
  float vig = 1.-.22*pow(length((uv-.5)*vec2(1.1,1.)),2.2)*1.6; col *= vig;
  o = vec4(pow(max(col,0.), vec3(1./2.2)), 1.);
}`;
