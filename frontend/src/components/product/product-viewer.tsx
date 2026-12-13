"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useRef } from "react";
import { LampModel, LAMP, type LampHandle } from "./lamp-model";
import { StudioReflections } from "./studio";
import { SceneBoundary } from "./scene-boundary";
import { LampFallback } from "../lamp-fallback";

function Inspection({ finish, angle, reduced }: { finish: string; angle: number; reduced: boolean }) {
  const model = useRef<LampHandle>(null);
  const { invalidate, camera, size } = useThree();
  useEffect(() => {
    if (model.current) model.current.root.rotation.y = angle;
    invalidate();
  }, [angle, invalidate]);
  useEffect(() => {
    camera.position.set(.25, 2.15, Math.max(7.2, 5.3 / (size.width / size.height)));
    camera.lookAt(0, .15, 0); invalidate();
  }, [camera, size, invalidate]);
  useFrame(({ gl }) => {
    gl.domElement.setAttribute("data-rendered", "true");
    if (model.current) gl.domElement.setAttribute("data-finish", model.current.metal.color.getHexString());
  });
  return <>
    <fog attach="fog" args={["#e2ded4", 10, 28]}/>
    <ambientLight intensity={.65}/>
    <directionalLight position={[-3, 6, 5]} intensity={2.6} color="#fff7e8" castShadow shadow-intensity={.28} shadow-mapSize={[512, 512]} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-normalBias={.015}/>
    <directionalLight position={[4, 3, -3]} intensity={1.3} color="#eeeeea"/>
    <StudioReflections light/>
    <LampModel ref={model} finish={finish}/>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, LAMP.floorY, 0]} receiveShadow><planeGeometry args={[50, 50]}/><meshStandardMaterial color="#e2ded4" roughness={.95}/></mesh>
    <OrbitControls makeDefault target={[0, .15, 0]} enablePan={false} enableZoom={false} enableDamping={!reduced} dampingFactor={.12} minPolarAngle={.65} maxPolarAngle={1.45}/>
  </>;
}

export default function ProductViewer(props: { finish: string; angle: number; reduced: boolean }) {
  return <SceneBoundary><Canvas aria-label="Interactive selected finish preview" role="img" frameloop="demand" dpr={[1, 1.25]} shadows camera={{ fov: 36, near: .1, far: 65, position: [.25, 2.15, 7.2] }} gl={{ antialias: true, alpha: true, powerPreference: "low-power" }} fallback={<LampFallback/>} onCreated={({ gl }) => { gl.setClearColor("#e2ded4"); gl.toneMappingExposure = 1.05; }}><Inspection {...props}/></Canvas></SceneBoundary>;
}
