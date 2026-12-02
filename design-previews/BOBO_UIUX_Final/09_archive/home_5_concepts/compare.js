(function () {
const C = [
 ['A · Cozy corner', 'Closest to the current Home: same order (status, room, today). Room is 300 px tall instead of about 200; BOBO 132 px; bubble sits beside the window and widens when it has 4+ buttons.',
  ['Lowest risk: the team already built this structure', 'Clear reading order: status, then BOBO, then tasks', 'Sticky-note quests are easy to scan and tap'],
  ['Least memorable of the five', 'A long bubble still covers the window and shelf', 'Room is a strip, so unlocks feel small'],
  'Low · mostly CSS and layout in the existing Home view', [3, 4, 4], 'Fits D26 (one room), F10 (locked outlines), F13 (window weather) as written.',
  'Room background (front wall + floor), window with curtains, side table with food tray, rug, floor lamp, shelf'],
 ['B · Full-bleed room', 'The room fills the screen. Name, HP, bell and watch float on top; quests live in a drawer that peeks above the nav and pulls up.',
  ['Most immersive: the room is the hero', 'Biggest BOBO (168 px): best for screenshots and the demo', 'Bubble has room to breathe'],
  ['Status chips over art need strong contrast', 'Quests are one tap further away (drawer)', 'Tall art must reflow at 360–430 px widths', 'Big empty wall unless the art fills it'],
  'Medium · new layout, drawer, safe-area handling, one tall background', [4, 3, 3], 'Fits the PRD. Check that the quests drawer still meets "3 daily quests" visibility (F06).',
  'Tall room background (about 1080 × 2340), bunting, curtains, plant, bed and picnic placed in depth'],
 ['C · Living objects', 'Each reminder has a home in the room: bowl = meal, cup = water, bed = rest, door = friends and hugs, window = watch weather. Due objects sparkle. BOBO speaks in a game-style dialogue box under the room.',
  ['Reminders feel like play: drag the bowl to BOBO', 'The dialogue box never covers the art', 'Every object explains itself (small labels)', 'Strong demo moment'],
  ['More rules to learn: needs labels and the hint line', 'Small pixel objects need 44 px hit areas around them', 'Dialogue box pushes the quests lower'],
  'Medium–high · object states (idle / due / done), drag and tap handlers, more art', [4, 4, 3], 'Fits the PRD; drag-to-feed already exists. The door must not imply friends see private data (it only carries hugs).',
  'Deeper room with perspective side walls, food bowl (empty / full), cup, door with mail slot, letter, stool, all with "due" glow versions'],
 ['D · Dollhouse island', 'BOBO\'s room is a cut-away house on a small island, in the same style as the Friends V8 island. The bubble floats above the roof; tasks sit below.',
  ['One world: Home and Friends look like the same place', 'Most shareable picture of the five', 'Sky and clouds give motion without clutter'],
  ['BOBO is smaller (120 px)', 'Weather in the sky could be confused with the window weather; the window stays the stress signal (F13)', 'Vertical space is tight with 4 buttons'],
  'Medium · one large island-house asset plus sky variants; layout is simple', [5, 3, 3], 'Fits D26 (still one room). Sky outside must not show the stress score; keep that in the window tag.',
  'Island house cut-away (about 1080 × 1080, same style as island_page_a), sky gradients for day / evening / night, clouds'],
 ['E · Polaroid & journal', 'The room is a framed photo with tape; BOBO\'s line is the handwritten caption. The day is a notebook page with quests and one-tap mood faces.',
  ['Calmest and most readable', 'Mood check-in is one tap on the page', 'Links naturally to Memories (photos, journal)'],
  ['Room and BOBO are small; feels less alive', 'Handwriting font is harder to read at small sizes', 'Less to share'],
  'Low–medium · simple layout; handwriting font must pass contrast and size checks', [2, 4, 4], 'Fits the PRD. The mood faces on the page reuse the F08 tiles (18, 09, 23, 25, 28, 27).',
  'Square room scene, paper and tape textures'],
];
const tot = s => s[0] + s[1] + s[2];
document.getElementById('compare').innerHTML =
 '<h2 style="font-size:22px;margin-bottom:6px">Side-by-side comparison</h2><p class="small">You choose; I have not picked one. Scores are my internal estimates against the Santai criteria (viral potential, practical functionality, clarity and UX), not official results. A mix is possible, for example C\'s objects inside A\'s layout.</p>' +
 '<div style="overflow:auto"><table><tr><th>Concept</th><th>What changes</th><th>Advantages</th><th>Disadvantages</th><th>Difficulty</th><th>Viral</th><th>Function</th><th>Clarity</th><th>Total</th><th>PRD fit</th><th>AI art needed</th></tr>' +
 C.map(c => '<tr><td><b>' + c[0] + '</b></td><td>' + c[1] + '</td><td><ul style="margin:0;padding-left:16px">' + c[2].map(x => '<li>' + x + '</li>').join('') + '</ul></td><td><ul style="margin:0;padding-left:16px">' + c[3].map(x => '<li>' + x + '</li>').join('') + '</ul></td><td>' + c[4] + '</td><td>' + c[5][0] + '/5</td><td>' + c[5][1] + '/5</td><td>' + c[5][2] + '/5</td><td><b>' + tot(c[5]) + '/15</b></td><td>' + c[6] + '</td><td>' + c[7] + '</td></tr>').join('') + '</table></div>' +
 '<h3 style="margin:14px 0 6px">Kept in every concept</h3><ul style="margin:0;padding-left:18px;line-height:1.55;font-size:13.5px">' +
 ['The approved emotion and context resolver: same face, line and buttons on every concept, one context per bubble', 'Name, level, growth bar, HP bar with revive stars, reminder bell with count, watch button, Need help (music where space allows)', 'Window weather with the "watch score · demo" tag (F13)', 'Room unlocks: dashed outline with a lock and how to unlock (F10): picnic blanket after a meal, cozy bedroom after a rest', 'Drag (or tap) food to feed BOBO; tap BOBO for a random shy / surprised / wink reaction', '3 daily quests, hug count, Check in, Log, Weather report (opens Body)', 'Day, evening and night lighting; quiet hours show BOBO asleep with no prompts', 'Reduced motion stops clouds, rain, sparkles, steam, zzz and BOBO\'s movement', 'Original BOBO sprites only, never redrawn'].map(x => '<li>' + x + '</li>').join('') + '</ul>' +
 '<h3 style="margin:14px 0 6px">Limits of this preview</h3><ul style="margin:0;padding-left:18px;line-height:1.55;font-size:13.5px"><li>Room art is pixel art I drew in code for this preview. The AI art could not be loaded here: this workspace blocks Canva\'s image server. The last column lists what to generate for whichever concept you pick.</li><li>Phones are 360 px wide. I\'ll check 390 and 430 px once you pick a direction.</li><li>Everything is simulated: HP, quests, hugs, watch data and the reminder flows. Nothing here changes the app, the repo or the official canvas.</li></ul>';
})();
