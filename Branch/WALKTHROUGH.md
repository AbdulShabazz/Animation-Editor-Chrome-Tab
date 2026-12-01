# Walkthrough: load, create and export a branch animation

This walkthrough uses the control names of Motion Editor 1.2 as they appear on screen. Run commands from the
`Animations` folder. `Branch/INDEX.md` lists every entry of `Animation_Branch.png` with its clip and status.

## 1. Find what is missing

- Open `Branch/INDEX.md`. An entry without a clip has the status **MISSING**. At present every entry of the PNG has a
  clip, so this applies to entries you add to the PNG later.
- Or run:

```powershell
node tools/branch.mjs list --missing
```

Each move has the folder `Branch/<Series>/<Move>/`, with `Male/` and `Female/` inside it. A sex folder holds
`<clip>_A.fbx` (the wrestler who performs the technique), `<clip>_B.fbx` (the opponent), `<clip>.notifies.json`
and `<clip>.motion.json` (the editable project of the pair).

## 2. Open the editor and load the characters

1. Double-click `MotionEditor.html` (Chrome or Edge). Each browser tab is its own timeline, so several moves can be
   open side by side.
2. Press **5** (tab **Rig**). Click **Import for both** and choose `Characters/SK_Male.fbx`.
   For the female clip choose `Characters/SK_Female.fbx` in a second browser tab.

## 3. Load an existing animation

1. Click **Open** in the top bar and choose `Branch/<Series>/<Move>/Male/<clip>.motion.json`.
2. Press **Space** to play. **Left** and **Right** step one frame, **[** and **]** jump between markers.
3. The timing control of the timeline bar reads, for example, `60 fps · 151 frames · 2.500 s ▼`.

## 4. Create a missing animation in the editor

Start from a clip that begins in the position the new move needs. `entry.json` of every move names it under `from`.

1. **Open** that clip (step 3). Press **7** (tab **Markers & Notifies**) and click **Clone clip…** under CLIP TOOLS.
   Type the new name, for example `T_AnklePick_R_S`. The same name is shown in the **Clip name** field of the top bar.
2. **Set 60 fps and 2 to 3 seconds.** Click the timing control of the timeline bar. In the panel **Clip timing**:
   - **Frame rate**: click the button **60**. Leave **Keep duration (rescale key times)** selected.
   - **Duration**: type a value from `2` to `3`. **Frames** follows (`151` for 2.5 s).
   - Choose **Extend or cut the timeline** to keep the motion as it is, or **Retime motion to fit** to stretch it.
   - Click **Apply**.
3. **Pose and key.** Press **2** (tab **Animate**).
   - Switch on **Auto Key** (the button with the tooltip "Automatically key a control when it is changed").
   - Pick a control in the SCENE list: **Wrestler A** or **Wrestler B**, then **Root**, **Pelvis**, **Chest**, **Head**,
     **Left Hand**, **Right Hand**, **Left Foot** or **Right Foot**.
   - Move the playhead to the frame of the pose. Drag the gizmo: **W** moves, **E** rotates.
   - **Key pose** (Shift+K) keys every control of the selected wrestler. **Key** (K) keys the selected control.
   - Remove keys you do not want: select them on the timeline and press **Delete**.
4. **Grips and mat pins.** Press **4** (tab **Contacts**). Under ADD click **Grip: left hand** or **Grip: right hand** for
   a hand that holds the opponent, and **L foot**, **R foot**, **L knee**, **R knee**, **L hand**, **R hand** for a part
   held on the mat. Set the start and end frame on the card of the contact.
5. **Branch boundary.** Put the playhead on the last frame at which the technique can still be stopped and click
   **Boundary** (Shift+M) in the timeline bar. Success and Fail clips of one move share every frame up to it.
6. **Check.** Press **6** (tab **Bake & Export**) and click **Validate and bake**. The VALIDATION REPORT must show no
   unreachable target and no contact that cannot be held.

A move can also be written as a text file. Copy a file of `moves/<family>/`, change the poses and run
`node tools/me.mjs check moves/<family>/<Id>.mjs`. The pose language is described in `tools/AUTHORING.md`, the rules
of the branch set in `tools/BRANCH_AUTHORING.md`. Section 7 shows how such a file enters the library.

