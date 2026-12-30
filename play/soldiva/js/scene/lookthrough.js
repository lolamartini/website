// Draws what each eye receives: the scene goes through the renderer, the panel's pixel grid, the lens for each color, head motion, and stray light.
const VS = `#version 300 es
in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}`;
const FS = `#version 300 es
precision highp float;in vec2 q;out vec4 o;
uniform sampler2D sv,sr;           // virtual layer, real layer
uniform mat3 src;uniform float srcT;  // world -> source camera, half-angle tangent
uniform mat3 eye;                   // display -> world
uniform float R;uniform vec2 ct;uniform int loupe;uniform float split;uniform int mode;
uniform float f,k1,lca,D,relief,off,pitch,fill;uniform vec2 pan;uniform int fixD,fixC,on,see,mono;
uniform float yawErr,smear,headYaw,ratio,transp,black;uniform float px,b0,b1,bt;uniform vec3 surround;
vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}vec3 enc(vec3 c){return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 dirOf(vec2 t){return normalize(vec3(t.x,t.y,-1.));}
float inv(float r,float ff){float u=r/ff,t=u;for(int i=0;i<6;i++)t-=(t*(1.+k1*t*t)-u)/max(.15,1.+3.*k1*t*t);return t;}
vec3 rotY(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}
float lodv=-1.;vec3 samp(sampler2D s,vec3 d){vec3 c=src*(eye*d);if(c.z>-.01)return vec3(0.);vec2 u=c.xy/-c.z/srcT*.5+.5;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))return vec3(0.);return lin((lodv>0.?textureLod(s,u,lodv):texture(s,u)).rgb);}
void main(){
  vec2 t;float edge=1.;vec2 fq=fwidth(q);
  if(mode==2){t=vec2(0.);}
  else{float r=length(q);if(r>1.){if(loupe==1)discard;o=vec4(surround,1.);return;}
    if(loupe==1)t=ct+q*R;else{float a=r*R;t=tan(a)*(r>1e-5?q/r:vec2(0.));}
    edge=smoothstep(1.,1.-3.*px,r);}
  if(on==0||(loupe==1&&q.x>split)){vec3 d=dirOf(t);vec3 c=samp(sr,d);if(see==1){vec4 v=vec4(samp(sv,d),1.);c=c+v.rgb;}o=vec4(mix(surround,enc(c),edge),1.);return;}
  vec3 dh=rotY(dirOf(t),-headYaw);vec2 td=dh.xy/-dh.z;float tl=length(td);
  float ap=(D*.5-length(td*relief+vec2(off,0.)))/(D*.5);float va=smoothstep(0.,.10,ap);float turn=k1<0.?1./sqrt(3.*-k1):9.;
  float bl=mix(b0,b1,clamp(tl/bt,0.,1.));if(b0>0.&&mode!=2)lodv=log2(max(1.,bl/f*(1.+tl*tl)*2.4/(2.*srcT)*float(textureSize(sv,0).x)));
  vec3 acc=vec3(0.);
  for(int c=0;c<3;c++){
    float s=c==0?1.:c==1?0.:-1.;float ff=f*(1.+s*lca);vec2 rp;
    if(mode==2)rp=q*pan*.5;else rp=ff*td*(1.+k1*tl*tl);
    if(tl>turn*.97&&mode!=2)continue;vec2 h=pan*.5;if(abs(rp.x)>h.x||abs(rp.y)>h.y)continue;
    vec2 g=rp/pitch,cell=floor(g)+.5;vec2 fr=abs(g-cell);float da=loupe==1?R:R*(1.+tl*tl);vec2 fw=max(mode==2?fq*pan*.5/pitch:fq*da*ff*max(.2,1.+3.*k1*tl*tl)/pitch,vec2(1e-4));float see1=1.-smoothstep(.25,.7,max(fw.x,fw.y));
    float hw=sqrt(fill)*.5;vec2 mk=1.-smoothstep(hw-fw*.5,hw+fw*.5,fr);if(mode!=2)see1*=1.-smoothstep(.12,.5,bl/pitch);float door=mix(1.,mk.x*mk.y/fill,see1);
    vec2 pp=mix(g,cell,clamp(1.2-max(fw.x,fw.y),0.,1.)*(1.-smoothstep(.12,.5,mode==2?0.:bl/pitch)))*pitch;
    float fc=f*(1.+(fixC==1?s*lca:0.));vec2 tr;float rr=length(pp);if(fixD==1)tr=pp/max(rr,1e-6)*inv(rr,fc);else tr=pp/fc*(1.-.0);
    vec3 dd=dirOf(tr);float col=0.;const int N=9;for(int i=0;i<N;i++){float a=yawErr+smear*(float(i)/float(N-1)-.5);vec3 w=rotY(dd,headYaw+a);col+=samp(sv,w)[c];if(smear<1e-6){col*=float(N);break;}}
    acc[c]=col/9.*door;
  }
  if(mono==1)acc=vec3(.1,1.,.28)*dot(acc,vec3(.3,.6,.1));
  lodv=-1.;if(mode==2){o=vec4(enc(acc),1.);return;}
  vec3 outc;if(see==1){outc=samp(sr,dirOf(t))*transp+acc*va*ratio;}else outc=(acc+black)*va;
  o=vec4(mix(surround,enc(outc),edge),1.);
}`;
export class LookThrough {
  constructor(R) { this.R = R; const g = R.g; this.pr = R.prog(VS, FS); this.vao = g.createVertexArray(); g.bindVertexArray(this.vao); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(this.pr.p, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0); g.bindVertexArray(null); }
  target(n) { const g = this.R.g, tex = g.createTexture(), fb = g.createFramebuffer(), rb = g.createRenderbuffer(), cb = g.createRenderbuffer(), ms = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, tex); g.texStorage2D(g.TEXTURE_2D, 8, g.RGBA8, n, n); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0); g.bindRenderbuffer(g.RENDERBUFFER, cb); g.renderbufferStorageMultisample(g.RENDERBUFFER, 4, g.RGBA8, n, n); g.bindRenderbuffer(g.RENDERBUFFER, rb); g.renderbufferStorageMultisample(g.RENDERBUFFER, 4, g.DEPTH_COMPONENT24, n, n); g.bindFramebuffer(g.FRAMEBUFFER, ms); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, cb); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, rb); g.bindFramebuffer(g.FRAMEBUFFER, null); return { tex, fb, ms, n }; }
  resolve(t) { const g = this.R.g; g.bindFramebuffer(g.READ_FRAMEBUFFER, t.ms); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, t.fb); g.disable(g.SCISSOR_TEST); g.blitFramebuffer(0, 0, t.n, t.n, 0, 0, t.n, t.n, g.COLOR_BUFFER_BIT, g.NEAREST); g.bindFramebuffer(g.FRAMEBUFFER, null); g.bindTexture(g.TEXTURE_2D, t.tex); g.generateMipmap(g.TEXTURE_2D); }
  show(vp, u, sv, sr) { const g = this.R.g, { p, u: L } = this.pr; g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(...vp); g.enable(g.SCISSOR_TEST); g.scissor(...vp); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.useProgram(p); for (const k in u) { const l = L[k], v = u[k]; if (l === undefined) continue; if (Array.isArray(v) || v instanceof Float32Array) v.length === 9 ? g.uniformMatrix3fv(l, false, v) : v.length === 2 ? g.uniform2fv(l, v) : g.uniform3fv(l, v); else if (['loupe', 'mode', 'fixD', 'fixC', 'on', 'see', 'mono'].includes(k)) g.uniform1i(l, v); else g.uniform1f(l, v); } g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, sv.tex); g.uniform1i(L.sv, 0); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, sr.tex); g.uniform1i(L.sr, 1); g.bindVertexArray(this.vao); g.drawArrays(g.TRIANGLES, 0, 3); g.bindVertexArray(null); g.disable(g.SCISSOR_TEST); g.enable(g.DEPTH_TEST); }
}
