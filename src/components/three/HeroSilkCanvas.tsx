import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function HeroChampagneDust({ count = 75 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 14;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 7;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 3;
    }
    return arr;
  }, [count]);

  useFrame(({ clock, pointer }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.rotation.y = t * 0.02 + pointer.x * 0.06;
    ref.current.rotation.x = pointer.y * 0.04;
    ref.current.position.y = Math.sin(t * 0.35) * 0.12;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#E9DCC8" size={0.045} transparent opacity={0.55} sizeAttenuation />
    </points>
  );
}

function SilkOrbitalThread() {
  const torusRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!torusRef.current) return;
    const t = clock.getElapsedTime();
    torusRef.current.rotation.z = t * 0.08;
    torusRef.current.rotation.x = Math.PI * 0.36 + Math.sin(t * 0.3) * 0.06;
  });

  return (
    <mesh ref={torusRef} position={[2.2, 0.1, -1.2]}>
      <torusGeometry args={[2.15, 0.012, 16, 120]} />
      <meshStandardMaterial
        color="#E9DCC8"
        emissive="#713B43"
        emissiveIntensity={0.25}
        transparent
        opacity={0.28}
        roughness={0.3}
        metalness={0.6}
      />
    </mesh>
  );
}

export const HeroSilkCanvas: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  if (reducedMotion) return null;

  return (
    <div className="absolute inset-0 z-[2] pointer-events-none" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5.5], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.8} color="#F9F5EF" />
        <directionalLight position={[5, 4, 5]} intensity={1.4} color="#E9DCC8" />
        <SilkOrbitalThread />
        <HeroChampagneDust count={75} />
      </Canvas>
    </div>
  );
};
