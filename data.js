/* GymFlow — exercise library, splits, goals and cardio sessions.
   Edit this file to change your program. */

const EXERCISES = {
  flatBB:     { name: 'Flat Barbell Bench Press',     anim: 'benchBB',    type: 'compound',  muscles: 'Chest · Triceps · Front delts', cue: 'Shoulder blades pinned, bar to mid-chest, drive through your feet.' },
  inclineBB:  { name: 'Incline Barbell Bench Press',  anim: 'inclineBB',  type: 'compound',  muscles: 'Upper chest · Front delts',     cue: 'Bench at 30–45°, bar to upper chest, elbows ~45° from torso.' },
  flatDB:     { name: 'Flat Dumbbell Bench Press',    anim: 'benchDB',    type: 'compound',  muscles: 'Chest · Triceps',               cue: 'Deep stretch at the bottom, press up and slightly in.' },
  inclineDB:  { name: 'Incline Dumbbell Bench Press', anim: 'inclineDB',  type: 'compound',  muscles: 'Upper chest · Front delts',     cue: 'Control the descent, keep wrists stacked over elbows.' },
  plateChest: { name: 'Plate-Loaded Chest Press (Incline / Decline)', anim: 'plateChest', type: 'compound', muscles: 'Chest · Triceps', cue: 'Alternate incline and decline handles week to week.' },
  cableFly:   { name: 'Cable Chest Flies',            anim: 'fly',        type: 'accessory', muscles: 'Chest',                         cue: 'Soft elbows, hug a tree, squeeze hands together.' },
  ezCurl:     { name: 'EZ Bar Bicep Curls',           anim: 'curlEZ',     type: 'accessory', muscles: 'Biceps',                        cue: 'Elbows pinned to your sides, no hip swing.' },
  skull:      { name: 'EZ Bar Skull Crushers',        anim: 'skull',      type: 'accessory', muscles: 'Triceps',                       cue: 'Upper arms still, lower bar toward forehead, extend.' },
  rowBB:      { name: 'Barbell Row',                  anim: 'rowBB',      type: 'compound',  muscles: 'Lats · Mid back · Rear delts',  cue: 'Hinge ~45°, flat back, pull bar to your belly button.' },
  rowCable:   { name: 'Cable Rows',                   anim: 'rowCable',   type: 'compound',  muscles: 'Mid back · Lats',               cue: 'Chest tall, drive elbows back, squeeze shoulder blades.' },
  pulldown:   { name: 'Cable Lat Pulldown',           anim: 'pulldown',   type: 'compound',  muscles: 'Lats · Biceps',                 cue: 'Pull bar to upper chest, elbows down and back.' },
  tricepPD:   { name: 'Tricep Pulldown',              anim: 'tricepPD',   type: 'accessory', muscles: 'Triceps',                       cue: 'Elbows locked at your sides, full lockout at the bottom.' },
  dbCurl:     { name: 'Alternating Dumbbell Curls',   anim: 'curlAlt',    type: 'accessory', muscles: 'Biceps · Forearms',             cue: 'Rotate palm up as you curl, alternate arms each rep.' },
  military:   { name: 'Smith Machine Military Press', anim: 'military',   type: 'compound',  muscles: 'Shoulders · Triceps',           cue: 'Bar from chin to lockout, core braced, no back arch.' },
  squat:      { name: 'Barbell Back Squat',           anim: 'squat',      type: 'compound',  muscles: 'Quads · Glutes · Core',         cue: 'Brace, sit between your heels, knees track over toes.' },
  legPress:   { name: 'Machine Leg Press',            anim: 'legPress',   type: 'compound',  muscles: 'Quads · Glutes',                cue: 'Lower until hips start to curl, never lock knees hard.' },
  legExt:     { name: 'Leg Extensions',               anim: 'legExt',     type: 'accessory', muscles: 'Quads',                         cue: 'Pause and squeeze at the top, slow lowering.' },
  hamCurl:    { name: 'Hamstring Curl Machine',       anim: 'hamCurl',    type: 'accessory', muscles: 'Hamstrings',                    cue: 'Hips pressed down, curl fully, 2–3 s on the way down.' },
  frontSquat: { name: 'Plate-Loaded Front Squat Machine', anim: 'frontSquat', type: 'compound', muscles: 'Quads · Glutes',            cue: 'Upright torso, full depth, drive through mid-foot.' },
  lateral:    { name: 'Lateral Shoulder Raises',      anim: 'lateral',    type: 'accessory', muscles: 'Side delts',                    cue: 'Lead with elbows, stop at shoulder height.' },
  pullup:     { name: 'Pull-ups / Chin-ups',          anim: 'pullup',     type: 'compound',  muscles: 'Lats · Biceps',                 cue: 'Alternate grips by set. Dead hang to chin over bar.', bodyweight: true },
  crunch:     { name: 'Weighted Machine Crunches',    anim: 'crunch',     type: 'accessory', muscles: 'Abs',                           cue: 'Curl ribs toward hips — don\'t pull with the arms.' },
};

