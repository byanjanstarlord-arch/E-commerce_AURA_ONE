"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { LampFallback } from "../lamp-fallback";
import { LampModel, LAMP, type LampHandle } from "./lamp-model";
import { Desk, StudioReflections, type DeskHandle } from "./studio";
import { CHAPTERS, SHOTS, type Shot } from "./choreography";
import { SceneBoundary } from "./scene-boundary";

export interface SceneState {
  progress: number; pointerX: number; pointerY: number;
  rotation: number; illuminated: boolean; copyBottom?: number; invalidate?: () => void;
}
interface SceneProps { state: RefObject<SceneState>; finish: string; reduced: boolean; registerInvalidate: (callback?: () => void) => void; }

function radialTexture() {
  const side = 64, pixels = new Uint8Array(side * side * 4);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const r2 = ((x / (side - 1) - .5) * 2) ** 2 + ((y / (side - 1) - .5) * 2) ** 2;
    const index = (y * side + x) * 4;
    pixels[index] = pixels[index + 1] = pixels[index + 2] = 255;
    pixels[index + 3] = Math.round(Math.max(0, 1 - r2) ** 3 * 255);
  }
  const texture = new THREE.DataTexture(pixels, side, side, THREE.RGBAFormat);
  texture.magFilter = THREE.LinearFilter; texture.needsUpdate = true;
  return texture;
}