## 5. Add the Anim Notifies

Press **7** (tab **Markers & Notifies**), section ANIM NOTIFIES.

1. Put the playhead on the frame and click **Notify** (N) for an instant notify, or **Notify state** (Shift+N) for a
   state of 10 frames. The notify appears on a NOTIFY row at the top of the timeline.
2. Click the notify to open its card. Set the name, the frame and the duration (**f**), the **Notify track**, the
   **Wrestler** (*All wrestlers* or one), and, when needed, the **Unreal class path (empty = named notify)** and the
   **Payload (JSON object)**.
3. Drag a notify on its row to move it. Drag the end of a state to change its duration.

The library uses these notifies. Keep them so that the game can treat all clips alike:

| Notify track | Name | Where |
| --- | --- | --- |
| `Phases` | `Phase_Setup` (state) | Frame 0 to the boundary |
| `Phases` | `Phase_FollowThrough`, `Phase_Defense` or `Phase_Scrap` (state) | The boundary to the last frame |
| `Windows` | `BranchWindow_A` (state, **Wrestler** = Wrestler A) | The frames in which A's player or NPC can decide the branch. Frame 0 to the boundary |
| `Windows` | `BranchWindow_B` (state, **Wrestler** = Wrestler B) | The same for B. It opens at 40 % of the setup and closes on the boundary |
| `Flow` | `Branch` | On the boundary frame |
| `Flow` | `Outcome_Success`, `Outcome_Fail`, `Outcome_ScrapSuccess`, `Outcome_ScrapFail`, `Outcome_Scrap`, `Outcome_Done` | 6 frames before the last frame. Payload: `{"series": "…", "entry": "…", "result": "…", "winner": "A", "winnerRole": "performer", "next": "Top / Down", "endsOn": "TOP"}` |
| `Events` | One per event, for example `Grip`, `LevelChange`, `Lift`, `Impact`, `Mat`, `Exposure`, `Control`, `Break`, `Fall`, `Whistle` | On the frame of the event |
| `Count` | `NearFall_Criteria` (state, **Wrestler** = All wrestlers) | Where the wrestler on the bottom is inside the near-fall criteria (high bridge or both elbows; one shoulder or the head on the mat and the other shoulder at 45 degrees or less; both shoulders within 4 inches of the mat). Payload: `{"count": "criteria", "bottom": "B"}` |
| `Count` | `Shoulders_Down` (state, **Wrestler** = All wrestlers) | Every frame on which both shoulders of the bottom wrestler are flat on the mat. Payload: `{"count": "down", "bottom": "B"}` |

A is the left character and performs the named technique. Success is A's (`"winner": "A"`), Fail is B's
(`"winner": "B"`). Where Fail and Success of a move lead to the same place, the winner ends on top.

The two response windows are notify states limited to one wrestler, so each lands only on that wrestler's sequence.
To move a window, drag the state or its end on the NOTIFY row; both must close on the boundary frame, because the
Success and the Fail clip are identical up to it. A move written as a text file can set its own windows with
`window: { A: [0, 20], B: [8, 20] }` (frames of the file, 30 per second).

A clip without a boundary that goes on to another clip (a continuation clip, such as the rungs of the near-fall ladder
in `Branch/Near-Pin/`) has both windows too: they open on its first frame and close where the clip can no longer be
answered (the `Settle` event of a rung; in a looping tie, 0.1 s before the end, so they reopen on every pass). Give
them the payload `{"window": "continuation", "wrestler": "A", "role":
"performer", "closes": "Settle", "next": "Near Fall 3 Points"}` (for B: `"wrestler": "B", "role": "opponent"`). In a
text file: `window: { A: [0, 60], B: [0, 60] }` on a `single`.

The `Count` states carry what the referee counts, not points: the game adds up uninterrupted `NearFall_Criteria`
time for near-fall points and uninterrupted `Shoulders_Down` time for the fall (1 s), across the seams of clips. Set
`"bottom"` to the wrestler on his back (A in a clip performed from underneath). No sequence other than a fall may show
the shoulders flat for 1 s in a row, across seams included. In a clip that leads into a ladder (a turn or a throw into
the near fall), add `"scored": false` to the `NearFall_Criteria` payload: the points start with the first rung. In a text file:
`count: { criteria: [[0, 75]], down: [[60, 75]] }`, or `down: 'auto'` to have the export measure the flat frames of each
sex (both shoulder joints at most 18 cm above the mat, 17 cm female), or per branch of a move
`count: { bottom: 'A', down: 'auto', S: {...}, F: {...} }`.

