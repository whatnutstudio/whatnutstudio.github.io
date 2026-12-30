// Finition d'image : halo de lumière, rayons du soleil, contraste doux et vignette. S'éteint sur les appareils lents.
import * as T from 'three';
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
  constructor(r){this.r=r;const o={type:T.HalfFloatType,depthBuffer:false};this.A=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});this.B=new T.WebGLRenderTarget(4,4,o);this.C=new T.WebGLRenderTarget(4,4,o);
    this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.s=new T.Scene();this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.s.add(this.q);const M=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:f,depthTest:false,depthWrite:false});
    this.br=M({t:{value:null},px:{value:new T.Vector2()}},`uniform sampler2D t;uniform vec2 px;varying vec2 v;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.)*px;c+=min(texture2D(t,v+o).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.62,1.7,l),1.);}`);
    this.bl=M({t:{value:null},d:{value:new T.Vector2()},sun:{value:new T.Vector3()}},`uniform sampler2D t;uniform vec2 d;uniform vec3 sun;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*.2;for(int i=1;i<6;i++){float f=float(i),w=.155*(1.-f/6.5);c+=(texture2D(t,v+d*f*1.7).rgb+texture2D(t,v-d*f*1.7).rgb)*w;}
      if(sun.z>.01){vec2 s=(sun.xy-v)/11.;vec2 p=v;vec3 g=vec3(0.);for(int i=0;i<10;i++){p+=s;g+=texture2D(t,p).rgb*(1.-float(i)/13.);}c+=g*.045*sun.z;}gl_FragColor=vec4(c,1.);}`);
    this.fi=M({t:{value:null},b:{value:null},as:{value:1},g:{value:0}},`uniform sampler2D t,b;uniform float as,g;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*.42;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.10);c*=mix(vec3(.965,.99,1.05),vec3(1.035,1.005,.955),smoothstep(.02,.65,l));
      vec2 q=(v-.5)*vec2(min(as,1.),min(1./as,1.));c*=1.-.62*dot(q,q)*1.35;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+g,vec2(12.9898,78.233)))*43758.5)-.5)*.012;}`)}
  size(w,h){this.w=w;this.h=h;this.A.setSize(w,h);const a=Math.max(2,w>>2),b=Math.max(2,h>>2);this.B.setSize(a,b);this.C.setSize(a,b)}
  pass(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.s,this.cam)}
  render(s,c,sun,time){const r=this.r,sh=r.shadowMap.autoUpdate;r.setRenderTarget(this.A);r.render(s,c);r.shadowMap.autoUpdate=false;const B=this.B,C=this.C;
    this.br.uniforms.t.value=this.A.texture;this.br.uniforms.px.value.set(1/this.w,1/this.h);this.pass(this.br,B);const u=this.bl.uniforms;
    u.t.value=B.texture;u.d.value.set(1/B.width,0);u.sun.value.copy(sun);this.pass(this.bl,C);u.t.value=C.texture;u.d.value.set(0,1/B.height);u.sun.value.z=0;this.pass(this.bl,B);
    const f=this.fi.uniforms;f.t.value=this.A.texture;f.b.value=B.texture;f.as.value=this.w/this.h;f.g.value=time%7;this.pass(this.fi,null);r.shadowMap.autoUpdate=sh}
}
