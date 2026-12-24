'use client';
import { Component, forwardRef, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

interface Props { stage:number; active:boolean; reducedMotion:boolean; query:string }
const leftRoute = new THREE.CubicBezierCurve3(new THREE.Vector3(0,.075,1.9),new THREE.Vector3(-.1,.075,.8),new THREE.Vector3(-2.1,.075,1),new THREE.Vector3(-2.15,.075,-.35));
const rightRoute = new THREE.CubicBezierCurve3(new THREE.Vector3(0,.075,1.9),new THREE.Vector3(.1,.075,.8),new THREE.Vector3(2.15,.075,1),new THREE.Vector3(2.15,.075,-.35));
const blocks = [
 [-2.65,-1.65,.7,.62,.62],[-1.6,-1.65,1.12,.65,.65],[-.55,-1.7,.8,.62,.7],[.55,-1.7,1.45,.65,.68],[1.65,-1.7,1.8,.65,.7],[2.65,-1.65,1.05,.6,.6],
 [-2.6,-.25,.66,.7,.65],[2.6,-.25,1.15,.72,.65],[-2.65,1.3,.65,.62,.65],[-1.5,1.45,.9,.65,.65],[1.5,1.45,.7,.65,.65],[2.65,1.3,.9,.62,.65],[-.75,-.45,.55,.5,.5],[.6,-.45,.65,.5,.5],
];
const cameraPositions=[[0,1.2,6.6],[3.5,3.8,7.8],[4.1,5.2,7.6],[3.3,5.8,7.8],[3.5,3.9,6.8],[.5,1.5,6.4],[0,1.8,6.5]].map(v=>new THREE.Vector3(v[0],v[1],v[2]));
const cameraLooks=[[0,.25,0],[0,.1,0],[0,-.2,0],[0,-.35,0],[-.4,-.05,0],[0,.3,0],[0,.25,0]].map(v=>new THREE.Vector3(v[0],v[1],v[2]));

class SceneBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?<div data-scene-fallback="true" style={{position:'absolute',inset:0,display:'grid',placeItems:'center',padding:'3rem',color:'#EEF0FF',textAlign:'center',fontSize:12}}>3D viewing is unavailable on this device.<br/>Use the scene controls to explore the complete walkthrough.</div>:this.props.children;}
}

const LocationPin=forwardRef<THREE.Group,{scale?:number}>(function LocationPin({scale=1},ref){
 const shape=useMemo(()=>{const s=new THREE.Shape();s.moveTo(0,-.65);s.bezierCurveTo(-.1,-.55,-.52,-.12,-.52,.22);s.bezierCurveTo(-.52,.91,.52,.91,.52,.22);s.bezierCurveTo(.52,-.12,.1,-.55,0,-.65);const hole=new THREE.Path();hole.absarc(0,.28,.195,0,Math.PI*2,true);s.holes.push(hole);return s;},[]);
 return <group ref={ref} scale={scale}><mesh castShadow><extrudeGeometry args={[shape,{depth:.16,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.025,bevelThickness:.025,curveSegments:32}]}/><meshPhysicalMaterial color="#B6C6E7" metalness={.7} roughness={.17} clearcoat={1} clearcoatRoughness={.1} emissive="#3E5E9F" emissiveIntensity={.22}/></mesh><pointLight color="#9AB7F1" intensity={2.2} distance={3}/></group>;
});

