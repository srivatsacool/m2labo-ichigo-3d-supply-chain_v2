import React from 'react';
import { EffectComposer, Bloom, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useWorldStore } from '@/stores/useWorldStore';

/**
 * Selective AAA Post-Processing:
 * - Bloom triggers ONLY on emissive > 1.08 (4.5C/2.5C/-18C LEDs, active QR beams, ERP data-arc pulses)
 * - ACES Filmic tone mapping + gentle vignette
 * - Automatically bypassed if PerformanceMonitor detects low-end GPU
 */
export const PostProcessing: React.FC = () => {
  const highQualityPost = useWorldStore((s) => s.highQualityPost);
  if (!highQualityPost) return null;

  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur luminanceThreshold={1.08} intensity={0.36} radius={0.55} />
      <Vignette eskil={false} offset={0.22} darkness={0.28} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
};
