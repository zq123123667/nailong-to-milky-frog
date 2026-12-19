(async function(){
'use strict';
const canvas=one('#gl'),element=one('#actor');
function fallback(){if(typeof flatLaugh!=='undefined')flatLaugh.prepare();element.classList.remove('ready');frame.classList.remove('world');frame.classList.add('static-art');one('#dragline span').textContent='Tap me!';element.title='Tap to laugh';element.setAttribute('aria-label','Milky Frog. Tap to laugh');window.frog=null}
try {
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
 if(!gl||!window.THREE)return fallback();
 const T=window.THREE,encoded=one('#frog64');
 const data=encoded?Uint8Array.from(atob(encoded.textContent),c=>c.charCodeAt(0)).buffer:await (await fetch('frog-lite.glb')).arrayBuffer();
 const loader=new GLTFL().setMeshoptDecoder(MeshoptDecoder),gltf=await loader.parseAsync(data,'');
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.setClearColor(0x000000,0);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,16/9,.04,50);
 const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.035).texture;scene.environmentIntensity=.38;pm.dispose();
 function dir(c,i,x,y,z){const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l);return l}
 const key=dir(0xfff7df,2.45,-3.9,4.8,2.4),edge=dir(0xffe3a0,5.2,2,2.2,-2.4),rim=dir(0x87ffe2,1.95,-2,.9,-2.3);
 const fill=new T.HemisphereLight(0xfff7ee,0xb38954,.36);scene.add(fill);
 let mesh=gltf.scene,box=new T.Box3().setFromObject(mesh),cen=box.getCenter(new T.Vector3()),s=1/box.getSize(new T.Vector3()).y;
 mesh.scale.multiplyScalar(s);mesh.position.copy(cen.multiplyScalar(-s));mesh.position.y+=.5;
 const doll=new T.Group();doll.position.y=-.5;doll.add(mesh);scene.add(doll);
 var LID = { uEyeA:{value:new THREE.Vector3(-0.132, 0.8305, 0)},
            uEyeB:{value:new THREE.Vector3( 0.126, 0.8305, 0)},
            uEyeR:{value:0.056},
            uBlink:{value:0},
            uLidUv:{value:new THREE.Vector2(0.3214, 0.3800)},
            uLid:{value:new THREE.Color(0.871, 0.451, 0.0137)} };
// The repacked mesh uses unsigned 14-bit coordinates. Map its bounds to the original eyelid reference space.
function installLids(root){
  root.traverse(function(o){
    if(!o.isMesh) return;
    var m = o.material;
    m.onBeforeCompile = function(sh){
      sh.uniforms.uEyeA = LID.uEyeA; sh.uniforms.uEyeB = LID.uEyeB;
      sh.uniforms.uEyeR = LID.uEyeR; sh.uniforms.uBlink = LID.uBlink; sh.uniforms.uLid = LID.uLid;
      sh.uniforms.uLidUv = LID.uLidUv;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vObj;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = (position - vec3(5384.5,8191.5,3629.0))/8191.5;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>',
          '#include <common>\nvarying vec3 vObj;\nuniform vec3 uEyeA; uniform vec3 uEyeB;\n' +
          'uniform float uEyeR; uniform float uBlink; uniform vec3 uLid; uniform vec2 uLidUv;')
        .replace('#include <map_fragment>',
          '#include <map_fragment>\n' +
          'if(uBlink > 0.002){\n' +
          '#ifdef USE_MAP\n' +
          '  vec3 lidCol = texture2D(map, uLidUv).rgb;\n' +
          '#else\n' +
          '  vec3 lidCol = uLid;\n' +
          '#endif\n' +
          '  vec2 d1 = (vObj.xy - uEyeA.xy) / uEyeR;\n' +
          '  vec2 d2 = (vObj.xy - uEyeB.xy) / uEyeR;\n' +
          '  float tp = mix(1.30, 0.0, uBlink), bt = mix(-1.30, 0.0, uBlink);\n' +
          '  float m1 = 1.0 - smoothstep(1.00, 1.20, length(d1));\n' +
          '  float m2 = 1.0 - smoothstep(1.00, 1.20, length(d2));\n' +
          '  float c1 = m1 * max(smoothstep(tp-0.10, tp, d1.y), 1.0-smoothstep(bt, bt+0.10, d1.y));\n' +
          '  float c2 = m2 * max(smoothstep(tp-0.10, tp, d2.y), 1.0-smoothstep(bt, bt+0.10, d2.y));\n' +
          '  float k = clamp(max(c1, c2), 0.0, 1.0);\n' +
          '  float seam = max(1.0 - smoothstep(0.0, 0.11, abs(d1.y)), 1.0 - smoothstep(0.0, 0.11, abs(d2.y)))\n' +
          '              * smoothstep(0.72, 1.0, uBlink);\n' +
          '  diffuseColor.rgb = mix(diffuseColor.rgb, lidCol * (0.98 - 0.42*seam), k);\n' +
          '}');
    };
    m.customProgramCacheKey = function(){ return 'frog-lids-v3'; };
    m.needsUpdate = true;
  });
}



 installLids(mesh);
