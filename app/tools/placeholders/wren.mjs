import { C, e, g, l, many, p, r, svg } from './svg.mjs';

const RAD = Math.PI / 180;
/** Angle 0 points down and positive swings towards the way she faces (right). */
const reach = ([x, y], angle, length) => [x + Math.sin(angle * RAD) * length, y + Math.cos(angle * RAD) * length];
const line = (...points) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
const THIGH = 60, SHIN = 58, UPPER = 42, FORE = 38, FLOOR = 279;

const BASE = { lean: 3, legs: [[-5, -7], [6, 2]], arms: [[-8, 4], [8, 18]], head: 0, back: false, scared: false, mouth: 0, seated: false, headset: false, shift: 0 };

function figure(options) {
  const pose = { ...BASE, ...options };
  const feet = pose.legs.map(([thigh, shin]) => Math.cos(thigh * RAD) * THIGH + Math.cos(shin * RAD) * SHIN);
  const hip = [(pose.seated ? 84 : 94) + pose.shift, FLOOR - Math.max(...feet)];
  const shoulder = reach(hip, 180 - pose.lean, 80);
  const neck = reach(hip, 180 - pose.lean, 92);
  const head = reach(neck, 180 - pose.lean - pose.head, 25);
  const leg = ([thigh, shin], colour, sock) => {
    const knee = reach(hip, thigh, THIGH), ankle = reach(knee, shin, SHIN);
    return l(line(hip, knee, ankle), colour, 18) + l(line(reach(ankle, shin, -10), ankle), sock, 14) + e(ankle[0] + 7, ankle[1] + 2, 13, 6, sock);
  };
  const arm = ([upper, fore], colour) => {
    const elbow = reach(shoulder, upper, UPPER), hand = reach(elbow, fore, FORE);
    return e(...hand, 7, 7, C.skin) + l(line(shoulder, elbow, reach(elbow, fore, FORE - 7)), colour, 16);
  };
  const hem = reach(hip, 180 - pose.lean, pose.seated ? -8 : -24);
  const torso = l(line(shoulder, hem), C.cardigan, 46) + l(line([shoulder[0] + 15, shoulder[1]], [hem[0] + 15, hem[1] - 10]), C.tee, 10)
    + l(line([shoulder[0] + 9, shoulder[1] - 6], [hem[0] + 9, hem[1] + 6]), C.cardiganDark, 3)
    + l(line([hem[0] - 20, hem[1] + 18], [hem[0] + 18, hem[1] + 18]), C.cardiganDark, 6);
  const [x, y] = head;
  const face = e(0, 0, 20, 22, C.skin) + p('M8 -16Q22 -6 17 14Q12 20 4 21Q16 4 8 -16Z', '#AF7550', 'opacity=".7"')
    + many(9, (i) => e(-19 + Math.cos(i * 0.72 + 1.5) * 9 + i * 2.4, -15 + Math.sin(i * 1.7) * 5 - Math.sin(i * 0.38) * 6, 10, 9, i % 2 ? C.hair : C.hairLight))
    + many(4, (i) => e(-17 - (i % 2) * 4, -6 + i * 7, 8, 8, C.hair)) + e(-13, -32, 13, 12, C.hair) + e(-16, -36, 5, 4, C.hairLight)
    + e(11, -1, pose.scared ? 5 : 3.4, pose.scared ? 5 : 3, '#F2EBDD') + e(12.5, -1, 2, 2.2, '#17131A')
    + `<circle cx="11" cy="-1" r="8" fill="none" stroke="#E9DFC9" stroke-width="2"/>` + l('M3 -1L-9 -3', '#E9DFC9', 1.8)
    + l(pose.scared ? 'M6 -14L16 -11' : 'M6 -12L16 -12', C.hair, 2.6)
    + (pose.mouth ? e(13, 12, 3.5 + pose.mouth * 1.5, 2 + pose.mouth * 5, '#2A1013') : l(pose.scared ? 'M9 13L16 11' : 'M9 12Q13 14 16 11', '#4B2620', 2.2))
    + (pose.headset ? l('M-2 -24Q-16 -20 -6 2', '#15161F', 5) + e(-5, 3, 7, 10, '#1B1D29') + e(-5, 3, 3, 5, C.violet) + l('M-3 12Q4 21 15 17', '#15161F', 2.4) : '');
  const faced = g(face, `transform="translate(${x} ${y}) rotate(${pose.lean + pose.head}) scale(${pose.back ? -1 : 1} 1)"`);
  const collar = pose.headset ? '' : l(`M${neck[0] - 15} ${neck[1] + 6}Q${neck[0]} ${neck[1] + 18} ${neck[0] + 16} ${neck[1] + 5}`, '#1B1D29', 7);
  return e(94, 282, 40, 5, '#05060A', 'opacity=".35"') + arm(pose.arms[0], C.cardiganDark) + leg(pose.legs[0], '#1C1D27', '#56707C') + leg(pose.legs[1], C.legs, '#C2A54C')
    + torso + l(line(neck, reach(neck, 180, 12)), C.skinDark, 14) + faced + collar + arm(pose.arms[1], '#C9683B');
}

