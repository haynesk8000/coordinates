import { circularMotionAtTime, formatPhysicsNumber as n, type CircularMotionInputs } from '../../physics/learningModules';
import { Equation, ExplanationArticle } from './ExplanationArticle';

export function CircularExplanation({ inputs, time }: { inputs: CircularMotionInputs; time: number }) {
  const state = circularMotionAtTime(inputs, time);
  const signedOmega = inputs.direction * inputs.angularSpeed;
  return <ExplanationArticle id="uniform-circular-motion" heading="Constant speed can still mean acceleration" summary="Uniform circular motion means traveling around a circle at constant speed. The velocity keeps changing because its direction follows the circle, so an inward acceleration is necessary." sections={[
    { id: 'foundations', title: 'Speed stays constant; velocity turns', body: <>
      <p><strong>Speed</strong> measures distance traveled per unit time. <strong>Velocity</strong> includes a direction as well as speed. An object moving uniformly around a circle can keep the same speed while its velocity turns continuously. Acceleration measures a change in velocity, including a change in direction.</p>
      <p>The radius joins the circle’s center to the object. At every instant, velocity is <strong>tangent</strong> to the circle, perpendicular to the radius. <strong>Centripetal</strong> means center-seeking: the acceleration required to keep turning points inward.</p>
      <p>The simulation prescribes a constant radius and angular speed in a fixed plane, viewed in an inertial frame. It models ideal uniform motion rather than solving for a real string, road, or orbit. If speed changes as well, there is also tangential acceleration and the motion is no longer uniform.</p>
      <figure className="explanation-diagram">
        <svg viewBox="0 0 360 245" role="img" aria-label="At the right side of a circular path, counterclockwise velocity is upward along the tangent, and centripetal acceleration points left toward the center">
          <circle cx="125" cy="130" r="70" fill="#f1f7fc" stroke="#819aaf" strokeWidth="2" />
          <circle cx="125" cy="130" r="4" fill="#405e73" /><circle cx="195" cy="130" r="7" fill="#497da4" />
          <path d="M125 130H183" stroke="#8699a8" strokeWidth="2" strokeDasharray="5 4" />
          <path d="M195 119V37M189 47L195 37L201 47" fill="none" stroke="#7446a0" strokeWidth="3" />
          <path d="M183 130H145M155 124L145 130L155 136" fill="none" stroke="#b45434" strokeWidth="3" />
          <text x="210" y="58">Tangent velocity</text><text x="210" y="145">Inward<tspan x="210" dy="19">acceleration</tspan></text>
          <text x="135" y="152">Radius</text><text x="75" y="117">Center</text>
          <path d="M195 30V9" stroke="#7446a0" strokeWidth="2" strokeDasharray="3 3" />
        </svg>
        <figcaption>The arrows show different quantities. Velocity is along the path; acceleration changes the direction of that velocity.</figcaption>
      </figure>
    </> },
    { id: 'symbols', title: 'Symbols, directions, and units', body: <dl className="explanation-symbols">
      <dt>r; s</dt><dd>Circle radius and distance traveled along an arc, both in meters (m).</dd>
      <dt>t; T; f</dt><dd>Elapsed time and period in seconds (s); frequency in hertz (Hz), equivalent to revolutions per second or s⁻¹. One period is the time for one complete revolution.</dd>
      <dt>θ; θ₀; ω</dt><dd>Angular position and initial angular position in radians (rad); signed angular velocity in rad/s. Counterclockwise is positive and clockwise is negative. A full revolution is 2π radians. π is the dimensionless circle constant, approximately 3.1416.</dd>
      <dt>v; a꜀</dt><dd>Tangential speed in m/s and centripetal acceleration magnitude in m/s². Both are nonnegative magnitudes. The acceleration vector points inward.</dd>
      <dt>m; Fᵢₙ</dt><dd>Object mass in kilograms (kg), and the net inward force component in newtons (N). One newton is 1 kg·m/s². Mass is used in force examples; the simulation does not include a mass control.</dd>
      <dt>x, y; vₓ, vᵧ; aₓ, aᵧ</dt><dd>Position components measured from the center in m, velocity components in m/s, and acceleration components in m/s². Positive x is right and positive y is up.</dd>
    </dl> },
    { id: 'equations', title: 'From angular motion to linear motion', body: <>
      <h4>Period, frequency, and angular velocity</h4>
      <Equation expression={String.raw`f=\frac1T,\qquad |\omega|=\frac{2\pi}{T}=2\pi f`} label="Frequency equals one over period; angular speed equals two pi divided by period and also two pi times frequency" />
      <p>Use these relationships to convert between seconds per revolution, revolutions per second, and radians per second. They assume a nonzero angular speed. The absolute-value bars mean the magnitude of signed angular velocity.</p>
      <Equation expression={String.raw`\theta(t)=\theta_0+\omega t`} label="Angular position equals initial angular position plus signed angular velocity times elapsed time" />
      <p>This equation locates the object when angular velocity is constant. Explore starts at the rightmost point, so its initial angle is zero. The Angular speed control supplies a positive magnitude; the direction button supplies its sign. Clockwise motion therefore has decreasing angular position, even though its speed is positive.</p>
      <h4>Arc length and tangential speed</h4>
      <Equation expression={String.raw`s=r|\theta-\theta_0|,\qquad v=r|\omega|=\frac{2\pi r}{T}`} label="Arc distance for motion without a direction change equals radius times the magnitude of angular displacement; tangential speed equals radius times angular speed and circumference divided by period" />
      <p>Use radians in these equations. The arc-distance expression applies over an interval with no reversal and uses an unwrapped angle that can exceed one revolution. A larger circle requires a larger linear speed to maintain the same angular speed, because the object travels farther per revolution.</p>
      <h4>Centripetal acceleration and net inward force</h4>
      <Equation expression={String.raw`a_c=\frac{v^2}{r}=\omega^2r`} label="Centripetal acceleration magnitude equals tangential speed squared divided by radius, or angular velocity squared times radius" />
      <Equation expression={String.raw`F_{\mathrm{in}}=ma_c=\frac{mv^2}{r}`} label="Net inward force equals mass times centripetal acceleration, or mass times speed squared divided by radius" />
      <p>Use these equations for a circle of positive radius. They give the required inward acceleration and net inward force, not a new type of interaction. At fixed radius, doubling speed requires four times the inward acceleration. At fixed angular speed, increasing radius increases both tangential speed and inward acceleration.</p>
      <h4>Components used by the simulation</h4>
      <Equation expression={String.raw`x=r\cos\theta,\qquad y=r\sin\theta`} label="Position components are radius times cosine and sine of angular position" />
      <Equation expression={String.raw`v_x=-\omega r\sin\theta,\qquad v_y=\omega r\cos\theta`} label="Velocity components are negative angular velocity times radius times sine of angle, and angular velocity times radius times cosine of angle" />
      <Equation expression={String.raw`a_x=-\omega^2x,\qquad a_y=-\omega^2y`} label="Acceleration components are negative angular velocity squared times each corresponding position component" />
      <p>The negative signs in the acceleration equations make acceleration opposite the radius vector. These are scalar component equations; a negative component identifies an axis direction, not a negative acceleration magnitude.</p>
    </> },
    { id: 'forces', title: 'What supplies the inward force?', body: <>
      <p>For a ball moving in a horizontal circle on a string, tension can supply the inward force. For a car turning on a flat road, static friction can supply it. For an ideal circular satellite orbit, gravity supplies it. If more than one real force has a radial component, add those components to obtain the net inward force; do not add another force labeled “centripetal.”</p>
      <p>Uniform motion also requires zero net tangential force so that speed stays constant. Some real circular motions, such as a freely swinging object in a vertical circle under gravity, generally have changing speed and need a more complete analysis.</p>
      <p>If the inward force is removed and no other net force remains, the object continues along the straight tangent at its instantaneous velocity. If gravity or another force still acts, the path subsequently curves according to that force; it does not keep following the original circle merely because it was previously turning.</p>
    </> },
    { id: 'worked-example', title: 'Worked example: a small circular track', body: <>
      <p>Consider an ideal object of mass 0.5 kg moving counterclockwise in a circle of radius 2 m at angular speed 3 rad/s. These are fixed example values, independent of the current controls.</p>
      <ol className="explanation-steps">
        <li><strong>Find the tangential speed.</strong> Each radian covers 2 m of arc, so speed is 2 × 3 = 6 m/s.</li>
        <li><strong>Find the period.</strong> One complete turn is 2π rad, so the period is 2π ÷ 3 ≈ 2.09 s. Frequency is 3 ÷ (2π) ≈ 0.48 Hz.</li>
        <li><strong>Calculate inward acceleration.</strong> Speed squared divided by radius gives 6² ÷ 2 = 18 m/s². Alternatively, 3² × 2 gives the same value.</li>
        <li><strong>Calculate the net inward force.</strong> Mass times acceleration is 0.5 × 18 = 9 N. A physical interaction must provide this net radial force.</li>
        <li><strong>Check directions.</strong> At the rightmost point, counterclockwise velocity is upward and acceleration is leftward toward the center. Reversing the direction makes velocity downward there, while acceleration still points left.</li>
      </ol>
    </> },
    { id: 'simulation', title: 'Connect the model to Explore and practice', body: <>
      <p>In Explore, keep radius fixed and double angular speed: compare the speed and acceleration readouts. Next keep angular speed fixed and increase radius. Use the time slider to move the object around its orbit and notice that velocity stays tangent while acceleration stays inward. Switch clockwise and counterclockwise to separate the direction of velocity from the direction of acceleration. Apply these relationships in the walkthrough and Quiz.</p>
      <p>In Fun Zone, build circular orbits in Orbital Challenge, connect period and speed in Carnival Wheel Commander, balance friction and lap time in Raceway Curve Master, follow a released capsule’s tangent in Release to Rescue, and compare rotating robots in Spin Lab Showdown.</p>
      <p><strong>Your selected orbit:</strong> radius {n(inputs.radius)} m, angular-speed magnitude {n(inputs.angularSpeed)} rad/s, and signed angular velocity {n(signedOmega)} rad/s ({inputs.direction === 1 ? 'counterclockwise' : 'clockwise'}). At {n(time)} s, the unwrapped angle is {n(state.theta)} rad and position is ({n(state.position.x)}, {n(state.position.y)}) m.</p>
      <p>The tangential speed is {n(state.speed)} m/s, inward acceleration is {n(state.radialAcceleration)} m/s², period is {n(state.period)} s, and frequency is {n(state.frequency)} Hz. The speed is constant even though the velocity components ({n(state.velocity.x)}, {n(state.velocity.y)}) m/s vary with position.</p>
    </> },
    { id: 'misconceptions', title: 'Common Misconceptions', body: <ul>
      <li>Constant speed does not imply constant velocity: turning is a change in velocity.</li>
      <li>The velocity does not point inward. The inward acceleration continually turns a tangential velocity.</li>
      <li>Centripetal force is the net inward effect of actual forces, not an extra force to place on a free-body diagram.</li>
      <li>A negative angular velocity means clockwise rotation under our convention; it does not mean negative speed.</li>
      <li>An object released from a circular path does not initially move outward along a radius. Its instantaneous velocity is tangent.</li>
    </ul> },
  ]} />;
}