// The stock GLB is a single welded surface. Keep it untouched at rest. In motion
// use the same UVs in a body-space copy and articulated limbs rooted in the shoulders.
function makeBellyMotion(T,doll,original){
 const V=T.Vector3,M=T.Matrix4,pi=Math.PI,mix=T.MathUtils.lerp;
 const smooth=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)};
 const v=(x=0,y=0,z=0)=>new V(x,y,z);
 const stage=new T.Group();stage.scale.setScalar(.5);stage.position.y=.5;doll.add(stage);stage.visible=false;
 let src;
 original.traverse(o=>{if(o.isMesh)src=o});
 const g=src.geometry.clone(),attr=g.getAttribute('position'),norm=g.getAttribute('normal');
 g.computeBoundingBox();
 const mid=g.boundingBox.getCenter(v()),unit=2/g.boundingBox.getSize(v()).y;
 const coords=new Float32Array(attr.count*3),normals=new Float32Array(attr.count*3),area=new Float32Array(attr.count);
 const p=v(),n=v(),temp=v();
 // Measured transverse radii from the supplied mesh, in units of half the height.
 const widths=[.352,.389,.419,.441,.456,.466,.471,.471,.468,.463,.454,.442,.426,.408,.393,.378,.364,.355,.347,.34,.334,.326,.31,.29,.268];
 const radii=[.317,.35,.376,.401,.419,.432,.44,.444,.445,.445,.441,.436,.427,.41,.394,.376,.359,.34,.326,.312,.303,.293,.284,.275,.268];
 function at(a,y){const f=Math.max(0,Math.min(a.length-1.000001,(y+.44)/.04)),i=Math.floor(f);return mix(a[i],a[i+1],f-i)}
 function flank(y,z){let offset=-.004-.028*smooth(.08,.49,y);let d=(z-offset)/at(radii,y);return at(widths,y)*Math.sqrt(Math.max(.01,1-d*d))}
 for(let i=0;i<attr.count;i++){
   p.fromBufferAttribute(attr,i).sub(mid).multiplyScalar(unit);n.fromBufferAttribute(norm,i).normalize();
   let {x,y,z}=p,ax=Math.abs(x),sign=Math.sign(x);
   if(y>-.435&&y<.535&&ax>.24&&Math.abs(z)<.24){
     const limit=flank(y,z),excess=ax-limit;
     const blend=smooth(-.026,.009,excess)*smooth(-.435,-.398,y)*(1-smooth(.432,.535,y));
     if(blend>0){
       // Resurface the welded underarm. Fold distal vertices just inside the flank.
       const tucked=.018*smooth(.04,.19,excess);
       p.x=sign*mix(ax,limit-tucked,blend);
       temp.set(sign,(flank(y-.006,z)-flank(y+.006,z))/.012,(flank(y,z-.006)-flank(y,z+.006))/.012).normalize();
       n.lerp(temp,blend).normalize();
       area[i]=blend;
     }
   }
   p.toArray(coords,i*3);n.toArray(normals,i*3)
 }
 g.setAttribute('position',new T.BufferAttribute(coords,3));g.setAttribute('normal',new T.BufferAttribute(normals,3));
 g.setAttribute('flankWeight',new T.BufferAttribute(area,1));
 g.computeBoundingSphere();
 const bodyMat=src.material.clone();
 const pose={hip:{value:new M()},neck:{value:new M()},squat:{value:0},grin:{value:0},open:{value:0},press:{value:0},closed:{value:0},palm:{value:v()},palmR:{value:v()},knees:{value:new T.Vector2()},expression:{value:new T.Vector4()},posing:{value:0}};
 bodyMat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,pose);
   sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
    attribute float flankWeight;
    uniform mat4 hip,neck;
    uniform float squat,open,press,grin,closed,posing;
    uniform vec2 knees;
    varying vec3 rest;
    varying float flank;
   `).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    float upper=smoothstep(-.843,-.417,position.y);
    float collar=smoothstep(.22,.66,position.y);
    objectNormal=mix(objectNormal,mix(mat3(hip)*objectNormal,mat3(neck)*objectNormal,collar),upper);
   `).replace('#include <begin_vertex>',`#include <begin_vertex>
    rest=position;flank=flankWeight;
    float flex=position.x<0.?knees.x:knees.y;
    // Distribute thigh flex over the length of the shin. Anchor the toes
    // and carry the rounded kneecap forward instead of shearing its tip.
    float kneeBand=smoothstep(-.863,-.646,position.y)*(1.-smoothstep(-.639,-.385,position.y));
    transformed.x+=position.x*.047*posing*smoothstep(-.58,-.34,position.y)*(1.-smoothstep(.2,.52,position.y));
    transformed.z+=posing*.012*exp(-8.*pow(abs(position.y+.09),2.))*smoothstep(.16,.37,position.z);
    float belly=exp(-8.*pow(abs(position.y+.05),2.))*smoothstep(.12,.39,position.z);
    transformed.z+=belly*press;
    // Soften the muzzle, lift both corners and let the jaw drop.
    float face=smoothstep(.11,.195,position.z)*(1.-smoothstep(.17,.23,abs(position.x)));
    float dome=.319-2.5*(position.y-.747)*(position.y-.747)-1.47*position.x*position.x;
    float relax=face*smoothstep(.54,.655,position.y)*(1.-smoothstep(.858,.94,position.y));
    transformed.z=mix(transformed.z,dome,relax*grin);
    float jaw=face*smoothstep(.46,.63,position.y)*(1.-smoothstep(.705,.765,position.y));
    transformed.y-=jaw*open*.052;
    transformed.z+=jaw*open*.008;
    transformed.y+=.025*grin*face*smoothstep(.035,.16,abs(position.x))*(1.-smoothstep(.025,.12,abs(position.y-.72)));
    vec3 torso=(hip*vec4(transformed,1.)).xyz;
    vec3 skull=(neck*vec4(transformed,1.)).xyz;
    float rise=clamp((position.y+.86)/.447,0.,1.);
    vec3 anchor=vec3(sign(position.x)*.24,-.405,.02);
    vec3 leg=position+((hip*vec4(anchor,1.)).xyz-anchor)*rise;
    vec2 radius=position.xz-vec2(sign(position.x)*.267,.04);
    leg.xz+=(radius*vec2(-1.35,-1.15)+vec2(.085*sign(position.x),.4))*kneeBand*flex;
    float calf=smoothstep(-.90,-.83,position.y)*(1.-smoothstep(-.558,-.391,position.y));
    leg.xz-=radius*calf*posing*.55;
    vec3 lower=mix(leg,torso,smoothstep(-.617,-.43,position.y));
    transformed=mix(lower,skull,collar);
   `);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
     uniform float grin,open,closed;
     uniform mat4 hip,neck;
     uniform vec3 palm,palmR;
     uniform vec4 expression;
     uniform float posing;
     varying vec3 rest;
     varying float flank;
   `).replace('#include <map_fragment>',`#include <map_fragment>
     vec4 cavity=vec4(0.);
     vec3 skin=vec3(.874,.466,.021);
     diffuseColor.rgb=mix(diffuseColor.rgb,skin,flank*.87);
     vec3 gold=vec3(.84,.34,.018);
     float bibShape=pow(abs(rest.x)/.41,2.10)+pow(abs(rest.y-.045)/.36,2.25);
     float whiteBelly=(1.-smoothstep(.9,1.04,bibShape))*smoothstep(.012,.19,rest.z);
     vec3 tummy=mix(gold,vec3(.868,.621,.384),whiteBelly);
     float wash=smoothstep(-.57,-.42,rest.y)*(1.-smoothstep(.36,.56,rest.y));
     diffuseColor.rgb=mix(diffuseColor.rgb,tummy,.96*wash*posing);
     float toe=1.-smoothstep(-.885,-.798,rest.y);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.125,.11,.085),toe*posing);
     if(rest.z>.035&&rest.y<.42){
       vec3 handMark=rest.x>0.?palmR:palm;
       float palmDist=length((vec2(abs(rest.x),rest.y)-handMark.xy+vec2(-.008,.034))/vec2(.169,.104));
       float forearmDist=length((vec2(abs(rest.x),rest.y)-handMark.xy-vec2(.16,.028))/vec2(.17,.095));
       diffuseColor.rgb*=1.-handMark.z*(.61*exp(-palmDist*palmDist)+.382*exp(-forearmDist*forearmDist));
     }
     if(rest.z>.11&&rest.y>.49){
       float ax=abs(rest.x);
       float fx=(rest.x+.0025)/.141;
       float side=clamp(fx*fx,0.,1.);
       float eyeDX=(ax-.128)/.066;
       vec2 d=vec2(eyeDX,(rest.y-.831)/.073);
       float lids=(1.-smoothstep(1.,1.39,length(d)))*closed;
       float lineY=.817+.037*(1.-eyeDX*eyeDX);
       float ends=1.-smoothstep(.75,1.08,abs(eyeDX));
       float line=1.-smoothstep(.002,.005+ends*.012,abs(rest.y-lineY));
       vec3 eyelid=skin*(.95+.1*smoothstep(.81,.865,rest.y));
       eyelid*=1.-.17*exp(-abs(rest.y-lineY)*82.)*ends;
       diffuseColor.rgb=mix(diffuseColor.rgb,mix(eyelid,vec3(.027,.008,.002),line*ends),lids);
       // A curved, shaded oral cavity in the deforming muzzle's original coordinates.
       float depth=.012+.159*open;
       float top=.738+.051*open-.015*side;
       float width=mix(.098,expression.x*(1.03+.14*smoothstep(.18,.43,-expression.w)),grin);
       float xx=(rest.x+.002)/width;
       float yy=(top-rest.y)/depth;
       yy-=xx*(expression.w*.30+.034);
       float shape=pow(abs(xx)/max(.40,1.23-.79*yy),2.02)+pow(abs(2.*yy-1.),2.37);
       float mask=1.-smoothstep(.94,1.06,shape);
       float rim=1.-smoothstep(.83,1.36,shape);
       float wipe=(1.-smoothstep(.108,.135,ax))*(1.-smoothstep(.012,.041,abs(rest.y-.726)))*grin;
       vec3 lip=mix(diffuseColor.rgb,skin,wipe);
       lip=mix(lip,vec3(.136,.029,.008),rim*grin);
       vec3 inside=vec3(.008,.0006,.001)*(.39+.47*yy);
       float tongue=1.-smoothstep(.86,1.1,pow(abs(xx+.06)/.59,2.)+pow(abs(yy-.975)/.19,2.));
       inside=mix(inside,vec3(.08,.006,.014)*(.7+.35*yy),tongue);
       float gum=smoothstep(.109,.138,yy-.248*xx*xx);
       float upperTeeth= gum*(1.-smoothstep(expression.y*.64+.115,expression.y*.64+.140,yy-.21*xx*xx+.010*cos(30.*xx)))*(1.-smoothstep(.54,.68,abs(xx)));
       float lowerTeeth=smoothstep(.946-expression.z,.98-expression.z,yy+.258*xx*xx)*(1.-smoothstep(.944,.975,yy+.25*xx*xx))*(1.-smoothstep(.49,.63,abs(xx)));
       float grooves=.34*smoothstep(.404,.50,abs(fract(xx*4.+.5)-.5));
       vec3 enamel=vec3(.61,.57,.50)*(.57+.43*smoothstep(.025,.135,yy)-.38*side-grooves);
       inside=mix(inside,enamel,max(upperTeeth,lowerTeeth*.76)*smoothstep(.08,.57,open));
       diffuseColor.rgb=mix(lip,inside,mask*grin);
       cavity=vec4(inside,mask*grin);
     }
   `).replace('#include <opaque_fragment>',`outgoingLight=mix(outgoingLight,cavity.rgb,cavity.a*.93);
     #include <opaque_fragment>
   `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     float polish=smoothstep(.115,.188,rest.z)*(1.-smoothstep(.168,.225,abs(rest.x)))*smoothstep(.565,.66,rest.y)*(1.-smoothstep(.855,.928,rest.y));
     vec3 soft=normalize(vec3(rest.x*2.94,(rest.y-.747)*5.,1.));
     vec3 faceNormal=normalize(mat3(viewMatrix)*mat3(neck)*soft);
     normal=normalize(mix(normal,faceNormal,polish*grin*.985));
   `);
 };
 bodyMat.customProgramCacheKey=()=> 'belly-tracked-2';
 const body=new T.Mesh(g,bodyMat);body.frustumCulled=false;stage.add(body);
 const arms=new T.Group();stage.add(arms);
 const yellow=new T.MeshStandardMaterial({color:0xeca730,roughness:.7,metalness:0});
 const ochre=new T.MeshStandardMaterial({color:0x684832,roughness:.81});
 const joint=new T.SphereGeometry(1,20,14);
 const ellipsoid=(parent,material,radius,offset)=>{
   const o=new T.Mesh(joint,material);o.position.copy(offset);o.scale.copy(radius);parent.add(o);return o
 };
 // The centerline is swept through a parallel-transport frame. The palm follows
 // the tangent of the belly, with one curled thumb and three rounded fingers.
 function makeArm(side){
   const count=38,sides=24;
   const geom=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*sides*3),3);
   geom.setAttribute('position',pos);
   const faces=[];
   for(let i=0;i<count-1;i++)for(let j=0;j<sides;j++){
     const a=i*sides+j,b=i*sides+(j+1)%sides;
     faces.push(a,b,a+sides,b,b+sides,a+sides);
   }
   geom.setIndex(faces);
   const sleeve=new T.Mesh(geom,yellow);sleeve.frustumCulled=false;arms.add(sleeve);
   const hand=new T.Group();arms.add(hand);
   ellipsoid(hand,ochre,v(.081,.086,.046),v(-.023,0,0));
   for(let i=-1;i<=1;i++){
     const finger=ellipsoid(hand,ochre,v(.066-Math.abs(i)*.005,.027,.029),v(.051-Math.abs(i)*.007,.048*i,.002));
     finger.rotation.z=i*.078;
     finger.rotation.y=side*-.19;
   }
   const thumb=ellipsoid(hand,ochre,v(.063,.029,.032),v(.009,.077,-side*.004));thumb.rotation.z=.63;
   const nodes=Array.from({length:8},()=>v()),path=new T.CatmullRomCurve3(nodes,false,'centripetal');
   const thickness=[.025,.113,.105,.101,.112,.104,.072,.036];
   const relaxed=[.023,.108,.092,.082,.099,.087,.057,.029];
   const points=Array.from({length:count},()=>v()),N=v(),B=v(),axis=v(),offset=v(),normal=v(),along=v(),wide=v(),top=v(0,1,0);
   const m=new M();
   const start=v(),center=v(),local=v(),aux=v(),orientation=new M();
   function fromBelly(q){return q.applyMatrix4(pose.hip.value)}
   function shoulder(q){return q.applyMatrix4(pose.hip.value).lerp(aux.copy(start).applyMatrix4(pose.neck.value),smooth(.22,.66,start.y))}
   return (hold,data)=>{
     const j=side<0?20:27;
     const a=mix(1.279,data[j],hold),S=Math.sin(a),C=Math.cos(a);
     const lift=mix(-.306,data[j+1],hold),clearance=data[j+2];
     const bend=hold*(pi/2-data[j+3]);
     const nx=S*side,nz=C;
     normal.set(nx,0,nz);
     along.set(-C*side,0,S).multiplyScalar(Math.sin(bend)).addScaledVector(top,-Math.cos(bend));
     wide.set(-C*side,0,S).multiplyScalar(Math.cos(bend)).addScaledVector(top,Math.sin(bend));
     const wx=at(widths,lift)*1.045+clearance+.014;
     const wz=at(radii,lift)+clearance+.014;
     local.set(nx*(mix(.61,wx,hold)+.070*Math.sin(pi*hold)),lift,nz*(mix(.56,wz,hold)+.107*Math.sin(pi*hold))-.03*smooth(.08,.49,lift));
     (side<0?pose.palm:pose.palmR).value.set(Math.abs(local.x),lift,hold*(1-smooth(.035,.10,clearance)));
     hand.position.copy(fromBelly(center.copy(local)));
     hand.quaternion.setFromRotationMatrix(m.multiplyMatrices(pose.hip.value,orientation.makeBasis(along,wide,normal.multiplyScalar(-side))));
     hand.scale.setScalar(1+.042*hold);
     along.transformDirection(pose.hip.value);
     const wrist=nodes[6].copy(hand.position).addScaledVector(along,-.088);
     nodes[7].copy(hand.position).addScaledVector(along,-.047);
     start.set(.201*side,.410,0);
     shoulder(nodes[0].copy(start));
     start.set((.30+.017*hold)*side,.349+.028*hold,.01+.006*hold);
     const cap=shoulder(nodes[1].copy(start));
     const elbow=nodes[3].set(mix(.506*side,data[j+4],hold)+.052*side*Math.sin(pi*hold),mix(.124,data[j+5],hold),mix(.036,data[j+6],hold));
     fromBelly(elbow);
     const outward=aux.set(side,0,.03).transformDirection(pose.hip.value);
     const liftJoint=.014+.016*hold;
     nodes[2].copy(cap).lerp(elbow,.55).addScaledVector(outward,liftJoint);
     nodes[2].y+=hold*.03;
     nodes[4].copy(elbow).lerp(wrist,.28).addScaledVector(outward,.013+.018*hold);
     nodes[4].z+=.016*hold;nodes[4].y-=.018*hold;
     nodes[5].copy(elbow).lerp(wrist,.64).addScaledVector(outward,.016+.01*hold);
     nodes[5].z+=.018*hold;nodes[5].y-=.015*hold;

     for(let i=0;i<count;i++)path.getPoint(i/(count-1),points[i]);
     N.set(0,0,1);
     for(let i=0;i<count;i++){
       axis.subVectors(points[Math.min(i+1,count-1)],points[Math.max(0,i-1)]).normalize();
       N.addScaledVector(axis,-axis.dot(N)).normalize();B.crossVectors(axis,N);
       const u=i*7/(count-1),k=Math.min(6,Math.floor(u)),s=smooth(0,1,u-k);
       const r=mix(mix(relaxed[k],relaxed[k+1],s),mix(thickness[k],thickness[k+1],s),hold);
       for(let j=0;j<sides;j++){
         const f=j*pi*2/sides;
         offset.copy(points[i]).addScaledVector(N,r*Math.cos(f)).addScaledVector(B,r*Math.sin(f));
         pos.setXYZ(i*sides+j,offset.x,offset.y,offset.z);
       }
     }
     pos.needsUpdate=true;geom.computeVertexNormals();
   }
 }
