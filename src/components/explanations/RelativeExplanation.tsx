import { MathBlock } from '../MathBlock';
import { formatPhysicsNumber, relativeVelocityState, type RelativeMotionInputs } from '../../physics/learningModules';
import { Equation, ExplanationArticle } from './ExplanationArticle';

function RelativeVelocityDiagram() {
  return <figure className="explanation-diagram">
    <svg viewBox="0 0 360 280" role="img" aria-label="A velocity triangle: water moves right at 3 meters per second, the boat moves upward relative to water at 4 meters per second, and their sum points diagonally upward and right at 5 meters per second.">
      <defs><marker id="relative-explanation-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="context-stroke" /></marker></defs>
      <path d="M55 225H175" stroke="#bd7424" strokeWidth="4" fill="none" markerEnd="url(#relative-explanation-arrow)" />
      <path d="M175 225V65" stroke="#287e91" strokeWidth="4" fill="none" markerEnd="url(#relative-explanation-arrow)" />
      <path d="M55 225L175 65" stroke="#7951a1" strokeWidth="4" fill="none" markerEnd="url(#relative-explanation-arrow)" />
      <path d="M160 225V210H175" stroke="#7d8b98" fill="none" />
      <g fontSize="16" fill="#243f53">
        <text x="65" y="252">Current: 3 m/s →</text>
        <text x="190" y="134">Boat / water<tspan x="190" dy="22">4 m/s ↑</tspan></text>
        <text x="25" y="84">Boat / ground<tspan x="25" dy="22">5 m/s ↗</tspan></text>
      </g>
    </svg>
    <figcaption>Add velocity arrows head to tail using one scale. The diagonal connects the starting tail to the final head; it gives the boat’s velocity relative to the ground.</figcaption>
  </figure>;
}

