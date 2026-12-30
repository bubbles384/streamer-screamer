/* Node only: node test.js */
'use strict';
const assert = require('assert');
const L = require('./logic.js');
const LEVELS = require('./levels.js');

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok    ' + name); }
  catch (e) { failed++; console.log('  FAIL  ' + name + '\n        ' + String(e.message).replace(/\n/g, '\n        ')); }
}
const [U, R, D] = [0, 1, 2];
const xy = (g, i) => [i % g.level.w, Math.floor(i / g.level.w)];
const at = (g, x, y) => y * g.level.w + x;
const make = (map, sealed) => L.createGame({ name: 'test', map, sealed });
// Plays moves; every one must use a turn. Returns the status after each move.
function play(g, text) {
  return L.parseMoves(text).map((d, i) => {
    assert.ok(g.move(d), 'move ' + (i + 1) + ' was not accepted');
    return g.state.status;
  });
}
const level1 = () => L.createGame(LEVELS[0]);

console.log('Required');
test('U R D L D R D D D D U U U R R R R wins on move 17, not before', () => {
  const g = level1();
  const st = play(g, 'U R D L D R D D D D U U U R R R R');
  assert.strictEqual(st.length, 17);
  assert.ok(st.slice(0, 16).every(s => s === 'playing'), st.join(' '));
  assert.strictEqual(st[16], 'won');
});
test('...and after move 4 the chaser is in a 4-tile loop', () => {
  const g = level1();
  play(g, 'U R D');
  assert.strictEqual(L.loopAt(g.level, g.state.arrows, g.state.chasers[0]), null, 'looped too early');
  play(g, 'L');
  const loop = L.loopAt(g.level, g.state.arrows, g.state.chasers[0]);
  assert.ok(loop, 'no loop');
  assert.strictEqual(loop.length, 4);
});
test('D D R D D D U U loses on move 8, not before', () => {
  const st = play(level1(), 'D D R D D D U U');
  assert.strictEqual(st.length, 8);
  assert.ok(st.slice(0, 7).every(s => s === 'playing'), st.join(' '));
  assert.strictEqual(st[7], 'lost');
});
test('U D creates no loop', () => {
  const g = level1();
  play(g, 'U D');
  g.state.arrows.forEach((_, i) => assert.strictEqual(L.loopAt(g.level, g.state.arrows, i), null));
  assert.strictEqual(g.state.arrows[at(g, 3, 3)], U);
  assert.strictEqual(g.state.arrows[at(g, 3, 2)], L.NONE);
});

console.log('Rule by rule');
test('1: walking into a wall uses no turn and no undo step', () => {
  const g = make(['#####', '#S.C#', '#..E#', '#####']);
  const before = g.state;
  assert.strictEqual(g.move(U), false);
  assert.strictEqual(g.state, before);
  assert.strictEqual(g.undo(), false);
});
test('2: the first arrow is permanent', () => {
  const g = level1();
  play(g, 'U R D L D'); // leaves the start tile up, later down
  assert.strictEqual(g.state.arrows[at(g, 3, 3)], U);
});
test('2: only an immediate step back is exempt', () => {
  const g = make(['#####', '#...#', '#S.E#', '#####']); // no chaser
  play(g, 'U D');
  assert.strictEqual(g.state.arrows[at(g, 1, 1)], L.NONE);
  play(g, 'U R'); // the second visit to 1,1 leaves sideways, so it stores
  assert.strictEqual(g.state.arrows[at(g, 1, 1)], R);
});
test('3: ties go up, right, down, left', () => {
  // Chaser below-left of me: up and right are equally short.
  let g = make(['######', '#...S#', '#....#', '#C..E#', '######']);
  play(g, 'L');
  assert.deepStrictEqual(xy(g, g.state.chasers[0]), [1, 2]);
  // Chaser above-left of me: right and down are equally short.
  g = level1();
  play(g, 'U');
  assert.deepStrictEqual(xy(g, g.state.chasers[0]), [2, 1]);
  // Chaser above-right of me: down and left are equally short.
  g = make(['######', '#...C#', '#....#', '#S..E#', '######']);
  play(g, 'R');
  assert.deepStrictEqual(xy(g, g.state.chasers[0]), [4, 2]);
});
test('3: a chaser obeys an arrow even when it leads away from me', () => {
  const g = level1();
  play(g, 'U R D L D'); // chaser on 4,2 (down) goes to 4,3 (left), then 3,3 (up)
  assert.deepStrictEqual(xy(g, g.state.chasers[0]), [4, 3]);
  play(g, 'D');
  assert.deepStrictEqual(xy(g, g.state.chasers[0]), [3, 3]);
  play(g, 'R'); // 3,6 is wall, so sidestep
  assert.deepStrictEqual(xy(g, g.state.chasers[0]), [3, 2]); // up, away from me
});
test('4: stepping onto a chaser loses', () => {
  const g = make(['#####', '#SC.E', '#####']);
  play(g, 'R');
  assert.strictEqual(g.state.status, 'lost');
});
test('4: nothing moves after a loss', () => {
  const g = make(['#####', '#SC.E', '#####']);
  play(g, 'R');
  assert.strictEqual(g.move(R), false);
});
test('5: the exit does nothing without the key', () => {
  const g = make(['######', '#KSE.#', '######']);
  play(g, 'R');
  assert.strictEqual(g.state.status, 'playing');
  play(g, 'L L R R');
  assert.strictEqual(g.state.status, 'won');
});
test('6: a sealed exit is shut until the chaser is looped, then open', () => {
  const def = Object.assign({}, LEVELS[0], { sealed: true });
  const g = L.createGame(def);
  assert.strictEqual(L.isExitOpen(g.level, g.state), false);
  play(g, 'U R D');
  assert.strictEqual(L.isExitOpen(g.level, g.state), false);
  play(g, 'L');
  assert.strictEqual(L.isExitOpen(g.level, g.state), true);
  play(g, 'D R D D D D U U U R R R R');
  assert.strictEqual(g.state.status, 'won');
});
test('6: a tail leading into a loop does not count as looped', () => {
  const g = make(['######', '#....#', '#S..E#', '######']);
  play(g, 'R U R D L'); // tail at 1,2 joins the loop at 2,2
  assert.strictEqual(L.loopAt(g.level, g.state.arrows, at(g, 1, 2)), null);
  assert.strictEqual(L.loopAt(g.level, g.state.arrows, at(g, 2, 2)).length, 4);
});
test('7: undo retraces every state exactly, all the way back', () => {
  for (const line of ['U R D L D R D D D D U U U R R R R', 'D D R D D D U U']) {
    const g = level1();
    const seen = [JSON.stringify(g.state)];
    L.parseMoves(line).forEach(d => { g.move(d); seen.push(JSON.stringify(g.state)); });
    while (seen.length > 1) {
      assert.strictEqual(JSON.stringify(g.state), seen.pop());
      assert.ok(g.undo());
    }
    assert.strictEqual(JSON.stringify(g.state), seen[0]);
    assert.strictEqual(g.undo(), false);
  }
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
