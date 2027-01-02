/** Small SVG helpers with a hand-painted finish: wobbly edges and dry-brush streaks. */
export const C = {
  ink: '#0B0D14', slate: '#1E2433', bone: '#E8E1D3', lamp: '#E0A458', violet: '#8E6BD8', hush: '#A9D6C2',
  skin: '#96603F', skinDark: '#74462F', hair: '#231A1E', hairLight: '#3A2A2E', cardigan: '#B9592F', cardiganDark: '#8C4125', tee: '#7E8088', legs: '#272833',
  wood: '#6B4A35', woodDark: '#4A3428', woodLight: '#8A6244',
};
export const r = (x, y, w, h, fill, rx = 2, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
export const e = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
export const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const l = (d, stroke, width = 2, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const g = (body, extra = '') => `<g ${extra}>${body}</g>`;
export const many = (count, draw) => Array.from({ length: count }, (_, index) => draw(index)).join('');

const FILTERS = `
<filter id="paint" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="7" result="wobble"/>
  <feDisplacementMap in="SourceGraphic" in2="wobble" scale="4" xChannelSelector="R" yChannelSelector="G" result="shape"/>
  <feTurbulence type="fractalNoise" baseFrequency=".018 .075" numOctaves="4" seed="21" result="brush"/>
  <feColorMatrix in="brush" values="0 0 0 0 .03  0 0 0 0 .03  0 0 0 0 .07  .95 0 0 0 -.38" result="dark"/>
  <feColorMatrix in="brush" values="0 0 0 0 1  0 0 0 0 .9  0 0 0 0 .75  0 .5 0 0 -.22" result="light"/>
  <feComposite in="dark" in2="shape" operator="in" result="darkIn"/>
  <feComposite in="light" in2="shape" operator="in" result="lightIn"/>
  <feMerge><feMergeNode in="shape"/><feMergeNode in="darkIn"/><feMergeNode in="lightIn"/></feMerge>
</filter>
<filter id="figure" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="7" result="wobble"/>
  <feDisplacementMap in="SourceGraphic" in2="wobble" scale="2.5" xChannelSelector="R" yChannelSelector="G" result="shape"/>
  <feTurbulence type="fractalNoise" baseFrequency=".05 .09" numOctaves="3" seed="21" result="brush"/>
  <feColorMatrix in="brush" values="0 0 0 0 .03  0 0 0 0 .03  0 0 0 0 .07  .9 0 0 0 -.36" result="dark"/>
  <feComposite in="dark" in2="shape" operator="in" result="darkIn"/>
  <feMerge><feMergeNode in="shape"/><feMergeNode in="darkIn"/></feMerge>
</filter>
<filter id="char" x="-20%" y="-20%" width="140%" height="140%">
  <feGaussianBlur stdDeviation="2.2" result="soft"/>
  <feTurbulence type="fractalNoise" baseFrequency=".03 .06" numOctaves="3" seed="5" result="n"/>
  <feDisplacementMap in="soft" in2="n" scale="17" xChannelSelector="R" yChannelSelector="G"/>
</filter>
<filter id="soft"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="14"/></filter>`;

export function svg(width, height, body, { finish = 'paint', defs = '', scale = 2 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}"><defs>${FILTERS}${defs}</defs>${finish ? g(body, `filter="url(#${finish})"`) : body}</svg>`;
}