const SEAT = { seated: true, headset: true, legs: [[80, 2], [88, -4]] };
const cycle = (count, draw) => Array.from({ length: count }, (_, index) => draw(index, (index / count) * Math.PI * 2));
const stride = (phase, size, bend) => {
  const leg = (at) => { const thigh = Math.sin(at) * size; return [thigh + bend * 0.3 * Math.max(0, Math.cos(at)), thigh - 6 - bend * Math.max(0, Math.cos(at))]; };
  return [leg(phase + Math.PI), leg(phase)];
};
const mix = (a, b, t) => a + (b - a) * t;

const SHEETS = {
  CHR_WREN_SIT: cycle(4, (i, a) => ({ ...SEAT, lean: 7 + Math.sin(a), arms: [[30, 78 + (i % 2) * 7], [36, 84 - (i % 2) * 7]] })),
  CHR_WREN_SIT_STARTLE: [0.3, 1, 0.9, 0.8].map((t) => ({ ...SEAT, lean: 7 - 22 * t, scared: true, mouth: t * 0.7, arms: [[mix(30, 70, t), mix(80, 150, t)], [mix(36, 55, t), mix(84, 160, t)]] })),
  CHR_WREN_STAND: [0.1, 0.4, 0.75, 1].map((t) => ({ headset: t < 0.6, lean: 7 + Math.sin(t * Math.PI) * 18, legs: [[mix(80, -5, t), mix(2, -7, t)], [mix(88, 6, t), mix(-4, 2, t)]], arms: [[mix(30, -8, t), mix(80, 4, t)], [mix(36, 8, t), mix(84, 18, t)]] })),
  CHR_WREN_IDLE: cycle(4, (_, a) => ({ lean: 2 + Math.sin(a) * 1.4, head: Math.sin(a) * 2, arms: [[-8, 4], [10 + Math.sin(a) * 3, 30]] })),
  CHR_WREN_WALK: cycle(8, (_, a) => ({ lean: 4, legs: stride(a, 24, 34), arms: [[Math.sin(a) * 24, Math.sin(a) * 24 + 16], [-Math.sin(a) * 24, -Math.sin(a) * 24 + 16]] })),
  CHR_WREN_SNEAK: cycle(8, (_, a) => ({ lean: 15, head: -8, scared: true, legs: stride(a, 17, 44).map(([t, s]) => [t + 14, s - 12]), arms: [[62, 104 + Math.sin(a) * 4], [22, 96 + Math.sin(a) * 5]] })),
  CHR_WREN_RUN: cycle(8, (_, a) => ({ lean: 19, back: true, scared: true, mouth: 0.5, legs: stride(a, 44, 66), arms: [[Math.sin(a) * 52, Math.sin(a) * 52 + 80], [-Math.sin(a) * 52, -Math.sin(a) * 52 + 80]] })),
  CHR_WREN_INSPECT: cycle(4, (_, a) => ({ lean: 27 + Math.sin(a) * 2, head: 4, legs: [[-4, -16], [20, -6]], arms: [[18, 30], [42, 142 + Math.sin(a) * 4]] })),
  CHR_WREN_STARTLE: [0.3, 1, 0.9, 0.8].map((t) => ({ lean: -15 * t, scared: true, mouth: t * 0.7, shift: -8 * t, legs: [[-22 * t, -26 * t], [24 * t, 6]], arms: [[60 * t, 140 * t], [44 * t, 152 * t]] })),
  CHR_WREN_SWITCH: [0.4, 0.8, 1, 0.9].map((t) => ({ lean: 6, head: -6, arms: [[-8, 4], [30 + 110 * t, 40 + 118 * t]] })),
  CHR_WREN_SCREAM: [0.2, 0.6, 1, 0.92, 1, 0.95].map((t) => ({ ...SEAT, lean: 5 - 27 * t, head: -14 * t, scared: true, mouth: 0.4 + t * 1.1, arms: [[mix(30, 105, t), mix(80, 190, t)], [mix(36, 95, t), mix(84, 186, t)]] })),
};

