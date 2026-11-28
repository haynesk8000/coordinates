import { describe, expect, it } from 'vitest';
import { calculateOrbitalSpeed, circularSpeed, evaluateOrbitalAnswer, getOrbitalChallenge, GRAVITATIONAL_CONSTANT, hillRadius, HILL_SAFETY_FRACTION, illustrativeOutwardSpiral, METRES_PER_MILE, orbitalPeriod, ORBITAL_ANSWER_TOLERANCE, planetOptions, planets, synchronousRadius, syncFeasibility } from '../physics/satelliteOrbitGame';

describe('Orbital Challenge planetary data and target sequence', () => {
  it('uses eight sourced planets, equatorial radii, and positive sidereal-period magnitudes with explicit rotation direction', () => {
    expect(planetOptions).toHaveLength(8);
    expect(planets.earth.radius).toBe(6378137);
    expect(planets.earth.siderealPeriod).toBe(86164.09054);
    expect(planets.venus.siderealDirection).toBe(-1);
    expect(planets.uranus.siderealDirection).toBe(-1);
    for (const planet of planetOptions) {
      expect(planet.mass).toBeGreaterThan(0);
      expect(planet.radius).toBeGreaterThan(0);
      expect(planet.siderealPeriod).toBeGreaterThan(0);
      expect(planet.perihelion).toBeLessThan(planet.semimajorAxis);
      expect(planet.source).toMatch(/^https:\/\/nssdc.gsfc.nasa.gov\//);
    }
  });

  it('defines fixed Earth LEO, representative GPS altitude, and sidereal geosynchronous targets', () => {
    const leo = getOrbitalChallenge(0)!;
    const gps = getOrbitalChallenge(1)!;
    const geo = getOrbitalChallenge(2)!;
    expect([leo, gps, geo].every(c => c.planet.id === 'earth')).toBe(true);
    expect(leo.altitude).toBe(400000);
    expect(leo.orbitalRadius).toBe(planets.earth.radius + 400000);
    expect(gps.altitude).toBe(20200000);
    expect(geo.orbitalRadius / 1000).toBeGreaterThan(42160);
    expect(geo.orbitalRadius / 1000).toBeLessThan(42170);
    expect(geo.targetPeriod).toBeCloseTo(planets.earth.siderealPeriod, 6);
    expect(circularSpeed(leo.planet.mass, leo.orbitalRadius)).toBeGreaterThan(7600);
    expect(circularSpeed(gps.planet.mass, gps.orbitalRadius)).toBeGreaterThan(3800);
    expect(circularSpeed(geo.planet.mass, geo.orbitalRadius)).toBeGreaterThan(3000);
    expect(circularSpeed(leo.planet.mass, leo.orbitalRadius)).toBeGreaterThan(circularSpeed(gps.planet.mass, gps.orbitalRadius));
  });

  it.each(planetOptions.filter(planet => planet.id !== 'earth'))('makes a low orbit above $name with explicit R+h=r', (planet) => {
    const challenge = getOrbitalChallenge(3, planet.id)!;
    expect(challenge.planet).toBe(planet);
    expect(challenge.altitude).toBeGreaterThanOrEqual(300000);
    expect(challenge.orbitalRadius).toBe(planet.radius + challenge.altitude);
    expect(challenge.direction).toBe(planet.siderealDirection);
    const speed = circularSpeed(planet.mass, challenge.orbitalRadius);
    expect(evaluateOrbitalAnswer(challenge, speed).status).toBe('correct');
  });

  it('uses rotation magnitude for Uranus synchronous radius and matches its retrograde direction', () => {
    const challenge = getOrbitalChallenge(4, 'uranus')!;
    expect(challenge.synchronous).toBe(true);
    expect(challenge.direction).toBe(-1);
    expect(challenge.targetPeriod).toBeCloseTo(planets.uranus.siderealPeriod, 6);
    expect(challenge.orbitalRadius).toBeGreaterThan(planets.uranus.radius);
    expect(getOrbitalChallenge(3, 'earth')).toBeNull();
    expect(() => getOrbitalChallenge(-1)).toThrow(RangeError);
    expect(() => getOrbitalChallenge(5)).toThrow(RangeError);
  });
});

describe('synchronous-orbit feasibility screening', () => {
  it.each(['mercury', 'venus'] as const)('rejects the required %s synchronous radius beyond its Hill region', (id) => {
    const screen = syncFeasibility(planets[id]);
    expect(screen.viable).toBe(false);
    expect(screen.radius).toBeGreaterThan(screen.hillRadius);
    expect(screen.reason).toContain('Hill region');
    expect(getOrbitalChallenge(4, id)).toBeNull();
  });
  it('rejects Saturn synchronous orbit because it intersects the dense B ring', () => {
    const screen = syncFeasibility(planets.saturn);
    expect(screen.viable).toBe(false);
    expect(screen.radius).toBeGreaterThan(91975000);
    expect(screen.radius).toBeLessThan(117507000);
    expect(screen.reason).toContain('dense B ring');
    expect(getOrbitalChallenge(4, 'saturn')).toBeNull();
  });
  it.each(['earth', 'mars', 'jupiter', 'uranus', 'neptune'] as const)('has a possible %s synchronous orbit within the conservative boundary', (id) => {
    const screen = syncFeasibility(planets[id]);
    expect(screen.viable).toBe(true);
    expect(screen.radius).toBeGreaterThan(planets[id].radius);
    expect(screen.stableLimit).toBe(screen.hillRadius * HILL_SAFETY_FRACTION);
    expect(screen.radius).toBeLessThan(screen.stableLimit);
  });
  it('screens both below-surface radii and radii between the stable boundary and Hill radius', () => {
    expect(syncFeasibility({ ...planets.earth, siderealPeriod: 1000 }).reason).toContain('surface');
    const hill = hillRadius(planets.earth);
    const slow = { ...planets.earth, siderealPeriod: orbitalPeriod(planets.earth.mass, .7 * hill) };
    const screen = syncFeasibility(slow);
    expect(screen.viable).toBe(false);
    expect(screen.reason).toContain('conservative stability');
    expect(screen.radius).toBeLessThan(hill);
  });
});

describe('orbital speed calculator and submitted answers', () => {
  it('converts km or m radius to the same SI result and uses the exact international mile', () => {
    const challenge = getOrbitalChallenge(0)!;
    const metres = calculateOrbitalSpeed({ mass: '5.9722e24', radius: String(challenge.orbitalRadius), radiusUnit: 'm', planetRadius: planets.earth.radius });
    const kilometres = calculateOrbitalSpeed({ mass: ' 5.9722E+24 ', radius: String(challenge.orbitalRadius / 1000), radiusUnit: 'km', planetRadius: planets.earth.radius });
    expect(metres.ok).toBe(true);
    expect(kilometres).toEqual(metres);
    if (metres.ok) {
      expect(metres.speedMps).toBeCloseTo(Math.sqrt(GRAVITATIONAL_CONSTANT * planets.earth.mass / challenge.orbitalRadius), 8);
      expect(metres.speedMph).toBeCloseTo(metres.speedMps * 3600 / METRES_PER_MILE, 8);
      expect(metres.orbitalRadius).toBe(challenge.orbitalRadius);
    }
  });
  it.each(['', ' ', '0', '-1', 'NaN', 'Infinity', '1e', '0xff'])('rejects missing, nonpositive, or invalid mass/radius input %j', (input) => {
    expect(calculateOrbitalSpeed({ mass: input, radius: '6778.137', radiusUnit: 'km', planetRadius: planets.earth.radius }).ok).toBe(false);
    expect(calculateOrbitalSpeed({ mass: '5.9722e24', radius: input, radiusUnit: 'km', planetRadius: planets.earth.radius }).ok).toBe(false);
  });
  it('rejects orbital radius equal to or inside the selected planet and catches unsupported magnitudes', () => {
    for (const radius of [planets.mars.radius, planets.mars.radius - 1]) {
      const result = calculateOrbitalSpeed({ mass: planets.mars.mass, radius, radiusUnit: 'm', planetRadius: planets.mars.radius });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toContain('r = R + altitude');
    }
    expect(calculateOrbitalSpeed({ mass: '1e308', radius: '1e308', radiusUnit: 'km', planetRadius: 1 }).ok).toBe(false);
    expect(calculateOrbitalSpeed({ mass: '1e-300', radius: '1e300', radiusUnit: 'm', planetRadius: 1 }).ok).toBe(false);
  });
  it('accepts rounded speeds and inclusive ±0.5% boundaries while distinguishing low, high and invalid answers', () => {
    const challenge = getOrbitalChallenge(0)!;
    const speed = circularSpeed(challenge.planet.mass, challenge.orbitalRadius);
    expect(evaluateOrbitalAnswer(challenge, speed.toFixed(0)).status).toBe('correct');
    expect(evaluateOrbitalAnswer(challenge, speed * (1 - ORBITAL_ANSWER_TOLERANCE)).status).toBe('correct');
    expect(evaluateOrbitalAnswer(challenge, speed * (1 + ORBITAL_ANSWER_TOLERANCE)).status).toBe('correct');
    expect(evaluateOrbitalAnswer(challenge, speed * .99).status).toBe('low');
    expect(evaluateOrbitalAnswer(challenge, speed * 1.01).status).toBe('high');
    expect(evaluateOrbitalAnswer(challenge, 0).status).toBe('low');
    for (const input of ['', '-1', 'NaN', Infinity]) expect(evaluateOrbitalAnswer(challenge, input).status).toBe('invalid');
  });
  it('uses mass and center-to-spacecraft radius in vc = sqrt(GM/r)', () => {
    const earth = planets.earth;
    const speed = circularSpeed(earth.mass, earth.radius + 400000);
    expect(circularSpeed(earth.mass * 4, earth.radius + 400000)).toBeCloseTo(2 * speed);
    expect(circularSpeed(earth.mass, 4 * (earth.radius + 400000))).toBeCloseTo(speed / 2);
    expect(() => circularSpeed(-1, 10)).toThrow(RangeError);
    expect(() => circularSpeed(1, 0)).toThrow(RangeError);
    expect(() => synchronousRadius(earth.mass, -1)).toThrow(RangeError);
  });
});


describe('illustrative excessive-speed outward spiral', () => {
  const initial = 6778137;
  const exit = 13 * initial;
  const point = (progress: number, direction: 1 | -1 = 1) => illustrativeOutwardSpiral({ orbitalRadius: initial, exitRadius: exit, progress, direction });
  it.each([1, -1] as const)('makes two smooth revolutions with monotonically increasing radius for direction %s', (direction) => {
    let previousRadius = initial;
    for (let i = 1; i <= 100; i++) {
      const f = i / 100;
      const current = point(f, direction);
      const radius = Math.hypot(current.x, current.y);
      expect(radius).toBeGreaterThan(previousRadius);
      expect(current.x / radius).toBeCloseTo(Math.cos(direction * 4 * Math.PI * f), 10);
      expect(current.y / radius).toBeCloseTo(Math.sin(direction * 4 * Math.PI * f), 10);
      previousRadius = radius;
    }
    expect(Math.hypot(point(1, direction).x, point(1, direction).y)).toBe(exit);
    expect(point(0, direction).x).toBe(initial);
    expect(point(0, direction).y).toBeCloseTo(0);
    expect(point(0, direction).angle).toBe(-direction * 90);
    expect(point(1, direction).x).toBeCloseTo(exit, 5);
    expect(point(.125, direction).y * direction).toBeGreaterThan(initial);
    expect(point(.375, direction).y * direction).toBeLessThan(-initial);
  });
  it('orients the spacecraft along the local SVG-space velocity, including its outward component', () => {
    for (const direction of [1, -1] as const) {
      for (const f of [.01, .2, .5, .8, .99]) {
        const current = point(f, direction);
        const before = point(f - 1e-6, direction);
        const after = point(f + 1e-6, direction);
        const dx = after.x - before.x;
        const dy = -(after.y - before.y);
        const magnitude = Math.hypot(dx, dy);
        const angle = current.angle * Math.PI / 180;
        expect(Math.cos(angle)).toBeCloseTo(dx / magnitude, 8);
        expect(Math.sin(angle)).toBeCloseTo(dy / magnitude, 8);
      }
    }
  });
  it('keeps the initial tangent smooth and clamps playback endpoints', () => {
    const nearStart = point(.00001);
    expect((Math.hypot(nearStart.x, nearStart.y) - initial) / initial).toBeLessThan(1e-8);
    expect(point(-1)).toEqual(point(0));
    expect(point(2)).toEqual(point(1));
    expect(() => illustrativeOutwardSpiral({ orbitalRadius: initial, exitRadius: initial, progress: .5, direction: 1 })).toThrow(RangeError);
    expect(() => illustrativeOutwardSpiral({ orbitalRadius: initial, exitRadius: exit, progress: NaN, direction: 1 })).toThrow(RangeError);
  });
  it('can exit the visible diagram even at minimum zoom for every selectable planet', () => {
    for (const planet of planetOptions) {
      const challenge = getOrbitalChallenge(planet.id === 'earth' ? 0 : 3, planet.id)!;
      const fitRadius = planet.id === 'saturn' ? Math.max(challenge.orbitalRadius, 2.4 * planet.radius) : challenge.orbitalRadius;
      const scale = 210 * .25 / fitRadius;
      const exitRadius = Math.max(1.1 * challenge.orbitalRadius, Math.hypot(330, 290) / scale);
      const endpoint = illustrativeOutwardSpiral({ orbitalRadius: challenge.orbitalRadius, exitRadius, progress: 1, direction: planet.siderealDirection });
      // SVG center is (300,260): a rightward endpoint beyond630 clears the
      // viewport and the spacecraft's solar panels, even at 25% zoom.
      expect(300 + endpoint.x * scale).toBeGreaterThan(630);
    }
  });
});
