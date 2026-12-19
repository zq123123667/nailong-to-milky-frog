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
 const pose={hip:{value:new M()},neck:{value:new M()},squat:{value:0},grin:{value:0},open:{value:0},press:{value:0},closed:{value:0},palm:{value:v()}};
 bodyMat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,pose);
   sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
    attribute float flankWeight;
    uniform mat4 hip,neck;
    uniform float squat,open,press,grin,closed;
    varying vec3 rest;
    varying float flank;
   `).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    float upper=smoothstep(-.855,-.40,position.y);
    float collar=smoothstep(.24,.64,position.y);
    objectNormal=mix(objectNormal,mat3(neck)*objectNormal,collar);
    objectNormal=mix(objectNormal,mat3(hip)*objectNormal,upper);
   `).replace('#include <begin_vertex>',`#include <begin_vertex>
    rest=position;flank=flankWeight;
    float knee=smoothstep(-.88,-.655,position.y)*(1.-smoothstep(-.64,-.36,position.y));
    transformed.z+=knee*squat*.50;
    transformed.x+=sign(position.x)*squat*knee*.15;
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
    transformed=mix(transformed,(neck*vec4(transformed,1.)).xyz,collar);
    transformed=mix(transformed,(hip*vec4(transformed,1.)).xyz,upper);
   `);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
     uniform float grin,open,closed;
     uniform mat4 hip,neck;
     uniform vec3 palm;
     varying vec3 rest;
     varying float flank;
   `).replace('#include <map_fragment>',`#include <map_fragment>
     vec3 skin=vec3(.874,.466,.021);
     diffuseColor.rgb=mix(diffuseColor.rgb,skin,flank*.87);
     if(rest.z>.1&&rest.y<.29){
       float palmDist=length((vec2(abs(rest.x),rest.y)-palm.xy+vec2(-.008,.034))/vec2(.169,.104));
       float forearmDist=length((vec2(abs(rest.x),rest.y)-palm.xy-vec2(.16,.028))/vec2(.17,.095));
       diffuseColor.rgb*=1.-palm.z*(.37*exp(-palmDist*palmDist)+.23*exp(-forearmDist*forearmDist));
     }
     if(rest.z>.11&&rest.y>.49){
       float ax=abs(rest.x);
       float fx=(rest.x+.0025)/.141;
       float side=clamp(fx*fx,0.,1.);
       float eyeDX=(ax-.128)/.066;
       vec2 d=vec2(eyeDX,(rest.y-.831)/.073);
       float lids=(1.-smoothstep(1.,1.39,length(d)))*closed;
       float lineY=.822+.032*(1.-eyeDX*eyeDX);
       float ends=1.-smoothstep(.75,1.08,abs(eyeDX));
       float line=1.-smoothstep(.002,.004+ends*.009,abs(rest.y-lineY));
       vec3 eyelid=skin*(.95+.1*smoothstep(.81,.865,rest.y));
       eyelid*=1.-.17*exp(-abs(rest.y-lineY)*82.)*ends;
       diffuseColor.rgb=mix(diffuseColor.rgb,mix(eyelid,vec3(.027,.008,.002),line*ends),lids);
       // A curved, shaded oral cavity in the deforming muzzle's original coordinates.
       float depth=.012+.150*open;
       float top=.737+.032*open-.012*side;
       float width=.098+.044*grin;
       float xx=(rest.x+.002)/width;
       float yy=(top-rest.y)/depth;
       float shape=pow(abs(xx)/max(.58,1.-.31*yy),2.28)+pow(abs(2.*yy-1.),2.24);
       float mask=1.-smoothstep(.94,1.06,shape);
       float rim=1.-smoothstep(.83,1.36,shape);
       float wipe=(1.-smoothstep(.108,.135,ax))*(1.-smoothstep(.012,.041,abs(rest.y-.726)))*grin;
       vec3 lip=mix(diffuseColor.rgb,skin,wipe);
       lip=mix(lip,vec3(.136,.029,.008),rim*grin);
       vec3 inside=vec3(.028,.002,.004)*(.46+.68*yy);
       float tongue=1.-smoothstep(.86,1.1,pow(abs(xx+.06)/.59,2.)+pow(abs(yy-.975)/.19,2.));
       inside=mix(inside,vec3(.59,.084,.103)*(.7+.35*yy),tongue);
       float upperTeeth=(1.-smoothstep(.156,.178,yy+.055*xx*xx))*(1.-smoothstep(.72,.83,abs(xx)));
       float lowerTeeth=smoothstep(.889,.915,yy+.07*xx*xx)*(1.-smoothstep(.49,.63,abs(xx)));
       float grooves=.19*smoothstep(.404,.50,abs(fract(xx*4.+.5)-.5));
       vec3 enamel=vec3(.99,.89,.72)*(.57+.43*smoothstep(.025,.135,yy)-.38*side-grooves);
       inside=mix(inside,enamel,max(upperTeeth,lowerTeeth*.76)*smoothstep(.08,.57,open));
       diffuseColor.rgb=mix(lip,inside,mask*grin);
     }
   `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     float polish=smoothstep(.115,.188,rest.z)*(1.-smoothstep(.168,.225,abs(rest.x)))*smoothstep(.565,.66,rest.y)*(1.-smoothstep(.855,.928,rest.y));
     vec3 soft=normalize(vec3(rest.x*2.94,(rest.y-.747)*5.,1.));
     vec3 faceNormal=normalize(mat3(viewMatrix)*mat3(hip)*mat3(neck)*soft);
     normal=normalize(mix(normal,faceNormal,polish*grin*.985));
   `);
 };
 bodyMat.customProgramCacheKey=()=> 'belly-laugh-1';
 const body=new T.Mesh(g,bodyMat);body.frustumCulled=false;stage.add(body);
 const arms=new T.Group();stage.add(arms);
 const yellow=new T.MeshStandardMaterial({color:0xf4b633,roughness:.7,metalness:0});
 const ochre=new T.MeshStandardMaterial({color:0x815d3a,roughness:.81});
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
   return (hold,reach,beat,pressure)=>{
     const a=mix(1.279,.249,hold)+.013*beat*hold;
     const S=Math.sin(a),C=Math.cos(a);
     const lift=mix(-.306,-.052,hold)+reach*hold+side*.013*hold;
     const bend=hold*(1.615+reach*.9+side*.05);
     const nx=S*side,nz=C;
     normal.set(nx,0,nz);
     along.set(-C*side,0,S).multiplyScalar(Math.sin(bend)).addScaledVector(top,-Math.cos(bend));
     wide.set(-C*side,0,S).multiplyScalar(Math.cos(bend)).addScaledVector(top,Math.sin(bend));
     hand.position.set(nx*(mix(.61,.494,hold)+.092*Math.sin(pi*hold)),lift,nz*(mix(.56,.477,hold)+.078*Math.sin(pi*hold)+pressure));
     hand.quaternion.setFromRotationMatrix(m.makeBasis(along,wide,normal.multiplyScalar(-side)));
     pose.palm.value.set(Math.abs(hand.position.x),lift,hold);
     const wrist=nodes[6].copy(hand.position).addScaledVector(along,-.087);
     nodes[7].copy(hand.position).addScaledVector(along,-.035);
     nodes[0].set(.224*side,.409,-.002);
     nodes[1].set((.291+.025*hold)*side,.372-.007*hold,.015+.051*hold);
     nodes[2].set(side*(.414+.017*hold),.259+.005*hold,.022+.145*hold);
     const elbow=nodes[3].set(side*(.506-.057*hold+.057*Math.sin(pi*hold)),.124-.012*hold+reach*.46,.036+.227*hold);
     nodes[4].copy(elbow).lerp(wrist,.30).add(offset.set(side*(.017+.014*hold),-.014*hold,.017*hold));
     nodes[5].copy(elbow).lerp(wrist,.65).add(offset.set(side*(.019+.012*hold),-.016*hold,.016*hold));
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
 const right=makeArm(1),left=makeArm(-1);
 // Syllable accents in the existing 3.96 s recording, in seconds.
 const laughBeats=[.085,.31,.515,.714,.90,1.026,1.232,1.458,1.645,1.838,2.032,2.256,2.49,2.70,2.927,3.128,3.328,3.54,3.76];
 const twist=new T.Euler(),mat=new M(),neckMat=new M();
 const swing=(table,t)=>{
   for(let i=1;i<table.length;i++){
     let [b,y]=table[i],[a,x]=table[i-1];if(t<=b)return mix(x,y,smooth(a,b,t));
   }
   return 0;
 };
 const foldKeys=[[0,0],[.16,.24],[.53,-.94],[.96,-.67],[1.48,.88],[1.84,1],[2.23,.21],[2.61,-.72],[3.18,.70],[3.51,.43],[3.96,0]];
 const media=document.getElementById('frogSound');
 let start=-Infinity,follow=false,turn=0,synced=false;
 function stop(){start=-Infinity;original.visible=true;stage.visible=false}
 function play(az){
   start=performance.now();follow=false;synced=!!media&&!media.muted;
   const facing=Math.atan2(Math.sin(az),Math.cos(az));
   turn=(.37*Math.sign(facing)-facing)*smooth(.74,1.5,Math.abs(facing));
 }
 function tick(now,az,reduce){
   if(!Number.isFinite(start))return null;
   let t=Math.max(0,(now-start)*.001);
   if(synced&&!media.paused&&!media.muted&&media.currentTime>0&&t<4.12){
     if(!follow||Math.abs(media.currentTime-t)<.28) {
       t=media.currentTime;start=now-t*1000;follow=true;
     }
   }
   if(t>=3.96){stop();return null}
   original.visible=false;stage.visible=true;
   const hold=smooth(0,.41,t)*(1-smooth(3.42,3.96,t));
   const power=smooth(.02,.23,t)*(1-smooth(3.63,3.94,t));
   let beat=0;for(let h of laughBeats)beat+=Math.exp(-Math.pow((t-h)/.056,2));
   beat=reduce?0:beat-.39;
   const fold=swing(foldKeys,t)*(reduce?.13:1);
   const lean=Math.max(0,fold),arching=Math.max(0,-fold);
   const sway=reduce?0:power*Math.sin(t*4.5)*.077;
   const squat=power*(.03+.068*lean+.019*beat);
   const tilt=fold*.385+power*beat*.075;
   const yTwist=reduce?0:power*.09*Math.sin(3.4*t);
   const pressure=power*(.012+.017*beat);
   const hip=pose.hip.value.makeTranslation(0,-.36-squat,0);
   hip.multiply(mat.makeRotationFromEuler(twist.set(tilt,yTwist,sway+.023*beat*power,'YXZ'))).multiply(mat.makeTranslation(0,.36,0));
   const nod=power*(.083*beat-.095*lean-.040*arching);
   pose.neck.value.makeTranslation(0,.48,0).multiply(neckMat.makeRotationX(nod)).multiply(neckMat.makeTranslation(0,-.48,0));
   pose.squat.value=squat;pose.press.value=pressure;
   pose.grin.value=power;pose.open.value=power*(.86+.26*beat-.20*lean);
   pose.closed.value=smooth(.06,.23,t)*(1-smooth(3.59,3.91,t));
   arms.matrixAutoUpdate=false;arms.matrix.copy(hip);arms.matrixWorldNeedsUpdate=true;
   ochre.color.setRGB(mix(.588,.22,hold),mix(.226,.11,hold),mix(.031,.043,hold));
   const fingers=.035*arching-.065*lean+.013*beat;
   left(hold,fingers,beat,pressure);right(hold,fingers,beat,pressure);
   return {frame:smooth(0,.37,t)*(1-smooth(3.45,3.96,t)),yaw:reduce?0:turn};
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
    if(!reduced.matches){
      el=mix(el,.10,laugh.frame*.46);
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
  renderer.render(scene,camera);
  if(!ready){frame.classList.add('world');element.classList.add('ready');ready=true}
 }
 draw(performance.now());
}catch(err){console.warn('3D stage unavailable',err);fallback()}
})();
