/* # wall, S me, C chaser, K key, E exit, . floor. sealed: exit needs every chaser looped. */
(function (root) {
  'use strict';
  var LEVELS = [
    {
      name: 'Level 1',
      sealed: false,
      map: [
        '#########',
        '#C......#',
        '#.......#',
        '#..S....#',
        '#.......#',
        '#.......E',
        '####.####',
        '####.####',
        '####K####'
      ]
    }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
  else root.LEVELS = LEVELS;
})(typeof window !== 'undefined' ? window : this);
