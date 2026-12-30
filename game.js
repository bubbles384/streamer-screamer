/* Phase 1: a deliberately plain Level 1, for checking the rules by hand. */
(function () {
  'use strict';
  var L = window.Logic;
  var game = L.createGame(window.LEVELS[0]);
  var canvas = document.getElementById('board');
  var ctx = canvas.getContext('2d');
  var statusEl = document.getElementById('status');
  var TILE = 1;

  function resize() {
    var fit = Math.min((document.documentElement.clientWidth - 24) / game.level.w, (document.documentElement.clientHeight - 200) / game.level.h);
    TILE = Math.max(24, Math.min(60, Math.floor(fit)));
    var dpr = window.devicePixelRatio || 1;
    canvas.style.width = TILE * game.level.w + 'px';
    canvas.style.height = TILE * game.level.h + 'px';
    canvas.width = TILE * game.level.w * dpr;
    canvas.height = TILE * game.level.h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function centre(i) {
    return { x: (i % game.level.w + 0.5) * TILE, y: (Math.floor(i / game.level.w) + 0.5) * TILE };
  }

  function label(i, text, colour) {
    var c = centre(i);
    ctx.fillStyle = colour;
    ctx.font = '600 ' + Math.round(TILE * 0.26) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, c.x, c.y);
  }

  function arrow(i, dir) {
    var c = centre(i);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(dir * Math.PI / 2); // 0 = up, clockwise
    ctx.strokeStyle = '#8fb8d8';
    ctx.lineWidth = Math.max(2, TILE * 0.06);
    ctx.beginPath();
    ctx.moveTo(0, TILE * 0.32); ctx.lineTo(0, -TILE * 0.32);
    ctx.moveTo(-TILE * 0.18, -TILE * 0.14); ctx.lineTo(0, -TILE * 0.32); ctx.lineTo(TILE * 0.18, -TILE * 0.14);
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    var level = game.level, s = game.state, i, c;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (i = 0; i < level.wall.length; i++) {
      c = centre(i);
      ctx.fillStyle = level.wall[i] ? '#1b1e23' : '#30353e';
      ctx.fillRect(c.x - TILE / 2 + 1, c.y - TILE / 2 + 1, TILE - 2, TILE - 2);
    }
    label(level.exit, 'EXIT', '#9fd8a4');
    if (!s.hasKey) label(level.key, 'KEY', '#f0d070');
    for (i = 0; i < s.arrows.length; i++) if (s.arrows[i] !== L.NONE) arrow(i, s.arrows[i]);

    // Me: filled circle. Chaser: filled square, or a hollow square once looped.
    s.chasers.forEach(function (tile) {
      c = centre(tile);
      var r = TILE * 0.27;
      ctx.fillStyle = ctx.strokeStyle = '#e0705c';
      ctx.lineWidth = TILE * 0.08;
      if (L.loopAt(level, s.arrows, tile)) ctx.strokeRect(c.x - r, c.y - r, r * 2, r * 2);
      else ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    });
    c = centre(s.player);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(c.x, c.y, TILE * 0.24, 0, Math.PI * 2); ctx.fill();

    statusEl.textContent =
      s.status === 'won' ? 'You got out in ' + s.moves + ' moves.' :
      s.status === 'lost' ? 'Caught on move ' + s.moves + '. Undo or restart.' :
      'Moves: ' + s.moves + (s.hasKey ? '. You have the key.' : '');
  }

  function undo() { game.undo(); draw(); }
  function restart() { game.restart(); draw(); }

  var KEYS = {
    ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3,
    KeyW: 0, KeyD: 1, KeyS: 2, KeyA: 3
  };
  addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code in KEYS) {
      e.preventDefault();
      if (!e.repeat) { game.move(KEYS[e.code]); draw(); }
    } else if (e.key.toLowerCase() === 'z') undo();
    else if (e.key.toLowerCase() === 'r') restart();
  });
  document.getElementById('undo').onclick = undo;
  document.getElementById('restart').onclick = restart;
  addEventListener('resize', resize);
  resize();
})();