// Each planted leg is a continuous skinned surface. The profile changes from
 // ankle to shin, rounds the kneecap, and ends just inside the pelvis.
 const legMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
 const legs=[-1,1].map(side=>{
   const count=27,stride=28,geometry=new T.BufferGeometry();
   const attr=new T.BufferAttribute(new Float32Array(count*stride*3),3);
   const colors=new T.BufferAttribute(new Float32Array(count*stride*3),3);
   const faces=[],ankle=v(side*.261,-.89,.013),hipPoint=v(),center=v();
   for(let i=0;i<count-1;i++)for(let j=0;j<stride;j++){
      const a=i*stride+j,b=i*stride+(j+1)%stride;
      faces.push(a,a+stride,b,b,a+stride,b+stride);
   }
   geometry.setAttribute('position',attr);
   geometry.setAttribute('color',colors);
   geometry.setIndex(faces);
   const leg=new T.Mesh(geometry,legMaterial);leg.frustumCulled=false;stage.add(leg);
   return (flex,amount)=>{
      leg.visible=amount>.1;
      if(!leg.visible)return;
      hipPoint.set(.247*side,-.335,.008).applyMatrix4(pose.hip.value);
      const crouch=smooth(.055,.35,flex);
      const amp=smooth(.10,.85,amount);
      for(let i=0;i<count;i++){
        const u=i/(count-1);
        const round=Math.sin(pi*Math.pow(u,.87));
        const bend=flex*(side<0?.49:.55)*round;
        center.lerpVectors(ankle,hipPoint,u);
        center.z+=bend+.015*round;
        center.x+=side*(.016*round+.068*bend);
        const r=(.057+.092*smooth(.018,.68,u)+.016*round+.016*crouch*round*round-.071*smooth(.79,1,u))*amp;
        const cr=smooth(.025,.54,u);
        for(let j=0;j<stride;j++){
          const a=j*pi*2/stride,dx=r*Math.cos(a),dz=r*Math.sin(a)*.88;
          const k=i*stride+j;
          attr.setXYZ(k,center.x+dx,center.y-dz*crouch*.19*round,center.z+dz);
          const occlusion=1.-.5*smooth(.43,.88,u);
          colors.setXYZ(k,(.23+.5*cr)*occlusion,(.097+.206*cr)*occlusion,(.03-.012*cr)*occlusion);
        }
      }
      attr.needsUpdate=true;colors.needsUpdate=true;geometry.computeVertexNormals();
   }
 });

 const right=makeArm(1),left=makeArm(-1);
