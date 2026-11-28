/** Orbital Challenge uses SI units throughout: kilograms, metres and seconds. */
export const GRAVITATIONAL_CONSTANT = 6.67430e-11;
export const SOLAR_MASS = 1.9884e30;
export const ORBITAL_ANSWER_TOLERANCE = .005;
export const HILL_SAFETY_FRACTION = .45;
export const METRES_PER_MILE = 1609.344;
export type PlanetId = 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune';
export type Planet = {
  id: PlanetId;
  name: string;
  mass: number;
  /** Equatorial radius; gas/ice giants use the conventional 1-bar reference level. */
  radius: number;
  /** Positive magnitude of the sidereal rotation period, not the solar day. */
  siderealPeriod: number;
  /** NASA's signed rotation convention: Venus and Uranus rotate retrograde. */
  siderealDirection: 1 | -1;
  semimajorAxis: number;
  perihelion: number;
  source: string;
};
const factSheet = (planet: string) => `https://nssdc.gsfc.nasa.gov/planetary/factsheet/${planet}fact.html`;
/** NASA NSSDCA detailed factsheets, verified 2026-11-27. Equatorial radii keep
 * the spherical low-orbit model outside each planet's equatorial boundary.
 * Earth uses JPL's more precise mean sidereal day, 86164.09054 s:
 * https://ssd.jpl.nasa.gov/astro_par.html
 */
export const planets: Readonly<Record<PlanetId, Planet>> = {
  mercury: { id: 'mercury', name: 'Mercury', mass: .33010e24, radius: 2440.5e3, siderealPeriod: 1407.6 * 3600, siderealDirection: 1, semimajorAxis: 57.909e9, perihelion: 46.000e9, source: factSheet('mercury') },
  venus: { id: 'venus', name: 'Venus', mass: 4.8673e24, radius: 6051.8e3, siderealPeriod: 5832.6 * 3600, siderealDirection: -1, semimajorAxis: 108.210e9, perihelion: 107.480e9, source: factSheet('venus') },
  earth: { id: 'earth', name: 'Earth', mass: 5.9722e24, radius: 6378.137e3, siderealPeriod: 86164.09054, siderealDirection: 1, semimajorAxis: 149.598e9, perihelion: 147.095e9, source: factSheet('earth') },
  mars: { id: 'mars', name: 'Mars', mass: .64169e24, radius: 3396.2e3, siderealPeriod: 24.6229 * 3600, siderealDirection: 1, semimajorAxis: 227.956e9, perihelion: 206.650e9, source: factSheet('mars') },
  jupiter: { id: 'jupiter', name: 'Jupiter', mass: 1898.13e24, radius: 71492e3, siderealPeriod: 9.9250 * 3600, siderealDirection: 1, semimajorAxis: 778.479e9, perihelion: 740.595e9, source: factSheet('jupiter') },
  saturn: { id: 'saturn', name: 'Saturn', mass: 568.32e24, radius: 60268e3, siderealPeriod: 10.656 * 3600, siderealDirection: 1, semimajorAxis: 1432.041e9, perihelion: 1357.554e9, source: factSheet('saturn') },
  uranus: { id: 'uranus', name: 'Uranus', mass: 86.811e24, radius: 25559e3, siderealPeriod: 17.24 * 3600, siderealDirection: -1, semimajorAxis: 2867.043e9, perihelion: 2732.696e9, source: factSheet('uranus') },
  neptune: { id: 'neptune', name: 'Neptune', mass: 102.409e24, radius: 24764e3, siderealPeriod: 16.11 * 3600, siderealDirection: 1, semimajorAxis: 4514.953e9, perihelion: 4471.050e9, source: factSheet('neptune') },
};
export const planetOptions: readonly Planet[] = Object.values(planets);

function positiveFinite(value: number, label: string) {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError(`${label} must be finite and positive.`);
  return value;
}
export function circularSpeed(mass: number, orbitalRadius: number) {
  positiveFinite(mass, 'Planet mass'); positiveFinite(orbitalRadius, 'Orbital radius');
  return positiveFinite(Math.sqrt(GRAVITATIONAL_CONSTANT * mass / orbitalRadius), 'Calculated speed');
}
export function orbitalPeriod(mass: number, orbitalRadius: number) {
  return positiveFinite(2 * Math.PI * orbitalRadius / circularSpeed(mass, orbitalRadius), 'Orbital period');
}
export function synchronousRadius(mass: number, siderealPeriod: number) {
  positiveFinite(mass, 'Planet mass'); positiveFinite(siderealPeriod, 'Sidereal rotation period');
  return positiveFinite(Math.cbrt(GRAVITATIONAL_CONSTANT * mass * siderealPeriod ** 2 / (4 * Math.PI ** 2)), 'Synchronous radius');
}
export function hillRadius(planet: Planet) {
  return positiveFinite(planet.perihelion, 'Perihelion') * Math.cbrt(positiveFinite(planet.mass, 'Planet mass') / (3 * SOLAR_MASS));
}
export type SyncFeasibility = { viable: boolean; radius: number; hillRadius: number; stableLimit: number; reason: string };
/** Conservative screening, not a full mission-stability calculation. We use
 * 0.45 times the perihelion Hill radius, below the ~0.49 circular prograde
 * boundary (Domingos, Winter & Yokoyama 2006):
 * https://doi.org/10.1111/j.1365-2966.2006.11104.x
 * Atmospheric drag, oblateness and moon perturbations are not simulated.
 * Saturn's dense B ring is screened separately using NASA bounds:
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html
 */
