import { C, e, g, l, p, r, svg } from './svg.mjs';

/** A tall, narrow, unfinished figure. Drawn in a 100 x 390 box with its feet at (50, 390). */
function body(mouth = 1, lean = 0) {
  const dark = '#06080C';
  const shape = p('M50 6Q70 8 69 38Q68 62 58 72L60 84Q84 92 84 116L90 236Q92 262 84 282Q78 262 80 238L70 142L72 250L66 388L54 388L50 262L46 388L34 388L28 250L30 142L20 238Q22 262 16 282Q8 262 10 236L16 116Q16 92 40 84L42 72Q32 62 31 38Q30 8 50 6Z', dark);
  const rim = l('M68 30Q69 60 58 72L60 84Q83 92 84 116L90 236Q92 262 84 282', C.hush, 2.4, 'opacity=".75"') + l('M70 150L71 250L66 384', C.hush, 1.6, 'opacity=".4"');
  const face = e(50, 36, 13, 17, '#262D31', 'opacity=".55"') + e(44, 30, 6, 4, '#0A0D11', 'opacity=".8"') + e(57, 30, 6, 4, '#0A0D11', 'opacity=".8"') + e(50, 50 + mouth * 2, 3.6 + mouth, 4 + mouth * 4, '#000') + e(50, 50 + mouth * 2, 4.4 + mouth, 5 + mouth * 4, 'none', `stroke="${C.hush}" stroke-width="1" opacity=".55"`);
  return g(g(shape, 'filter="url(#char)"') + g(shape, 'opacity=".75"') + g(rim, 'filter="url(#soft)"') + g(rim, 'opacity=".55"') + g(face, 'filter="url(#soft)"') + e(50, 50 + mouth * 2, 3 + mouth, 3 + mouth * 4, '#000'), `transform="rotate(${lean} 50 390)"`);
}
const place = (x, y, scale, art, extra = '') => g(art, `transform="translate(${x} ${y}) scale(${scale})" ${extra}`);
const clip = (w, h, inset, rx = 6) => `<clipPath id="c">${r(inset, inset, w - inset * 2, h - inset * 2, '#fff', rx)}</clipPath>`;
const inside = (w, h, inset, art) => svg(w, h, g(art, 'clip-path="url(#c)"'), { finish: null, defs: clip(w, h, inset) });

function scream(t) {
  const jaw = 20 + t * 62;
  const head = p(`M250 ${70 - t * 20}Q306 ${30 - t * 22} 356 ${62 - t * 18}Q392 100 372 ${150 + jaw * 0.5}Q350 ${190 + jaw * 0.8} 312 ${192 + jaw * 0.8}Q268 ${186 + jaw * 0.7} 250 ${150 + jaw * 0.5}Q230 110 250 ${70 - t * 20}Z`, '#07090D');
  const shoulders = p('M180 290Q196 214 268 190L360 190Q440 206 486 290Z', '#07090D');
  const rim = l(`M356 ${62 - t * 18}Q392 100 372 ${150 + jaw * 0.5}Q350 ${190 + jaw * 0.8} 320 ${192 + jaw * 0.8}`, C.hush, 4);
  const mouth = e(311, 138 + jaw * 0.5, 17 + t * 15, jaw * 0.72, '#000', `stroke="${C.hush}" stroke-width="2.2" stroke-opacity=".7"`);
  const sockets = e(284, 92 - t * 12, 15, 9, '#20272B') + e(338, 92 - t * 12, 15, 9, '#20272B');
  const arms = l(`M210 280Q${190 - t * 60} ${210 - t * 30} ${150 - t * 70} ${236 - t * 10}`, '#07090D', 20) + l(`M${150 - t * 70} ${236 - t * 10}l-22 10m22 -10l-18 20m18 -20l-6 24`, '#07090D', 6);
  return svg(480, 270, g(shoulders + arms + head, 'filter="url(#char)"') + g(shoulders + head, 'opacity=".8"') + g(rim + sockets, 'filter="url(#soft)"') + g(mouth, 'filter="url(#char)"') + mouth, { finish: null });
}

export const hushArt = {
  CHR_HUSH_MIRROR: [inside(140, 180, 9, r(0, 0, 140, 180, '#4A6466', 0, 'opacity=".7"') + place(8, 24, 1.25, body(1)))],
  CHR_HUSH_WINDOW: [inside(200, 180, 11, r(0, 0, 200, 180, '#33415F', 0, 'opacity=".9"') + place(44, -70, 1.2, body(1)) + e(32, 130, 11, 14, '#0A0E12') + l('M30 128l-9 -19m11 19l-4 -24m7 24l2 -23m1 24l8 -17', '#0A0E12', 5))],
  CHR_HUSH_TV: [inside(240, 150, 10, r(0, 0, 240, 150, '#3A4650', 0, 'opacity=".9"') + p('M62 150L70 96Q118 84 168 96L176 150Z', '#232C36') + place(72, 22, 0.96, body(0.7)) + l('M104 122L72 146M134 122L166 146', '#07090D', 13))],
  CHR_HUSH_WEBCAM: [svg(480, 270, place(366, 40, 0.98, body(1, -2)), { finish: null })],
  CHR_HUSH_SCREAM: [0, 0.4, 0.8, 1].map(scream),
  CHR_HUSH_STUDIO: [svg(256, 400, place(66, 8, 1, body(1.4)).replace('scale(1)', 'scale(1.24 1)'), { finish: null })],
};
