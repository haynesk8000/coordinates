import { formatPhysicsNumber, linearMotionAtTime, type LinearMotionInputs } from '../../physics/learningModules';
import { Equation, ExplanationArticle } from './ExplanationArticle';

function TurnaroundDiagram() {
  const rows = [
    { time: 0, x: 65, arrow: 70, label: '4 m/s right' },
    { time: 1, x: 215, arrow: 35, label: '2 m/s right' },
    { time: 2, x: 265, arrow: 0, label: 'momentarily stopped' },
    { time: 3, x: 215, arrow: -35, label: '2 m/s left' },
  ];
  return <figure className="explanation-diagram">
    <svg viewBox="0 0 360 280" role="img" aria-label="Equal-time example: positions at zero, three, four, and three meters; rightward velocity shrinks to zero, then points left">
      <defs><marker id="motion-explain-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#176584" /></marker></defs>
      <text x="12" y="20" fontSize="15">Time (s) ↓</text><text x="180" y="20" fontSize="15">Position (m) →</text>
      {rows.map((row, index) => {
        const y = 55 + index * 57;
        return <g key={row.time}>
          <text x="12" y={y + 5} fontSize="15">{row.time} s</text>
          <line x1="55" x2="290" y1={y} y2={y} stroke="#cfdae4" />
          <circle cx={row.x} cy={y} r="5" fill="#176584" />
          {row.arrow !== 0 && <line x1={row.x} x2={row.x + row.arrow} y1={y - 12} y2={y - 12} stroke="#176584" strokeWidth="2.5" markerEnd="url(#motion-explain-arrow)" />}
          <text x="90" y={y + 22} fontSize="13" fill="#486078">{row.label}</text>
        </g>;
      })}
      <line x1="65" x2="265" y1="257" y2="257" stroke="#61788b" />
      {[0, 1, 2, 3, 4].map((position) => <text key={position} x={65 + position * 50} y="275" textAnchor="middle" fontSize="14">{position} m</text>)}
    </svg>
    <figcaption>Each row is one second later. Only the horizontal coordinate is physical position; rows separate overlapping visits to the same place.</figcaption>
  </figure>;
}