export function RelativeExplanation({ inputs }: { inputs: RelativeMotionInputs }) {
  const state = relativeVelocityState(inputs);
  const groundSpeed = Math.hypot(state.boatRelativeGround.x, state.boatRelativeGround.y);
  const n = (value: number) => formatPhysicsNumber(value);
  return <ExplanationArticle
    id="relative-motion"
    heading="Name the frame before using a number"
    summary="Two observers can report different positions and velocities for the same object. Name the reference frame, choose common axes, and combine vectors before finding a speed."
    sections={[
      {
        id: 'frames', title: 'Reference frames and the meaning of the subscripts', body: <>
          <p>A <strong>reference frame</strong> is an observer’s choice of an origin, coordinate directions, and a clock. Position locates an object relative to that origin. Velocity describes how its position changes with time, including direction. A passenger can be at rest relative to a train while moving relative to the ground.</p>
          <Equation expression={String.raw`\vec{v}_{A/B}`} label="Velocity of A relative to B" />
          <p>Read this as <strong>“the velocity of A relative to B.”</strong> The first label names the moving object; the second names the observer’s frame. The arrow marks a vector. In this tab, B means boat, W means water, and G means ground or shore. In the general equations, A, B, and C are any named objects or frames.</p>
          <Equation expression={String.raw`\vec{r}_{A/B}=\vec{r}_{A/G}-\vec{r}_{B/G}`} label="Position of A relative to B equals position of A relative to ground minus position of B relative to ground" />
          <p>Here the position vectors are measured at the <em>same time</em> with parallel axes. Moving the observer changes the origin from which position is measured; it does not move the physical object.</p>
        </>,
      },
      {
        id: 'assumptions', title: 'The model and its limits', body: <>
          <p>These are everyday-speed, or <strong>Galilean</strong>, transformations. Observers share the same elapsed time and use parallel, nonrotating axes. The simulation treats the current as uniform, the banks as straight, and the boat’s velocity through the water as constant during a crossing. It does not model steering delays, waves, drag changes, or a current that varies across the river.</p>
          <p>Frames moving at constant velocity relative to one another are both inertial if either one is inertial. They assign the same acceleration to an object:</p>
          <Equation expression={String.raw`\vec{a}_{A/B}=\vec{a}_{A/C}`} label="Acceleration of A relative to B equals acceleration of A relative to C for frames moving at constant relative velocity" />
          <p>This acceleration equality needs constant relative frame velocity; it does not apply unchanged to an accelerating or rotating observer. At speeds close to the speed of light, relativistic velocity transformations replace this model.</p>
        </>,
      },
      {
        id: 'vector-rules', title: 'Add a frame chain; subtract to change the observer', body: <>
          <Equation expression={String.raw`\vec{v}_{A/C}=\vec{v}_{A/B}+\vec{v}_{B/C}`} label="Velocity of A relative to C equals velocity of A relative to B plus velocity of B relative to C" />
          <p>Use addition when connecting two links of a frame chain: A relative to B, then B relative to C, gives A relative to C. Draw the arrows head to tail or add their corresponding components.</p>
          <Equation expression={String.raw`\vec{v}_{A/B}=\vec{v}_{A/C}-\vec{v}_{B/C}`} label="Velocity of A relative to B equals velocity of A relative to C minus velocity of B relative to C" />
          <p>Use subtraction when both velocities are known in a common frame C and you want the view from B. Subtracting a vector means adding an arrow of the same length pointing the opposite way.</p>
          <Equation expression={String.raw`\vec{v}_{B/A}=-\vec{v}_{A/B}`} label="Velocity of B relative to A is the negative of velocity of A relative to B" />
          <p>Reversing the subscript order reverses the vector. For the river simulation, the addition rule becomes:</p>
          <Equation expression={String.raw`\vec{v}_{B/G}=\vec{v}_{B/W}+\vec{v}_{W/G}`} label="Boat velocity relative to ground equals boat velocity relative to water plus water velocity relative to ground" />
          <RelativeVelocityDiagram />
        </>,
      },
      {
        id: 'components', title: 'Use scalar components with consistent signs', body: <>
          <p>The simulation takes <MathBlock expression="+x" label="positive x" /> downstream, to the right, and <MathBlock expression="+y" label="positive y" /> directly across the river. Heading <MathBlock expression={String.raw`\theta`} label="theta" /> is measured counterclockwise from the positive x direction; a heading of 90° points straight across.</p>
          <Equation expression={String.raw`v_{A/B,x}=v_{A/C,x}-v_{B/C,x}`} label="The x component of A relative to B equals the x component of A relative to C minus the x component of B relative to C" />
          <Equation expression={String.raw`v_{A/B,y}=v_{A/C,y}-v_{B/C,y}`} label="The y component of A relative to B equals the y component of A relative to C minus the y component of B relative to C" />
          <p>These equations have <strong>no vector arrows</strong> because each describes a signed scalar component on one axis. Use the same axis directions for every term. In the boat model, the current contributes only an x component:</p>
          <Equation expression={String.raw`v_{B/G,x}=v_{B/W}\cos\theta+v_{W/G}`} label="Boat ground x velocity equals boat speed through water times cosine of heading plus current speed" />
          <Equation expression={String.raw`v_{B/G,y}=v_{B/W}\sin\theta`} label="Boat ground y velocity equals boat speed through water times sine of heading" />
          <p>Unarrowed velocities with a frame label but no x or y suffix denote speeds here. The current speed is nonnegative because the simulated water moves downstream. A negative x component for the boat means it is heading upstream.</p>
          <dl className="explanation-symbols">
            <dt><MathBlock expression={String.raw`\vec{r}_{P/Q}`} label="Position of P relative to Q" /></dt><dd>Position vector of object P relative to frame Q, in meters (m). P and Q stand for whichever object and frame the labels name.</dd>
            <dt><MathBlock expression={String.raw`\vec{v}_{P/Q}`} label="Velocity vector" />, <MathBlock expression={String.raw`v_{P/Q,x}`} label="x component of velocity" />, <MathBlock expression={String.raw`v_{P/Q,y}`} label="y component of velocity" /></dt><dd>Velocity vector and its signed components, in meters per second (m/s). Unarrowed <MathBlock expression={String.raw`v_{P/Q}`} label="Speed of P relative to Q" /> is the vector’s magnitude, or speed, in m/s.</dd>
            <dt><MathBlock expression={String.raw`\vec{a}_{P/Q}`} label="Acceleration of P relative to Q" /></dt><dd>Acceleration vector, in meters per second squared (m/s²).</dd>
            <dt><MathBlock expression={String.raw`t,\;t_c`} label="Elapsed time and crossing time" /></dt><dd>Elapsed time and time needed to cross the river, in seconds (s).</dd>
            <dt><MathBlock expression={String.raw`\theta`} label="Heading angle theta" /></dt><dd>Heading angle from positive x. The controls use degrees; trigonometric calculations must use the calculator’s matching angle mode.</dd>
            <dt><MathBlock expression={String.raw`w,\;d`} label="River width and downstream drift" /></dt><dd>River width and signed downstream displacement during a crossing, in meters (m).</dd>
          </dl>
        </>,
      },
      {
        id: 'vehicle-example', title: 'Worked example: a passenger walking inside a train', body: <>
          <p>Let P be a passenger, T a train, and G the ground. Take forward as positive along one straight x axis. The train travels forward at 10 m/s, while the passenger walks forward at 2 m/s relative to the train.</p>
          <ol className="explanation-steps">
            <li><strong>Name the desired quantity.</strong> We want the passenger’s velocity relative to the ground, not relative to the train.</li>
            <li><strong>Write the frame chain before substituting numbers.</strong><Equation expression={String.raw`v_{P/G,x}=v_{P/T,x}+v_{T/G,x}`} label="Passenger ground x velocity equals passenger train x velocity plus train ground x velocity" /></li>
            <li><strong>Keep the signs.</strong><Equation expression={String.raw`v_{P/G,x}=2+10=12\;\mathrm{m/s}`} label="Passenger ground velocity is 12 meters per second forward" />The ground observer measures 12 m/s forward, while the train observer still measures 2 m/s forward.</li>
            <li><strong>Check the opposite direction.</strong> If the passenger instead walks backward at 2 m/s relative to the train:<Equation expression={String.raw`v_{P/G,x}=-2+10=8\;\mathrm{m/s}`} label="Walking backward through the train gives 8 meters per second forward relative to ground" />Walking backward inside a moving train does not necessarily mean moving backward relative to the ground.</li>
          </ol>
        </>,
      },
      {
        id: 'boat-example', title: 'Worked example: a boat in a current', body: <>
          <p>Use a 20 m wide river, a boat moving at 4 m/s through the water at a 90° heading, and a current of 3 m/s downstream. These values are an example you can set in Explore; they are separate from your current settings below.</p>
          <ol className="explanation-steps">
            <li><strong>Resolve the known velocities.</strong><Equation expression={String.raw`\vec{v}_{B/W}=\begin{pmatrix}0\\4\end{pmatrix}\mathrm{m/s}`} label="Boat water velocity has components zero and four meters per second" /><Equation expression={String.raw`\vec{v}_{W/G}=\begin{pmatrix}3\\0\end{pmatrix}\mathrm{m/s}`} label="Current velocity has components three and zero meters per second" /></li>
            <li><strong>Add matching components.</strong><Equation expression={String.raw`\vec{v}_{B/G}=\begin{pmatrix}3\\4\end{pmatrix}\mathrm{m/s}`} label="Boat ground velocity has components three and four meters per second" />The boat goes both downstream and across, although its bow points straight across.</li>
            <li><strong>Find the ground speed from the resultant.</strong><Equation expression={String.raw`v_{B/G}=\sqrt{3^2+4^2}=5\;\mathrm{m/s}`} label="Ground speed is the square root of three squared plus four squared, or five meters per second" />The answer is 5 m/s, rather than the sum of the two speeds, because the velocities are perpendicular.</li>
            <li><strong>Use the across-river component to find the crossing time.</strong><Equation expression={String.raw`t_c=\frac{w}{v_{B/G,y}}=\frac{20}{4}=5\;\mathrm{s}`} label="Crossing time is twenty meters divided by four meters per second, or five seconds" />This formula needs a positive across-river velocity and constant components.</li>
            <li><strong>Use that same time for the downstream displacement.</strong><Equation expression={String.raw`d=v_{B/G,x}t_c=3(5)=15\;\mathrm{m}`} label="Downstream drift is three meters per second times five seconds, or fifteen meters" />The boat lands 15 m downstream from the point directly across.</li>
          </ol>
          <p>To land directly across, aim upstream until the boat’s upstream component cancels the current. A crossing with zero downstream drift requires the boat’s speed through water to exceed the current speed. At equal speeds, complete cancellation uses the entire boat velocity upstream, leaving no across-river component and therefore no finite crossing.</p>
        </>,
      },
      {
        id: 'relative-speed', title: 'Relative velocity is a vector; relative speed is its magnitude', body: <>
          <Equation expression={String.raw`v_{A/B}=\left|\vec{v}_{A/B}\right|`} label="Relative speed is the magnitude of the relative velocity vector" />
          <Equation expression={String.raw`v_{A/B}=\sqrt{v_{A/B,x}^{\,2}+v_{A/B,y}^{\,2}}`} label="Two dimensional relative speed is the square root of the sum of squared velocity components" />
          <p>Subtract velocities <em>first</em>, then take the magnitude if the question asks for speed. A negative component tells you a direction; speed itself is never negative. In two dimensions, subtracting two speeds usually gives the wrong answer because it discards direction.</p>
        </>,
      },
      {
        id: 'misconceptions', title: 'Common misconceptions to check', body: <ul>
          <li><strong>“Different observers must disagree about what happened.”</strong> They can describe the same event using different positions and velocities. A correct frame transformation connects their reports.</li>
          <li><strong>“Pointing across means arriving directly across.”</strong> Heading specifies motion through the water; track describes the resulting ground path after the current is included.</li>
          <li><strong>“Just add the two speeds.”</strong> Speed magnitudes add only for velocities in the same direction. Use signed components for one-dimensional motion and vector components for two-dimensional motion.</li>
          <li><strong>“Swapping the frame labels changes nothing.”</strong> It reverses the relative-velocity vector.</li>
          <li><strong>“A moving frame is just rotated axes.”</strong> Rotating axes changes components. Changing an observer’s velocity also changes the velocity assigned to an object.</li>
        </ul>,
      },
      {
        id: 'explore', title: 'Connect this to your simulation and activities', body: <>
          <p><strong>Your current Explore settings:</strong> boat speed through water {n(inputs.boatSpeed)} m/s, heading {n(inputs.headingDegrees)}°, current speed {n(inputs.currentSpeed)} m/s, and river width {n(inputs.riverWidth)} m. With those settings, the model gives:</p>
          <Equation expression={String.raw`\vec{v}_{B/G}=\begin{pmatrix}${n(state.boatRelativeGround.x)}\\${n(state.boatRelativeGround.y)}\end{pmatrix}\mathrm{m/s}`} label={`Current ground velocity: ${n(state.boatRelativeGround.x)} meters per second downstream and ${n(state.boatRelativeGround.y)} meters per second across`} />
          <p>The ground speed is {n(groundSpeed)} m/s. {Number.isFinite(state.crossingTime) ? <>Crossing takes {n(state.crossingTime)} s, with {n(state.downstreamDrift)} m of signed downstream drift.</> : <>The boat does not reach the opposite bank with these settings because its across-river component is not positive.</>}</p>
          <p>In <strong>Explore</strong>, compare the shore-frame and water-frame panels, then set the current to zero. The paths agree when the water is at rest relative to shore. Change heading to see why bow direction and ground track differ; the velocity triangle shows the vector sum.</p>
          <p>The <strong>walkthrough</strong> guides you through downstream drift and upstream cancellation. Use <strong>Quiz</strong> to practice naming frames and distinguishing speed from velocity. In <strong>Fun Zone</strong>, practice currents and wind in River Rescue and Sky Delivery, relative velocity in Catch That Train! and Space Docking Academy, and observer transformations in Whose Motion Is It?</p>
        </>,
      },
    ]}
  />;
}
