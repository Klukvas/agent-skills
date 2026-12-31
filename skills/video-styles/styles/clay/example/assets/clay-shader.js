// Clay as signed distances: smooth unions make the pressed joins, sausages that follow a surface make
// the rolled stripes, and a height function adds thumb dents and fingerprints to the normals.
window.ClayShader = {
  vertex: `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1.,0.,1.); }`,

  finish: `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform vec2 uRes; out vec4 o;
void main(){
  vec3 c = texelFetch(uTex, ivec2(gl_FragCoord.xy), 0).rgb;
  vec2 q = gl_FragCoord.xy/uRes - vec2(.47,.5);
  c *= 1. - .62*smoothstep(.12,.62,dot(q,q)*1.25);
  c *= .80; c = c*(1.+c*.10)/(1.+c*.52);           // soft shoulder, keeps saturation
  c = pow(max(c,0.), vec3(1./2.2));
  c = mix(c, c*c*(3.-2.*c), .22);
  o = vec4(c,1.);
}`,

  scene: `#version 300 es
precision highp float;
uniform vec2 uRes, uJitter, uLens, uFace;
uniform vec3 uCam, uLight, uHead, uChest, uHaunch, uTail[6], uArmA[3], uArmB[3], uGaze, uGlass, uMould;
uniform mat3 uHeadInv, uGlassInv;
uniform vec4 uLump[6];
uniform float uPose, uFloor, uTableEnd, uSplat, uKey, uWeight;
out vec4 o;

const float GINGER=1., STRIPE=2., WHITE=3., PINK=4., BLACK=5., EYE=6., WOOD=7., WALL=8., FLOOR=9., FRAME=10., SKY=11., HILL=12., WATER=13., LEG=14., CLOUD=15., SUN=16., SKIRT=17.;

// ---------- noise
float h11(float n){ return fract(sin(n*127.1)*43758.5453); }
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vnoise(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);
}

// ---------- shapes
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float ell(vec3 p,vec3 r){ float a=length(p/r), b=length(p/(r*r)); return a*(a-1.)/max(b,1e-4); }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
vec2 seg(vec3 p,vec3 a,vec3 b){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return vec2(length(pa-ba*h),h); }
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){ vec2 s=seg(p,a,b); return s.x-mix(r1,r2,s.y); }
vec2 U(vec2 a,vec2 b){ return a.x<b.x?a:b; }
float lumpy(vec3 p,float seed){
  vec3 s=vec3(h11(seed),h11(seed+3.1),h11(seed+7.7))*.55;
  return .016*sin(p.x*7.1+s.x)*sin(p.y*6.3+s.y+1.)*sin(p.z*7.7+s.z) + .0045*sin(p.x*17.+s.y+p.y*5.)*sin(p.y*19.+s.z)*sin(p.z*16.+s.x);
}

// ---------- cat
vec2 headMap(vec3 p){
  vec3 q=uHeadInv*(p-uHead);
  float far=length(q)-.98;
  if(far>.25) return vec2(far,GINGER);
  vec3 m=vec3(abs(q.x),q.yz);
  float skull=ell(q,vec3(.57,.46,.45));
  skull=smin(skull,ell(m-vec3(.27,-.15,.12),vec3(.29,.23,.27)),.14);
  vec3 e=m-vec3(.30,.27,-.03); e.z*=1.5;
  float ear=cone(e,vec3(0),vec3(.15,.37,-.02),.2,.042)/1.25;
  float fur=smin(skull,ear,.09);
  vec2 r=vec2(fur,GINGER);
  vec3 ei=m-vec3(.312,.30,.075); ei.z*=1.6;
  r=U(r,vec2(cone(ei,vec3(0),vec3(.112,.25,-.02),.115,.022)/1.35,PINK));
  // rolled stripes pressed on: a sausage around the line where the surface meets a plane
  float up=smoothstep(.16,.24,q.y)*step(-.3,q.z);
  float lineX=min(abs(q.x+.012),abs(abs(q.x)-.135-.1*(q.y-.3)));
  float thick=mix(-.03,abs(q.x)<.07?.043:.035,up)*smoothstep(-.35,-.05,q.z);
  r=U(r,vec2(length(vec2(skull-.006,lineX))-thick,STRIPE));
  float cheekLine=min(abs(q.y+.05-.22*(m.x-.45)),abs(q.y+.2-.06*(m.x-.45)));
  float cheekThick=mix(-.03,.032,smoothstep(.40,.47,m.x));
  r=U(r,vec2(length(vec2(skull-.004,cheekLine))-cheekThick,STRIPE));
  // muzzle
  float muzzle=smin(ell(m-vec3(.095,-.165,.415),vec3(.135,.108,.115)),ell(q-vec3(0,-.255,.37),vec3(.105,.075,.1)),.035);
  r=U(r,vec2(muzzle,WHITE));
  vec3 n=q-vec3(0,-.085,.52);
  r=U(r,vec2(smin(ell(n-vec3(0,.012,0),vec3(.066,.032,.04)),ell(n+vec3(0,.022,.004),vec3(.03,.034,.034)),.03),PINK));
  // mouth: two thin rolled strings hung under the nose
  vec2 a=vec2(m.x-.082,q.y+.168);
  float ang=atan(a.y,a.x), end=mix(-.75,-.12,uFace.y), R=.082;
  float arc=(ang<end)?abs(length(a)-R):min(length(a-R*vec2(cos(end),sin(end))),length(a-vec2(-R,0)));
  if(q.z>.3) r=U(r,vec2(length(vec2(muzzle-.002,arc))-.0125,BLACK));
  // eyes
  vec3 c=vec3(.212,.05,.32); float ER=.168;
  vec3 ep=m-c; float ball=length(ep)-ER;
  r=U(r,vec2(ball,EYE));
  vec3 eq=q-vec3(sign(q.x)*c.x,c.yz);
  vec3 g=normalize(uGaze+vec3(-sign(q.x)*.05,0,0));
  if(uFace.x<.75) r=U(r,vec2(length(eq-g*(ER-.088))-.1,BLACK));
  if(uFace.x<.45) r=U(r,vec2(length(eq-normalize(g+vec3(-.26,.30,0))*(ER+.008))-.025,EYE));
  float level=mix(.148,-.062,clamp(uFace.x,-.3,1.))-.05*(m.x-c.x)*(1.-uFace.x)-.10*uFace.y*(m.x-c.x);
  float shell=length(ep*vec3(1.,1.,1.+.12*max(uFace.x,0.)))-ER-.032;
  float lidUp=smax(shell,-(ep.y-level),.02);
  float lowLevel=mix(-.135,-.065,max(uFace.x-.3,0.)/.7)+uFace.y*.045;
  float lidLow=smax(shell,ep.y-lowLevel,.02);
  r=U(r,vec2(min(lidUp,lidLow),GINGER));
  if(uFace.x>.35&&ep.z>0.) r=U(r,vec2(length(vec2(shell,ep.y-level+.004))-.015*smoothstep(.35,.6,uFace.x)*smoothstep(.02,.09,ep.z),STRIPE));
  // whiskers: thin rolled strings
  for(int i=0;i<3;i++){ float k=float(i)-1.;
    r=U(r,vec2(seg(m,vec3(.17,-.165+k*.035,.47),vec3(.66,-.15+k*.12,.33)).x-.0095,WHITE)); }
  return r;
}

float pawShape(vec3 q,float grounded){
  float d=ell(q,vec3(.135,.112,.158));
  float toes=min(abs(q.x-.046),abs(q.x+.046));
  return d+.022*(1.-smoothstep(0.,.022,toes))*smoothstep(.03,.12,q.z);
}

vec2 catMap(vec3 p){
  float far=box(p-vec3(-.45,1.05,.1),vec3(1.32,1.5,.95),.1);
  if(far>.3) return vec2(far,GINGER);
  vec3 h=p-uHaunch, c=p-uChest;
  float body=smin(ell(h,vec3(.56,.54,.48)),ell(c,vec3(.385,.5,.35)),.28);
  body=smin(body,cone(p,uChest+vec3(0,.3,0),uHead+vec3(0,-.2,-.06),.27,.25),.12);
  float core=body;
  vec3 hm=vec3(abs(h.x),h.yz);
  body=smin(body,ell(hm-vec3(.4,-.2,.2),vec3(.24,.3,.34)),.05);
  vec2 r=vec2(body,GINGER);
  // side stripes, taper toward the front
  float side=smoothstep(.20,.36,abs(c.x)); float yy=p.y+.32*abs(c.x);
  float ln=min(min(abs(yy-.78),abs(yy-1.0)),abs(yy-1.22));
  r=U(r,vec2(length(vec2(body-.004,ln*.95))-mix(-.03,.04,side*smoothstep(.45,.2,c.z)),STRIPE));
  r=U(r,vec2(ell(c-vec3(0,.02,.165),vec3(.215,.34,.235))+smoothstep(.1,.3,length(c.xy))*(.012*sin(atan(c.y,c.x)*5.+1.)+.008*sin(atan(c.y,c.x)*9.)),WHITE));
  // tail
  float tl=1e3, ring=1e3; float tip=1e3;
  for(int i=0;i<5;i++){ vec2 s=seg(p,uTail[i],uTail[i+1]); float w=.112-float(i)*.004; float d=s.x-w;
    if(i<4) tl=smin(tl,d,.04); else { tip=d; }
    float L=length(uTail[i+1]-uTail[i]);
    if(i>0&&i<4) ring=min(ring,length(vec2(d-.002,(s.y-.5)*L))-.036); }
  r=U(r,vec2(smin(tl,r.y==GINGER?r.x:1e3,.05),GINGER));
  r=U(r,vec2(ring,STRIPE)); r=U(r,vec2(tip-.004,STRIPE));
  // legs
  vec3 fm=vec3(abs(h.x),p.yz);
  r=U(r,vec2(pawShape((fm-vec3(.43,.1,.40))*vec3(.85,1.,.85),1.),WHITE));
  float aB=smin(cone(p,uArmB[0],uArmB[1],.155,.12),cone(p,uArmB[1],uArmB[2]+vec3(0,.05,-.03),.12,.105),.06);
  float aA=smin(cone(p,uArmA[0],uArmA[1],.155,.12),cone(p,uArmA[1],mix(uArmA[2],uArmA[1],.16),.12,.105),.06);
  float legs=min(aA,aB);
  if(r.y==GINGER||legs<r.x) r=vec2(r.y==GINGER?smin(r.x,legs,.05):legs,GINGER);
  for(int k=0;k<2;k++){ vec3 A=k==0?uArmA[1]:uArmB[1], B=k==0?uArmA[2]:uArmB[2]; vec2 s=seg(p,A,B);
    r=U(r,vec2(length(vec2(s.x-mix(.12,.105,s.y)-.002,(s.y-.3)*length(B-A)))-.031,STRIPE)); }
  r=U(r,vec2(min(pawShape(p-uArmA[2],0.),pawShape(p-uArmB[2],1.)),WHITE));
  return U(r,headMap(p));
}

// ---------- set
vec2 setMap(vec3 p){
  vec2 r=vec2(p.y-uFloor,FLOOR);
  float relief=.03*vnoise(vec3(p.xy*2.1,3.));
  r=U(r,vec2(p.z+1.9-relief,WALL));
  r=U(r,vec2(box(p-vec3(0,uFloor+.12,-1.84),vec3(6.,.12,.09),.05),SKIRT));
  // window
  vec3 w=p-vec3(1.12,2.02,-1.86);
  float wb=box(w,vec3(.74,.92,.3),.02);
  if(wb<.2){
    float outer=box(w,vec3(.66,.8,.11),.07), hole=box(w,vec3(.53,.67,.4),.05);
    float fr=smax(outer,-hole,.03);
    fr=min(fr,min(box(w,vec3(.035,.7,.07),.03),box(w-vec3(0,.02,0),vec3(.55,.035,.07),.03)));
    fr=smin(fr,box(w-vec3(0,-.82,.08),vec3(.74,.06,.17),.05),.02);
    r=U(r,vec2(fr,FRAME));
    r=U(r,vec2(box(w+vec3(0,0,.02),vec3(.58,.72,.05),.02),SKY));
    float pane=box(w,vec3(.58,.72,.2),.02);
    r=U(r,vec2(smax(ell(w-vec3(-.3,-.72,.02),vec3(.52,.36,.06)),pane,.01),HILL));
    r=U(r,vec2(smax(ell(w-vec3(.34,-.76,.03),vec3(.42,.27,.07)),pane,.01),HILL));
    float cl=smin(smin(ell(w-vec3(.17,.33,.04),vec3(.12,.085,.05)),ell(w-vec3(.3,.37,.04),vec3(.13,.12,.055)),.03),ell(w-vec3(.42,.32,.04),vec3(.1,.07,.05)),.03);
    r=U(r,vec2(cl,CLOUD));
    r=U(r,vec2(ell(w-vec3(-.28,.38,.03),vec3(.125,.125,.055)),SUN));
  } else r=U(r,vec2(wb,FRAME));
  // table
  vec3 t=p-vec3(uTableEnd-2.5,-.09,-.2);
  float top=box(t,vec3(2.5,.09,.86),.05);
  float groove=min(min(abs(p.z-.24),abs(p.z+.2)),abs(p.z+.64));
  top+=.02*(1.-smoothstep(0.,.03,groove));
  r=U(r,vec2(top,WOOD));
  float lx=min(abs(p.x-uTableEnd+.2),abs(p.x+1.42)), lz=abs(p.z+.2)-.62;
  float leg=length(vec2(lx,lz))-.085-.03*smoothstep(-.6,-.15,p.y)+.012*sin(p.y*9.);
  r=U(r,vec2(max(leg*.9,p.y+.1),LEG));
  r=U(r,vec2(box(p-vec3(uTableEnd-2.5,-.25,.4),vec3(2.32,.08,.05),.03),LEG));
  return r;
}

float cup(vec3 q,float r0,float r1,float y0,float y1,float e){
  float k=clamp((q.y-y0)/(y1-y0),0.,1.);
  vec2 d=vec2(length(q.xz)-mix(r0,r1,k),abs(q.y-(y0+y1)*.5)-(y1-y0)*.5)+e;
  return length(max(d,0.))+min(max(d.x,d.y),0.)-e;
}
float ballShape(vec3 q){ return length(q-vec3(0,.235,0))-.235+.012*sin(q.x*17.+q.y*9.)*sin(q.z*15.+2.); }

vec2 waterMap(vec3 p){
  float d=1e3;
  vec3 q=uGlassInv*(p-uGlass);
  if(uMould.y>.02){
    float top=mix(.09,.44,uMould.y);
    float w=cup(q,.138,.158,.055,top+.014*sin(q.x*16.+uPose)*sin(q.z*15.),.03);
    d=min(d,w);
  }
  if(uMould.z>.01){ float b=mix(ballShape(q),cup(q,.138,.158,.055,.44,.03),uMould.x); d=min(d,b+.02*uMould.x+.03*(1.-uMould.z)); }
  for(int i=0;i<6;i++) if(uLump[i].w>0.) d=smin(d,ell(p-uLump[i].xyz,uLump[i].w*vec3(.92,1.18,.92)),.09);
  if(uSplat>.01){
    vec3 s=p-vec3(1.24,uFloor,.36); float g=uSplat, sp=1e3;
    float th=.06+.05*(1.-g);
    sp=ell(s,vec3(.36*g,th,.27*g)+.012);
    for(int i=0;i<7;i++){ float a=float(i)*.92+.35, l=(.29+.09*h11(float(i)+2.))*g, rr=(.1+.05*h11(float(i)+9.))*g+.01;
      sp=smin(sp,ell(s-vec3(cos(a)*l*1.12,0,sin(a)*l*.86),vec3(rr,th*.9,rr*.9)),.05); }
    sp=min(sp,ell(s-vec3(.5*g,0,.16*g),vec3(.055,.045,.05)));
    sp=min(sp,ell(s-vec3(-.38*g,0,.32*g),vec3(.065,.05,.055)));
    d=smin(d,sp,.05);
  }
  return vec2(d,WATER);
}

float glassMap(vec3 p){
  vec3 q=uGlassInv*(p-uGlass);
  float outer=cup(q,.168,.2,0.,.62,.03), inner=cup(q,.142,.174,.05,.9,.02);
  float g=smax(outer,-inner,.012);
  g=smin(g,length(vec2(length(q.xz)-.19,q.y-.615))-.024,.015);
  g=mix(ballShape(q)-.012,g,smoothstep(0.,1.,uMould.x)); // the lump is pulled into a glass
  g+=.004*sin(q.y*13.+1.)*sin(q.x*14.+q.z*11.);
  return g*.85;
}

vec2 map(vec3 p){
  vec2 cat=catMap(p); float s=floor(uPose);
  cat.x+= cat.y<2.5 ? lumpy(p-uChest*.5,s*.37) : lumpy(p,s*.37)*.35;
  vec2 w=waterMap(p); w.x+=lumpy(p*1.4,s*.5)*.8;
  vec2 st=setMap(p); st.x+=lumpy(p,2.)*.9;
  return U(U(cat,w),st);
}

// ---------- surface relief in local clay space: thumb dents, whorls, grain
float relief(vec3 q,float mat,vec3 n){
  float isSet=step(6.5,mat)*(1.-step(12.5,mat)*step(mat,13.5));
  float scale=isSet>.5?1.9:2.9; // cells per unit, a thumb is about 0.3 units
  float h=0.; vec3 g=q*scale, base=floor(g-.5);
  for(int i=0;i<8;i++){
    vec3 id=base+vec3(i&1,(i>>1)&1,(i>>2)&1);
    float life=h13(id+4.7);
    float epoch=isSet>.5?0.:floor(uPose/6.+life*3.);     // each print lives about six poses, never all at once
    vec3 rnd=h33(id+epoch*17.3+mat*.0);
    vec3 d=(g-id-.5-(rnd-.5)*.55)/scale;
    float near=1.-smoothstep(.5,.7,length(d)*scale);
    d-=n*dot(d,n);
    float rad=(isSet>.5?.2:.145)*(.75+.5*rnd.x), L=length(d);
    float m=near*smoothstep(rad,rad*.35,L);
    vec3 axis=normalize(rnd-.5+1e-3); axis-=n*dot(axis,n);
    float along=dot(d,normalize(axis+1e-4));
    vec3 off=d+axis*(rad*(.75+.9*rnd.y)); float ridge=length(off-axis*dot(off,axis)*.35);
    h-=m*(.013+.020*rnd.y);
    if(rnd.z>.42) h+=m*smoothstep(.5,.75,rnd.z+.12)*.0020*sin(ridge*370.+7.*vnoise(q*6.+rnd*7.)+rnd.x*6.);
  }
  h+=.013*vnoise(q*9.)+.0036*vnoise(q*31.)+.0015*vnoise(q*88.);
  if(mat==WOOD||mat==LEG){ // grain dragged with a tool
    vec3 a=mat==WOOD?q:q.yxz;
    float l=vnoise(vec3(a.x*1.6,a.y*24.,a.z*24.))+.5*vnoise(vec3(a.x*2.3,a.y*55.,a.z*55.));
    h+=.012*l;
  }
  if(mat==WALL) h+=.02*vnoise(vec3(q.xy*vec2(2.6,5.),1.));
  return h;
}

vec3 local(vec3 p,float mat){
  if(mat==WATER) return p-uGlass*step(.02,uMould.y);
  if(mat>6.5) return p;
  vec3 h=uHeadInv*(p-uHead);
  if(length(h*vec3(1.,1.,1.))<.72||mat>3.5) return h;
  if(length(p-uArmA[2])<.2) return p-uArmA[2]+3.;
  return p-uChest*.6;
}

vec3 albedo(float m,vec3 q){
  float mottled=vnoise(q*4.)*.6+vnoise(q*13.)*.4;
  vec3 c=vec3(.88,.205,.022);
  if(m==STRIPE) c=vec3(.33,.05,.012);
  else if(m==WHITE) c=vec3(.76,.74,.75);
  else if(m==PINK) c=vec3(.86,.27,.30);
  else if(m==BLACK) c=vec3(.018,.016,.024);
  else if(m==EYE) c=vec3(.93,.95,.93);
  else if(m==WOOD||m==LEG){
    vec3 a=m==WOOD?q:q.yxz;
    float s=vnoise(vec3(a.x*1.3,a.y*17.,a.z*17.)+4.);
    c=mix(vec3(.30,.105,.062),vec3(.155,.045,.034),smoothstep(.32,.72,s));
    if(m==LEG) c*=.9;
  }
  else if(m==WALL) c=vec3(.03,.36,.42);
  else if(m==FLOOR) c=vec3(.062,.075,.29);
  else if(m==FRAME) c=vec3(.84,.89,.93);
  else if(m==SKY) c=vec3(.30,.66,.93);
  else if(m==HILL) c=vec3(.16,.52,.14);
  else if(m==CLOUD) c=vec3(.95);
  else if(m==SUN) c=vec3(.98,.66,.05);
  else if(m==SKIRT) c=vec3(.84,.89,.93);
  else if(m==WATER){ c=vec3(.018,.15,.80); float swirl=sin(q.y*26.+q.x*9.+7.*vnoise(q*5.)); c=mix(c,vec3(.22,.55,.92),smoothstep(.35,.95,swirl)*(.30+.45*uMould.z)); }
  return c*(.86+.28*mottled);
}

float shadow(vec3 p,vec3 l,float maxT){
  float t=.03, s=1.;
  for(int i=0;i<44;i++){ float d=map(p+l*t).x; s=min(s,.5+.5*d/(.018*t+.004)); if(s<0.||t>maxT) break; t+=clamp(d*.85,.02,.35); }
  s=clamp(s,0.,1.); return s*s*(3.-2.*s);
}
float glassShade(vec3 p,vec3 l){
  float t=.03; for(int i=0;i<18;i++){ float d=glassMap(p+l*t); if(d<.004) return .72; t+=max(d,.015); if(t>3.) break; } return 1.;
}

vec3 shade(vec3 p,vec3 rd,float mat){
  vec2 e=vec2(.0022,-.0022);
  vec3 n=normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);
  vec3 smoothN=n, q=local(p,mat);
  float amt=(mat==BLACK||mat==EYE)?.35:(mat==WHITE||mat==PINK)?.75:1.;
  float eps=.0025, h0=relief(q,mat,n);
  vec3 g=vec3(relief(q+vec3(eps,0,0),mat,n),relief(q+vec3(0,eps,0),mat,n),relief(q+vec3(0,0,eps),mat,n))-h0;
  g/=eps; if(mat<6.5&&length(uHeadInv*(p-uHead))<.72) g=g*uHeadInv; // back to world
  g-=n*dot(g,n);
  n=normalize(n-g*amt*.85);

  vec3 L=normalize(uLight-p), V=-rd, H=normalize(L+V);
  float sh=shadow(p+smoothN*.012,L,9.)*glassShade(p+smoothN*.02,L);
  float ao=1., w=.55; for(int i=1;i<=5;i++){ float s=.028*float(i*i)*.55+.012; ao-=w*max(0.,s-map(p+smoothN*s).x)/s*.42; w*=.8; }
  ao=clamp(ao,.12,1.);
  vec3 c=albedo(mat,q);

  float nl=dot(n,L), wrap=clamp((nl+.28)/1.28,0.,1.);
  // light leaking through thin clay warms the edge of the shadow
  float thin=clamp(map(p+L*.16).x/.16+.55,0.,1.);
  vec3 bleed=pow(c,vec3(.72))*thin*(mat<4.5||mat==WATER?1.:.35);
  vec3 key=vec3(1.,.955,.9)*2.35*uKey;
  vec3 col=c*key*wrap*mix(sh,1.,.05);
  col+=bleed*vec3(1.,.72,.55)*.26*(1.-wrap*sh)*ao;
  vec3 sky=mix(vec3(.26,.20,.30),vec3(.50,.68,.86),n.y*.5+.5);
  col+=c*sky*.62*ao;
  col+=c*vec3(.55,.75,1.)*.55*clamp(dot(n,normalize(vec3(.9,.35,.45))),0.,1.)*ao;   // cool fill from the window side
  col+=c*vec3(.9,.35,.22)*.22*clamp(-n.y,0.,1.)*ao;                                  // bounce off the table
  float rim=pow(1.-clamp(dot(n,V),0.,1.),3.);
  col+=(c*.7+.05)*vec3(.6,.85,1.)*rim*.5*ao*clamp(n.y*.5+.7,0.,1.);
  float gloss=(mat==BLACK||mat==EYE)?70.:mat==WATER?38.:20.;
  float amtS=(mat==BLACK||mat==EYE)?.55:mat==WATER?.42:(mat==WALL?.07:.17);
  col+=vec3(1.,.97,.93)*pow(clamp(dot(n,H),0.,1.),gloss)*amtS*sh*key.x*.8;
  return col;
}

vec3 glassNormal(vec3 p){ vec2 e=vec2(.002,-.002);
  return normalize(e.xyy*glassMap(p+e.xyy)+e.yyx*glassMap(p+e.yyx)+e.yxy*glassMap(p+e.yxy)+e.xxx*glassMap(p+e.xxx)); }

void main(){
  vec2 px=(gl_FragCoord.xy+uJitter-uRes*.5)/uRes.y;
  vec3 at=vec3(.12,.80,.2);
  vec3 f=normalize(at-uCam), rt=normalize(cross(f,vec3(0,1,0))), up=cross(rt,f);
  float focus=dot(vec3(.0,.8,.42)-uCam,f);
  vec3 dir=f+(px.x*rt+px.y*up)*(4.5/length(at-uCam));
  vec3 focal=uCam+dir*focus;
  vec3 ro=uCam+rt*uLens.x+up*uLens.y, rd=normalize(focal-ro);

  float t=8.6, tMax=16.; vec2 hit=vec2(0);
  for(int i=0;i<130;i++){ hit=map(ro+rd*t); if(hit.x<.0009||t>tMax) break; t+=hit.x*.78; }
  vec3 col=shade(ro+rd*t,rd,hit.y);

  // cloudy glass in front of it: every wall the ray crosses adds a little milk
  {
    vec3 gc=uGlass+transpose(uGlassInv)*vec3(0,.31,0);
    float b=dot(gc-ro,rd), miss=length(ro+rd*b-gc);
    if(miss<.5){
      float s=b-.5, trans=1.; vec3 add=vec3(0);
      for(int layer=0;layer<3;layer++){
        bool found=false;
        for(int i=0;i<40;i++){ float d=glassMap(ro+rd*s); if(d<.0012){found=true;break;} s+=max(d,.002); if(s>b+.5||s>t) break; }
        if(!found||s>t) break;
        vec3 gp=ro+rd*s, n=glassNormal(gp), q=uGlassInv*(gp-uGlass);
        vec3 gg=vec3(relief(q+vec3(.003,0,0),WATER,n),relief(q+vec3(0,.003,0),WATER,n),relief(q+vec3(0,0,.003),WATER,n))-relief(q,WATER,n);
        n=normalize(n-(gg/.003)*.5);
        vec3 L=normalize(uLight-gp), H=normalize(L-rd);
        float nv=clamp(abs(dot(n,rd)),0.,1.);
        float milk=mix(.09,.92,pow(1.-nv,1.6)); milk=mix(milk,.6,smoothstep(.57,.6,q.y)); milk=mix(milk,.55,smoothstep(.06,.02,q.y));
        milk=mix(milk,.85,.55*(1.-uMould.x));
        vec3 gcol=vec3(.60,.84,.93)*(.55+.95*clamp(dot(n,L)*.6+.4,0.,1.));
        gcol+=pow(clamp(dot(n,H),0.,1.),46.)*1.7;
        add+=trans*milk*gcol+trans*pow(clamp(dot(n,H),0.,1.),46.)*.7; trans*=1.-milk;
        float inside=.0; for(int i=0;i<24;i++){ s+=.007; if(glassMap(ro+rd*s)>.002) break; }
        s+=.003;
      }
      col=col*mix(vec3(1),vec3(.9,.98,1.),1.-trans)*trans+add;
    }
  }
  o=vec4(min(col,vec3(8.))*uWeight,uWeight);
}`,
};