function CityWindows(){
 const mesh=useRef<THREE.InstancedMesh>(null);
 const windows=useMemo(()=>blocks.flatMap(([x,z,height,width,depth],index)=>Array.from({length:Math.max(1,Math.floor(height/.24))},(_,row)=>[0,1].flatMap(column=>[
  {x:x-width*.2+column*width*.4,y:.22+row*.23,z:z+depth/2+.008,rotation:0,color:(index+row+column)%4===0?'#8fa7d2':'#BFCDE9'},
  {x:x+width/2+.008,y:.22+row*.23,z:z-depth*.2+column*depth*.4,rotation:Math.PI/2,color:'#A2B3D5'},
 ])).flat()),[]);
 useLayoutEffect(()=>{if(!mesh.current)return;const object=new THREE.Object3D();windows.forEach((item,index)=>{object.position.set(item.x,item.y,item.z);object.rotation.set(0,item.rotation,0);object.updateMatrix();mesh.current!.setMatrixAt(index,object.matrix);mesh.current!.setColorAt(index,new THREE.Color(item.color));});mesh.current.instanceMatrix.needsUpdate=true;if(mesh.current.instanceColor)mesh.current.instanceColor.needsUpdate=true;},[windows]);
 return <instancedMesh ref={mesh} args={[undefined,undefined,windows.length]}><planeGeometry args={[.10,.09]}/><meshStandardMaterial color="white" emissive="white" emissiveIntensity={.28} roughness={.3}/></instancedMesh>;
}

function Building({data,index,stage}:{data:number[];index:number;stage:number}){
 const [x,z,height,width,depth]=data;
 const selected=stage===4&&index===6;
 return <group position={[x,0,z]}>
  <RoundedBox args={[width,height,depth]} radius={.035} smoothness={2} position={[0,height/2+.08,0]} castShadow receiveShadow><meshPhysicalMaterial color={selected?'#758AB4':index%3===0?'#3C485F':'#273249'} metalness={.5} roughness={.28} clearcoat={.5}/></RoundedBox>
  <mesh position={[0,height+.095,0]}><boxGeometry args={[width+.035,.045,depth+.035]}/><meshStandardMaterial color={selected?'#C4D5F7':index===7?'#AFBBD2':'#717B8F'} metalness={.55} roughness={.3} emissive={selected?'#98AED9':'#0A1324'} emissiveIntensity={.35}/></mesh>
  {(index===6||index===7)&&<><mesh position={[0,.28,depth/2+.13]} rotation={[-.14,0,0]}><boxGeometry args={[width+.12,.07,.33]}/><meshStandardMaterial color={index===6?'#99ABCF':'#a3a1c3'} metalness={.28} roughness={.35}/></mesh><mesh position={[0,.15,depth/2+.006]}><planeGeometry args={[.20,.27]}/><meshPhysicalMaterial color="#C1C9D8" metalness={.6} roughness={.1}/></mesh></>}
 </group>;
}

function ScanningRings({active,selected,reducedMotion}:{active:boolean;selected:boolean;reducedMotion:boolean}){
 const rings=useRef<THREE.Group>(null);const elapsed=useRef(0);
 useFrame((_,delta)=>{elapsed.current+=Math.min(delta,.05);if(!rings.current)return;rings.current.children.forEach((child,index)=>{const mesh=child as THREE.Mesh<THREE.RingGeometry,THREE.MeshBasicMaterial>;const progress=reducedMotion?.42:((elapsed.current*.19+index*.32)%1);const scale=selected?.35+progress*.75:.3+progress*3.3;mesh.scale.setScalar(scale);mesh.material.opacity=active?(1-progress)*.28:0;});});
 return <group ref={rings} position={selected?[-2.6,.075,-.25]:[0,.075,1.65]}>{[0,1,2].map(i=><mesh key={i} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.96,1,80]}/><meshBasicMaterial color="#B6C8ED" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide}/></mesh>)}</group>;
}