// 30 fps single-view pose estimates from the first laugh. Each row stores
 // torso and skull translations/rotations, two knee bends, facial controls,
 // then independent palm contact and elbow positions. Values use 1/1000 units.
 const track=[
  [-39,29,20,-180,-360,-4,-199,-12,-81,-156,-257,64,28,12,0,81,0,0,0,0,612,-83,46,684,-482,120,144,225,-82,29,210,470,87,306],
  [-36,34,15,-174,-306,-7,-182,-14,-80,-149,-207,77,44,23,3,81,9,0,0,-5,655,-89,44,751,-480,115,144,218,-91,40,218,468,81,307],
  [-21,30,5,-149,-249,-11,-138,-28,-82,-117,-116,93,64,35,14,84,68,0,0,-33,693,-93,41,811,-484,119,144,221,-93,40,220,467,85,307],
  [1,9,-1,-94,-191,-14,-83,-64,-102,-43,2,100,87,48,24,83,253,0,0,-107,708,-74,36,834,-493,138,144,246,-70,28,200,465,107,306],
  [20,-15,-1,-32,-134,-18,-29,-105,-119,37,102,99,130,60,87,81,515,0,0,-190,666,-41,30,769,-499,160,144,284,-35,25,169,467,132,298],
  [25,-25,-3,8,-79,-22,-12,-119,-122,73,161,97,178,72,127,85,727,8,3,-196,677,-28,29,786,-502,164,144,254,-21,25,158,474,143,272],
  [35,-43,-3,29,-33,-25,51,-149,-104,58,196,86,216,82,285,109,897,45,22,-121,637,-1,27,724,-502,158,144,245,4,25,136,480,155,234],
  [38,-51,-9,13,-3,-29,74,-137,-101,-16,222,54,214,81,543,124,983,109,67,-26,592,13,27,653,-495,160,144,243,14,25,127,483,181,211],
  [39,-43,-23,-40,17,-32,72,-100,-64,-152,243,8,204,77,806,132,999,146,107,61,604,14,27,672,-490,170,144,234,7,25,133,487,206,210],
  [37,-31,-35,-95,36,-36,78,-53,-38,-281,245,-30,193,73,962,132,1000,156,113,121,647,20,27,738,-487,182,144,235,5,25,135,495,219,212],
  [35,-27,-40,-130,52,-39,79,-38,-34,-364,222,-52,182,69,991,133,1000,160,103,148,679,24,28,788,-487,192,144,232,7,25,133,507,224,210],
  [31,-17,-48,-160,64,-42,82,-4,-26,-442,177,-68,171,65,1020,135,1000,161,89,159,743,39,31,888,-486,200,144,273,18,25,124,520,225,210],
  [28,-17,-52,-186,74,-45,88,24,-13,-519,133,-78,160,61,1067,139,1000,164,77,160,767,65,42,926,-486,204,144,329,38,25,106,530,225,210],
  [26,-17,-56,-201,84,-47,97,39,-7,-570,109,-80,150,57,1093,142,1000,171,71,146,770,86,53,929,-487,205,144,384,54,25,93,537,225,210],
  [26,-17,-59,-206,94,-49,107,43,1,-597,100,-80,141,53,1096,143,1000,177,70,126,770,98,60,929,-489,205,144,413,64,25,84,540,225,211],
  [25,-17,-62,-208,103,-51,107,44,3,-606,96,-81,138,49,1094,143,1000,180,67,109,770,100,62,929,-490,205,144,414,66,25,82,540,225,212],
  [23,-17,-64,-208,113,-54,107,44,-3,-608,92,-84,138,46,1082,146,1000,186,64,96,770,103,62,929,-490,205,144,426,68,25,80,542,225,212],
  [23,-17,-65,-205,122,-56,109,42,-3,-604,95,-89,137,45,1078,144,1000,194,63,97,770,99,58,929,-489,205,144,419,60,25,87,543,225,211],
  [23,-17,-64,-196,128,-58,109,31,3,-594,101,-93,137,46,1072,143,1000,193,59,114,770,85,47,929,-485,205,144,390,39,25,105,539,224,211],
  [24,-23,-61,-184,128,-60,109,14,14,-581,106,-96,136,46,1075,142,1000,184,55,131,770,74,35,929,-480,205,144,359,24,25,118,532,223,212],
  [26,-27,-59,-172,126,-62,108,7,18,-567,113,-99,136,47,1076,142,1000,174,58,143,762,69,32,917,-477,205,144,344,21,25,121,526,221,212],
  [29,-37,-55,-155,123,-63,108,-15,29,-546,125,-104,135,47,1075,139,1000,164,65,153,715,55,29,844,-472,204,144,286,12,25,128,517,221,214],
  [31,-46,-52,-143,120,-62,107,-32,37,-528,135,-110,134,48,1067,138,1000,161,65,161,653,41,27,749,-465,200,144,230,6,27,134,506,222,216],
  [30,-45,-51,-145,116,-60,105,-29,29,-528,137,-111,134,48,1063,137,1000,168,63,155,618,27,27,695,-458,197,144,219,4,35,136,500,224,219],
  [27,-34,-54,-159,113,-58,109,-6,24,-551,124,-105,133,49,1088,141,1000,183,65,130,623,18,27,702,-456,196,144,218,-1,37,140,498,225,222],
  [26,-30,-55,-175,110,-57,111,4,22,-579,109,-98,133,49,1090,142,1000,194,65,112,632,18,27,716,-457,198,144,218,-2,35,141,500,225,224],
  [22,-18,-56,-193,107,-55,110,31,17,-607,97,-91,132,49,1074,144,1000,199,59,102,686,31,28,799,-459,202,144,229,2,27,138,507,225,225],
  [20,-13,-57,-200,104,-53,108,42,14,-615,93,-87,132,50,1090,144,1000,198,55,100,756,50,31,908,-465,205,144,282,11,25,130,519,225,221],
  [19,-17,-54,-193,101,-51,107,29,11,-602,99,-86,131,50,1094,143,1000,191,53,112,770,62,36,929,-470,205,144,353,19,25,123,533,222,212],
  [19,-25,-49,-179,98,-49,112,10,32,-591,108,-87,130,51,1119,140,1000,180,52,125,770,72,41,929,-472,205,144,405,24,25,118,546,217,202],
  [19,-28,-47,-170,95,-47,114,4,39,-589,112,-87,130,51,1118,140,1000,176,52,126,770,75,42,929,-474,205,144,423,24,25,118,555,206,196],
  [19,-37,-43,-168,92,-45,119,-6,49,-599,109,-81,129,52,1089,141,1000,178,54,116,770,79,42,929,-475,205,144,456,21,25,121,561,192,192],
  [18,-37,-44,-176,88,-44,124,9,62,-624,102,-71,129,52,1098,141,1000,180,58,102,767,74,38,924,-474,205,144,452,11,25,129,561,187,193],
  [14,-27,-45,-188,85,-42,116,30,59,-633,100,-68,128,53,1124,142,1000,179,61,99,739,64,31,881,-469,205,144,412,2,25,137,554,198,198],
  [9,-17,-43,-195,82,-40,92,32,31,-613,106,-73,128,53,1095,140,1000,178,58,116,677,57,28,786,-464,205,144,366,-3,25,142,544,214,204],
  [7,-16,-42,-194,79,-38,85,30,25,-591,113,-78,127,54,1085,140,1000,173,54,137,652,55,28,747,-459,205,144,352,-2,25,141,537,223,208],
  [6,-17,-39,-188,76,-36,76,22,30,-575,122,-77,126,54,1071,137,1000,166,54,156,599,49,27,665,-455,205,144,309,6,25,134,530,225,211],
  [4,-26,-35,-178,73,-34,76,10,40,-566,126,-74,126,54,1065,136,1000,162,54,165,581,43,26,636,-456,205,144,268,11,25,129,524,225,212],
  [4,-36,-31,-168,70,-32,83,-3,54,-573,123,-72,125,55,1068,138,1000,166,54,155,622,37,27,700,-462,205,144,265,12,25,129,523,225,211],
  [5,-45,-28,-161,67,-31,96,-9,81,-592,119,-71,125,55,1089,139,1000,174,55,138,687,41,28,801,-468,205,144,289,17,25,124,527,224,207],
  [5,-45,-28,-162,63,-29,100,-9,85,-605,113,-68,124,56,1091,139,1000,184,59,122,708,43,29,834,-472,205,144,306,18,25,124,534,221,203],
  [6,-38,-30,-171,60,-27,101,1,75,-615,101,-67,123,56,1083,140,1000,194,67,107,759,52,33,912,-477,205,144,365,16,25,125,545,217,199],
  [3,-28,-31,-184,57,-25,86,21,64,-622,92,-68,123,57,1088,141,1000,199,72,97,770,67,39,929,-480,205,144,438,19,25,123,556,217,194],
  [0,-22,-31,-191,54,-23,79,28,49,-619,94,-67,122,57,1069,141,1000,196,73,105,770,78,42,929,-481,205,144,481,22,25,120,563,216,190],
  [-2,-24,-28,-189,51,-21,84,23,58,-613,106,-63,122,58,1074,138,1000,188,73,123,770,80,37,929,-482,205,144,492,22,25,120,566,209,186],
  [-2,-26,-26,-183,48,-19,85,18,62,-602,122,-60,121,58,1074,137,1000,182,72,132,758,78,34,911,-480,205,144,486,20,25,122,565,202,185],
  [-3,-32,-22,-173,45,-17,81,3,70,-582,143,-57,121,58,1065,134,1000,175,67,130,688,61,29,803,-476,204,144,429,13,25,128,558,200,189],
  [-4,-38,-19,-169,42,-16,73,-4,77,-564,162,-51,120,59,1085,132,1000,164,59,131,597,38,27,661,-470,202,144,349,6,25,134,545,207,197],
  [-7,-34,-18,-178,39,-14,57,9,72,-561,170,-45,119,59,1101,133,1000,158,58,136,540,14,26,572,-465,197,144,284,-2,25,141,529,219,208],
  [-7,-24,-18,-193,35,-12,46,32,59,-570,168,-39,119,60,1097,133,1000,158,64,143,538,3,26,569,-464,195,144,249,-11,25,149,519,224,216],
  [-5,-20,-16,-202,32,-10,46,38,56,-578,163,-35,118,60,1093,134,1000,163,65,144,548,3,26,585,-468,196,144,250,-12,25,150,516,225,220],
  [-4,-15,-12,-202,29,-8,49,40,58,-582,158,-34,118,61,1085,134,1000,167,63,143,611,12,27,683,-476,201,144,276,-8,25,146,518,225,219],
  [-3,-18,-6,-195,26,-6,48,30,63,-575,161,-33,117,61,1079,134,1000,164,62,146,693,28,29,809,-484,204,144,324,6,25,134,524,225,214],
  [-1,-26,1,-185,23,-4,52,16,71,-561,171,-24,117,62,1082,131,1000,160,62,151,754,45,32,905,-495,205,144,367,27,25,116,531,225,208],
  [3,-31,5,-180,19,-3,50,11,76,-550,179,-11,117,63,1080,130,1000,158,65,148,769,55,37,925,-506,206,143,378,49,26,97,536,225,204],
  [5,-31,9,-182,15,-1,48,12,79,-549,186,-2,124,72,1078,129,1000,159,65,143,770,60,38,905,-514,210,140,386,61,30,93,539,225,202],
  [3,-27,13,-191,12,1,38,24,81,-552,193,6,132,82,1072,129,1000,159,58,140,770,74,41,855,-523,217,134,378,102,40,71,542,225,202],
  [2,-18,16,-201,8,3,27,38,63,-551,197,11,140,92,1081,129,1000,158,53,135,770,100,48,787,-532,227,126,367,149,54,49,545,225,203],
  [1,-15,20,-205,4,6,29,42,63,-553,199,16,148,102,1107,129,1000,155,52,126,770,145,60,712,-539,237,117,357,210,69,17,550,225,201],
  [4,-15,24,-203,0,9,37,40,70,-559,202,18,155,111,1128,129,1000,154,52,121,770,181,66,644,-544,247,109,346,263,82,-10,554,225,199],
  [7,-17,28,-200,-4,12,39,38,74,-564,203,17,163,121,1129,128,1000,154,56,126,770,194,69,594,-547,254,103,348,279,92,-10,558,225,195],
  [9,-24,33,-193,-7,15,39,30,88,-569,196,12,171,131,1112,129,1000,156,63,133,770,222,74,573,-551,258,100,349,312,96,-33,561,225,191],
  [14,-37,39,-181,-11,18,32,13,106,-563,191,6,179,141,1081,130,1000,158,64,134,770,248,81,570,-557,258,99,368,330,97,-48,560,222,188],
  [23,-45,42,-169,-15,21,16,0,118,-540,208,9,187,151,1096,131,1000,155,57,118,770,252,89,569,-562,254,99,374,326,97,-44,552,214,190],
  [30,-45,44,-160,-19,23,8,-6,106,-502,239,26,195,161,1149,130,1000,149,52,92,770,232,89,569,-565,246,99,363,306,97,-27,544,202,193],
  [34,-45,47,-149,-22,25,4,-10,97,-451,265,48,203,171,1155,130,1000,145,59,60,770,221,85,569,-564,232,99,364,296,97,-18,539,187,194],
  [42,-43,51,-124,-26,26,-13,-28,66,-363,282,77,211,181,1123,130,1000,142,77,19,757,174,65,555,-558,203,101,367,257,96,14,538,164,192],
  [49,-44,58,-75,-29,28,-32,-57,38,-245,281,106,218,190,1073,134,1000,135,92,-29,675,115,53,467,-547,170,106,352,196,88,56,539,130,189],
  [61,-56,69,-7,-30,30,-33,-106,38,-127,273,131,226,200,1066,135,1000,127,97,-90,532,53,43,330,-535,143,116,332,116,71,103,542,65,193],
  [71,-69,80,57,-31,32,-11,-155,60,-40,264,155,234,210,1075,136,1000,118,96,-152,393,-14,34,216,-524,120,127,298,51,51,131,540,2,203],
  [75,-74,87,108,-31,34,-2,-172,70,17,260,172,242,220,1078,135,1000,108,92,-191,374,-30,28,269,-514,101,137,280,31,34,125,527,10,209],
  [85,-86,98,165,-31,36,18,-212,94,86,256,189,250,229,1084,133,1000,98,86,-225,351,-50,25,263,-502,97,142,254,-13,27,152,507,47,214],
  [93,-93,106,218,-32,37,37,-234,102,152,248,206,258,233,1068,132,1000,89,84,-266,332,-71,25,217,-490,95,144,224,-53,28,186,489,69,221],
  [97,-92,112,249,-32,39,38,-251,123,186,244,217,265,236,1035,131,1000,87,86,-294,320,-72,25,167,-482,89,144,218,-65,28,196,472,79,230],
  [100,-96,117,265,-32,41,40,-262,135,198,245,220,273,240,1018,130,1000,87,87,-305,310,-67,24,116,-478,87,144,218,-66,28,196,460,84,237],
  [101,-99,120,279,-33,43,43,-268,141,203,244,220,281,243,1016,130,1000,88,88,-305,308,-64,24,77,-477,89,144,218,-64,28,195,457,87,237],
  [102,-106,125,300,-33,45,54,-289,164,213,244,219,288,246,1014,128,1000,88,89,-297,313,-60,24,54,-476,96,144,218,-60,28,192,460,92,233],
  [105,-115,129,329,-33,47,60,-307,179,230,248,220,296,249,990,125,1000,86,90,-294,313,-56,24,32,-474,105,144,218,-56,28,188,465,97,226],
  [105,-125,137,361,-34,48,79,-335,208,241,260,229,304,253,950,120,1000,81,89,-308,300,-48,24,2,-471,112,144,222,-50,26,183,472,101,218],
  [102,-132,145,388,-34,50,99,-365,240,247,275,242,312,256,899,114,1000,79,84,-331,286,-39,24,-21,-467,112,144,232,-44,25,177,480,102,211],
  [101,-136,148,408,-34,51,108,-372,246,259,287,256,319,259,881,112,1000,76,81,-365,280,-34,24,-29,-463,106,144,236,-40,25,174,487,99,207],
  [100,-142,155,431,-34,50,131,-378,239,293,299,278,327,262,831,105,1000,74,79,-416,271,-24,24,-44,-460,101,144,245,-31,25,166,494,98,202],
  [101,-150,160,452,-34,49,141,-373,203,337,307,300,335,266,776,98,1000,65,74,-454,267,-13,24,-50,-459,98,144,252,-19,25,156,498,98,197],
  [105,-155,161,461,-32,47,160,-367,173,367,308,318,342,269,742,94,1000,43,67,-484,276,-4,24,-36,-459,98,144,249,-10,25,147,500,95,197],
  [105,-152,160,458,-29,46,191,-358,158,376,308,333,346,270,696,88,1000,29,60,-536,272,-1,24,-43,-460,103,144,246,-7,25,145,503,92,197],
  [102,-145,152,442,-26,44,200,-350,151,374,306,340,331,261,682,87,1000,26,66,-571,281,-7,24,-29,-462,108,144,238,-13,25,151,508,94,193],
  [97,-125,136,404,-23,42,205,-315,116,370,303,336,313,250,659,87,1000,26,75,-572,316,-16,25,26,-464,101,144,226,-31,25,166,514,90,192],
  [91,-98,119,345,-20,41,179,-262,45,358,312,326,294,239,638,89,1000,27,67,-548,374,-19,26,115,-464,85,144,251,-53,26,186,520,78,195],
  [82,-75,101,277,-17,39,140,-206,-26,335,323,310,276,228,685,95,1000,25,60,-517,459,-6,34,248,-465,69,144,352,-64,33,195,526,66,197],
  [73,-57,85,222,-14,38,113,-163,-77,308,318,289,257,217,756,102,1000,26,64,-492,560,26,49,404,-465,63,144,432,-55,47,187,535,66,193],
  [67,-50,75,182,-11,36,104,-153,-87,275,302,264,239,206,768,105,1000,36,69,-443,560,36,63,405,-467,80,144,452,-48,62,181,546,89,180],
  [58,-45,61,137,-8,34,75,-134,-98,224,274,240,220,195,764,115,1000,57,75,-347,650,48,74,544,-471,108,144,483,-21,69,158,559,123,163],
  [52,-48,48,90,-4,33,87,-104,-118,164,231,233,202,184,775,121,1000,75,89,-249,741,67,84,685,-472,123,144,495,8,69,132,565,139,155],
  [46,-47,36,56,-1,31,105,-99,-102,95,187,230,183,173,828,122,1000,86,103,-177,659,63,70,558,-463,135,144,479,26,64,117,566,135,157],
  [43,-51,26,38,2,30,115,-112,-64,31,158,222,165,162,876,121,998,85,113,-119,406,38,54,165,-454,144,144,451,38,54,106,566,128,160],
  [41,-54,18,28,5,28,121,-115,-54,-11,145,219,149,151,890,121,965,84,117,-88,383,31,41,130,-450,150,144,437,42,41,103,566,126,163],
  [42,-58,15,17,8,26,140,-115,-39,-53,140,215,146,140,914,121,789,91,119,-68,415,35,31,179,-452,160,143,415,56,31,90,566,128,165],
  [40,-59,14,4,11,25,129,-120,-21,-101,147,198,145,129,925,122,450,98,121,-51,453,47,26,238,-452,173,143,414,69,26,79,566,133,165],
  [37,-60,14,-9,14,23,132,-119,-7,-143,162,184,144,118,936,125,180,106,116,-56,488,63,26,293,-451,185,142,420,69,25,79,566,143,165],
  [36,-60,14,-19,17,22,134,-114,-4,-170,172,179,144,107,936,128,50,110,112,-71,524,76,26,349,-452,195,141,423,54,25,92,566,154,166],
  [36,-59,13,-26,19,20,132,-111,-5,-183,179,176,143,98,936,129,7,112,111,-75,537,79,26,368,-452,199,142,421,47,25,98,566,161,167],
  [35,-52,11,-34,20,18,123,-105,-4,-193,186,171,143,95,944,130,0,115,110,-69,561,84,26,405,-452,198,143,420,25,25,117,565,165,169],
  [34,-51,11,-39,20,17,106,-96,0,-193,192,166,142,94,977,130,0,119,107,-69,611,92,27,483,-452,188,143,426,18,25,123,564,163,171],
  [34,-52,11,-34,20,15,96,-90,-16,-173,195,167,142,93,1004,131,1,116,105,-82,616,82,27,491,-452,170,144,427,29,25,114,564,152,172],
  [37,-56,13,-20,20,14,95,-104,-12,-146,200,168,141,91,1007,133,11,109,103,-95,492,41,26,299,-451,157,144,426,50,25,96,565,139,171],
  [37,-57,15,-4,20,13,90,-112,-9,-123,209,160,141,90,1000,133,73,105,99,-109,448,28,25,231,-450,153,143,428,56,25,90,566,136,169],
  [38,-62,19,15,20,12,76,-132,-6,-94,219,146,140,89,969,131,249,107,94,-130,394,6,25,147,-448,158,142,425,65,25,83,566,143,165],
  [39,-67,21,29,20,12,74,-140,-9,-69,223,136,140,88,942,131,540,109,92,-153,397,4,25,151,-448,170,140,427,62,25,85,566,157,163],
  [38,-67,22,30,20,12,73,-139,-15,-58,225,134,139,87,912,130,835,106,93,-165,420,21,25,186,-449,187,137,428,49,25,97,566,172,161],
  [36,-59,21,24,20,12,74,-129,-30,-56,224,135,139,86,907,129,974,101,95,-166,434,43,25,209,-448,199,135,431,37,25,107,566,181,160],
  [35,-57,20,14,20,12,76,-124,-37,-62,221,137,138,84,907,129,998,101,100,-161,445,51,25,226,-448,204,134,434,36,25,108,566,184,160],
  [33,-53,18,0,20,12,81,-108,-49,-83,213,141,138,83,914,128,1000,111,106,-150,506,73,26,320,-448,203,135,444,47,25,98,566,180,161],
  [33,-52,16,-10,20,12,93,-106,-30,-118,202,142,137,82,944,128,1000,117,109,-133,611,99,27,483,-446,191,137,443,68,25,80,566,166,163],
  [33,-54,17,-10,20,12,97,-116,-4,-143,198,136,137,81,960,128,1000,113,109,-114,597,92,27,461,-442,171,138,436,75,25,74,566,148,165],
  [34,-61,18,-5,20,12,94,-125,-1,-145,199,130,136,80,938,128,1000,111,110,-102,483,55,26,285,-440,159,138,425,65,25,82,566,139,165],
  [35,-63,18,-1,20,12,93,-127,-2,-136,198,126,136,79,927,128,1000,112,112,-101,457,41,25,245,-442,161,139,422,61,25,86,566,142,164],
  [35,-61,18,-1,20,12,89,-126,-10,-125,195,125,135,78,900,130,1000,114,114,-106,428,16,25,199,-445,170,139,428,52,25,94,566,157,163],
  [33,-54,18,-3,20,12,88,-120,-24,-116,195,125,135,76,893,130,1000,115,115,-114,422,15,25,191,-447,180,139,432,52,25,94,566,173,161],
  [33,-52,17,-8,20,12,86,-114,-31,-116,199,124,134,75,893,130,1000,115,115,-118,446,36,25,227,-447,187,139,437,71,25,77,566,178,161],
  [32,-52,17,-11,20,12,83,-115,-26,-127,201,119,134,74,893,130,1000,115,115,-118,456,47,25,242,-447,187,139,440,79,25,70,566,171,162],
  [31,-52,17,-14,20,12,87,-119,-12,-145,198,117,133,73,893,130,1000,116,115,-110,462,51,25,252,-447,187,139,440,79,25,71,566,164,163],
  [33,-53,16,-18,20,12,93,-119,-5,-167,191,115,133,73,897,129,1000,120,115,-94,494,63,26,302,-449,191,140,438,73,25,76,566,160,164]
 ];
 const sample=new Float32Array(34),twist=new T.Euler();
 function getPose(t){
   const k=Math.max(0,Math.min(track.length-1.001,.645+t*30)),i=Math.floor(k);
   for(let c=0;c<34;c++)sample[c]=mix(track[i][c],track[i+1][c],k-i)*.001;
   return sample;
 }
 function jointPose(out,data,i,weight){
   twist.set(data[i+3]*weight,data[i+4]*weight,data[i+5]*weight,'YXZ');
   out.makeRotationFromEuler(twist);
   out.setPosition(data[i]*weight,data[i+1]*weight,data[i+2]*weight);
 }

 const media=document.getElementById('frogSound');
 let start=-Infinity,follow=false,turn=0,synced=false;
 function stop(){start=-Infinity;original.visible=true;stage.visible=false}
 function play(az){
   start=performance.now();follow=false;synced=!!media&&!media.muted;
   const facing=Math.atan2(Math.sin(az),Math.cos(az));
   turn=Math.atan2(Math.sin(.54-facing),Math.cos(.54-facing));
 }
 function tick(now,az,reduce){
   if(!Number.isFinite(start))return null;
   let t=Math.max(0,(now-start)*.001);
   if(synced&&!media.paused&&!media.muted&&media.currentTime>0&&t<4.12){
     if(!follow||Math.abs(media.currentTime-t)<.28) {
       t=media.currentTime;start=now-t*1000;follow=true;
     }
   }
   if(t>=4.20){stop();return null}
   original.visible=false;stage.visible=true;
const keys=getPose(t);
   const settle=1-smooth(3.94,4.20,t);
   const hold=smooth(0,.165,t)*settle;
   const major=smooth(0,.108,t)*settle;
   const strength=reduce?.14:1;
   const power=major*strength;
   jointPose(pose.hip.value,keys,0,power);
   jointPose(pose.neck.value,keys,6,power);
   pose.knees.value.set(keys[12]*power,keys[13]*power);
   legs[0](keys[12]*power,major);
   legs[1](keys[13]*power,major);
   pose.press.value=major*.009;
   pose.squat.value=0;
   pose.posing.value=major;
   pose.grin.value=smooth(.032,.42,keys[14])*settle;
   pose.open.value=keys[14]*major;
   pose.expression.value.set(keys[15],keys[17],keys[18],keys[19]);
   pose.closed.value=keys[16]*major;
   ochre.color.setRGB(mix(.588,.118,hold),mix(.226,.063,hold),mix(.031,.032,hold));
   left(hold,keys);right(hold,keys);
   return {frame:smooth(0,.225,t)*settle,yaw:reduce?0:turn};
 }

 return {tick,stop,play,detachSound(){synced=false}};
}

 const motion=makeBellyMotion(T,doll,mesh);
 const TAU=Math.PI*2,clamp=T.MathUtils.clamp,mix=T.MathUtils.lerp;
 const plate=new T.Group();scene.add(plate);
 const material=(color,metal,rough)=>new T.MeshStandardMaterial({color,metalness:metal,roughness:rough});
 const brass=material(0xe6ae65,.75,.285),jade=material(0x12322c,.44,.23),polished=material(0x21483d,.32,.59);
 const trim=new T.MeshBasicMaterial({color:0xf7ce80,toneMapped:false});
 const make=(geo,mat,parent=plate)=>{let o=new T.Mesh(geo,mat);parent.add(o);return o};
 function base(r,h,y,mat){let o=make(new T.CylinderGeometry(r,r,h,128),mat);o.position.y=y;return o}
 base(.481,.023,-.512,polished);base(.483,.004,-.525,brass);base(.471,.068,-.56,jade);base(.488,.007,-.596,brass);base(.496,.018,-.607,jade);
 const reedGeo=new T.CylinderGeometry(.0045,.0045,.061,6),reeds=new T.InstancedMesh(reedGeo,polished,208),mat=new T.Matrix4();plate.add(reeds);
 for(let i=0;i<208;i++){let a=TAU*i/208;reeds.setMatrixAt(i,mat.makeTranslation(.471*Math.cos(a),-.56,.471*Math.sin(a)))}
 function band(radius,tube,y,m,parent=plate){let o=make(new T.TorusGeometry(radius,tube,8,156),m,parent);o.rotation.x=Math.PI/2;o.position.y=y;return o}
 band(.481,.0018,-.508,trim);band(.471,.00135,-.584,trim);band(.462,.0015,-.500,brass);band(.448,.00085,-.500,brass);
 // Contact occlusion belongs to the turntable, so it rotates with the feet.
 const shadowTex=document.createElement('canvas');shadowTex.width=shadowTex.height=256;
 const ctx=shadowTex.getContext('2d'),shade=ctx.createRadialGradient(128,128,0,128,128,128);
 shade.addColorStop(0,'rgba(0,0,0,.97)');shade.addColorStop(.38,'rgba(0,0,0,.72)');shade.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=shade;ctx.fillRect(0,0,256,256);
 const surface=new T.CanvasTexture(shadowTex);
 function occlude(x,z,w,h,a){let o=make(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:surface,transparent:true,opacity:a,depthWrite:false}));o.position.set(x,-.498,z);o.rotation.x=-Math.PI/2}
 occlude(.025,-.03,.82,.56,.74);occlude(-.103,.058,.205,.27,.94);occlude(.103,.056,.205,.27,.94);
 // The brass mounting and its calibrated rings sit behind the sculpture.
 const orbit=new T.Group();scene.add(orbit);
 const dial=new T.Group();orbit.add(dial);dial.position.set(0,-.068,-.52);
 function halo(r,t,m){return make(new T.TorusGeometry(r,t,8,220),m,dial)}
 halo(.671,.006,brass);halo(.662,.00135,trim);halo(.705,.0016,brass);
 const ticks=new T.InstancedMesh(new T.BoxGeometry(.0011,.012,.002),brass,168);dial.add(ticks);
 const v=new T.Object3D();for(let i=0;i<168;i++){let a=i*TAU/168;v.position.set(.688*Math.sin(a),.688*Math.cos(a),0);v.scale.y=i%7===0?1.95:1;v.rotation.z=-a;v.updateMatrix();ticks.setMatrixAt(i,v.matrix)}
 const moons=[];
 for(let i=0;i<3;i++){let a=[.39,2.37,4.56][i];let b=make(new T.SphereGeometry([.018,.033,.012][i],22,14),brass,dial);b.position.set(.707*Math.cos(a),.707*Math.sin(a),0);moons.push(b)}
 for(let c of dial.children){c.material=c.material.clone();c.material.transparent=true}
 const atmosphere={focus:{value:new T.Vector2(.72,.54)},scale:{value:.6},light:{value:0},phase:{value:0},time:{value:0},approach:{value:0},ratio:{value:16/9}};
 const studio=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:atmosphere,
 vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,1.,1.);}`,
 fragmentShader:`varying vec2 p;
 uniform vec2 focus;uniform float scale,phase,time,light,approach,ratio;
 float hash(vec2 x){return fract(52.982*fract(dot(x,vec2(.06711056,.00583715))));}
 float beam(float x,float w){return exp(-(x*x)/(w*w));}
 void main(){
 vec2 xy=vec2((p.x-focus.x)*ratio,p.y-focus.y);
 float x=xy.x,y=xy.y,u=p.x,v=p.y;
 float q=phase*.033;
 float glow=exp(-2.26*length(vec2(x*.96,y*.72)));
 float dir=x-(v-.58)*.43+.055*sin(q*3.);
 float ray=(.14*beam(dir-.07,.19)+.075*beam(dir+.24,.028)+.04*beam(dir-.29,.028)+.045*beam(dir+.17,.052));
 float mist=(.93+.07*sin(27.*dir+sin(70.*dir)+q))*beam(dir,.58);
 float f=1.22*glow+.19*mist;
 vec3 dark=mix(vec3(.012,.065,.064),vec3(.108,.298,.266),f);
 vec3 pale=mix(vec3(.975,.949,.869),vec3(.65,.702,.593),f*.86);
 // Curved, fluted wall lit from high on the right.
 float a=atan(x*.88,1.06+y*.08)+q*.44;
 float wall=cos(165.*a);float groove=pow(max(0.,wall),6.);
 float arches=.5+.5*cos(14.*a+.52);
 float glint=(.35+.67*arches)*(.6+.4*wall);
 float t=smoothstep(.09,.9,v);
 float ribs=(.4+.6*t)*(.65*glint+.25*groove);
 dark*=.78+.39*ribs+.13*arches;
 dark+=vec3(.63,.74,.49)*(ray+.15*mist)*(.14+v*.87);
 dark+=vec3(.6,.67,.34)*.26*pow(max(0.,mist),3.)*t;
 dark+=vec3(.44,.35,.12)*.06*beam(x+.14,.55)*beam(y,.28);
 pale+=vec3(.2,.19,.15)*(.76*ray+(.22-ribs)*.27+.16*mist);
 vec3 col=mix(dark,pale,light);
 float ground=focus.y-.57*scale;
 float plane=smoothstep(-.026,.06,ground+.113-v);
 float count=abs(x)/max(.07,ground+.38-v);
 float pool=beam(x,.47+.29*scale)*beam(v-ground,.197);
 vec3 floorDark=vec3(.012,.061,.063)+vec3(.116,.195,.166)*pool;
 floorDark+=vec3(.18,.18,.115)*beam(x,.27)*(.23+.2*cos(4.*count))*(.45+.35*wall);
 vec3 floorPale=vec3(.941,.913,.835)-vec3(.18,.165,.134)*pool;
 col=mix(col,mix(floorDark,floorPale,light),plane);
 float oc=beam(x,.48*scale)*beam(v-ground+.032*scale,.094*scale);
 col*=1.-oc*mix(.89,.54,light);
 float radius=length(vec2(x,(v-ground+.009*scale)*5.6))/scale;
 float line=beam(radius-.61,.0045)+.66*beam(radius-.64,.0028)+.5*beam(radius-.86,.003);
 col+=line*plane*vec3(.3,.243,.14)*mix(1.,-.34,light);
 float edge=smoothstep(.45,.86,length((p-.5)*vec2(1.11,.83)));
 col*=1.-edge*mix(.66,.09,light);
 col+=(hash(gl_FragCoord.xy)-.5)*.019;
 gl_FragColor=vec4(col,1.);
 }`}));
 studio.frustumCulled=false;studio.renderOrder=-500;scene.add(studio);
 const dust=new T.Group();scene.add(dust);
 const dustTex=document.createElement('canvas');dustTex.width=dustTex.height=64;
 const dc=dustTex.getContext('2d'),dg=dc.createRadialGradient(32,32,0,32,32,32);dg.addColorStop(0,'#fffbee');dg.addColorStop(.24,'#ffe6a6bc');dg.addColorStop(.51,'#ffe7a54a');dg.addColorStop(1,'#ffe7a500');dc.fillStyle=dg;dc.fillRect(0,0,64,64);
 const dot=new T.CanvasTexture(dustTex);let seed=714;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 for(let [n,r,alpha,z] of [[330, .018,.72,-.7],[64,.052,.54,-1.5],[12,.095,.2,.8]]){
 const a=[];for(let i=0;i<n;i++)a.push((rand()-.5)*5,(rand()-.5)*2.5,z+rand()*.82);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));const pts=new T.Points(g,new T.PointsMaterial({map:dot,size:r,transparent:true,opacity:alpha,depthWrite:false,blending:T.AdditiveBlending,color:0xffdd8b,toneMapped:false}));pts.userData.alpha=alpha;dust.add(pts)}
 let current,origin,dest,stamp=0,duration=1160,dragged=false,spin=0,spinAt=0,flat=false,alive=true,ready=false,last=-100,px=0,py=0,lookX=0,lookY=0,quality=1;
 const lightShots=[1,3,4,6,7,9,11,12];
 let lastSlide=-1;
 function set(p,initial=false){
  if(!p)return;
  if(p[9]!==lastSlide)motion.stop();lastSlide=p[9];
  let [,,,height,az,el,dist,x,y,id]=p;
  let phone=mobile.matches;
  if(phone){height=625;x=400;y=393;dist=3.55;el=.15}
  let a=current?.az??az;
  az=a+Math.atan2(Math.sin(az-a),Math.cos(az-a));
  dest={x,y,height,az,el,dist,light:lightShots.includes(id)?1:0,rings:[0,5,10,13,14].includes(id)?1:0};
  if(initial||!current||reduced.matches)current={...dest};
  const now=performance.now();duration=(!initial&&now-stamp<640)?580:1160;
  origin={...current};stamp=now;spin=0;dragged=false;flat=false;
  const w=phone?800:1600,h=900;if(canvas.width!==Math.round(w*quality)||canvas.height!==Math.round(h*quality))renderer.setSize(Math.round(w*quality),Math.round(h*quality),false);atmosphere.ratio.value=w/h;
 }
 window.frog={set,rotate(dx,dy){dragged=true;dest.az-=dx*.012;origin.az-=dx*.012;dest.el=clamp(dest.el+.003*dy,-.14,.68);origin.el=clamp(origin.el+.003*dy,-.14,.68)},zoom(delta){dest.height=clamp(dest.height*Math.exp(-delta*.0009),235,1140);dragged=true},spin(d){spinAt=performance.now();spin=d;dragged=true},front(){dest.az=current.az+Math.atan2(-Math.sin(current.az),Math.cos(current.az));dest.el=.025;dest.height=mobile.matches?695:716;dragged=true},laugh(){flat=false;spin=0;motion.play(current.az)},detachSound:motion.detachSound,print(){flat=true}};
 set(poses[idx],true);
 addEventListener('pointermove',e=>{px=(e.clientX/innerWidth-.5)*2;py=(e.clientY/innerHeight-.5)*2},{passive:true});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();alive=false;fallback()});
 function draw(now){
  if(!alive)return;
  requestAnimationFrame(draw);if(document.hidden||now-last<30)return;
  let dt=clamp(now-last,1,76);last=now;
  let t=now*.001,progress=reduced.matches?1:clamp((now-stamp)/duration,0,1),ease=progress<.5?4*progress**3:1-(-2*progress+2)**3/2;
  for(let k of Object.keys(current)){current[k]=progress<1?mix(origin[k],dest[k],ease):mix(current[k],dest[k],1-Math.exp(-.015*dt))}
  let {x,y,height,az,el,dist,light,rings}=current;
  if(!reduced.matches){lookX=mix(lookX,px,.085);lookY=mix(lookY,py,.085)}
  const w=mobile.matches?800:1600,h=900;
  const arc=Math.sin(Math.PI*ease);
  if(!dragged&&!reduced.matches){az+=Math.sin(t*.46)*.13+lookX*.11;el+=lookY*.021}
  if(spin){let f=clamp((now-spinAt)/1340,0,1);az+=spin*TAU*(.5-.5*Math.cos(Math.PI*f));if(f>=1)spin=0}
  const laugh=motion.tick(now,az,reduced.matches);
  if(laugh){
    az+=laugh.frame*laugh.yaw;
    if(!dragged&&!reduced.matches)az-=(Math.sin(t*.46)*.13+lookX*.11)*laugh.frame;
    if(!reduced.matches){
      el=mix(el,.12,laugh.frame);dist=mix(dist,4.5,laugh.frame);
      const framed=Math.min(height,mobile.matches?610:508);
      if(framed<height)y=mix(y,Math.min(y,407),laugh.frame);
      height=mix(height,framed,laugh.frame);
    }
  }
  dist+=arc*.42;height*=1-arc*.146;y-=26*arc;
  const pitch=el+.028*arc;
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(h/(2*height*dist)));camera.position.set(dist*Math.cos(pitch)*Math.sin(az),dist*Math.sin(pitch),dist*Math.cos(pitch)*Math.cos(az));
  camera.lookAt(0,0,0);camera.setViewOffset(w,h,w/2-x,h/2-y,w,h);camera.updateProjectionMatrix();
  const body=1+(reduced.matches||laugh?0:.006*Math.sin(t*1.92));
  doll.scale.set(1/Math.sqrt(body),body,flat?.04:1/Math.sqrt(body));
  LID.uBlink.value=reduced.matches?0:Math.max(0,1-Math.abs((now%4650)-3860)/110);
  orbit.rotation.y=az;dial.rotation.set(-.073+.05*lookY,.18+.085*lookX,.14+(reduced.matches?0:t*.025));dial.scale.setScalar(.49+.39*rings);dial.visible=rings>.04;
  for(let c of dial.children){c.material.opacity=rings}
  plate.visible=true;key.intensity=2.38+light*.29;fill.intensity=.39+.48*light;edge.intensity=5.45-light*2.43;rim.intensity=1.58;
  key.position.set(3.6*Math.sin(az-1.04),3.3,3.6*Math.cos(az-1.04));edge.position.set(3*Math.sin(az+2.46),2.3,3*Math.cos(az+2.46));
  if(frame.classList.contains("bright")!==(light>.5))frame.classList.toggle("bright",light>.5);
  atmosphere.focus.value.set(x/w,1-y/h);atmosphere.scale.value=height/h;atmosphere.light.value=light*light*(3.-2.*light);atmosphere.phase.value=az+lookX*1.2;
  dust.rotation.y=az+(reduced.matches?0:t*.019);dust.position.y=reduced.matches?0:.048*Math.sin(t*.35);
  for(let m of dust.children)m.material.opacity=m.userData.alpha*(1-light);
  // Prime the articulated materials before revealing the first interactive frame.
  if(!ready){
    motion.play(az);
    motion.tick(performance.now()+480,az,false);
    renderer.setScissor(0,0,2,2);
    renderer.setScissorTest(true);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    motion.stop();
  }
  renderer.render(scene,camera);
  if(!ready){frame.classList.add('world');element.classList.add('ready');ready=true}
 }
 draw(performance.now());
}catch(err){console.warn('3D stage unavailable',err);fallback()}
})();