/* ---------- Webcam portraits ---------- */
const LOOKS = {
  NEUTRAL: { brow: [0, 0], lid: 0.25, look: [-2, 2], mouth: 'M222 168Q240 173 258 168' },
  ENGAGED: { brow: [-4, -4], lid: 0.05, look: [0, 1], mouth: 'M212 160Q240 190 268 160Q240 170 212 160Z', grin: true },
  SCEPTICAL: { brow: [3, -12], lid: 0.45, look: [3, 1], mouth: 'M224 171L258 165' },
  UNEASY: { brow: [-4, -2], slant: 5, lid: 0.15, look: [8, 1], mouth: 'M222 170Q240 166 256 171' },
  STARTLED: { brow: [-13, -13], lid: -0.2, look: [0, 0], open: 9, tiny: true },
  FRIGHTENED: { brow: [-7, -7], slant: 9, lid: 0, look: [2, 0], mouth: 'M221 171Q231 166 240 171Q249 166 259 171', pale: 0.16, tiny: true },
  TERRIFIED: { brow: [-10, -10], slant: 12, lid: -0.2, look: [0, 0], mouth: 'M225 172Q240 164 255 172', pale: 0.28, tiny: true, tears: true },
  SCREAM: { brow: [-15, -15], slant: 14, lid: -0.25, look: [0, -1], open: 30, pale: 0.25, tiny: true, tears: true },
};

