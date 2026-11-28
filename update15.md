## Update Orbital Challenge

Apply the following changes to **Uniform Circular Motion → Fun Zone → Orbital Challenge**.

### Calculator: Orbital Radius

- Leave the **Orbital Radius** input blank when each new challenge loads.
- Require the user to enter the radius; do not automatically populate it from the challenge data.
- Keep the required orbital information visible in the challenge instructions.
- Clearly label the input’s units and explain that orbital radius is measured from the planet’s center.
- Prevent calculation until a valid radius is entered.

### Excessive-Speed Animation

- When the submitted circular orbital speed, \(v_c\), is too high, replace the existing fly-away animation with an **outward spiral**.
- Animate the spacecraft revolving around the planet while its distance from the center gradually increases.
- Continue until the spacecraft exits the visible area.
- Identify this as an illustrative “speed too high” animation, consistent with the existing educational feedback.

### Acceptance Criteria

- The orbital-radius field starts blank for every new challenge.
- The calculator uses the user-entered radius.
- Excessive-speed answers trigger a smooth outward spiral.
- Correct-speed circular orbits and low-speed inward spirals continue to function as before.