/* Goals change sets / reps / rest. Compounds vs accessories get different schemes. */
const GOALS = {
  strength:    { label: 'Strength',    blurb: 'Heavy, low reps, long rest',
    compound: { sets: 5, reps: '3–5',   rest: 180 }, accessory: { sets: 3, reps: '6–8',   rest: 120 } },
  hypertrophy: { label: 'Hypertrophy', blurb: 'Moderate load, muscle growth',
    compound: { sets: 4, reps: '6–10',  rest: 120 }, accessory: { sets: 3, reps: '10–15', rest: 75 } },
  endurance:   { label: 'Endurance',   blurb: 'Lighter, high reps, short rest',
    compound: { sets: 3, reps: '12–15', rest: 60 },  accessory: { sets: 3, reps: '15–20', rest: 45 } },
};

/* Splits. Arrays inside a day = superset (do back-to-back, rest after the pair). */
const SPLITS = {
  ul: { name: 'Upper / Lower', tag: '4 days', desc: 'Two upper and two lower sessions a week.', days: [
    { name: 'Upper A', focus: 'Horizontal push & pull', list: ['flatBB', 'rowBB', 'inclineDB', 'pulldown', 'lateral', 'ezCurl', 'tricepPD'] },
    { name: 'Lower A', focus: 'Squat focus',            list: ['squat', 'legPress', 'hamCurl', 'legExt', 'crunch'] },
    { name: 'Upper B', focus: 'Incline & vertical',     list: ['inclineBB', 'pullup', 'flatDB', 'rowCable', 'military', 'dbCurl', 'skull'] },
    { name: 'Lower B', focus: 'Machine quad focus',     list: ['frontSquat', 'legPress', 'hamCurl', 'legExt', 'crunch'] },
  ]},
  ppl: { name: 'Push / Pull / Legs', tag: '3–6 days', desc: 'Run once or twice through per week.', days: [
    { name: 'Push', focus: 'Chest · Shoulders · Triceps', list: ['flatBB', 'inclineDB', 'military', 'cableFly', 'lateral', 'tricepPD', 'skull'] },
    { name: 'Pull', focus: 'Back · Biceps',               list: ['pullup', 'rowBB', 'pulldown', 'rowCable', 'ezCurl', 'dbCurl'] },
    { name: 'Legs', focus: 'Quads · Hams · Core',         list: ['squat', 'legPress', 'frontSquat', 'legExt', 'hamCurl', 'crunch'] },
  ]},
  arnold: { name: 'Arnold Split', tag: '3–6 days', desc: 'Chest/back supersets, shoulders/arms, legs.', days: [
    { name: 'Chest & Back',     focus: 'Antagonist supersets', list: [['flatBB', 'pullup'], ['inclineBB', 'rowBB'], ['plateChest', 'pulldown'], ['cableFly', 'rowCable']] },
    { name: 'Shoulders & Arms', focus: 'Delts · Bis · Tris',   list: ['military', 'lateral', ['ezCurl', 'skull'], ['dbCurl', 'tricepPD'], 'crunch'] },
    { name: 'Legs',             focus: 'Quads · Hams · Core',  list: ['squat', 'frontSquat', 'legPress', 'legExt', 'hamCurl', 'crunch'] },
  ]},
};

