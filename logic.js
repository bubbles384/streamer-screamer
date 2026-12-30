/* Pure rules. No drawing, no input, no timers. Runs in the browser and in Node. */
(function (root) {
  'use strict';

  // Index order is also the tie-break order: up, right, down, left.
  var DIRS = [
    { name: 'U', dx: 0, dy: -1 },
    { name: 'R', dx: 1, dy: 0 },
    { name: 'D', dx: 0, dy: 1 },
    { name: 'L', dx: -1, dy: 0 }
  ];
  var NONE = -1;

  function parseLevel(def) {
    var h = def.map.length;
    var w = def.map[0].length;
    var level = {
      name: def.name, w: w, h: h, sealed: !!def.sealed,
      wall: [], start: NONE, exit: NONE, key: NONE, chasers: [], next: []
    };
    var i, d;
    for (var y = 0; y < h; y++) {
      if (def.map[y].length !== w) throw new Error(def.name + ': row ' + y + ' has the wrong width');
      for (var x = 0; x < w; x++) {
        var ch = def.map[y][x];
        i = y * w + x;
        level.wall.push(ch === '#');
        if (ch === 'S') level.start = i;
        else if (ch === 'E') level.exit = i;
        else if (ch === 'K') level.key = i;
        else if (ch === 'C') level.chasers.push(i);
        else if (ch !== '#' && ch !== '.') throw new Error(def.name + ': unknown tile "' + ch + '"');
      }
    }
    if (level.start === NONE || level.exit === NONE) throw new Error(def.name + ': needs S and E');

    // next[tile][dir] = neighbouring tile, or NONE for a wall or the map edge.
    for (i = 0; i < w * h; i++) {
      level.next.push([]);
      for (d = 0; d < 4; d++) {
        var nx = (i % w) + DIRS[d].dx;
        var ny = Math.floor(i / w) + DIRS[d].dy;
        var inside = nx >= 0 && ny >= 0 && nx < w && ny < h;
        level.next[i].push(inside && !level.wall[ny * w + nx] ? ny * w + nx : NONE);
      }
    }
    return level;
  }

  function initialState(level) {
    var arrows = [];
    for (var i = 0; i < level.w * level.h; i++) arrows.push(NONE);
    return {
      player: level.start,
      prev: NONE,               // tile I was on immediately before this one
      arrows: arrows,           // per tile: NONE or a direction index
      chasers: level.chasers.slice(),
      hasKey: level.key === NONE,
      status: 'playing',        // 'playing' | 'won' | 'lost'
      moves: 0
    };
  }

  // Steps from every tile to `target`, around walls only. Arrows don't matter here.
  function distancesTo(level, target) {
    var dist = [];
    for (var i = 0; i < level.w * level.h; i++) dist.push(Infinity);
    dist[target] = 0;
    var queue = [target];
    for (var q = 0; q < queue.length; q++) {
      for (var d = 0; d < 4; d++) {
        var n = level.next[queue[q]][d];
        if (n !== NONE && dist[n] === Infinity) {
          dist[n] = dist[queue[q]] + 1;
          queue.push(n);
        }
      }
    }
    return dist;
  }

  function chaserStep(level, arrows, dist, at) {
    if (arrows[at] !== NONE) return level.next[at][arrows[at]];
    for (var d = 0; d < 4; d++) {
      var n = level.next[at][d];
      if (n !== NONE && dist[n] === dist[at] - 1) return n;
    }
    return at; // no route to me at all
  }

  // The closed loop of arrow tiles that `tile` is part of, or null.
  // A tile that merely leads into a loop is not part of it.
  function loopAt(level, arrows, tile) {
    var path = [];
    var at = tile;
    while (arrows[at] !== NONE && path.length <= arrows.length) {
      path.push(at);
      at = level.next[at][arrows[at]];
      if (at === tile) return path;
    }
    return null;
  }

  function isExitOpen(level, state) {
    if (!level.sealed) return true;
    return state.chasers.every(function (c) { return loopAt(level, state.arrows, c) !== null; });
  }

  function atOpenExit(level, state) {
    return state.player === level.exit && state.hasKey && isExitOpen(level, state);
  }

  // Returns the next state, or the same object if the move uses no turn.
  function step(level, state, dir) {
    if (state.status !== 'playing') return state;
    var from = state.player;
    var to = level.next[from][dir];
    if (to === NONE) return state;

    var s = {
      player: to, prev: from, arrows: state.arrows, chasers: state.chasers,
      hasKey: state.hasKey || to === level.key, status: 'playing', moves: state.moves + 1
    };
    if (state.arrows[from] === NONE && to !== state.prev) {
      s.arrows = state.arrows.slice();
      s.arrows[from] = dir;
    }

    if (state.chasers.indexOf(to) !== -1) { s.status = 'lost'; return s; }
    if (atOpenExit(level, s)) { s.status = 'won'; return s; }

    var dist = distancesTo(level, to);
    s.chasers = state.chasers.map(function (c) { return chaserStep(level, s.arrows, dist, c); });
    if (s.chasers.indexOf(to) !== -1) s.status = 'lost';
    else if (atOpenExit(level, s)) s.status = 'won'; // exit opened under my feet
    return s;
  }

  // One play session: current state plus unlimited undo.
  function createGame(def) {
    var level = parseLevel(def);
    var history = [];
    var game = {
      level: level,
      state: initialState(level),
      move: function (dir) {
        var after = step(level, game.state, dir);
        if (after === game.state) return false;
        history.push(game.state);
        game.state = after;
        return true;
      },
      undo: function () {
        if (!history.length) return false;
        game.state = history.pop();
        return true;
      },
      restart: function () {
        history = [];
        game.state = initialState(level);
      }
    };
    return game;
  }

  function parseMoves(text) {
    return text.replace(/\s+/g, '').split('').map(function (c) {
      var d = 'URDL'.indexOf(c);
      if (d === -1) throw new Error('Unknown move "' + c + '"');
      return d;
    });
  }

  var api = {
    DIRS: DIRS, NONE: NONE, parseLevel: parseLevel, initialState: initialState,
    distancesTo: distancesTo, loopAt: loopAt, isExitOpen: isExitOpen,
    step: step, createGame: createGame, parseMoves: parseMoves
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof window !== 'undefined' ? window : this);