export function syncFeasibility(planet: Planet): SyncFeasibility {
  const radius = synchronousRadius(planet.mass, planet.siderealPeriod);
  const hill = hillRadius(planet);
  const stableLimit = HILL_SAFETY_FRACTION * hill;
  const base = { radius, hillRadius: hill, stableLimit };
  if (radius <= planet.radius) return { ...base, viable: false, reason: 'The required synchronous radius is at or below the planet’s surface. Choose another planet.' };
  if (radius >= hill) return { ...base, viable: false, reason: 'The required synchronous radius lies beyond the planet’s Hill region, where the Sun prevents a stable planet-centered synchronous orbit. Choose another planet.' };
  if (radius >= stableLimit) return { ...base, viable: false, reason: 'The required synchronous radius is outside this model’s conservative stability boundary (45% of the perihelion Hill radius). Choose another planet.' };
  if (planet.id === 'saturn' && radius >= 91975e3 && radius <= 117507e3) return { ...base, viable: false, reason: 'Saturn’s synchronous radius intersects its dense B ring (91,975–117,507 km from the center), creating a collision hazard. Choose another planet for the synchronous challenge.' };
  return { ...base, viable: true, reason: 'The synchronous radius is above the reference surface and inside the conservative stability boundary (45% of the perihelion Hill radius). This spherical two-body model omits atmospheric drag, oblateness and moon perturbations.' };
}

export type OrbitalChallenge = {
  id: number;
  title: string;
  planet: Planet;
  altitude: number;
  orbitalRadius: number;
  targetPeriod: number;
  tolerance: number;
  synchronous: boolean;
  direction: 1 | -1;
};
/** The first three targets are fixed Earth orbits. Round 4 is a low orbit
 * around another planet; round 5 is generated only for a feasible sync orbit.
 * Low orbit here is an idealized reference altitude, not a mission design.
 * Representative Earth altitudes: NASA ISS ~400 km
 * https://www.nasa.gov/missions/station/iss-research/observing-our-planet-from-low-earth-orbit/
 * and GPS.gov MEO ~20,200 km:
 * https://archive.gps.gov/systems/gps/space/
 */
export function getOrbitalChallenge(round: number, planetId: PlanetId = 'mars'): OrbitalChallenge | null {
  if (!Number.isInteger(round) || round < 0 || round > 4) throw new RangeError('Challenge index must be 0 through 4.');
  const planet = round < 3 ? planets.earth : planets[planetId];
  if (!planet || (round >= 3 && planet.id === 'earth')) return null;
  const synchronous = round === 2 || round === 4;
  let radius: number;
  if (synchronous) {
    const feasibility = syncFeasibility(planet);
    if (!feasibility.viable) return null;
    radius = feasibility.radius;
  } else {
    const altitude = round === 0 ? 400e3 : round === 1 ? 20200e3 : Math.max(300e3, Math.ceil(.03 * planet.radius / 1000) * 1000);
    radius = planet.radius + altitude;
  }
  const title = round === 0 ? 'Low Earth Orbit (LEO)' : round === 1 ? 'GPS / Medium Earth Orbit (MEO)' : round === 2 ? 'Geosynchronous Orbit' : round === 3 ? `Low Orbit — ${planet.name}` : `Synchronous Orbit — ${planet.name}`;
  return { id: round, title, planet, altitude: radius - planet.radius, orbitalRadius: radius, targetPeriod: orbitalPeriod(planet.mass, radius), tolerance: ORBITAL_ANSWER_TOLERANCE, synchronous, direction: planet.siderealDirection };
}

const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
function readNumber(input: string | number): number | null {
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;
  const value = input.trim();
  return value && decimal.test(value) && Number.isFinite(Number(value)) ? Number(value) : null;
}
export type OrbitalAnswer =
  | { status: 'invalid'; expectedSpeed: number; submittedSpeed: null; relativeError: null; error: string }
  | { status: 'low' | 'high' | 'correct'; expectedSpeed: number; submittedSpeed: number; relativeError: number; error?: never };
