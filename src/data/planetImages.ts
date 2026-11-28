import type { PlanetId } from '../physics/satelliteOrbitGame';
import mercury from '../assets/planets/mercury.jpg';
import venus from '../assets/planets/venus.jpg';
import earth from '../assets/planets/earth.jpg';
import mars from '../assets/planets/mars.jpg';
import jupiter from '../assets/planets/jupiter.jpg';
import saturn from '../assets/planets/saturn.jpg';
import uranus from '../assets/planets/uranus.jpg';
import neptune from '../assets/planets/neptune.jpg';

/** NASA mission photographs, stored locally for reliable classroom playback. */
export const planetImages: Record<PlanetId, string> = { mercury, venus, earth, mars, jupiter, saturn, uranus, neptune };

/** Photo framing in source pixels; scale the body radius, not the photograph's margins or rings. */
export const planetImageFrames: Record<PlanetId, { width: number; height: number; cx: number; cy: number; bodyRadius: number }> = {
  mercury: { width: 1024, height: 576, cx: 493, cy: 286, bodyRadius: 256 },
  venus: { width: 1024, height: 576, cx: 512, cy: 288, bodyRadius: 247 },
  earth: { width: 1024, height: 576, cx: 520, cy: 286, bodyRadius: 226 },
  mars: { width: 1024, height: 576, cx: 515, cy: 288, bodyRadius: 263 },
  jupiter: { width: 1024, height: 576, cx: 525, cy: 288, bodyRadius: 270 },
  saturn: { width: 1024, height: 341, cx: 559, cy: 166, bodyRadius: 129 },
  uranus: { width: 1024, height: 576, cx: 509, cy: 286, bodyRadius: 267 },
  neptune: { width: 1024, height: 576, cx: 511, cy: 288, bodyRadius: 267 },
};
export const planetImageSource = 'https://science.nasa.gov/solar-system/planets/';
