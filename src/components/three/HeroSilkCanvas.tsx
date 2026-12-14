import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';

function SilkRibbon({
  position,
  rotation,
  color,
  scale = 1,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
  scale?: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new THREE.PlaneGeometry(3.8, 1.1, 32, 12), []);
  const initial = useMemo(() => new Float32Array(geometry.attributes.position.array), [geometry]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.getElapsedTime() * 0.7;
    const pos = mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const ix = i * 3;
      const x = initial[ix];
      const y = initial[ix + 1];
      pos.setZ(i, Math.sin(x * 1.1 + t) * 0.25 + Math.cos(y * 1.4 - t * 0.8) * 0.14);
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  });

  return (
    <Float speed={1.4} rotationIntensity={0.22} floatIntensity={0.45}>
      <mesh ref={meshRef} geometry={geometry} position={position} rotation={rotation} scale={scale}>
        <meshPhysicalMaterial
          color={color}
          roughness={0.35}
          metalness={0.15}
          clearcoat={0.5}
          transparent
          opacity={0.34}
          side={THREE.DoubleSide}
        />
      </mesh>
    </Float>
  );
}

function HeroChampagneDust({ count = 65 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 12;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 6;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 3;
    }
    return arr;
  }, [count]);

  useFrame(({ clock, pointer }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.rotation.y = t * 0.025 + pointer.x * 0.08;
    ref.current.rotation.x = pointer.y * 0.05;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#E9DCC8" size={0.048} transparent opacity={0.65} sizeAttenuation />
    </points>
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
        <directionalLight position={[5, 4, 5]} intensity={1.5} color="#E9DCC8" />
        <SilkRibbon position={[2.4, 0.8, -0.5]} rotation={[0.4, -0.45, 0.35]} color="#E9DCC8" scale={1.15} />
        <SilkRibbon position={[1.9, -1.2, -1.0]} rotation={[-0.35, 0.3, -0.2]} color="#713B43" scale={0.95} />
        <HeroChampagneDust count={65} />
      </Canvas>
    </div>
  );
};