export function MotionDiagramExplanation({ inputs, interval, focusIndex }: { inputs: LinearMotionInputs; interval: number; focusIndex: number }) {
  const time = focusIndex * interval;
  const state = linearMotionAtTime(inputs, time);
  return <ExplanationArticle
    id="motion-diagrams"
    heading="Read dots before reaching for equations"
    summary="A motion diagram is a sequence of position snapshots taken at equal time intervals. Read the times, positions, and arrows together to connect the object's motion to equations and graphs."
    sections={[
      { id: 'reading-dots', title: 'Read positions at equal times', body: <>
        <p><strong>Position</strong> locates an object relative to an origin. <strong>Displacement</strong> is final position minus initial position, including direction. <strong>Distance</strong> is the total length of the path and is always nonnegative. Here, right is positive and left is negative.</p>
        <p>Every dot is a new observation after the same elapsed time. Follow time labels rather than reading automatically from left to right: an object can revisit an earlier position. When motion keeps the same direction during an interval, a wider gap means a greater average speed; equal gaps mean equal average speeds.</p>
        <p>A reversal between observations can hide extra travel: a small displacement does not always mean a small distance. Shorter time intervals and velocity arrows help reveal what happened between the dots. A diagram records selected instants, not every point along the journey.</p>
      </> },
      { id: 'velocity-acceleration', title: 'Velocity, acceleration, and changes in direction', body: <>
        <p><strong>Velocity</strong> is the rate of change of position, with direction. Its arrow points in the direction of travel; a longer arrow means greater speed. <strong>Speed</strong> is the magnitude of velocity. <strong>Acceleration</strong> is the rate of change of velocity, so its arrow shows how velocity changes, rather than necessarily where the object moves.</p>
        <ul>
          <li><strong>Constant velocity:</strong> equal spacing and identical velocity arrows, with zero acceleration.</li>
          <li><strong>Speeding up:</strong> velocity and acceleration point the same way. Dot gaps generally grow in time order.</li>
          <li><strong>Slowing down:</strong> velocity and acceleration point opposite ways. Dot gaps generally shrink. “Deceleration” describes this reduction in speed; it does not mean acceleration must be negative.</li>
          <li><strong>Stopping:</strong> velocity is zero. The object stays at rest only if its velocity remains zero; a nonzero acceleration can carry it through a momentary stop into a reversal.</li>
        </ul>
        <p>Negative acceleration slows an object moving right, but speeds up an object moving left. Positive acceleration has the opposite effects. Always compare the signs of both velocity and acceleration.</p>
      </> },
      { id: 'equations', title: 'Equations, symbols, and when to use them', body: <>
        <p>These are signed scalar components along the one-dimensional position axis. Direction is carried by the sign; vector arrows in the diagram display the same directional information.</p>
        <dl className="explanation-symbols">
          <dt>Position and displacement</dt><dd><strong>x</strong> is position and <strong>x₀</strong> is initial position, both in meters (m). <strong>Δx</strong> is displacement in meters.</dd>
          <dt>Time</dt><dd><strong>t</strong> is time since the chosen start, and <strong>Δt</strong> is a time interval, both in seconds (s). The symbol Δ means “final value minus initial value.”</dd>
          <dt>Velocity and speed</dt><dd><strong>v</strong> and <strong>v₀</strong> are current and initial signed velocity in meters per second (m/s). <strong>v<sub>avg</sub></strong> is average velocity over an interval; <strong>|v|</strong> is speed, also in m/s.</dd>
          <dt>Acceleration</dt><dd><strong>a</strong> is signed acceleration in meters per second squared (m/s²), and <strong>Δv</strong> is a change in velocity in m/s. <strong>a<sub>avg</sub></strong> is average acceleration.</dd>
        </dl>
        <Equation expression={String.raw`v_{\mathrm{avg}}=\frac{\Delta x}{\Delta t}`} label="Average velocity equals displacement divided by the elapsed time" />
        <p>Use this between two recorded dots. It gives average velocity over that interval, not necessarily instantaneous velocity at either dot.</p>
        <Equation expression={String.raw`a_{\mathrm{avg}}=\frac{\Delta v}{\Delta t}`} label="Average acceleration equals change in velocity divided by elapsed time" />
        <p>Use velocity measurements to find how quickly velocity changes. If acceleration is constant, this average equals its value throughout the interval.</p>
        <Equation expression={String.raw`x(t)=x_0+v_0t+\frac12at^2`} label="For constant acceleration, position equals initial position plus initial velocity times time plus one half acceleration times time squared" />
        <Equation expression={String.raw`v(t)=v_0+at`} label="For constant acceleration, velocity equals initial velocity plus acceleration times time" />
        <Equation expression={String.raw`\text{speed}=|v(t)|`} label="Speed is the magnitude of velocity" />
        <p>The last position and velocity equations assume <strong>constant acceleration</strong> over the time interval. That is the model used by Explore: a point object moving on a fixed straight axis, viewed from a frame that is not accelerating or rotating. Its constant-acceleration window does not automatically include a collision or a sustained stop. For the Fun Zone's multiple-stage motions, apply the equations separately in each stage, carrying forward its starting position and velocity.</p>
      </> },
      { id: 'graphs', title: 'Connect the dots to position, velocity, and acceleration graphs', body: <>
        <ul>
          <li><strong>Position–time graph:</strong> time is horizontal in seconds and position is vertical in meters. Its slope gives velocity. A rising graph means positive velocity; a falling graph means negative velocity. A horizontal tangent means zero instantaneous velocity. A curved position graph can describe motion on a perfectly straight physical track.</li>
          <li><strong>Velocity–time graph:</strong> vertical values are signed velocities in m/s. Its slope gives acceleration. Signed area between this graph and the time axis gives displacement in meters; area below the axis counts negatively. Total area using magnitudes gives distance traveled.</li>
          <li><strong>Acceleration–time graph:</strong> vertical values are signed accelerations in m/s². Signed area gives the change in velocity in m/s. A horizontal zero line means constant velocity, which may be rightward, leftward, or zero.</li>
        </ul>
        <p>“Slope” means vertical change divided by horizontal change; at a single instant it means the tangent slope. The units support the connections: position divided by time gives m/s, and velocity divided by time gives m/s². For nonzero constant acceleration, position is quadratic in time and velocity is linear in time. If acceleration is zero, position is linear and velocity is constant. The acceleration graph is a horizontal line in either case.</p>
      </> },
      { id: 'worked-example', title: 'Worked example: slow down, stop, then reverse', body: <>
        <p>A cart starts at <strong>0 m</strong> with velocity <strong>+4 m/s</strong> and constant acceleration <strong>−2 m/s²</strong>. Record one dot every <strong>1 s</strong>. Ignore friction changes and collisions during this example.</p>
        <ol className="explanation-steps">
          <li><strong>Set the signs.</strong> Right is positive. The cart initially moves right, while its acceleration points left.</li>
          <li><strong>Find positions and velocities.</strong> Substitute the given starting values into the constant-acceleration equations.</li>
        </ol>
        <Equation expression={String.raw`x(t)=(4\,\mathrm{m/s})t-(1\,\mathrm{m/s^2})t^2`} label="Example position is four meters per second times time minus one meter per second squared times time squared" />
        <Equation expression={String.raw`v(t)=4\,\mathrm{m/s}-(2\,\mathrm{m/s^2})t`} label="Example velocity is four meters per second minus two meters per second squared times time" />
        <div className="explanation-table"><table><caption>Equal-time measurements for the cart</caption><thead><tr><th scope="col">Time (s)</th><th scope="col">Position (m)</th><th scope="col">Velocity (m/s)</th></tr></thead><tbody>
          <tr><th scope="row">0</th><td>0</td><td>+4</td></tr><tr><th scope="row">1</th><td>3</td><td>+2</td></tr><tr><th scope="row">2</th><td>4</td><td>0</td></tr><tr><th scope="row">3</th><td>3</td><td>−2</td></tr>
        </tbody></table></div>
        <ol className="explanation-steps" start={3}>
          <li><strong>Find the turn.</strong> At 2 s, velocity is zero and position reaches 4 m. The acceleration is still −2 m/s², so the stop is momentary.</li>
          <li><strong>Read the return.</strong> At 3 s, the cart is back at 3 m, now moving left. Its speed grows after 2 s even though its acceleration stays negative.</li>
          <li><strong>Check the graphs.</strong> Position rises to a maximum at 2 s and then falls. Velocity slopes downward through zero at 2 s. Acceleration stays flat at −2 m/s². From 0 to 3 s, displacement is +3 m, while distance is 4 m out plus 1 m back, or 5 m.</li>
        </ol>
        <TurnaroundDiagram />
      </> },
      { id: 'simulation', title: 'Try it in the studio and Fun Zone', body: <>
        <p>In <strong>Explore</strong>, try Constant velocity, Speeding up, Slowing down, and Reverse direction. Change the time interval to see how sampling changes the number of seconds covered by eight dots. Move the focus control to compare a dot's position, instantaneous velocity, and acceleration with the synchronized graphs.</p>
        <p><strong>Your current Explore settings:</strong> initial position {formatPhysicsNumber(inputs.initialPosition)} m, initial velocity {formatPhysicsNumber(inputs.initialVelocity)} m/s, acceleration {formatPhysicsNumber(inputs.acceleration)} m/s², and dot interval {formatPhysicsNumber(interval)} s. Focused dot {focusIndex} is at {formatPhysicsNumber(time)} s: position {formatPhysicsNumber(state.position)} m and velocity {formatPhysicsNumber(state.velocity)} m/s. A speed of {formatPhysicsNumber(Math.abs(state.velocity))} m/s carries the same magnitude regardless of direction.</p>
        <p>To reproduce the worked example, choose initial velocity +4 m/s, acceleration −2 m/s², and a 1 s interval. Use the walkthrough to practice reading spacing and arrows before taking the Quiz.</p>
        <p>In the <strong>Fun Zone</strong>, Oil Strike! asks you to match an animation to actual one-second position samples from 0–6 s. Rocket Rescue links the same motion to position and velocity graphs. Acceleration Celebration asks for its acceleration graph, including finite changes between stages. Watch the whole trip and replay it before deciding.</p>
      </> },
      { id: 'misconceptions', title: 'Common misconceptions', body: <ul>
        <li>Unequal gaps show speed differences only when the recording intervals are equal; check the time labels first.</li>
        <li>Negative velocity means leftward motion under these axes, not a negative speed. Negative acceleration does not always mean slowing down.</li>
        <li>Zero velocity at one instant does not imply zero acceleration, and a zero-acceleration graph does not imply that the object is stopped.</li>
        <li>Dots show positions at selected times. Overlapping positions can represent a wait, a reversal, or a revisit; chronological labels and arrows distinguish them.</li>
        <li>The position graph's shape is not the shape of the physical route. In this tab, the motion is along one straight dimension.</li>
      </ul> },
    ]}
  />;
}
