# Coordinate Kinematics Lab

Interactive Vite + React + TypeScript site for learning coordinate systems, projectile motion, motion diagrams, relative motion, and uniform circular motion. Every module provides interactive Explore activities, guided Explain content, and immediate-feedback Quiz practice. The Projectile Motion, Motion Diagrams, Relative Motion, and Uniform Circular Motion Explain lessons include navigable sections, defined equations and units, worked examples, diagrams, misconceptions, and connections to the current simulation. The Coordinate Systems module also includes a three-game adaptive Fun Zone.

The Relative Motion Fun Zone includes **River Rescue**, **Catch That Truck!**, and **Whose Motion Is It?** Each game builds toward five distinct successes with progressive challenges, motion replays, explanations, and a victory animation. Retries do not duplicate progress; Restart begins a new run while browser-local lifetime points and attempts remain. Retired Relative Motion activities remain stored but are excluded from current totals.

The Motion Diagrams Fun Zone includes **Oil Strike! — Match the Motion**, **Rocket Rescue — Match the Synchronized Graphs**, and **Acceleration Celebration — Power the Carnival**. Watch and replay moving objects, then choose the matching equal-time diagram, position/velocity graph pair, or acceleration graph. Correct answers add 20% to the game's meter; incorrect answers remove 20%, bounded between 0% and 100%. Fill the meter to trigger an oil gush, rocket launch, or carnival celebration. Restart begins a new run; lifetime scores stay saved in this browser. Records from retired games remain stored but do not count toward current Motion Diagrams totals.

My Progress is the sixth main tab. It shows the signed-in user’s overall percentage, five equally weighted learning-topic scores, and individual activity percentages. Every quiz, walkthrough, and current game receives equal weight within its topic; unstarted activities count as 0%. Quiz and game scores use correct answers divided by attempts. Walkthroughs score 100% when complete and 0% beforehand. Calculations retain full precision until display. Progress saves immediately to the current user’s browser-local snapshot and stays separate when switching accounts.

## Run

```bash
npm install
npm run dev
```

The development server runs at `http://127.0.0.1:3000`.

## Test

```bash
npm test
npm run e2e
```

## Build

```bash
npm run build
```

## Authentication development mode

The application opens at a required registration/login screen. All accounts receive the student experience and can access activities without selecting an instructor. Legacy role and instructor fields are accepted for compatibility; accounts, credentials, and progress are preserved.

The welcome screen randomly selects an image from `Welcome_images` when it opens. Educational links are configured by exact image filename in `src/data/welcomeResources.ts` and rendered by `WelcomeResourceButtons`; new artwork without a resource mapping still displays without links. Resources open in a new tab and preserve the selected image.

This repository remains a static Vite application. For local development, accounts and synchronized progress are represented by the browser-backed service in `src/auth/authStore.ts`, and registration displays an email preview containing the PIN and verification action. PINs are stored as SHA-256 digests rather than plain text.

Before a public or multi-device deployment, replace that service with authenticated HTTPS endpoints and a database, issue secure HTTP-only session cookies, hash PINs server-side with a slow salted password hash, and connect the registration/recovery actions to an email provider. Client storage cannot enforce server authorization or deliver real email on its own.

## Project Shape

- `src/physics`: tested models for coordinate projection, projectiles, linear motion, relative velocity, and circular motion.
- `src/components`: shared learning-module UI plus topic-specific Explore, Explain, Quiz, Fun Zone, SVG scenes, and controls.
- `src/quiz`: question types, question bank, randomized quiz attempts, browser-local scoring. Each new attempt shuffles questions and answer options, balancing correct answers across the four multiple-choice positions (counts differ by at most one). The order stays fixed throughout an attempt; Coordinate Systems component builders and written answers retain their existing formats.
- `src/tests`: unit tests for the coordinate transformation engine.
- `e2e`: Playwright checks for important UI interactions.

The key invariant is that equations are generated from `originWorld`, `axis1`, `axis2`, and labels. Presets are starting points, not hard-coded final answers.