function portrait(look, talking, tilt = 0, zoom = 1) {
  const skin = '#9A6245';
  const gape = look.open ? look.open + (talking ? 4 : 0) : talking ? 7 : 0;
  const eye = (x, brow, side) => e(x, 103, 13, 10 - look.lid * 9, '#E9E2DA') + e(x + look.look[0], 103 + look.look[1], look.tiny ? 4 : 6, look.tiny ? 4 : 6, '#2A1A18') + e(x + look.look[0] + 2, 101 + look.look[1], 1.6, 1.6, '#fff')
    + (look.lid > 0 ? p(`M${x - 15} 90Q${x} ${86 + look.lid * 8} ${x + 15} 90L${x + 14} ${96 + look.lid * 7}Q${x} ${92 + look.lid * 8} ${x - 14} ${96 + look.lid * 7}Z`, '#84513A') : '')
    + l(`M${x - 15} ${80 + brow + (side < 0 ? (look.slant ?? 0) : 0)}Q${x} ${74 + brow} ${x + 15} ${80 + brow + (side > 0 ? (look.slant ?? 0) : 0)}`, '#21171B', 5)
    + `<circle cx="${x}" cy="104" r="22" fill="#A58BE0" fill-opacity=".13" stroke="#E6DAC0" stroke-width="3.4"/>` + l(`M${x - 12} 96L${x - 3} 88`, '#D8C9FF', 3, 'opacity=".6"');
  const body = p('M110 290Q116 226 178 208L302 208Q364 226 372 290Z', C.cardigan) + p('M206 206Q240 236 274 206L286 290L196 290Z', C.tee)
    + l('M204 208Q196 250 192 288', C.cardiganDark, 6) + l('M276 208Q286 250 290 288', C.cardiganDark, 6)
    + p('M216 168L264 168L268 214Q240 232 212 214Z', '#74462F');
  const curls = (front) => many(front ? 11 : 15, (i) => { const a = Math.PI * (front ? 1.08 + i * 0.084 : 0.86 + i * 0.092); return e(240 + Math.cos(a) * (front ? 52 : 63), 100 + Math.sin(a) * (front ? 54 : 62), front ? 15 : 21, front ? 13 : 20, i % 3 ? C.hair : C.hairLight); });
  const headArt = e(247, 20, 30, 25, C.hair) + e(238, 13, 13, 10, C.hairLight) + e(258, 24, 12, 9, '#191216') + curls(false)
    + p(`M184 96Q184 48 240 48Q296 48 296 96Q296 ${146 + gape * 0.5} 266 ${178 + gape * 0.8}Q240 ${194 + gape} 214 ${178 + gape * 0.8}Q184 ${146 + gape * 0.5} 184 96Z`, skin)
    + p('M262 52Q296 62 296 98Q296 146 264 180Q282 130 262 52Z', '#6E4231', 'opacity=".55"') + (look.pale ? p('M184 96Q184 48 240 48Q296 48 296 96Q296 146 266 178Q240 194 214 178Q184 146 184 96Z', '#C9C2CF', `opacity="${look.pale}"`) : '')
    + curls(true) + eye(212, look.brow[0], -1) + eye(268, look.brow[1], 1) + l('M234 103Q240 99 246 103', '#E6DAC0', 3.4)
    + l('M240 112Q232 134 238 139Q244 142 249 138', '#6E4231', 3)
    + (gape ? e(240, 168 + gape * 0.35, look.open ? 12 + look.open * 0.45 : 11, gape, '#2A0F14') + (gape > 8 ? p(`M${226} ${164 - gape * 0.25}Q240 ${158 - gape * 0.25} 254 ${164 - gape * 0.25}L252 ${168 - gape * 0.2}L228 ${168 - gape * 0.2}Z`, '#DDD3C6') : '')
      : look.grin ? p(look.mouth, '#EDE4D6', 'stroke="#4E231F" stroke-width="3"') : l(look.mouth, '#4E231F', 4))
    + (look.tears ? l('M203 124Q201 138 205 148', '#CFE0EA', 3, 'opacity=".75"') + l('M278 124Q281 138 276 150', '#CFE0EA', 3, 'opacity=".75"') : '')
    + l('M178 106Q174 26 240 24Q306 26 302 106', '#171923', 11) + r(164, 88, 24, 44, '#1E202D', 10) + r(292, 88, 24, 44, '#1E202D', 10) + r(169, 97, 7, 26, C.violet, 3) + r(304, 97, 7, 26, C.violet, 3)
    + l('M174 130Q176 172 208 180', '#171923', 4) + e(212, 181, 9, 6, '#171923');
  const wash = '<linearGradient id="key" x1="0" x2="1"><stop offset="0" stop-color="#8E6BD8" stop-opacity=".42"/><stop offset=".55" stop-color="#8E6BD8" stop-opacity=".08"/><stop offset="1" stop-color="#05060C" stop-opacity=".5"/></linearGradient>';
  const art = body + g(headArt, `transform="rotate(${tilt} 240 200)"`);
  return { art: g(art, `transform="translate(240 135) scale(${zoom}) translate(-240 -135)"`), wash };
}

const portraitSvg = (look, talking, tilt, zoom) => {
  const { art, wash } = portrait(look, talking, tilt, zoom);
  // The gradient is masked by the figure itself, so the picture stays transparent around her.
  return svg(480, 270, art + `<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="480" height="270"><g style="filter:brightness(100)">${art}</g></mask>` + r(0, 0, 480, 270, 'url(#key)', 0, 'mask="url(#m)"'), { defs: wash, finish: 'figure' });
};

export const wrenArt = {
  ...Object.fromEntries(Object.entries(SHEETS).map(([id, poses]) => [id, poses.map((pose) => svg(192, 288, figure(pose), { finish: 'figure' }))])),
  ...Object.fromEntries(Object.entries(LOOKS).filter(([name]) => name !== 'SCREAM').map(([name, look]) => [`EXP_WREN_${name}`, [portraitSvg(look, false, name === 'SCEPTICAL' ? 3 : 0), portraitSvg(look, true, name === 'SCEPTICAL' ? 3 : 0)]])),
  EXP_WREN_SCREAM: [0.35, 0.8, 1, 0.94].map((t, i) => portraitSvg({ ...LOOKS.SCREAM, open: 30 * t }, false, [-3, 4, -5, -4][i], 1 + 0.16 * t)),
};
