# Redesign Satellite Orbit Challenge as Orbital Challenge

Replace the existing **Satellite Orbit Challenge** in **Uniform Circular Motion → Fun Zone** with **Orbital Challenge**.

## Planet Display

- Replace the central blue circle with a recognizable image of Earth.
- After the player selects another planet, display that planet’s image instead.
- Show the planet’s physical radius and the spacecraft’s orbital radius.
- Clearly distinguish:
  - **Planet radius, \(R\):** center to surface.
  - **Orbital altitude, \(h\):** surface to spacecraft.
  - **Orbital radius, \(r=R+h\):** center to spacecraft.
- Draw the planet and orbit to their correct relative scale. Provide zoom controls when necessary to keep both visible.
- Display the ratio \(r/R\) so users can compare orbital radius with planet size.

## Challenge Sequence

Require successful completion of each challenge before unlocking the next.

### Challenges 1–3: Earth Orbits

1. **Low Earth Orbit (LEO):** Calculate the circular orbital speed at a specified low-Earth-orbit altitude.
2. **GPS / Medium Earth Orbit (MEO):** Calculate the circular orbital speed at a representative GPS orbital altitude.
3. **Geosynchronous Orbit:** Calculate the circular orbital speed at Earth’s geosynchronous orbital radius.

For each challenge, provide:

- Earth’s mass.
- Earth’s radius.
- The target orbital altitude and corresponding orbital radius.
- The gravitational constant.
- Clear instructions identifying the speed the user must calculate.

Describe the LEO challenge as finding the speed needed to **maintain a circular orbit at the specified altitude**. Do not imply that this is the launch speed required to reach orbit or that all LEO altitudes have the same orbital speed.

### Challenges 4–5: Choose Another Planet

After the first three challenges are completed:

- Unlock a selector containing the other seven planets in our solar system.
- Replace Earth’s image and physical properties with those of the selected planet.
- Generate two additional challenges:
  4. Calculate the circular orbital speed at a specified low orbital altitude above the selected planet.
  5. Calculate the circular orbital speed for a synchronous orbit around that planet.

For the synchronous challenge, provide the planet’s **sidereal rotation period** and the required orbital radius. Include an optional explanation of how that radius is calculated.

Validate whether a physically viable synchronous orbit exists for the selected planet. If it does not, explain why and ask the player to choose another planet for the final challenge. Do not generate an impossible orbit.

## Built-In Orbital Speed Calculator

Provide an integrated calculator using:

\[
v_c=\sqrt{\frac{GM}{r}}
\]

Include these fields:

- **Planet mass, \(M\)**, in kilograms.
- **Orbital radius, \(r\)**, measured from the planet’s center, with clearly labeled kilometer or meter input.
- **Gravitational constant, \(G\)**, prefilled and read-only:
  \[
  G=6.67430\times10^{-11}\ \mathrm{m^3\,kg^{-1}\,s^{-2}}
  \]

Calculator requirements:

- Support scientific notation for large values.
- Convert inputs to SI units internally.
- Validate missing, nonpositive, and below-surface orbital-radius values.
- Display the calculated speed in both **meters per second** and **miles per hour**.
- Keep the calculator result separate from the answer submission so the player can review it before submitting.
- Explain that the radius entered is orbital radius, not planet radius alone.

## Answer Submission and Animation

Provide a speed-entry field in **m/s** and a **Launch / Check Orbit** button.

- Accept answers within a documented tolerance that accommodates reasonable rounding.
- **Correct speed:** Animate the spacecraft continually orbiting at the target radius until the player advances, retries, or leaves the activity.
- **Speed too low:** Show the requested inward-spiral failure animation.
- **Speed too high:** Show the requested outward departure into space.
- Give feedback stating whether the answer was correct, too low, or too high, and allow retries.

Treat the spiral and fly-away sequences as **illustrative failure animations**, clearly identified in the feedback. Explain that actual trajectories depend on speed: an incorrect circular-orbit speed may produce an elliptical orbit, and exceeding circular speed does not automatically mean escape.

Keep the planet-to-orbit scale accurate for the target circular orbit, and distinguish simulation time from animation playback speed.

## Progress and Scoring

- Award **20% activity progress** for each distinct completed challenge.
- Require all five challenges for 100% completion.
- Prevent duplicate credit from retries or replays.
- Preserve user progress and update **My Progress** using the existing scoring system.
- After the fifth success, display a completion celebration.

## Acceptance Criteria

- The activity is named **Orbital Challenge** throughout the application.
- Earth and selected planets appear as recognizable images.
- The first three challenges cover Earth LEO, GPS/MEO, and geosynchronous orbit.
- The final two challenges use another selected planet, subject to synchronous-orbit feasibility.
- Each challenge provides all information needed to calculate circular orbital speed.
- The calculator returns correct results in m/s and mph.
- Correct submissions produce continuous circular motion; incorrect submissions produce the specified illustrative feedback animations.
- Orbital radius is displayed accurately relative to planet size.
