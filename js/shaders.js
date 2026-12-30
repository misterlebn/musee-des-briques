'use strict';
/* ------------------------------------------------------------------
   shaders.js : les dimensions des lieux et tous les programmes GLSL
   Repère : x vers l'est, y vers le haut, z vers le sud. Unités : mètres
   ------------------------------------------------------------------ */
const LIEU = {
  atelier: { x: 13, z0: -12, z1: 12, h: 8.5 },
  entrepot: { x: 23, z0: 12.6, z1: 66.6, h: 11 },      // 6 sheds de 9 m
  cote: { x0: 23.6, x1: 53.6, z0: 21.6, z1: 57.6, h: 9.5 }, // hangar des palettes (ouest) et silo (est)
  shed: { pas: 9, haut: 3 },
  sous: { y: -5, x: 20, z0: 84, z1: 120, plafond: -.8 },
  coffre: { x0: 20.8, x1: 31, z0: 96, z1: 108 },
  nef: { x: 8, z0: -92.6, z1: -12.6, h: 9, voute: 13 },
  salle: { x0: 8.5, x1: 23.5, pas: 16, larg: 15, z: -13.1, h: 6.5 },
  hall: { x: 18, z0: -130, z1: -93.6, h: 22 },
  hangar: { x: 30, z0: -257.4, z1: -185.4, h: 22, place: i => [i & 1 ? 15.6 : -15.6, -194.4 - (i >> 1) * 17.6] },
  fosse: { r: 4.1, fond: -7.6 },
  fosseHall: { r: 7.2, fond: -13 },
};
const SOLEIL = V.norm([.34, .74, .6]);
const F1 = x => Number.isInteger(x) ? x + '.' : '' + x;