function StoryStudio({ state, finish, reduced, registerInvalidate }: SceneProps) {
  const lamp = useRef<LampHandle>(null);
  const composition = useRef<THREE.Group>(null);
  const desk = useRef<DeskHandle>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.DirectionalLight>(null);
  const floor = useRef<THREE.Mesh>(null);
  const pool = useRef<THREE.Mesh>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const fog = useRef<THREE.Fog>(null);
  const frames = useRef(0);
  const safeTop = useRef(0);
  const pointer = useRef(new THREE.Vector2());
  const lookAt = useMemo(() => new THREE.Vector3(), []);
  const lightTarget = useMemo(() => new THREE.Object3D(), []);
  const texture = useMemo(() => radialTexture(), []);
  const { camera, size, invalidate, gl } = useThree();
  const aspect = size.width / size.height;
  const compact = size.width < 768 || (size.width < 1024 && aspect <= 1.25);

  useEffect(() => { registerInvalidate(invalidate); invalidate(); return () => registerInvalidate(); }, [registerInvalidate, invalidate]);
  useEffect(() => () => texture.dispose(), [texture]);
  useEffect(() => { invalidate(); }, [reduced, compact, invalidate]);

  useFrame((_, elapsed) => {
    const model = lamp.current;
    if (!model || !composition.current || !spot.current) return;
    const raw = THREE.MathUtils.clamp(state.current.progress, 0, SHOTS.length - 1);
    const p = reduced ? Math.round(raw) : raw;
    const index = Math.floor(p);
    const a = SHOTS[index], b = SHOTS[Math.min(index + 1, SHOTS.length - 1)];
    const t = THREE.MathUtils.smootherstep(p % 1, 0, 1);
    const mix = (field: keyof Shot) => THREE.MathUtils.lerp(a[field], b[field], t);
    const delta = Math.min(.1, elapsed);
    const px = compact || reduced ? 0 : state.current.pointerX;
    const py = compact || reduced ? 0 : state.current.pointerY;
    pointer.current.x = reduced ? 0 : THREE.MathUtils.damp(pointer.current.x, px, 8, delta);
    pointer.current.y = reduced ? 0 : THREE.MathUtils.damp(pointer.current.y, py, 8, delta);

    composition.current.position.x = compact ? 0 : mix("x");
    model.root.rotation.y = mix("yaw") + state.current.rotation + pointer.current.x * .035;
    // Keep the base planted: pointer motion belongs to the camera, never product pitch.
    model.root.rotation.x = 0;
    const explosion = mix("explode") * (compact ? .38 : 1);
    model.shade.position.y = LAMP.shadeY + explosion * .7;
    model.diffuser.position.y = LAMP.diffuserY - explosion * .3;
    const light = state.current.illuminated ? mix("light") : 0;
    model.emission.emissiveIntensity = light > 0 ? .65 + light * .2 : 0;
    const distanceScale = Math.max(1, 1.5 / aspect);
    const reservedTop = THREE.MathUtils.clamp((state.current.copyBottom || size.height * .44) + 24, size.height * .44, size.height * .67);
    if (safeTop.current === 0 || reduced) safeTop.current = reservedTop;
    else safeTop.current = THREE.MathUtils.damp(safeTop.current, reservedTop, 9, delta);
    if (compact) {
      const available = Math.max(size.height * .24, size.height - safeTop.current - 64);
      const worldHeight = (3.32 + explosion * .7) * 1.1 * size.height / available;
      const distance = worldHeight / (2 * Math.tan(Math.PI / 10));
      const centerOnScreen = (safeTop.current + available / 2) / size.height;
      const targetY = .21 + explosion * .35 + (centerOnScreen - .5) * worldHeight;
      camera.position.set(.08 * Math.sin(p), targetY + distance * .11, distance);
      lookAt.set(0, targetY, 0);
    } else {
      camera.position.set(mix("cameraX") + pointer.current.x * .06, mix("cameraY") - pointer.current.y * .035, mix("cameraZ") * distanceScale);
      lookAt.set(mix("targetX"), mix("targetY"), mix("targetZ"));
    }
    camera.lookAt(lookAt);
    if (fog.current) { fog.current.near = compact ? camera.position.z + 4 : 10; fog.current.far = compact ? camera.position.z + 24 : 28; }

    const room = mix("room");
    if (key.current) key.current.intensity = .65 + room * 2.3;
    if (fill.current) fill.current.intensity = .25 + room * .65;
    if (ambient.current) ambient.current.intensity = .08 + room * .18;
    spot.current.position.set(0, LAMP.rootY + LAMP.shadeY - .19 + explosion * .7, 0);
    spot.current.intensity = light * 24;
    lightTarget.position.set(composition.current.position.x, LAMP.floorY, 0);
    lightTarget.updateMatrixWorld();
    const deskAmount = mix("desk");
    if (floor.current) (floor.current.material as THREE.MeshStandardMaterial).opacity = 1 - deskAmount;
    if (pool.current) (pool.current.material as THREE.MeshBasicMaterial).opacity = light * .075;
    if (desk.current) {
      desk.current.root.visible = deskAmount > .001;
      for (const material of desk.current.materials) material.opacity = deskAmount;
    }

    if (frames.current === 0) gl.domElement.setAttribute("data-ready-ms", String(Math.round(performance.now())));
    gl.domElement.setAttribute("data-rendered", "true");
    gl.domElement.setAttribute("data-frame-count", String(++frames.current));
    gl.domElement.setAttribute("data-chapter", CHAPTERS[Math.round(p)]);
    gl.domElement.setAttribute("data-progress", raw.toFixed(3));
    gl.domElement.setAttribute("data-camera", camera.position.toArray().map(n => n.toFixed(3)).join(","));
    gl.domElement.setAttribute("data-explosion", (model.shade.position.y - LAMP.shadeY).toFixed(3));
    gl.domElement.setAttribute("data-finish", model.metal.color.getHexString());
    gl.domElement.setAttribute("data-light", spot.current.intensity.toFixed(2));
    gl.domElement.setAttribute("data-desk", deskAmount.toFixed(3));
    if (Math.abs(pointer.current.x - px) > .001 || Math.abs(pointer.current.y - py) > .001 || (compact && Math.abs(safeTop.current - reservedTop) > .5)) invalidate();
  });

  return <>
    <fog ref={fog} attach="fog" args={["#12120f", 10, 28]}/>
    <ambientLight ref={ambient} intensity={.26}/>
    <directionalLight ref={key} position={[-3.5, 6, 4.5]} intensity={2.95} color="#fff4e1" castShadow={!compact} shadow-intensity={.24} shadow-mapSize={[512, 512]} shadow-bias={-.00025} shadow-normalBias={.018} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-camera-near={.1} shadow-camera-far={20}/>
    <directionalLight ref={fill} position={[4, 2, -3]} intensity={.9} color="#e7e6df"/>
    <StudioReflections/>
    <primitive object={lightTarget}/>
    <group ref={composition} position={[compact ? 0 : 1.5, 0, 0]}>
      <LampModel ref={lamp} finish={finish}/>
      <spotLight ref={spot} target={lightTarget} color="#ffd3a0" angle={.82} penumbra={.95} intensity={24} decay={2} distance={9}/>
      <Desk ref={desk}/>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, LAMP.floorY + .005, 0]}><planeGeometry args={[1.7, 1.7]}/><meshBasicMaterial map={texture} color="#050504" transparent opacity={.6} depthWrite={false}/></mesh>
      <mesh ref={pool} rotation={[-Math.PI / 2, 0, 0]} position={[0, LAMP.floorY + .002, 0]}><planeGeometry args={[5.8, 5.8]}/><meshBasicMaterial map={texture} color="#e4b377" transparent opacity={.075} depthWrite={false}/></mesh>
    </group>
    <mesh ref={floor} rotation={[-Math.PI / 2, 0, 0]} position={[0, LAMP.floorY, 0]} receiveShadow><planeGeometry args={[50, 50]}/><meshStandardMaterial color="#181813" roughness={.94} metalness={.04} transparent/></mesh>
  </>;
}

export default function LampScene(props: SceneProps) {
  const [lost, setLost] = useState(false);
  if (lost) return <div className="scene-fallback"><LampFallback/><p>3D preview unavailable. Explore every detail below.</p></div>;
  return <SceneBoundary><Canvas aria-label="Interactive AURA ONE prototype lamp" role="img" frameloop="demand" dpr={[1, 1.5]} shadows camera={{ fov: 36, near: .1, far: 65, position: [.35, 2.45, 7.9] }} gl={{ alpha: true, antialias: true, powerPreference: "low-power" }} onCreated={({ gl }) => {
    gl.setClearColor("#12120f", 0); gl.toneMappingExposure = 1.05;
    gl.domElement.addEventListener("webglcontextlost", event => { event.preventDefault(); setLost(true); }, { once: true });
  }} fallback={<LampFallback/>}><StoryStudio {...props}/></Canvas></SceneBoundary>;
}
