"use client";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

// Prototype world units, not manufactured dimensions. Both viewers use this adapter.
export const LAMP = { shadeY: 3.04, diffuserY: -.134, floorY: -1.45, rootY: -1.454 };
export interface LampHandle {
  root: THREE.Group;
  shade: THREE.Group;
  base: THREE.Group;
  diffuser: THREE.Mesh;
  metal: THREE.MeshStandardMaterial;
  emission: THREE.MeshStandardMaterial;
}

function profile(segments: [number, number][][], samples: number[]) {
  return segments.flatMap((points, index) => {
    const [a, b, c, d] = points.map(([x, y]) => new THREE.Vector2(x, y));
    const curve = new THREE.CubicBezierCurve(a, b, c, d);
    return curve.getPoints(samples[index]).slice(index ? 1 : 0);
  });
}

export const LampModel = forwardRef<LampHandle, { finish: string; illuminated?: boolean }>(function LampModel({ finish, illuminated = true }, ref) {
  const root = useRef<THREE.Group>(null);
  const shade = useRef<THREE.Group>(null);
  const base = useRef<THREE.Group>(null);
  const diffuser = useRef<THREE.Mesh>(null);
  const invalidate = useThree(s => s.invalidate);
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ metalness: .9, roughness: .4 }), []);
  const emission = useMemo(() => new THREE.MeshStandardMaterial({ color: "#eee4ce", emissive: "#ffd3a0", emissiveIntensity: .8, roughness: .72, side: THREE.DoubleSide }), []);
  const shadeProfile = useMemo(() => profile([
    [[0, .28], [.43, .29], [.98, .10], [1.20, -.065]],
    [[1.20, -.065], [1.228, -.086], [1.242, -.112], [1.235, -.13]],
    [[1.235, -.13], [1.23, -.147], [1.22, -.153], [1.20, -.15]],
    [[1.20, -.15], [.95, -.007], [.42, .21], [0, .21]],
  ], [20, 5, 5, 16]).reverse(), []);
  const baseProfile = useMemo(() => profile([
    [[0, .012], [.24, .012], [.55, .012], [.63, .012]],
    [[.63, .012], [.68, .012], [.683, .047], [.655, .073]],
    [[.655, .073], [.58, .143], [.25, .16], [0, .16]],
  ], [4, 6, 14]), []);
  const cable = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, .035, -.61), new THREE.Vector3(-.04, .025, -.76), new THREE.Vector3(-.2, .024, -.9), new THREE.Vector3(-.42, .024, -.94),
  ]), []);

  useImperativeHandle(ref, () => ({ root: root.current!, shade: shade.current!, base: base.current!, diffuser: diffuser.current!, metal, emission }), [metal, emission]);
  useEffect(() => {
    metal.color.set(finish);
    const color = new THREE.Color(finish);
    const luminance = color.r * .21 + color.g * .72 + color.b * .07;
    metal.setValues({ roughness: luminance < .065 ? .48 : .38, metalness: luminance < .065 ? .75 : .9 });
    invalidate();
  }, [finish, metal, invalidate]);
  useEffect(() => { emission.setValues({ emissiveIntensity: illuminated ? .8 : 0 }); invalidate(); }, [illuminated, emission, invalidate]);
  useEffect(() => () => { metal.dispose(); emission.dispose(); }, [metal, emission]);

  return <group ref={root} name="aura-one" position={[0, LAMP.rootY, 0]}>
    <group ref={base} name="weighted-base">
      <mesh material={metal} castShadow receiveShadow><latheGeometry args={[baseProfile, 64]}/></mesh>
      <mesh position={[0, .014, 0]}><cylinderGeometry args={[.615, .615, .02, 64]}/><meshStandardMaterial color="#171713" roughness={.92}/></mesh>
      <mesh position={[0, .187, 0]} material={metal} castShadow><cylinderGeometry args={[.068, .095, .075, 40]}/></mesh>
    </group>
    <group name="stem-and-neck">
      <mesh position={[0, 1.55, 0]} material={metal} castShadow><cylinderGeometry args={[.05, .065, 2.72, 40]}/></mesh>
      <mesh position={[0, 2.91, 0]} material={metal} castShadow><cylinderGeometry args={[.083, .058, .08, 40]}/></mesh>
    </group>
    <group ref={shade} name="floating-shade" position={[0, LAMP.shadeY, 0]}>
      <mesh material={metal} castShadow receiveShadow><latheGeometry args={[shadeProfile, 80]}/></mesh>
      <mesh ref={diffuser} name="diffuser" position={[0, LAMP.diffuserY, 0]} rotation={[-Math.PI / 2, 0, 0]} material={emission}><ringGeometry args={[.105, 1.16, 72]}/></mesh>
    </group>
    <mesh name="prototype-power-lead"><tubeGeometry args={[cable, 20, .011, 6, false]}/><meshStandardMaterial color="#25251f" roughness={.95}/></mesh>
  </group>;
});