function City({stage,reducedMotion}:{stage:number;reducedMotion:boolean}){
 return <>
  <RoundedBox args={[7,.16,5.4]} radius={.15} smoothness={3} position={[0,-.12,0]} receiveShadow><meshPhysicalMaterial color="#0E182D" roughness={.38} metalness={.42}/></RoundedBox>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.025,0]}><planeGeometry args={[6.65,5.05]}/><meshStandardMaterial color="#17233B" metalness={.2} roughness={.65}/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,.001,.65]}><planeGeometry args={[6.5,.40]}/><meshStandardMaterial color="#0B1120" roughness={.7}/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,.002,-.85]}><planeGeometry args={[6.5,.40]}/><meshStandardMaterial color="#0B1120" roughness={.7}/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,.003,0]}><planeGeometry args={[.38,5]}/><meshStandardMaterial color="#0B1120" roughness={.7}/></mesh>
  {[-3,-2.3,-1.6,-.9,.9,1.6,2.3,3].map(x=><group key={x}>{[.65,-.85].map(z=><mesh key={z} rotation={[-Math.PI/2,0,0]} position={[x,.01,z]}><planeGeometry args={[.25,.018]}/><meshBasicMaterial color="#94A0B7" transparent opacity={.4}/></mesh>)}</group>)}
  {blocks.map((data,index)=><Building key={index} data={data} index={index} stage={stage}/>)}
  <CityWindows/>
  {[leftRoute,rightRoute].map((curve,index)=><group key={index}><mesh><tubeGeometry args={[curve,64,.13,6,false]}/><meshStandardMaterial color="#091225" roughness={.8}/></mesh><mesh><tubeGeometry args={[curve,64,.018,8,false]}/><meshStandardMaterial color={index===0?'#B4C7ED':'#aaa6e3'} emissive={index===0?'#7A94C7':'#9990d0'} emissiveIntensity={stage>=2?1.1:.15} roughness={.3}/></mesh></group>)}
  <mesh position={[0,.06,1.8]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.095,40]}/><meshBasicMaterial color="#D9E3F7"/></mesh>
  <ScanningRings active={stage===1||stage===4} selected={stage===4} reducedMotion={reducedMotion}/>
 </>;
}

function PhoneDisplay({stage,query}:{stage:number;query:string}){
 const texture=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=540;canvas.height=1100;const value=new THREE.CanvasTexture(canvas);value.colorSpace=THREE.SRGBColorSpace;value.anisotropy=4;return value;},[]);
 useEffect(()=>{
  const canvas=texture.image as HTMLCanvasElement;const ctx=canvas.getContext('2d');if(!ctx)return;
  const box=(x:number,y:number,w:number,h:number,r:number,fill:string)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();};
  const text=(value:string,x:number,y:number,size:number,color='#0B1120',weight=500)=>{ctx.fillStyle=color;ctx.font=`${weight} ${size}px Arial, sans-serif`;ctx.fillText(value,x,y);};
  ctx.clearRect(0,0,540,1100);const gradient=ctx.createLinearGradient(0,0,540,1100);gradient.addColorStop(0,'#EEF0FF');gradient.addColorStop(1,'#CED7E8');ctx.fillStyle=gradient;ctx.fillRect(0,0,540,1100);
  ctx.fillStyle='#0B1120';ctx.beginPath();ctx.arc(65,130,13,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(54,138);ctx.lineTo(65,155);ctx.lineTo(76,138);ctx.fill();ctx.fillStyle='#EEF0FF';ctx.beginPath();ctx.arc(65,128,5,0,Math.PI*2);ctx.fill();
  text('needora',90,145,44,'#0B1120',700);text('YOUR NEIGHBOURHOOD, CONNECTED',50,250,12,'#0D3076',600);
  if(stage===5){text('A local connection.',48,330,53,'#0B1120',600);text('Ready for you.',48,390,53,'#0B1120',600);box(38,480,464,205,28,'#ffffff');text('A local match to explore',65,535,25,'#0B1120',700);text('AC repair service near you',65,585,24);text('Compare details. Connect directly.',65,635,18,'#0D3076');}
  else {text('What do you',48,330,59,'#0B1120',600);text('need today?',48,395,59,'#0B1120',600);box(38,470,464,104,23,'#ffffff');text(query+(query.length<9?'|':''),70,532,29);text('→',435,532,30);['Shops','Services','Nearby'].forEach((label,index)=>{const x=40+index*163;box(x,645,137,135,22,'#EEF0FF');text(['⌂','✧','⌖'][index],x+51,700,32);text(label,x+25,745,22);});[0,1,2].forEach((index)=>box(45,845+index*22,440-index*85,10,5,'#BFC7D6'));}
  text('A LITTLE MORE LOCAL',143,1035,16,'#0D3076',500);
  // eslint-disable-next-line react-hooks/immutability -- Three.js requires marking the GPU texture dirty after canvas drawing.
  texture.needsUpdate=true;
 },[stage,query,texture]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 return <mesh position={[0,0,.135]}><planeGeometry args={[1.54,3.14]}/><meshBasicMaterial map={texture} toneMapped={false}/></mesh>;
}

