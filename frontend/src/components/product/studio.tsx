"use client";

import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { forwardRef, useImperativeHandle, useRef } from "react";
import * as THREE from "three";

export function StudioReflections({ light = false }: { light?: boolean }) {
  return <Environment resolution={128} frames={1} environmentIntensity={light ? .9 : .7}>
    <Lightformer form="rect" intensity={2.4} position={[-4, 4.5, 4]} scale={[3, 7, 1]} rotation={[0, Math.PI / 4, 0]}/>
    <Lightformer form="rect" intensity={1.8} position={[5, 3.5, 1]} scale={[1.2, 6, 1]} rotation={[0, -Math.PI / 3, 0]}/>
    <Lightformer form="rect" intensity={2} position={[0, 6, -3]} scale={[5, 2, 1]} rotation={[Math.PI / 3, 0, 0]}/>
  </Environment>;
}

export interface DeskHandle { root: THREE.Group; materials: THREE.Material[]; }
export const Desk = forwardRef<DeskHandle>(function Desk(_, ref) {
  const root = useRef<THREE.Group>(null);
  useImperativeHandle(ref, () => {
    const materials: THREE.Material[] = [];
    root.current!.traverse(node => { if (node instanceof THREE.Mesh) materials.push(...(Array.isArray(node.material) ? node.material : [node.material])); });
    return { root: root.current!, materials };
  }, []);
  return <group ref={root} visible={false} name="desk-environment">
    <RoundedBox args={[5.8, .16, 3.6]} radius={.045} smoothness={2} position={[-.2, -1.535, -.2]} receiveShadow castShadow><meshStandardMaterial color="#322f27" roughness={.88} transparent/></RoundedBox>
    <group name="reading-book" position={[-1.38, -1.45, .08]} rotation={[0, -.16, 0]}>
      <RoundedBox args={[1.15, .028, .85]} radius={.01} smoothness={2} position={[0, .014, 0]} castShadow receiveShadow><meshStandardMaterial color="#454536" roughness={.9} transparent/></RoundedBox>
      <mesh position={[0, .067, 0]} castShadow receiveShadow><boxGeometry args={[1.105, .078, .8]}/><meshStandardMaterial color="#c0b7a4" roughness={.95} transparent/></mesh>
      <RoundedBox args={[1.15, .028, .85]} radius={.01} smoothness={2} position={[0, .12, 0]} castShadow receiveShadow><meshStandardMaterial color="#454536" roughness={.9} transparent/></RoundedBox>
    </group>
    <group name="ceramic-cup" position={[1.05, -1.45, -.55]}>
      <mesh position={[0, .21, 0]} castShadow receiveShadow><cylinderGeometry args={[.19, .165, .42, 40, 1, true]}/><meshStandardMaterial color="#969285" roughness={.85} side={THREE.DoubleSide} transparent/></mesh>
      <mesh position={[0, .025, 0]}><cylinderGeometry args={[.165, .165, .045, 40]}/><meshStandardMaterial color="#78776b" roughness={.9} transparent/></mesh>
      <mesh position={[.2, .23, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow><torusGeometry args={[.108, .025, 8, 32, Math.PI]}/><meshStandardMaterial color="#969285" roughness={.85} transparent/></mesh>
    </group>
  </group>;
});