/* Cardio. Segments: [label, minutes, speed mph, incline %].
   Run intervals are a progression: move up a level after two sessions
   where you finish every interval feeling ≤ 8/10 effort. */
const warm = ['Warm-up walk', 5, 3.5, 1];
const cool = ['Cool-down walk', 5, 3.5, 0];
function repeat(n, work, rec) { const out = []; for (let i = 1; i <= n; i++) { out.push([`${work[0]} ${i}/${n}`, ...work.slice(1)]); if (i < n) out.push(rec); } return out; }

const CARDIO = [
  { id: 'walkL', group: 'Incline Walk', name: 'Light',    anim: 'walk', intensity: 1, desc: '3.5 mph · 6.0% incline', flexible: true, segments: [['Incline walk', 30, 3.5, 6.0]] },
  { id: 'walkM', group: 'Incline Walk', name: 'Moderate', anim: 'walk', intensity: 2, desc: '3.5 mph · 7.0% incline', flexible: true, segments: [['Incline walk', 35, 3.5, 7.0]] },
  { id: 'walkH', group: 'Incline Walk', name: 'Hard',     anim: 'walk', intensity: 3, desc: '3.5 mph · 8.0% incline', flexible: true, segments: [['Incline walk', 40, 3.5, 8.0]] },

  { id: 'runEasy',  group: 'Run', name: 'Easy Run',  anim: 'run', intensity: 1, desc: '20 min steady at 6.0 mph',
    segments: [warm, ['Steady run', 20, 6.0, 0], cool] },
  { id: 'runTempo', group: 'Run', name: 'Tempo Run', anim: 'run', intensity: 2, desc: '5 min easy → 15 min at 7.0 mph',
    segments: [warm, ['Easy run', 5, 6.0, 0], ['Tempo', 15, 7.0, 0], cool] },

  { id: 'int1', group: 'Intense Intervals', name: 'Level 1', anim: 'run', intensity: 3, desc: '6 × 1 min @ 9.0 · walk recovery',
    segments: [warm, ['Easy run', 3, 6.0, 0], ...repeat(6, ['Sprint', 1, 9.0, 0], ['Recover (walk)', 2, 3.5, 0]), cool] },
  { id: 'int2', group: 'Intense Intervals', name: 'Level 2', anim: 'run', intensity: 3, desc: '8 × 1 min @ 9.0 · jog recovery',
    segments: [warm, ['Easy run', 3, 6.0, 0], ...repeat(8, ['Sprint', 1, 9.0, 0], ['Recover (jog)', 1.5, 6.0, 0]), cool] },
  { id: 'int3', group: 'Intense Intervals', name: 'Level 3', anim: 'run', intensity: 3, desc: '5 × 2 min @ 9.0 · jog recovery',
    segments: [warm, ['Easy run', 3, 6.0, 0], ...repeat(5, ['Sprint', 2, 9.0, 0], ['Recover (jog)', 2, 6.0, 0]), cool] },
  { id: 'int4', group: 'Intense Intervals', name: 'Level 4', anim: 'run', intensity: 3, desc: '3 × 4 min @ 7.0 + 4 × 1 min @ 9.0',
    segments: [warm, ['Easy run', 3, 6.0, 0], ...repeat(3, ['Tempo block', 4, 7.0, 0], ['Recover (jog)', 2, 6.0, 0]), ['Recover (jog)', 2, 6.0, 0], ...repeat(4, ['Sprint', 1, 9.0, 0], ['Recover (jog)', 1.5, 6.0, 0]), cool] },
];