In Unreal the tracks arrive as `ME_Phases`, `ME_Windows`, `ME_Flow`, `ME_Events` and `ME_Count`.

## 6. Export into the proper folder

The folder is `Branch/<Series>/<Move>/<Sex>/`, with the names of the PNG (a `/` becomes `-`).

**With one command (recommended).**

1. Click **Save** in the top bar (Ctrl+S). The browser downloads `<Clip name>.motion.json`.
2. Run, with your own paths:

```powershell
node tools/branch.mjs bake "$env:USERPROFILE\Downloads\T_AnklePick_R_S.motion.json" --to "Single Leg Series/Ankle Pick Right Success" --sex Male
```

The command bakes at 60 fps, writes both FBX files, the notifies file and the project into
`Branch/Single Leg Series/Ankle Pick Right Success/Male/`, reports clips outside 2 to 3 s or without notifies, and
updates `Branch/INDEX.md`. Use `--sex Female` for a project made on `SK_Female.fbx`.

**From the editor.**

1. Press **6** (tab **Bake & Export**). Set **Sampling** to **Every frame (60 fps)**. The line below must read
   `Export: … frames · … s at 60 fps.` Set **Root space** to **Own actor origin (Unreal)** and leave **Root motion** off.
2. Click **Validate and bake**.
3. Click **Export FBX** in the top bar. The browser downloads `<clip>_fbx.zip`.
4. Unzip it into `Branch/<Series>/<Move>/Male/`. It holds one FBX per wrestler, `<clip>.notifies.json`,
   `motion_metadata.json`, `contacts.csv` and the project.

## 7. Add a move that was written as a text file

1. Put the file in `moves/<family>/<Id>.mjs`.
2. Name it in `tools/branch_tree.mjs`, in the series of the PNG.

Before:

```js
  {
    series: 'Snatch Series',
    entries: [
      ...lr((W, s) => [e(`Snatch Single ${W} Fail`, NEU, 'SnatchSingle', F, s), e(`Snatch Single ${W} Success`, TD, 'SnatchSingle', S, s)]),
      ...lr((W, s) => [e(`Knee Snatch ${W} Fail`, NEU, 'KneeSnatch', F, s), e(`Knee Snatch ${W} Success`, TD, 'KneeSnatch', S, s)]),
    ],
  },
```

After:

```js
  {
    series: 'Snatch Series',
    entries: [
      ...lr((W, s) => [e(`Snatch Single ${W} Fail`, NEU, 'SnatchSingle', F, s), e(`Snatch Single ${W} Success`, TD, 'SnatchSingle', S, s)]),
      ...lr((W, s) => [e(`Knee Snatch ${W} Fail`, NEU, 'KneeSnatch', F, s), e(`Knee Snatch ${W} Success`, TD, 'KneeSnatch', S, s)]),
      ...lr((W, s) => [e(`Ankle Pick ${W} Fail`, NEU, 'AnklePick', F, s), e(`Ankle Pick ${W} Success`, TD, 'AnklePick', S, s)]),
    ],
  },
```

`'AnklePick'` is the `id` of the file, `F` and `S` choose its Fail and Success clip, `NEU` and `TD` are the
parentheses of the PNG (Neutral, Top / Down), and `lr` makes the Left and the Right entry.

3. Export the entries. The command builds male and female, the left clip by mirroring, 60 fps and the notifies:

```powershell
node tools/branch.mjs export --only "Ankle Pick"
```

## 8. Rebuild the library

```powershell
node tools/branch.mjs export
```

This re-exports every entry from its source file (about 70 s for all 600 entries). A clip that was baked by hand into
the folder of an entry that has a source file is replaced by it, so keep hand-made projects in folders of their own.
`node tools/branch.mjs game` re-exports the game's own clips from `Existing/`.
