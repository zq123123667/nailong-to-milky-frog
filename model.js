(async function(){
'use strict';
const canvas=one('#gl'),element=one('#actor');
function fallback(){element.classList.remove('ready');frame.classList.remove('world');frame.classList.add('static-art');one('#dragline span').textContent='Tap me!';element.title='Tap to laugh';element.setAttribute('aria-label','Milky Frog. Tap to laugh');window.frog=null}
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
 let current,origin,dest,stamp=0,duration=1160,dragged=false,spin=0,spinAt=0,jokeAt=-9999,flat=false,alive=true,ready=false,last=-100,px=0,py=0,lookX=0,lookY=0,quality=1;
 const lightShots=[1,3,4,6,7,9,11,12];
 function set(p,initial=false){
  if(!p)return;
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
 window.frog={set,rotate(dx,dy){dragged=true;dest.az-=dx*.012;origin.az-=dx*.012;dest.el=clamp(dest.el+.003*dy,-.14,.68);origin.el=clamp(origin.el+.003*dy,-.14,.68)},zoom(delta){dest.height=clamp(dest.height*Math.exp(-delta*.0009),235,1140);dragged=true},spin(d){spinAt=performance.now();spin=d;dragged=true},front(){dest.az=current.az+Math.atan2(-Math.sin(current.az),Math.cos(current.az));dest.el=.025;dest.height=mobile.matches?695:716;dragged=true},laugh(){jokeAt=performance.now()},print(){flat=true}};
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
  dist+=arc*.42;height*=1-arc*.146;y-=26*arc;
  const pitch=el+.028*arc;
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(h/(2*height*dist)));camera.position.set(dist*Math.cos(pitch)*Math.sin(az),dist*Math.sin(pitch),dist*Math.cos(pitch)*Math.cos(az));
  camera.lookAt(0,0,0);camera.setViewOffset(w,h,w/2-x,h/2-y,w,h);camera.updateProjectionMatrix();
  const giggle=clamp(1-(now-jokeAt)/1050,0,1);
  let body=1+(reduced.matches?0:.006*Math.sin(t*1.92)+giggle*Math.sin(t*30)*.064);
  doll.scale.set(1/Math.sqrt(body),body,flat?.04:1/Math.sqrt(body));doll.rotation.z=reduced.matches?0:Math.sin(t*26)*giggle*.059;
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