function Phone({stage,query}:{stage:number;query:string}){
 return <>
  <RoundedBox args={[1.72,3.4,.18]} radius={.18} smoothness={5} castShadow><meshPhysicalMaterial color="#262C39" metalness={.95} roughness={.18} clearcoat={1}/></RoundedBox>
  <RoundedBox args={[1.60,3.27,.035]} radius={.15} smoothness={4} position={[0,0,.105]}><meshPhysicalMaterial color="#02060D" metalness={.18} roughness={.1}/></RoundedBox>
  <mesh position={[.865,.45,0]}><boxGeometry args={[.035,.44,.07]}/><meshStandardMaterial color="#9DA4B2" metalness={1} roughness={.2}/></mesh>
  <mesh position={[-.865,.65,0]}><boxGeometry args={[.035,.3,.07]}/><meshStandardMaterial color="#9DA4B2" metalness={1} roughness={.2}/></mesh>
  <PhoneDisplay stage={stage} query={query}/>
  <mesh position={[0,1.44,.145]} rotation={[0,0,Math.PI/2]}><capsuleGeometry args={[.035,.28,4,12]}/><meshBasicMaterial color="#020408"/></mesh>
 </>;
}

function World({stage,reducedMotion,query}:{stage:number;reducedMotion:boolean;query:string}){
 const city=useRef<THREE.Group>(null),phone=useRef<THREE.Group>(null),pin=useRef<THREE.Group>(null),secondPin=useRef<THREE.Group>(null),particles=useRef<THREE.Points>(null);
 const elapsed=useRef(0);const look=useRef(new THREE.Vector3(0,.25,0));const target=useRef(new THREE.Vector3());
 const {camera}=useThree();
 const dust=useMemo(()=>{const a=new Float32Array(210*3);for(let i=0;i<210;i++){a[i*3]=Math.sin(i*129.2)*5.5;a[i*3+1]=Math.cos(i*73.8)*2.5+1;a[i*3+2]=Math.sin(i*93.7)*4;}return a;},[]);
 useEffect(()=>{elapsed.current=0;},[stage]);
 useFrame((state,delta)=>{
  const dt=Math.min(delta,.05);elapsed.current+=dt;const alpha=reducedMotion?1:1-Math.exp(-dt*4.1);
  camera.position.lerp(cameraPositions[stage],alpha);look.current.lerp(cameraLooks[stage],alpha);camera.lookAt(look.current);
  if(city.current){const scale=stage===0?.001:stage===1?.72:stage===5?.42:stage===6?.64:1;city.current.scale.lerp(target.current.setScalar(scale),alpha);city.current.position.lerp(target.current.set(stage===1?.55:0,stage===5?-1.8:stage===6?-1.7:-.85,stage===5?-1:0),alpha);city.current.rotation.y=THREE.MathUtils.damp(city.current.rotation.y,stage===3?-.12:.04,4,dt);}
  if(phone.current){const shown=stage===0||stage===1||stage===5;const scale=stage===1?.57:1;phone.current.scale.lerp(target.current.setScalar(shown?scale:.001),alpha);phone.current.position.lerp(target.current.set(stage===1?-2.25:0,stage===1?.05:.3,stage===1?.6:.1),alpha);phone.current.rotation.y=THREE.MathUtils.damp(phone.current.rotation.y,stage===1?.18:-.13,4,dt);phone.current.rotation.z=THREE.MathUtils.damp(phone.current.rotation.z,stage===1?-.06:-.055,4,dt);}
  if(pin.current){let scale=.62;if(stage===0){target.current.set(0,1.5,.3);scale=.001;}else if(stage===1)target.current.set(.4,1.25,.7);else if(stage===2){leftRoute.getPoint(reducedMotion?1:Math.min(elapsed.current/4.8,1),target.current);target.current.y+=.02;}else if(stage===3)target.current.set(0,1.3,.2);else if(stage===4)target.current.set(-2.6,.75,-.25);else if(stage===5){target.current.set(0,1.1,.35);scale=.001;}else{target.current.set(0,.5,0);scale=1.25;}pin.current.position.lerp(target.current,alpha);pin.current.scale.lerp(target.current.setScalar(scale),alpha);pin.current.rotation.y=THREE.MathUtils.damp(pin.current.rotation.y,stage>=2&&stage<=4?.4:0,4,dt);}
  if(secondPin.current){const progress=reducedMotion?1:Math.min(elapsed.current/4.8,1);rightRoute.getPoint(progress,target.current);target.current.y+=.02;secondPin.current.position.lerp(target.current,alpha);secondPin.current.scale.lerp(target.current.setScalar(stage===2?.62:.001),alpha);secondPin.current.rotation.y=.4;}
  if(particles.current&&!reducedMotion)particles.current.rotation.y=state.clock.elapsedTime*.012;
 });
 return <>
  <color attach="background" args={['#0B1120']}/><fog attach="fog" args={['#0B1120',12,22]}/>
  <ambientLight intensity={.65}/><directionalLight position={[3,7,5]} intensity={3} color="#E2ECFF" castShadow shadow-mapSize={[1024,1024]} shadow-bias={-.0008}/><pointLight position={[-4,2,2]} color="#88A5DE" intensity={12} distance={10}/><pointLight position={[4,2,-1]} color="#a39eea" intensity={9} distance={9}/>
  <Environment resolution={128} frames={1}><Lightformer form="rect" intensity={3} position={[0,5,-2]} rotation={[Math.PI/2,0,0]} scale={[10,3,1]}/><Lightformer form="rect" intensity={3} color="#C0D0EF" position={[-5,1,2]} rotation={[0,Math.PI/2,0]} scale={[4,6,1]}/><Lightformer form="rect" intensity={2} color="#a6a2d9" position={[5,2,1]} rotation={[0,-Math.PI/2,0]} scale={[3,5,1]}/></Environment>
  <group ref={city} scale={.001}><City stage={stage} reducedMotion={reducedMotion}/></group>
  <group ref={phone} position={[0,.3,.1]} rotation={[0,-.13,-.055]}><Phone stage={stage} query={query}/></group>
  <LocationPin ref={pin} scale={.001}/><LocationPin ref={secondPin} scale={.001}/>
  <points ref={particles}><bufferGeometry><bufferAttribute attach="attributes-position" args={[dust,3]}/></bufferGeometry><pointsMaterial color="#C2CCDF" size={.017} transparent opacity={.36} sizeAttenuation depthWrite={false}/></points>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-1.55,0]} receiveShadow><planeGeometry args={[80,80]}/><meshStandardMaterial color="#0B1120" roughness={.4} metalness={.25}/></mesh>
 </>;
}

export default function TechnicalSlideshowScene({stage,active,reducedMotion,query}:Props){
 return <SceneBoundary><Canvas fallback={<div data-scene-fallback="true">Explore the journey with the scene controls below.</div>} shadows dpr={[1,1.5]} camera={{position:[0,1.2,6.6],fov:43,near:.1,far:40}} frameloop={active&&!reducedMotion?'always':'demand'} gl={{antialias:true,alpha:false,powerPreference:'default'}} onCreated={({gl})=>{gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.05;}}><World stage={stage} reducedMotion={reducedMotion} query={query}/></Canvas></SceneBoundary>;
}