export function evaluateOrbitalAnswer(challenge: OrbitalChallenge, input: string | number): OrbitalAnswer {
  const expectedSpeed = circularSpeed(challenge.planet.mass, challenge.orbitalRadius);
  const speed = readNumber(input);
  if (speed === null || speed < 0) return { status: 'invalid', expectedSpeed, submittedSpeed: null, relativeError: null, error: 'Enter a finite, nonnegative speed in m/s.' };
  const error = Math.abs(speed - expectedSpeed);
  // Include the exact tolerance boundary despite floating-point roundoff.
  const accepted = error <= expectedSpeed * challenge.tolerance + 4 * Number.EPSILON * expectedSpeed;
  return { status: accepted ? 'correct' : speed < expectedSpeed ? 'low' : 'high', expectedSpeed, submittedSpeed: speed, relativeError: error / expectedSpeed };
}
export type OrbitalCalculatorInput = { mass: string | number; radius: string | number; radiusUnit: 'm' | 'km'; planetRadius: number };
export type OrbitalCalculatorResult = { ok: true; speedMps: number; speedMph: number; orbitalRadius: number } | { ok: false; error: string };
export function calculateOrbitalSpeed({ mass, radius, radiusUnit, planetRadius }: OrbitalCalculatorInput): OrbitalCalculatorResult {
  const m = readNumber(mass);
  const enteredRadius = readNumber(radius);
  if (m === null || m <= 0) return { ok: false, error: 'Enter a finite positive planet mass in kilograms; scientific notation is supported.' };
  if (enteredRadius === null || enteredRadius <= 0) return { ok: false, error: 'Enter a finite positive orbital radius measured from the planet’s center.' };
  if (radiusUnit !== 'm' && radiusUnit !== 'km') return { ok: false, error: 'Choose meters or kilometers for orbital radius.' };
  const orbitalRadius = enteredRadius * (radiusUnit === 'km' ? 1000 : 1);
  if (!Number.isFinite(planetRadius) || planetRadius <= 0) return { ok: false, error: 'Choose a planet with a valid reference surface radius.' };
  if (!Number.isFinite(orbitalRadius)) return { ok: false, error: 'Orbital radius is outside the supported numeric range.' };
  if (orbitalRadius <= planetRadius) return { ok: false, error: 'Orbital radius must be greater than the selected planet’s radius R. Enter r = R + altitude, not planet radius alone.' };
  try {
    const speedMps = circularSpeed(m, orbitalRadius);
    const speedMph = speedMps * 3600 / METRES_PER_MILE;
    if (!Number.isFinite(speedMph)) return { ok: false, error: 'These values are outside the supported numeric range.' };
    return { ok: true, speedMps, speedMph, orbitalRadius };
  } catch { return { ok: false, error: 'These values are outside the supported numeric range.' }; }
}

export type IllustrativeSpiralInput = {
  orbitalRadius: number;
  progress: number;
  direction: 1 | -1;
  /** World-space radius beyond the visible diagram, including spacecraft size. */
  exitRadius: number;
};
/** A teaching illustration, not a trajectory integrated under gravity.
 * Over two revolutions the radius grows smoothly from orbitalRadius to
 * exitRadius. Zero initial radial derivative joins the starting tangent.
 * x/y use physical coordinates (+y up); angle faces the SVG path tangent.
 */
export function illustrativeOutwardSpiral({ orbitalRadius, progress, direction, exitRadius }: IllustrativeSpiralInput): { x: number; y: number; angle: number } {
  positiveFinite(orbitalRadius, 'Initial orbital radius');
  positiveFinite(exitRadius, 'Illustration exit radius');
  if (exitRadius <= orbitalRadius) throw new RangeError('Illustration exit radius must exceed the initial orbital radius.');
  if (!Number.isFinite(progress)) throw new RangeError('Illustration progress must be finite.');
  if (direction !== 1 && direction !== -1) throw new RangeError('Illustration direction must be 1 or -1.');
  const fraction = Math.max(0, Math.min(1, progress));
  const growth = Math.log(positiveFinite(exitRadius / orbitalRadius, 'Illustration radius ratio'));
  const radius = fraction === 1 ? exitRadius : orbitalRadius * Math.exp(growth * fraction ** 2);
  const angularRate = direction * 4 * Math.PI;
  const theta = angularRate * fraction;
  const radialRate = 2 * growth * fraction;
  return {
    x: radius * Math.cos(theta),
    y: radius * Math.sin(theta),
    angle: -(theta + Math.atan2(angularRate, radialRate)) * 180 / Math.PI,
  };
}
