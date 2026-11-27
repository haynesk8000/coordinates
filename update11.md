## Update Relative Motion Fun Zone

Apply the following changes within **Relative Motion → Fun Zone**:

- Remove **Sky Delivery** and **Space Docking Academy**, including their navigation entries.
- In **River Rescue**, remove the **Predict Your Landing** selector and any requirement to answer it before launching.
- Rename **Catch That Train!** to **Catch That Truck!** throughout the interface, instructions, and feedback. Update the vehicles and related wording to match the truck theme while preserving the relative-motion gameplay.
- In **Catch That Truck!**, remove the **Predict the Initial Separation** selector and any associated submission requirement.
- Ensure the remaining activities function correctly after these controls are removed.

## Make My Progress the Sixth Main Tab

Move **My Progress** to the **sixth position** in the application’s main navigation.

At the top of this tab, prominently display:

- The current user’s name.
- The user’s overall percentage score.

Below this summary, display a percentage score for each of the five learning tabs and each scored activity within those tabs.

## Scoring Requirements

### Overall Score

Each of the five learning tabs contributes **20%** of the overall score.

Calculate:

\[
\text{Overall Score}=\frac{T_1+T_2+T_3+T_4+T_5}{5}
\]

Here, each \(T\) represents a learning tab’s percentage score. **My Progress does not contribute to the score.**

### Learning Tab Scores

Within each learning tab, give every scored activity equal weight.

Calculate:

\[
\text{Tab Score}=
\frac{\text{Sum of Activity Percentage Scores}}
{\text{Number of Scored Activities}}
\]

- Count each walkthrough, quiz, and individual Fun Zone game as one activity.
- Do not count informational sections, such as **Explain**, as scored activities.
- Count unstarted activities as **0%**.
- Exclude removed activities from scoring calculations.

For example, if **Projectile Motion** contains one walkthrough, one quiz, and one Fun Zone game, each activity contributes **one-third** of that tab’s score.

### Activity Scores

- Display each activity’s score on a **0–100%** scale.
- Use the activity’s existing scoring or completion rules, normalized to a percentage.
- For activities that track only completion, use **0% before completion** and **100% after completion**.
- Update activity, tab, and overall scores whenever progress changes.
- Preserve scores and progress using the application’s existing user-specific persistence mechanism.
- Calculate using full precision and round only for display.

## Acceptance Criteria

- Sky Delivery and Space Docking Academy no longer appear in Relative Motion.
- The specified prediction selectors are removed, and the remaining games remain playable.
- Catch That Truck! uses consistent naming and truck-themed visuals.
- My Progress is the sixth main tab and displays the user’s name and overall score at the top.
- All five learning tabs have separate percentage scores and equal overall weight.
- Each scored activity has a visible percentage score and equal weight within its learning tab.
- Removed activities no longer affect scores, and saved progress remains associated with the correct user.
