import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function FlowingSilkMesh() {
  const meshRef = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new THREE.PlaneGeometry(14, 9, 48, 32), []);

  const initialPositions = useMemo(
    () => new Float32Array(geometry.attributes.position.array),
    [geometry]
  );

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.getElapsedTime() * 0.65;
    const pos = mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const ix = i * 3;
      const x = initialPositions[ix];
      const y = initialPositions[ix + 1];
      const wave =
        Math.sin(x * 0.55 + t) * 0.42 +
        Math.cos(y * 0.75 + t * 0.8) * 0.28 +
        Math.sin((x + y) * 0.35 - t * 0.5) * 0.22;
      pos.setZ(i, wave);
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  });

  return (
    <mesh ref={meshRef} geometry={geometry} rotation={[-0.38, 0.14, -0.18]} position={[0, -0.3, -1.5]}>
      <meshPhysicalMaterial
        color="#713B43"
        emissive="#3A181F"
        emissiveIntensity={0.35}
        roughness={0.32}
        metalness={0.18}
        clearcoat={0.45}
        clearcoatRoughness={0.35}
        side={THREE.DoubleSide}
        transparent
        opacity={0.78}
      />
    </mesh>
  );
}

function ChampagneParticles({ count = 90 }: { count?: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 11;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 7;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    return arr;
  }, [count]);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;
    const t = clock.getElapsedTime();
    pointsRef.current.rotation.y = t * 0.035;
    pointsRef.current.position.y = Math.sin(t * 0.4) * 0.18;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#E9DCC8"
        size={0.055}
        transparent
        opacity={0.72}
        sizeAttenuation
      />
    </points>
  );
}

export const OpeningSilkCanvas: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  if (reducedMotion) return null;

  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5.2], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.75} color="#E9DCC8" />
        <directionalLight position={[4, 5, 4]} intensity={1.8} color="#F9F5EF" />
        <pointLight position={[-4, -2, 3]} intensity={1.2} color="#E9DCC8" />
        <FlowingSilkMesh />
        <ChampagneParticles count={85} />
      </Canvas>
    </div>
  );
};
