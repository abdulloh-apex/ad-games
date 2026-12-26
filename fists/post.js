// Storm Fists: what happens to the finished picture. Glow, impact frames, speed lines, zoom blur, colour, flashes.
import { THREE, clamp, damp, touch } from '../kit/kit.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r; this.on = true; const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.a = new THREE.WebGLRenderTarget(8, 8, { ...o, depthBuffer: true, samples: touch ? 0 : 4 }); this.a.depthTexture = new THREE.DepthTexture(8, 8, THREE.UnsignedIntType); this.o = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })); this.aoOn = !touch; this.b = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, o));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q);
    const M = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 v;' + f, depthTest: false, depthWrite: false, toneMapped: false });
    this.down = M({ t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 0 } }, 'uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=texture2D(t,v+p*vec2(1.,1.)).rgb+texture2D(t,v+p*vec2(-1.,1.)).rgb+texture2D(t,v+p*vec2(1.,-1.)).rgb+texture2D(t,v+p*vec2(-1.,-1.)).rgb;c=min(c*.25,vec3(12.));float l=max(c.r,max(c.g,c.b));if(k>.5)c*=smoothstep(1.02,1.9,l);gl_FragColor=vec4(c,1.);}');
    this.blur = M({ t: { value: null }, p: { value: new THREE.Vector2() } }, 'uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+p*1.385).rgb+texture2D(t,v-p*1.385).rgb)*.316;c+=(texture2D(t,v+p*3.23).rgb+texture2D(t,v-p*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
    this.ao = M({ d: { value: null }, P: { value: new THREE.Matrix4() }, p: { value: new THREE.Vector2() }, sc: { value: 1 }, asp: { value: 1 } }, `uniform sampler2D d;uniform mat4 P;uniform vec2 p;uniform float sc,asp;vec3 V(vec2 u){vec4 q=P*vec4(u*2.-1.,texture2D(d,u).x*2.-1.,1.);return q.xyz/q.w;}
void main(){vec3 c=V(v);if(c.z<-120.){gl_FragColor=vec4(1.);return;}vec3 a=V(v+vec2(p.x,0.))-c,b=c-V(v-vec2(p.x,0.)),e=V(v+vec2(0.,p.y))-c,f=c-V(v-vec2(0.,p.y));vec3 x=dot(a,a)<dot(b,b)?a:b,y=dot(e,e)<dot(f,f)?e:f,n=normalize(cross(x,y));float s=0.,r0=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283;
for(int j=0;j<2;j++){float R=j==0?.55:2.2,q=min(R*sc/-c.z,.18);for(int i=0;i<7;i++){float g=r0+float(i)*2.4+float(j),l=(float(i)+.6)/7.*q;vec3 w=V(v+vec2(cos(g)/asp,sin(g))*l)-c;float vv=dot(w,w),vn=dot(w,n),h=max(R*R-vv,0.)/(R*R);s+=h*h*h*max((vn-.012*-c.z*.12-.015)/(sqrt(vv)+.02),0.);}}
float o=clamp(1.-s*.2,0.,1.);gl_FragColor=vec4(vec3(mix(o,1.,smoothstep(60.,120.,-c.z))),1.);}`);
    this.ab = M({ t: { value: null }, p: { value: new THREE.Vector2() } }, 'uniform sampler2D t;uniform vec2 p;void main(){float s=0.;for(int x=0;x<4;x++)for(int y=0;y<4;y++)s+=texture2D(t,v+(vec2(float(x),float(y))-1.5)*p).r;gl_FragColor=vec4(vec3(s/16.),1.);}');
    this.u = { tA: { value: null }, aK: { value: 1 }, t: { value: null }, b1: { value: null }, b2: { value: null }, ex: { value: 1 }, bl: { value: 0.75 }, inv: { value: 0 }, ink: { value: new THREE.Color(1, 1, 1) }, rad: { value: 0 }, cen: { value: new THREE.Vector2(0.5, 0.5) }, ln: { value: 0 }, lc: { value: new THREE.Color(1, 1, 1) }, fl: { value: new THREE.Vector4(1, 1, 1, 0) }, sat: { value: 1.04 }, vig: { value: 0.26 }, asp: { value: 1.7 }, sd: { value: 0 }, dk: { value: 0 }, hurt: { value: 0 }, cD: { value: new THREE.Vector2(1, 0) }, cP: { value: new THREE.Vector2(0.5, 0.5) }, cO: { value: 0 }, cG: { value: 0 }, cC: { value: new THREE.Color(1, 1, 1) }, two: { value: 0 }, twA: { value: new THREE.Vector3(0.02, 0.02, 0.03) }, twB: { value: new THREE.Vector3(1, 1, 1) } };
    this.out = M(this.u, `uniform sampler2D t,b1,b2,tA;uniform float aK,ex,bl,inv,rad,ln,sat,vig,asp,sd,dk,hurt;uniform vec3 ink,lc,cC;uniform vec2 cen,cD,cP;uniform float cO,cG,two;uniform vec3 twA,twB;uniform vec4 fl;
vec2 V0(){return v;}
float h(float n){return fract(sin(n*127.1+sd*3.7)*43758.5453);}
vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 v0=V0(),v=v0;float gp=0.;if(cO>.0004||cG>.01){vec2 q=(v0-cP)*vec2(asp,1.);float s=dot(q,vec2(-cD.y,cD.x)),al=dot(q,cD);v-=sign(s)*cD*cO/vec2(asp,1.);float wd=(.002+cO*.22)*(1.-.35*abs(al));gp=smoothstep(wd,wd*.25,abs(s))*step(al,cG*2.4-1.2)+exp(-abs(s)*26.)*.35*step(al,cG*2.4-1.2)*min(1.,cO*30.+cG);}vec2 d=v-cen;vec3 c;if(rad>.002){c=vec3(0.);for(int i=0;i<8;i++){float k=1.-rad*float(i)/8.;vec2 q=cen+d*k;c+=vec3(texture2D(t,cen+d*(k+rad*.05)).r,texture2D(t,q).g,texture2D(t,cen+d*(k-rad*.05)).b);}c*=.125;}else c=texture2D(t,v).rgb;
if(aK>.01){float w=texture2D(tA,v).r,g=dot(c,vec3(.3,.59,.11));w=mix(1.,w,aK*(1.-smoothstep(.75,1.7,g)));c*=mix(vec3(w),vec3(1.),w)*mix(vec3(.93,.96,1.08),vec3(1.),w);}
c+=(texture2D(b1,v).rgb*.6+texture2D(b2,v).rgb*.75)*bl;c=max(c,0.)*(1.-dk);c+=cC*gp*2.6;c=aces(c*ex);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=pow(c,vec3(1./2.2));l=dot(c,vec3(.3,.59,.11));
if(ln>.01){vec2 q=d*vec2(asp,1.);float a=atan(q.y,q.x)*38.197,r=length(q),i=floor(a),f=fract(a)-.5;float w=h(i),s=.62-.36*h(i+9.)*ln;float m=step(.42,w)*smoothstep(s,s+.5,r)*smoothstep(.5,.0,abs(f)/(.25+.75*r)*1.3);c=mix(c,lc,m*min(1.,ln)*.85);}
c*=1.-vig*smoothstep(.35,.95,length(d*vec2(asp*.62,1.)));c=mix(c,vec3(.62,.04,.03),hurt*smoothstep(.25,.85,length(d*vec2(asp*.62,1.)))*.6);
if(inv>.001){float k=smoothstep(.40,.46,l);vec3 z=inv>1.5?mix(ink,vec3(.02),k):mix(vec3(.02),ink,k);c=mix(c,z,min(1.,inv>1.5?inv-1.:inv));}
if(two>.01){float k=smoothstep(.30,.42,l+(h(floor(v.x*3.))-.5)*.02);c=mix(c,mix(twA,twB,k),two);}
c=mix(c,fl.rgb,clamp(fl.a,0.,1.)*(1.-min(inv,1.)));gl_FragColor=vec4(c,1.);}`);
    this.imp = []; this.zoom = 0; this.lines = 0; this.flA = 0; this.flK = 8;
  }
  size() { const s = this.r.getDrawingBufferSize(new THREE.Vector2()); if (this.w === s.x && this.h === s.y) return; this.w = s.x; this.h = s.y; this.a.setSize(s.x, s.y); const q = (k) => [Math.max(2, s.x >> k), Math.max(2, s.y >> k)]; this.o.forEach((z) => z.setSize(...q(1))); this.b[0].setSize(...q(2)); this.b[1].setSize(...q(2)); this.b[2].setSize(...q(4)); this.b[3].setSize(...q(4)); this.u.asp.value = s.x / s.y; }
  // black and white frames when a big hit lands: n frames, in a colour of ink
  impact(n = 4, c = 0xffffff) { this.u.ink.value.set(c).convertLinearToSRGB(); this.imp = [...Array(Math.ceil(n / 2)).fill(2), ...Array(Math.floor(n / 2)).fill(1)]; this.impT = 0; }
  flash(c, a = 1, k = 7) { const q = new THREE.Color(c).convertLinearToSRGB(); this.u.fl.value.set(q.r, q.g, q.b, a); this.flA = a; this.flK = k; }
  radial(a, x = 0.5, y = 0.5) { this.zoom = Math.max(this.zoom, a); this.u.cen.value.set(clamp(x, 0.1, 0.9), clamp(y, 0.1, 0.9)); }
  // one cut through the whole picture: angle, where (0..1), colour. First the line runs across, then the two halves slide apart and close again
  slice(a, x = 0.5, y = 0.5, c = 0xffffff, w = 0.07, T = 1.1) { this.u.cD.value.set(Math.cos(a), Math.sin(a)); this.u.cP.value.set(x, y); this.u.cC.value.set(c); this.cut = { t: 0, w, T }; }
  speed(a, c = 0xffffff) { this.lines = Math.max(this.lines, a); this.u.lc.value.set(c).convertLinearToSRGB(); }
  step(dt) {
    const u = this.u; if (this.cut) { const q = this.cut; q.t += dt; const k = q.t / q.T; u.cG.value = clamp(q.t / 0.09, 0, 1) * (k > 0.85 ? (1 - k) / 0.15 : 1); const z = clamp((q.t - 0.13) / 0.12, 0, 1), y = clamp((k - 0.62) / 0.38, 0, 1); u.cO.value = q.w * (1 - (1 - z) ** 3) * (1 - y * y * (3 - 2 * y)); if (k >= 1) { this.cut = null; u.cO.value = u.cG.value = 0; } } if (this.imp.length) { this.impT = (this.impT || 0) - dt; if (this.impT <= 0) { this.impT = 0.034; u.inv.value = this.imp.shift(); } } else { this.impT = (this.impT || 0) - dt; if (this.impT <= 0) u.inv.value = 0; }
    this.flA *= Math.exp(-dt * this.flK); if (this.flA < 0.004) this.flA = 0; u.fl.value.w = this.flA; this.zoom = damp(this.zoom, 0, 6, dt); u.rad.value = Math.min(0.5, this.zoom); this.lines = damp(this.lines, 0, 5, dt); u.ln.value = this.lines; this.sdT = (this.sdT || 0) + dt; if (this.sdT > 0.05) { this.sdT = 0; u.sd.value = Math.floor(Math.random() * 99); } u.hurt.value = damp(u.hurt.value, 0, 3, dt); if (this.zoom < 0.01) { u.cen.value.x = damp(u.cen.value.x, 0.5, 4, dt); u.cen.value.y = damp(u.cen.value.y, 0.5, 4, dt); }
  }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam) {
    const r = this.r; if (!this.on) { r.setRenderTarget(null); r.render(scene, cam); return; } this.size(); const tm = r.toneMapping, sh = r.shadowMap.autoUpdate; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.a); r.render(scene, cam); r.shadowMap.autoUpdate = false;
    if (this.aoOn) { const z = this.ao.uniforms; z.d.value = this.a.depthTexture; z.P.value.copy(cam.projectionMatrixInverse); z.p.value.set(1 / this.w, 1 / this.h); z.sc.value = cam.projectionMatrix.elements[5] * 0.5; z.asp.value = this.w / this.h; this.pass(this.ao, this.o[0]); this.ab.uniforms.t.value = this.o[0].texture; this.ab.uniforms.p.value.set(1 / this.o[0].width, 1 / this.o[0].height); this.pass(this.ab, this.o[1]); this.u.tA.value = this.o[1].texture; } this.u.aK.value = this.aoOn ? 1 : 0;
    const d = this.down.uniforms, b = this.blur.uniforms, B = this.b, g = (m, src, p, to, k) => { m.uniforms.t.value = src.texture; m.uniforms.p.value.set(p[0] / src.width, p[1] / src.height); if (k != null) m.uniforms.k.value = k; this.pass(m, to); };
    g(this.down, this.a, [1, 1], B[0], 1); g(this.blur, B[0], [1, 0], B[1]); g(this.blur, B[1], [0, 1], B[0]); g(this.down, B[0], [1, 1], B[2], 0); g(this.blur, B[2], [1.4, 0], B[3]); g(this.blur, B[3], [0, 1.4], B[2]);
    this.u.t.value = this.a.texture; this.u.b1.value = B[0].texture; this.u.b2.value = B[2].texture; this.pass(this.out, null); r.toneMapping = tm; r.shadowMap.autoUpdate = sh;
  }
}