const GL_TETE = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow; precision highp sampler2DArray;
layout(std140) uniform Trame {
  mat4 uVP; mat4 uS0; mat4 uS1;
  vec4 uCam;   // oeil, temps
  vec4 uSun;   // direction du soleil, intensite
  vec4 uSunC;  // couleur, ombres actives
  vec4 uShK;   // texel proche, texel large, nombre de prises, demi-cote proche
  vec4 uOpt;   // mise au point, echelle HDR, studio des vignettes, neige
  vec4 uFront; // direction du regard
  vec4 uLp[16]; vec4 uLc[16]; vec4 uLd[16];
  ivec4 uLn;
};
`;

/* eclairage commun : soleil avec ombres, lampes locales, ambiance et reflets calcules par lieu */
const GL_LUMIERE = `
uniform sampler2DShadow uSh0; uniform sampler2DShadow uSh1;
const float PI=3.14159265;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
struct Lieu{vec3 a;vec3 b;vec3 ciel;vec3 sol;vec3 mur;vec3 par;int k;float amb;};
Lieu lieu(vec3 P){
  Lieu l;
  if(uOpt.z>.5){l.a=vec3(8.5,0.,-44.1);l.b=vec3(23.5,6.5,-29.1);l.ciel=vec3(.86,.88,.92);l.sol=vec3(.56,.56,.58);l.mur=vec3(.46);l.par=vec3(.34);l.k=3;l.amb=1.;return l;} // studio neutre des vignettes
  if(P.z>${F1(LIEU.entrepot.z0 - .3)}){
    if(P.y<-.35&&P.z>66.){ // sous-sol
      l.a=vec3(-20.,-5.,66.);l.b=vec3(20.,-.8,120.);l.ciel=vec3(.052,.066,.092);l.sol=vec3(.036,.038,.048);l.mur=vec3(.058,.066,.086);l.par=vec3(.03);l.k=4;l.amb=1.;
      if(P.x>20.4){l.a=vec3(20.8,-5.,96.);l.b=vec3(31.,-.8,108.);l.ciel=vec3(.42,.3,.13);l.sol=vec3(.26,.17,.06);l.mur=vec3(.4,.27,.1);l.par=vec3(.3,.2,.08);}
      return l;
    }
    float ax=abs(P.x);
    if(ax<23.3){l.a=vec3(-23.,0.,12.6);l.b=vec3(23.,11.,66.6);}
    else if(P.x<0.){l.a=vec3(-53.6,0.,21.6);l.b=vec3(-23.6,9.5,57.6);}
    else {l.a=vec3(23.6,0.,21.6);l.b=vec3(53.6,9.5,57.6);}
    l.ciel=vec3(.50,.55,.64);l.sol=vec3(.30,.25,.21);l.mur=vec3(.20,.145,.115);l.par=vec3(.21,.195,.18);l.k=0;l.amb=1.;
  } else if(P.z>${F1(LIEU.nef.z1 + .3)}){
    l.a=vec3(-13.,0.,-12.);l.b=vec3(13.,8.5,12.);l.ciel=vec3(.62,.60,.58);l.sol=vec3(.37,.30,.24);l.mur=vec3(.36,.31,.27);l.par=vec3(.25,.21,.18);l.k=1;
    l.amb=P.y<-.05?exp(P.y*.30)*.8+.06:1.;
  } else if(P.z>-93.){
    float ax=abs(P.x);
    if(ax<8.25){l.a=vec3(-8.,0.,-92.6);l.b=vec3(8.,9.,-12.6);l.ciel=vec3(.80,.86,.96);l.sol=vec3(.50,.42,.34);l.mur=vec3(.50,.48,.46);l.par=vec3(.30,.20,.12);l.k=2;}
    else{float i=clamp(floor((-13.1-P.z)/16.),0.,4.);float s=sign(P.x);float z1=-13.1-16.*i;
      l.a=vec3(s>0.?8.5:-23.5,0.,z1-15.);l.b=vec3(s>0.?23.5:-8.5,6.5,z1);l.ciel=vec3(.72,.71,.69);l.sol=vec3(.44,.36,.29);l.mur=vec3(.44,.42,.40);l.par=vec3(.28,.19,.11);l.k=3;}
    l.amb=1.;
  } else if(P.z<-170.){l.a=vec3(-30.,0.,-257.4);l.b=vec3(30.,22.,-185.4);l.ciel=vec3(.56,.61,.70);l.sol=vec3(.34,.30,.26);l.mur=vec3(.27,.25,.24);l.par=vec3(.25,.24,.22);l.k=0;l.amb=1.;
  } else {l.a=vec3(-18.,0.,-130.);l.b=vec3(18.,22.,-93.6);l.ciel=vec3(.66,.72,.86);l.sol=vec3(.44,.38,.32);l.mur=vec3(.40,.40,.44);l.par=vec3(.34,.31,.28);l.k=5;l.amb=P.y<-.05?exp(P.y*.2)*.8+.06:1.;}
  return l;
}
/* reflet : rayon contre la boite du lieu, puis dessin des verrieres */
vec3 reflet(vec3 P,vec3 R,float ro,Lieu l){
  vec3 r=vec3(abs(R.x)<1e-4?1e-4:R.x,abs(R.y)<1e-4?1e-4:R.y,abs(R.z)<1e-4?1e-4:R.z);
  vec3 i=1./r;vec3 tm=max((l.a-P)*i,(l.b-P)*i);float t=max(min(tm.x,min(tm.y,tm.z)),.01);
  vec3 h=P+r*t;float w=ro*ro*t*1.1+.05;vec3 moy=mix(l.sol,l.ciel,R.y*.5+.5)*.62;vec3 c;
  vec3 jour=vec3(3.4,3.7,4.2);
  if(tm.y<=t+1e-3&&R.y>0.){
    if(l.k<=1){float s=fract((h.z-12.6)/9.);float f=clamp(r.z/r.y*.3333,0.,1.);float q=w/9.;
      float b=smoothstep(1.-f-q,1.-f+q,s)*(1.-smoothstep(1.-q*.5,1.,s)*.5)*step(.01,f);
      float m=smoothstep(.0,.05+q*2.,abs(fract(h.x*.5)-.5)*2.);
      c=mix(vec3(.30,.30,.31)*(l.k==1?1.1:.8),jour*(l.k==1?.9:1.05),b*mix(m,1.,.35));}
    else if(l.k==2){float b=smoothstep(7.6+w,7.2-w,abs(h.x));float m=smoothstep(.02,.07+w*.6,abs(fract(h.z*.5)-.5)*2.);c=mix(vec3(.6),jour*.8,b*mix(m,1.,.3));}
    else if(l.k==3){vec2 q=abs(h.xz-.5*(l.a.xz+l.b.xz));float b=smoothstep(4.6+w,4.6-w,max(q.x,q.y));c=mix(vec3(.62),jour*.62,b);}
    else if(l.k==5){float d=length(h.xz-.5*(l.a.xz+l.b.xz));float b=smoothstep(8.+w,8.-w,d);c=mix(vec3(.34,.36,.42),jour*.85,b);}
    else c=l.mur*1.4;
  } else if(tm.y<=t+1e-3){c=l.par*1.15;}
  else{float y=clamp((h.y-l.a.y)/(l.b.y-l.a.y),0.,1.);c=l.mur*mix(.72,1.35,y);}
  return mix(c,moy,smoothstep(.45,1.,ro))*l.amb;
}
float prise(sampler2DShadow s,vec3 c,float tx,float a,int n){
  float r=0.;for(int i=0;i<n;i++){float f=sqrt((float(i)+.5)/float(n)),th=float(i)*2.39996+a;r+=texture(s,vec3(c.xy+vec2(cos(th),sin(th))*f*tx,c.z));}return r/float(n);
}
float ombre(vec3 P,vec3 N){
  if(uSunC.w<.5)return 1.;
  int n=int(uShK.z);float a=ign(gl_FragCoord.xy)*6.2832;
  vec3 q=(uS0*vec4(P+N*.012,1.)).xyz*.5+.5;vec2 e=abs(q.xy-.5);
  float bord=max(e.x,e.y),k=q.z<1.?smoothstep(.40,.485,bord):1.,pr=1.;if(k<1.){pr=prise(uSh0,vec3(q.xy,q.z-.0004),uShK.x*2.4,a,n);if(k<=0.)return pr;}
  q=(uS1*vec4(P+N*.06,1.)).xyz*.5+.5;e=abs(q.xy-.5);
  float lo=max(e.x,e.y)>.495||q.z>1.?1.:prise(uSh1,vec3(q.xy,q.z-.0006),uShK.y*1.5,a,n);return mix(pr,lo,k);
}
float dggx(float nh,float a){float q=a*a;float d=nh*nh*(q-1.)+1.;return q/(PI*d*d);}
vec3 lampe(vec3 L,vec3 Lc,vec3 N,vec3 V,vec3 dif,vec3 f0,float a){
  float nl=dot(N,L);if(nl<=0.)return vec3(0.);
  vec3 H=normalize(L+V);float nh=max(dot(N,H),0.),nv=max(dot(N,V),1e-3),vh=max(dot(V,H),0.),k=a*.5;
  vec3 F=f0+(1.-f0)*pow(1.-vh,5.);float vis=.25/((nv*(1.-k)+k)*(nl*(1.-k)+k));
  return Lc*nl*(dif/PI+F*min(dggx(nh,a)*vis,24.));
}
float gPlat=0.;
vec3 eclaire(vec3 P,vec3 N,vec3 Ng,vec3 V,vec3 alb,float ro,float metal,float ao,vec3 emis){
  ro=clamp(ro,.06,1.);float a=max(ro*ro,.012);
  vec3 dif=alb*(1.-metal),f0=mix(vec3(.04),alb,metal);
  Lieu l=lieu(P);
  vec3 c=vec3(0.);
  float s=max(dot(N,uSun.xyz),0.);
  if(s>0.&&P.y>-.6)c+=lampe(uSun.xyz,uSunC.rgb*uSun.w*ombre(P,Ng),N,V,dif,f0,a);
  for(int i=0;i<uLn.x;i++){
    vec3 d=uLp[i].xyz-P;float r2=dot(d,d),R=uLp[i].w;if(r2>R*R)continue;
    float r=sqrt(r2);vec3 L=d/r;float q=r/R;q*=q;q=1.-q*q;float at=q*q/(r2+(uLc[i].w>-.5?2.6:.4));
    if(uLc[i].w>-.5){float k=dot(-L,uLd[i].xyz);at*=smoothstep(uLc[i].w,uLd[i].w,k);}
    if(at>0.001)c+=lampe(L,uLc[i].rgb*at,N,V,dif,f0,a);
  }
  vec3 amb=mix(l.sol,l.ciel,N.y*.5+.5)*l.amb;
  if(uOpt.z<.5&&l.k!=4&&P.y>-.1){
    vec3 dm=max(min(P-l.a,l.b-P),0.),an=1.-abs(Ng);float coin=1.;
    coin*=1.-.42*an.x*exp(-dm.x*1.15);coin*=1.-.42*an.z*exp(-dm.z*1.15);coin*=1.-.36*an.y*exp(-max(P.y-l.a.y,0.)*1.5);
    amb*=coin*(l.k==2||l.k==3?.74:.80);ao*=mix(1.,coin,.5);
    amb+=uSunC.rgb*uSun.w*vec3(.030,.025,.020)*(.55-.45*N.y)*exp(-max(P.y-l.a.y,0.)*.16)*coin; // lumiere renvoyee par le sol
  }
  vec3 a3=2.0404*dif-.3324,b3=-4.7951*dif+.6417,c3=2.7552*dif+.6903;vec3 aoc=max(vec3(ao),((ao*a3+b3)*ao+c3)*ao);
  c+=dif*amb*aoc;
  vec3 Nr=normalize(mix(N,Ng,gPlat));float nv=max(dot(Nr,V),0.);vec3 R=reflect(-V,Nr);
  const vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04);vec4 q=ro*c0+c1;float a4=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 AB=vec2(-1.04,1.04)*a4+q.zw;
  c+=reflet(P,R,ro,l)*(f0*AB.x+AB.y)*mix(ao,1.,.25)*(1.+metal);
  return c+emis;
}
vec3 sl(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
`;

/* ---------- surfaces du decor : textures en tableau ---------- */
const VS_DECOR = `
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aU;layout(location=3) in vec4 aC;layout(location=4) in uvec4 aM;
#ifdef INST
layout(location=5) in vec4 i0;layout(location=6) in vec4 i1;layout(location=7) in vec4 i2;layout(location=8) in vec4 iC;
#else
uniform mat4 uM;
#endif
uniform vec4 uTeinte;
#ifdef OMBRE
uniform mat4 uSP;
void main(){
#ifdef INST
  vec3 p=vec3(dot(i0,vec4(aP,1.)),dot(i1,vec4(aP,1.)),dot(i2,vec4(aP,1.)));
#else
  vec3 p=(uM*vec4(aP,1.)).xyz;
#endif
  gl_Position=uSP*vec4(p,1.);
}
#else
out vec3 vP;out vec3 vN;out vec2 vU;out vec4 vC;flat out uvec4 vM;
void main(){
#ifdef INST
  vec3 p=vec3(dot(i0,vec4(aP,1.)),dot(i1,vec4(aP,1.)),dot(i2,vec4(aP,1.)));
  vN=normalize(vec3(dot(i0.xyz,aN.xyz),dot(i1.xyz,aN.xyz),dot(i2.xyz,aN.xyz)));
  vC=vec4(mix(aC.rgb,aC.rgb*iC.rgb,1.),aC.a);
#else
  vec3 p=(uM*vec4(aP,1.)).xyz;vN=mat3(uM)*aN.xyz;vC=aC;
#endif
  vC.rgb*=uTeinte.rgb;
  vP=p;vU=aU;vM=aM;if(aM.x==15u){vec3 a=abs(vN);vU=(a.y>=max(a.x,a.z)?p.xz:a.x>a.z?p.zy:p.xy)*1.9;}gl_Position=uVP*vec4(p,1.);
}
#endif`;
const FS_DECOR = `
in vec3 vP;in vec3 vN;in vec2 vU;in vec4 vC;flat in uvec4 vM;
uniform sampler2DArray uTa;uniform sampler2DArray uTn;uniform vec4 uTeinte;uniform sampler2D uRf;
out vec4 o;
void main(){
  vec3 N0=normalize(vN);vec3 V=normalize(uCam.xyz-vP);
  if(!gl_FrontFacing)N0=-N0;
  float L=float(vM.x);vec3 q=vec3(vU,L);
  vec4 t=texture(uTa,q);vec4 n=texture(uTn,q);
  vec3 alb=t.rgb*t.rgb*sl(vC.rgb);float ro=vM.z>0u?float(vM.z)/255.:t.a;float metal=float(vM.w)/255.;
  vec3 dp1=dFdx(vP),dp2=dFdy(vP);vec2 du1=dFdx(vU),du2=dFdy(vU);
  vec3 p2=cross(dp2,N0),p1=cross(N0,dp1);vec3 T=p2*du1.x+p1*du2.x,B=p2*du1.y+p1*du2.y;float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));
  vec2 nn=n.xy*2.-1.;vec3 N=normalize(T*im*nn.x+B*im*nn.y+N0*max(1.-dot(nn,nn)*.5,.2));
  if(dot(du1,du1)+dot(du2,du2)<1e-12)N=N0;
  float em=vC.a;vec3 e=vec3(0.);
  if(vM.y==1u)e=sl(vC.rgb)*em*8.;          // surface lumineuse
  if(vM.y==2u){float f=pow(1.-max(dot(N0,V),0.),3.);e=sl(vC.rgb)*em*8.*(.35+.65*f);}
  gPlat=.85;vec3 c=eclaire(vP,N,N0,V,alb,ro,metal,n.z,e*uTeinte.a);
  if(vM.y==3u){float b=1.-abs(dot(N0,V));c+=alb*(.07+.30*b*b+.25*pow(max(dot(-V,uSun.xyz),0.),3.));} // feuillage : la lumiere traverse
  // sols polis du musee : image en miroir
  if(uFront.w>.5&&N0.y>.9&&abs(vP.y)<.04&&(vM.x==5u||vM.x==6u||vM.x==13u)){
    vec2 ts=vec2(textureSize(uRf,0));vec2 u=gl_FragCoord.xy*.5/ts+(N.xz-N0.xz)*.018;float dy=(1.+ro*7.)/ts.y;
    vec4 rr=texture(uRf,u)*.5+texture(uRf,u+vec2(0.,dy))*.25+texture(uRf,u-vec2(0.,dy))*.25;
    float f=1.-max(dot(N0,V),0.);float k=(vM.x==5u?.09:.17)+.5*f*f*f;c=c*(1.-k*rr.a)+rr.rgb/uOpt.y*k;
  }
  o=vec4(c*uOpt.y,1.);
}`;

/* ---------- briques : meme surface pour le tas, les oeuvres et les briques en vol ---------- */
const GL_ROT = `vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}\n`;
/* une brique libre : position, echelle, quaternion, couleur */
const VS_BRIQUE = GL_ROT + `
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec3 aK; // genre, centre du tenon
layout(location=5) in vec4 iP;layout(location=6) in vec4 iQ;layout(location=7) in vec2 iC;
uniform vec3 uDemi;
#ifdef OMBRE
uniform mat4 uSP;void main(){gl_Position=uSP*vec4(rot(iQ,aP*iP.w)+iP.xyz,1.);}
#else
out vec3 vP;out vec3 vL;out vec3 vN;out vec3 vK;flat out vec3 vS;flat out vec4 vQ;flat out vec2 vC;
void main(){vec3 p=rot(iQ,aP*iP.w)+iP.xyz;vP=p;vL=aP+uDemi;vS=uDemi*2.;vN=aN.xyz;vK=aK;vQ=iQ;vC=iC;gl_Position=uVP*vec4(p,1.);}
#endif`;
/* une oeuvre : boites et tenons alignes sur la grille, matrice par oeuvre */
const VS_OEUVRE = GL_ROT + `
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec3 aK;
layout(location=5) in vec4 iP;layout(location=6) in vec4 iC; // x y z sx | sz couleur temps drapeau
uniform mat4 uM;uniform vec4 uMq;uniform vec4 uW; // uW : mode tenon, echelle, temps, coupe de couche
#ifdef OMBRE
uniform mat4 uSP;
#endif
#ifndef OMBRE
out vec3 vP;out vec3 vL;out vec3 vN;out vec3 vK;flat out vec3 vS;flat out vec4 vQ;flat out vec2 vC;
#endif
void main(){
  vec3 s=vec3(iP.w*${PAS},${HAUT},iC.x*${PAS});vec3 b=vec3(iP.x*${PAS},iP.y*${HAUT},iP.z*${PAS});vec3 l;
  if(uW.x<.5)l=aP*s;else l=aP+vec3(${PAS / 2},${HAUT},${PAS / 2});
  float dt=uW.z-iC.z;float saut=iC.z>0.&&dt<.22?(1.-dt/.22)*(1.-dt/.22)*.045:0.;
  vec3 p=b+l;p.y+=saut;
  if((uW.y<0.?(iC.w>=0.||iC.w<-2.5):iC.w<0.)||iP.y>uW.w)p=vec3(0.);
#ifdef OMBRE
  gl_Position=uSP*(uM*vec4(p,1.));
#else
  vec4 q=uM*vec4(p,1.);vP=q.xyz;vL=l;vS=s;vN=aN.xyz;vK=aK;vQ=uMq;vC=vec2(iC.y,iC.w);gl_Position=uVP*q;
#endif
}`;
const FS_BRIQUE = GL_ROT + `
in vec3 vP;in vec3 vL;in vec3 vN;in vec3 vK;flat in vec3 vS;flat in vec4 vQ;flat in vec2 vC;
uniform vec4 uPal[${NBC}];uniform vec4 uFx; // fantome, opacite, eclat, peinture des tenons
out vec4 o;
void main(){
  int ci=int(vC.x+.5);vec4 pal=uPal[ci];vec3 alb=pal.rgb;vec3 n=normalize(vN);float ro=.2,metal=0.,ao=1.,em=0.;
  float px=length(fwidth(vP));
  if(vK.x<.5){
    vec3 d=min(vL,vS-vL),an=abs(n),s=sign(vL-vS*.5);
    float w=.0062,fa=clamp(1.7-px/w*1.15,0.,1.);
    vec3 e=(1.-smoothstep(0.,w,d))*(1.-step(.5,an));
    float m=min(min(an.x>.5?9.:d.x,an.y>.5?9.:d.y),an.z>.5?9.:d.z);
    if(n.y>.5&&(uFx.w>.5)){ // tenons peints, vus de loin
      vec2 g=fract(vL.xz/${PAS})-.5;float r=length(g)*${PAS};float f2=clamp(1.6-px/.03,0.,1.);
      float an2=smoothstep(.024,.030,r)*(1.-smoothstep(.031,.037,r));
      n.xz+=normalize(g+1e-5)*an2*.9*f2;ao*=1.-.42*f2*smoothstep(.029,.033,r)*(1.-smoothstep(.033,.05,r));
    }
    if(n.y<-.5){ // dessous creux
      vec2 g=min(vL.xz,vS.xz-vL.xz);float c=smoothstep(.011,.014,min(g.x,g.y));vec2 t=fract(vL.xz/${PAS}+.5)-.5;float r=length(t)*${PAS};
      float tube=smoothstep(.030,.032,r)*(1.-smoothstep(.040,.042,r));if(min(vS.x,vS.z)<.15)tube=0.;c*=1.-tube;ao*=mix(1.,.16,c);ro=mix(ro,.7,c);
    }
    n=normalize(n+s*e*.85*fa);
    ao*=1.-.62*clamp(1.6-px/.006,.12,1.)*(1.-smoothstep(0.,.0026+px*.5,m));
  } else {
    vec2 g=vL.xz-vK.yz;float r=length(g);
    if(vK.x>1.5){float b=smoothstep(.0245,.030,r);n=normalize(n+vec3(g.x,0.,g.y)/max(r,1e-4)*b*.8);}
    else ao*=mix(.62,1.,clamp((vL.y-vS.y)/.02,0.,1.));
  }
  vec3 N=normalize(rot(vQ,n)),Ng=normalize(rot(vQ,vN)),V=normalize(uCam.xyz-vP);
  if(uFx.x>1.5&&uFx.x<2.5){float k=vK.x<.5?1.:.4;o=vec4(mix(vec3(1.),vec3(.80,.915,.955),k),.03*k);return;} // verre : absorption, dans n'importe quel ordre
  float gr=fract(sin(dot(vec3(vQ.xy,vS.x)+vQ.z,vec3(12.99,78.23,37.7)))*43758.5);ro=.15+.13*gr;alb*=.955+.075*fract(gr*7.3);
  if(pal.a>1.5){metal=.82;ro=.23;em=.10;}
  float op=1.;
  if(pal.a>.5&&pal.a<1.5){ro=.06;em=.06;alb=mix(alb,vec3(1.),.3);if(uFx.x<.5&&vP.y<-.4&&vP.z>66.){float q=.5+.5*sin(uCam.w*1.3+vP.x*.9+vP.z*.7);alb=mix(alb,vec3(.35,.8,1.),.55);em=.16+.3*q*q;}}
  vec3 c=eclaire(vP,N,Ng,V,alb*(uFx.x>2.5?.35:1.),ro,metal,ao,alb*em);
  if(pal.a>.5&&pal.a<1.5){float t=pow(max(dot(-V,uSun.xyz),0.),3.);c+=alb*uSunC.rgb*t*.9+alb*.10*(1.-abs(dot(N,V)));} // translucide
  if(uFx.x>2.5){float f=pow(1.-abs(dot(N,V)),3.);op=clamp(.16+f*.55+dot(c,vec3(.12)),0.,1.);o=vec4(c*uOpt.y*mix(op,1.,.45),op);return;} // verre : reflets
  if(vC.y>1.5)c=mix(c,alb*1.6+.25,.35+.25*sin(uCam.w*9.)); // brique visee
  if(uFx.x>.5&&uFx.x<1.5){float f=pow(1.-abs(dot(N,V)),2.);c=alb*(.55+uFx.z*.6)+f*.5;op=uFx.y;if(vC.y<-1.5){c=alb*1.5+.3+.2*sin(uCam.w*10.);op=min(1.,uFx.y+.4);}}
  o=vec4(c*uOpt.y,op);
}`;

/* ---------- panneaux, affiches et peintures murales ---------- */
const VS_SIGNE = `
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aU;layout(location=3) in vec4 aC;
uniform mat4 uM;out vec3 vP;out vec3 vN;out vec2 vU;out vec4 vC;
void main(){vec4 p=uM*vec4(aP,1.);vP=p.xyz;vN=mat3(uM)*aN.xyz;vU=aU;vC=aC;gl_Position=uVP*p;}`;
const FS_SIGNE = `
in vec3 vP;in vec3 vN;in vec2 vU;in vec4 vC;uniform sampler2D uTx;out vec4 o;
void main(){vec4 t=texture(uTx,vU);if(t.a<.02)discard;vec3 N=normalize(vN),V=normalize(uCam.xyz-vP);vec3 a=sl(t.rgb/max(t.a,.001))*sl(vC.rgb);
vec3 c=eclaire(vP,N,N,V,a,.55,0.,1.,a*vC.a*1.6);o=vec4(c*uOpt.y*t.a,t.a);}`;

/* ---------- ciel et exterieur ---------- */
const VS_PLEIN = `out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,DEPTHZ,1.);}`;
const FS_CIEL = `
in vec2 vU;uniform mat4 uInv;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 a=uInv*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam.xyz);
 float y=max(d.y,0.);vec3 c=mix(vec3(1.25,1.12,.98),vec3(.34,.62,1.12),pow(y,.45))*2.1;
 vec2 q=d.xz/(y+.12)*1.3+uCam.w*.004;float f=n(q)*.5+n(q*2.3)*.27+n(q*5.1)*.14+n(q*11.)*.07;c=mix(c,vec3(2.6,2.5,2.45),smoothstep(.46,.78,f)*smoothstep(0.,.2,y)*.85);
 float s=max(dot(d,uSun.xyz),0.);c+=vec3(1.,.8,.5)*(pow(s,900.)*30.+pow(s,24.)*.8);
 if(d.y<0.)c=mix(c,vec3(.8,.82,.86),smoothstep(0.,-.06,d.y));
 if(uOpt.w>.5){c=mix(c,vec3(1.5,1.62,1.85),.5);float A=atan(d.x,d.z),B=asin(clamp(d.y,-1.,1.));for(int i=0;i<5;i++){float I=float(i),k=13.+I*9.;vec2 p=vec2(A*k*1.27,B*k+uCam.w*(2.4+I*.55));p.x+=sin(p.y*.4+I*2.)*.6;vec2 g=floor(p),f=fract(p)-.5;float r=h(g+I*17.);vec2 e=vec2(h(g+3.1+I)-.5,h(g+7.7+I)-.5)*.6;c=mix(c,vec3(4.2,4.3,4.5),smoothstep(.17,.05,length(f-e))*step(.42,r)*.95);}} // il neige
 o=vec4(c*uOpt.y,1.);}`;

/* ---------- particules lumineuses : poussieres, etincelles, flocons ---------- */
/* de petits rectangles face à la caméra, pas des « points » : certains pilotes Intel plantent avec ces derniers */
const VS_POINT = `
layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;uniform vec3 uEcran;uniform float uClair;out vec2 vQ;flat out vec4 vC;flat out vec3 vS;
void main(){vec4 p=uVP*vec4(aP.xyz,1.);float w=max(p.w,.05);vec4 c=aC;vS=vec3(-1.);
 if(aP.w<0.){vS=(uS1*vec4(aP.xyz,1.)).xyz*.5+.5;c.rgb*=uSunC.rgb;c.a*=smoothstep(.6,1.6,w)*(1.-smoothstep(6.,10.,w))*1.5;}
 else if(aC.a<0.){c.rgb*=uClair;c.a*=smoothstep(.3,1.4,w);}
 vC=c;vec2 q=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);vQ=vec2(q.x,-q.y)*.5;
 float s=clamp(abs(aP.w)*uEcran.x/w,1.5,300.);p.xy+=q*s/uEcran.yz*p.w;gl_Position=p.w<.05?vec4(2.,2.,2.,1.):p;}`;
const FS_POINT = `
in vec2 vQ;flat in vec4 vC;flat in vec3 vS;uniform sampler2DShadow uSh1;out vec4 o;void main(){vec2 q=vQ;float r=length(q)*2.;if(r>1.)discard;
 if(vC.a<0.){float a=-vC.a*(1.-r*r)*(1.-r*r);vec3 c=vC.rgb*(1.02-.35*q.y);o=vec4(c*a*uOpt.y,a);return;}
 if(vC.a>3.){float a=(vC.a-4.)*(smoothstep(.62,.95,r)*(1.-smoothstep(.95,1.,r))+.09+1.4*(1.-smoothstep(.0,.22,length(q-vec2(-.17,-.17))*2.)));o=vec4(vC.rgb*a*uOpt.y,a*.12);return;}
 float a=1.-r;a=a*a*vC.a;if(vS.x>-.5){vec2 e=abs(vS.xy-.5);a*=uSunC.w>.5&&max(e.x,e.y)<.495?textureLod(uSh1,vec3(vS.xy,vS.z-.001),0.):0.;}o=vec4(vC.rgb*a*uOpt.y,0.);}`;

/* ---------- post-traitement ---------- */
const FS_VAPEUR = `
in vec2 vU;uniform sampler2D uZ;uniform sampler2DShadow uSh1;uniform mat4 uInv;uniform vec4 uK; // proj x, proj y, occlusion, volume
uniform vec2 uPx;out vec4 o;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
const float ZN=.05,ZF=170.;
vec3 pf(ivec2 p){p=clamp(p,ivec2(0),textureSize(uZ,0)-1);float z=texelFetch(uZ,p,0).r,d=ZN*ZF/(ZF-z*(ZF-ZN));vec2 u=(vec2(p)+.5)*uPx;return vec3((u*2.-1.)*d/uK.xy,-d);} // position vue de la camera, au pixel exact
void main(){
  ivec2 pc=ivec2(gl_FragCoord.xy)*2;vec2 uc=(vec2(pc)+.5)*uPx;float z=texelFetch(uZ,min(pc,textureSize(uZ,0)-1),0).r;float ao=1.;ivec2 g=ivec2(gl_FragCoord.xy)&3;int b1=(g.x^g.y),b2=g.y;float a=(float(((b1&1)<<3)|((b2&1)<<2)|(b1&2)|((b2&2)>>1))+.5)/16.;
  if(uK.z>.5&&z<1.){
    vec3 P=pf(pc);float D=-P.z;
    vec3 r=pf(pc+ivec2(1,0))-P,l=P-pf(pc-ivec2(1,0)),u=pf(pc+ivec2(0,1))-P,d=P-pf(pc-ivec2(0,1));
    vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
    float R=.45,sc=clamp(R*uK.y/D*.5,.003,.16);float s=0.,w=0.;const int K=12;
    for(int i=0;i<K;i++){float f=(float(i)+a)/float(K),t=float(i)*2.39996+a*6.2832;vec2 q=uc+vec2(cos(t)*uK.x/uK.y,sin(t))*sc*f*(.35+.65*f);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;
      vec3 v=pf(ivec2(q/uPx))-P;float vv=dot(v,v),vn=dot(v,N)-.010*D-.006;w+=1.;s+=max(vn,0.)/(vv+.02)*(1.-smoothstep(R*R*.7,R*R*1.7,vv))*.17;}
    ao=clamp(1.-s*12./max(w,4.),0.,1.);ao=mix(ao,1.,smoothstep(26.,52.,D));
  }
  float vol=0.;
  if(uK.w>.001){
    vec4 q4=uInv*vec4(vec3(uc,z)*2.-1.,1.);vec3 P=q4.xyz/q4.w,E=uCam.xyz;float D=distance(P,E);
    float L=min(D,46.);vec3 dr=(P-E)/max(D,1e-3);const int S=18;float st=L/float(S);
    for(int i=0;i<S;i++){vec3 q=E+dr*st*(float(i)+a);vec3 c=(uS1*vec4(q,1.)).xyz*.5+.5;vec2 e=abs(c.xy-.5);if(max(e.x,e.y)>.495||c.z>1.)continue;
      float den=q.z>12.3?1.:(q.z>-12.3?.42:.16);if(q.z<-93.)den=q.z<-170.?.12:.5;if(q.y<-.1)den=0.;den*=1.-.5*clamp(q.y/12.,0.,1.);den*=.55+.45*sin(q.x*.55+sin(q.z*.42+uCam.w*.09)*1.7+uCam.w*.05)*sin(q.y*.8+q.z*.33-uCam.w*.07)+.2;vol+=texture(uSh1,vec3(c.xy,c.z-.0008))*den*st;}
    float ph=pow(max(dot(dr,uSun.xyz),0.),3.)*1.7+.42;vol*=uK.w*ph;
  }
  o=vec4(ao,vol,0.,1.);
}`;
const FS_FLOU = `
in vec2 vU;uniform sampler2D uA;uniform sampler2D uZ;uniform vec2 uD;uniform mat4 uInv;out vec4 o;
float lz(ivec2 p){float z=texelFetch(uZ,clamp(p*2,ivec2(0),textureSize(uZ,0)-1),0).r;return .05/(1.0003-z);}
void main(){ivec2 c=ivec2(gl_FragCoord.xy),e=uD.x>0.?ivec2(1,0):ivec2(0,1),m=textureSize(uA,0)-1;float z=lz(c);vec2 s=vec2(0.);float w=0.;for(int i=0;i<4;i++){ivec2 u=clamp(c+e*(i-2),ivec2(0),m);float d=abs(lz(u)-z)/(z*.05+.02);float q=exp(-d)+1e-4;s+=texelFetch(uA,u,0).rg*q;w+=q;}o=vec4(s/w,0.,1.);}`;
const FS_BAISSE = `
in vec2 vU;uniform sampler2D uA;uniform vec2 uPx;uniform float uSeuil;out vec4 o;
vec3 t(vec2 u){vec3 c=min(texture(uA,u).rgb,vec3(60.));if(uSeuil>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-uSeuil,0.)/max(l,1e-4);}return c;}
void main(){vec3 c=t(vU)*4.+t(vU+uPx*vec2(-1,-1))+t(vU+uPx*vec2(1,-1))+t(vU+uPx*vec2(-1,1))+t(vU+uPx);o=vec4(c/8.,1.);}`;
const FS_MONTE = `
in vec2 vU;uniform sampler2D uA;uniform vec2 uPx;out vec4 o;
void main(){vec2 p=uPx;vec3 c=texture(uA,vU+vec2(-2.*p.x,0.)).rgb+texture(uA,vU+vec2(-p.x,p.y)).rgb*2.+texture(uA,vU+vec2(0.,2.*p.y)).rgb+texture(uA,vU+p).rgb*2.+texture(uA,vU+vec2(2.*p.x,0.)).rgb+texture(uA,vU+vec2(p.x,-p.y)).rgb*2.+texture(uA,vU+vec2(0.,-2.*p.y)).rgb+texture(uA,vU-p).rgb*2.;o=vec4(c/12.,1.);}`;
const FS_FINAL = `
in vec2 vU;uniform sampler2D uA;uniform sampler2D uB;uniform sampler2D uC;uniform vec4 uK; // exposition, halo, voile, fondu
uniform vec4 uFlash;uniform float uFl;out vec4 o;
/* courbe Khronos PBR Neutral : garde les couleurs vives */
vec3 neutre(vec3 c){const float s=.76,d=.15;float x=min(c.r,min(c.g,c.b));float f=x<.08?x-6.25*x*x:.04;c-=f;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float k=1.-s;float n=1.-k*k/(p+k-s);c*=n/p;float g=1.-1./(d*(p-n)+1.);return mix(c,vec3(n),g);}
float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  vec3 c=texture(uA,vU).rgb;
  if(uFl>.002){vec2 d=vU-.5;vec2 pas=d*uFl*.052*smoothstep(.10,.55,length(d))/6.;float j=h(gl_FragCoord.xy);for(int i=1;i<7;i++)c+=texture(uA,vU-pas*(float(i)-j)).rgb;c/=7.;} // flou de vitesse, le centre reste net
  c/=uOpt.y;vec2 v=texture(uB,vU).rg;
  c*=mix(1.,v.r,.85);c+=uSunC.rgb*v.g;c+=texture(uC,vU).rgb/uOpt.y*uK.y;
  c*=uK.x;vec2 q=vU-.5;c*=1.-dot(q,q)*uK.z;float lu=dot(c,vec3(.2126,.7152,.0722));c=mix(c,c*mix(vec3(.93,.98,1.09),vec3(1.035,1.,.955),smoothstep(.02,.55,lu)),.8);c=max(mix(vec3(lu),c,1.07),0.);c*=mix(.80,1.04,smoothstep(0.,.42,lu));c=neutre(c);
  c=mix(c,uFlash.rgb,uFlash.a);c*=uK.w;if(uOpt.x>.5)c=vec3(v.r);
  c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));
  o=vec4(c+(h(gl_FragCoord.xy)-.5)/255.,1.);
}`;

/* ---------- fabrique des textures de matieres ---------- */
const FS_MATIERE = `#version 300 es
precision highp float;in vec2 vU;uniform int uL;layout(location=0) out vec4 oA;layout(location=1) out vec4 oN;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float pn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 #define H(a,b) h1(mod(i+vec2(a,b),per)+.37)
 return mix(mix(H(0.,0.),H(1.,0.),f.x),mix(H(0.,1.),H(1.,1.),f.x),f.y);}
float fbm(vec2 u,float per){float s=0.,a=.5;vec2 p=u*per;for(int i=0;i<6;i++){s+=a*pn(p,per);p*=2.;per*=2.;a*=.5;}return s;}
vec3 teinte(float r){ // couleurs vives des briques, pour le dessous du tas
 if(r<.27)return vec3(.69,.004,.012);if(r<.52)return vec3(1.,.58,.003);if(r<.75)return vec3(.003,.09,.58);return vec3(.86,.86,.82);}
void m(vec2 u,out vec3 c,out float r,out float h,out float ao){
 c=vec3(.5);r=.5;h=0.;ao=1.;float f=fbm(u,4.),g=fbm(u+.37,16.),k=pn(u*256.,256.);
 if(uL==0){ // beton poli
  c=vec3(.34,.335,.325)*mix(.72,1.18,f)*mix(.9,1.08,g);r=mix(.42,.72,smoothstep(.35,.65,f));h=g*.10;
  float ta=smoothstep(.62,.72,fbm(u+.71,3.));c*=1.-.3*ta;r-=.1*ta;vec2 j=abs(fract(u)-.5);float q=smoothstep(.4965,.4985,max(j.x,j.y));c*=1.-.6*q;h-=q*.5;
  c=mix(c,vec3(.5),step(.985,h1(floor(u*300.)))*.12);}
 else if(uL==1){ // mur de briques anciennes, 8 x 24
  vec2 p=u*vec2(8.,24.);p.x+=.5*mod(floor(p.y),2.);vec2 i=vec2(mod(floor(p.x),8.),floor(p.y)),q=fract(p);float n=h1(i+3.1);
  vec2 e=min(q,1.-q)*vec2(.22,.0733);float d=min(e.x,e.y)+(g-.5)*.004;float b=smoothstep(.003,.0065,d);
  vec3 br=mix(vec3(.34,.105,.062),vec3(.52,.20,.115),n);br*=mix(.72,1.2,g)*mix(.85,1.1,f);if(n>.93)br*=.42;
  c=mix(vec3(.46,.43,.39)*mix(.7,1.1,g),br,b);r=mix(.95,.82,b);h=b*.7+g*.16;ao=mix(.62,1.,b);}
 else if(uL==2){ // tole nervuree
  float s=fract(u.x*8.);float w=smoothstep(.08,.2,s)*(1.-smoothstep(.55,.67,s));c=vec3(.60,.62,.64)*mix(.86,1.06,f);r=.72;h=w*.6;float ro=smoothstep(.66,.74,fbm(u+.2,5.));c=mix(c,vec3(.33,.14,.06),ro*.35);ao=mix(.8,1.,w);}
 else if(uL==3){c=vec3(.92)*mix(.93,1.04,f);r=.38+.14*g;h=k*.02+g*.05;}
 else if(uL==4){ // planches
  float i=floor(u.x*6.);vec2 q=vec2(fract(u.x*6.),u.y);float n=h1(vec2(i,2.));float y=fract(q.y+n);float gr=fbm(vec2(u.x*3.+n,u.y*.25+n),24.);float an=sin((q.x*3.+gr*7.+n*9.)*6.)*.5+.5;
  c=mix(vec3(.42,.255,.125),vec3(.62,.41,.22),gr*.8+an*.2)*mix(.8,1.12,n);float e=smoothstep(0.,.035,min(q.x,1.-q.x))*smoothstep(0.,.006,min(y,1.-y));c*=mix(.35,1.,e);r=.62+.12*gr;h=e*.5+gr*.12;ao=mix(.5,1.,e);}
 else if(uL==5){ // parquet en point de Hongrie : 4 travees de 40 cm
  float x=u.x*4.,i=floor(x),fx=fract(x);float s=mod(i,2.)<.5?1.:-1.;float y=u.y*16.+s*(fx-.5)*2.6;float j=mod(floor(y),16.),fy=fract(y);float n=h1(vec2(i,j)+5.7);
  float gr=fbm(vec2(fx*.12+n,fy*.12+n*3.),30.)+.0;c=mix(vec3(.44,.25,.115),vec3(.66,.42,.21),n*.65+gr*.45);float e=smoothstep(0.,.04,min(fy,1.-fy))*smoothstep(0.,.012,min(fx,1.-fx));c*=mix(.32,1.,e);r=.2+.12*gr;h=e*.24+n*.05;ao=mix(.6,1.,e);}
 else if(uL==6){ // dalles de marbre clair
  vec2 q=u*2.;vec2 i=mod(floor(q),2.);vec2 e=min(fract(q),1.-fract(q));float n=h1(i+1.7);float v=abs(fbm(u+n*3.,3.)-.5+.25*(fbm(u+n,9.)-.5));float ve=1.-smoothstep(0.,.035,v);
  c=mix(vec3(.80,.79,.77),vec3(.52,.53,.56),ve*.55)*mix(.93,1.03,n);float b=smoothstep(.0015,.004,min(e.x,e.y));c*=mix(.5,1.,b);r=.13+.05*g;h=b*.12;}
 else if(uL==7){c=vec3(.93,.925,.915)*mix(.975,1.01,f);r=.88;h=g*.05+k*.025;} // platre peint
 else if(uL==8){float s=fract(u.x*64.);c=vec3(.60,.42,.255)*mix(.92,1.05,f)*mix(.97,1.03,s);r=.86;h=.03*sin(s*6.28)+.04*g;} // carton
 else if(uL==9){ // paves
  vec2 p=u*vec2(8.,8.);p.x+=.5*mod(floor(p.y),2.);vec2 i=vec2(mod(floor(p.x),8.),floor(p.y)),q=fract(p)-.5;float n=h1(i);float d=max(abs(q.x),abs(q.y))+ (g-.5)*.1;float b=1.-smoothstep(.40,.48,d);c=vec3(.33,.33,.35)*mix(.7,1.2,n)*mix(.8,1.1,g);c*=mix(.4,1.,b);r=.7;h=b*.8*(1.-dot(q,q));ao=mix(.5,1.,b);}
 else if(uL==10){ // briques en vrac, vues de loin
  float bd=-9.;vec3 bc=vec3(0.);float bh=0.;vec2 g0=u*9.;for(int a=-2;a<=2;a++)for(int b=-2;b<=2;b++)for(int z=0;z<2;z++){vec2 i=floor(g0)+vec2(a,b);vec2 w=mod(i,9.);float n=h1(w+float(z)*17.3),n2=h1(w+7.7+float(z)*3.1),n3=h1(w+2.2+float(z));vec2 q=g0-i-.5-(vec2(n,n2)-.5)*.9;float t=n3*6.283;q=mat2(cos(t),-sin(t),sin(t),cos(t))*q;vec2 e=vec2(.88,.45)-abs(q);float d=min(e.x,e.y);if(d>0.){float lv=n2+float(z);if(lv>bd){bd=lv;bc=teinte(n)*mix(.55,1.,lv*.5)*mix(.45,1.,smoothstep(0.,.05,d));vec2 s=fract(q/.44)-.5;float ri=length(s);bh=lv*.4+(1.-smoothstep(.28,.32,ri))*.12+dot(q,vec2(n-.5,n2-.5))*.5;}}}
  c=bd<0.?vec3(.02):bc;r=.35;h=bh;ao=bd<0.?.3:mix(.6,1.,bd*.5);}
 else if(uL==11){ // beton brut coffre
  c=vec3(.56,.555,.54)*mix(.86,1.08,f)*mix(.95,1.04,g);r=.78;vec2 q=fract(u*vec2(1.,2.));vec2 e=min(q,1.-q)*vec2(1.8,.9);float b=smoothstep(.003,.007,min(e.x,e.y));c*=mix(.62,1.,b);h=b*.4+g*.12;vec2 t=(abs(q-.5)-vec2(.33,.27))*vec2(1.8,.9);float d=length(t);float o=1.-smoothstep(.016,.02,d);c*=1.-.6*o;h-=o*.5;}
 else if(uL==12){c=vec3(.82)*mix(.86,1.06,k)*mix(.94,1.04,f);r=.97;h=k*.35;} // tapis
 else if(uL==13){vec2 q=u*4.;float s=mod(floor(q.x)+floor(q.y),2.);vec2 e=min(fract(q),1.-fract(q));float v=1.-smoothstep(0.,.05,abs(fbm(u+s*.3,5.)-.5));c=mix(vec3(.80,.79,.76),vec3(.06,.06,.068),s);c=mix(c,vec3(.45),v*.12);float b=smoothstep(.004,.012,min(e.x,e.y));c*=mix(.5,1.,b);r=.13;h=b*.12;} // damier
 else if(uL==14){c=vec3(1.);r=.5;h=0.;}
 else { // tole larmee
  vec2 q=u*10.;vec2 i=floor(q);vec2 w=fract(q)-.5;float s=mod(i.x+i.y,2.)<.5?1.:-1.;w=mat2(.7071,s*.7071,-s*.7071,.7071)*w;float d=length(w*vec2(1.,3.6));float b=1.-smoothstep(.36,.44,d);c=vec3(.52,.53,.55)*mix(.8,1.08,f);r=.34+.16*f;h=b*.6;c*=mix(.92,1.1,b);}
}
void main(){
 vec3 c,d;float r,h,a,r2,hx,hy,a2;m(vU,c,r,h,a);float e=1./512.;m(fract(vU+vec2(e,0.)),d,r2,hx,a2);m(fract(vU+vec2(0.,e)),d,r2,hy,a2);
 float k=uL==5||uL==6||uL==13?1.2:uL==0?.45:uL==12?.7:uL==10?1.8:uL==2?1.1:2.4;vec2 n=clamp(vec2(h-hx,h-hy)*k*3.,-.95,.95);
 oA=vec4(sqrt(clamp(c,0.,1.)),r);oN=vec4(n*.5+.5,a,h);
}`;
