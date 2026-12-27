const paths = {
  sound:'M9 5 5 9H2v6h3l4 4V5Zm4 3q5 4 0 8m4-12q10 8 0 16',
  mute:'M9 5 5 9H2v6h3l4 4V5Zm5 4 7 7m0-7-7 7',
  full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  gear:'m9 4 1-2h4l1 2 3 2 2-.2 2 3-2 3 2 3-2 3-2-.2-3 2-1 2h-4l-1-2-3-2-2 .2-2-3 2-3-2-3 2-3 2 .2Zm6.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
  book:'M12 6Q7 3 2 4v15q6-1 10 2 4-3 10-2V4Q17 3 12 6v15',
  back:'M20 12H4m7-8-8 8 8 8',
  close:'m5 5 14 14M19 5 5 19',
  go:'m5 5 6 7-6 7m8-14 6 7-6 7',
  next:'m9 5 7 7-7 7',
  pause:'M8 5v14m8-14v14',
  map:'m2 19 6-14 5 8 4-5 5 11H2Zm11-6-2 6M8 5V1h7l-1 2H8',
  duel:'M3 3h4l12 13-3 3L3 6Zm11 17 6-6M3 21l4-4m-3-3 6 6m7-11 4-4V3h-3l-4 4m3 10 4 4M6 16l3-3',
  challenge:'m13 2-9 12h7l-1 8 10-13h-8z',
  jump:'m4 13 8-9 8 9m-16 7 8-9 8 9',
  attack:'M20 3h-4L5 14l5 5L21 8V3ZM4 12l8 8m-6-2-3 3m9-11 4-4',
  dash:'M2 6h10M2 12h7m-7 6h4M15 4l7 8-16 8 7-8-3-3',
  guard:'m12 2 9 4-2 10-7 6-7-6L3 6Zm0 4v11',
  check:'m4 12 5 6L21 5',
  pad:'m8 9 1-3h6l1 3h2q2 0 3 3l1 6q0 4-5-1H7q-5 5-5 1l1-6q1-3 3-3ZM8 11v4m-2-2h4m5 1v-.5m3-1.5v-.5',
  redo:'M4 10a8 8 0 1 1 .5 6M4 4v6h6',
  home:'M2 12 12 3l10 9m-3-3v12h-5v-7h-4v7H5V9',
  play:'M6 3v18l15-9Z',
  crown:'m2 6 5 5 5-8 5 8 5-5-3 12H5ZM6 21h12'
}
export type Icon=keyof typeof paths
export const icon=(id:Icon)=>`<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="${id==='pause'?4:2.3}" stroke-linecap="square" stroke-linejoin="bevel" d="${paths[id]}"/></svg>`

const glyphs=[
  'M10 2H95V12H58V15H100V36H86V25H58V44H43V25H16V36H2V15H43V12H5ZM20 28H39V34H20ZM20 37H39V43H20ZM62 28H82V34H62ZM62 37H82V43H62ZM44 45H60L79 55H99L93 65H78L52 53L26 65H2L9 55H22ZM43 59H57L65 66H49ZM16 68H90L86 78L66 89L79 97H54L22 81H47L53 83L63 78H10Z',
  'M41 0H58V9H101L95 23H58V32H93V72H6V32H41ZM23 45V59H76V45ZM8 77H26L16 98H-3ZM31 77H46L49 98H33ZM53 77H68L75 98H59ZM76 77H92L104 98H86Z',
  'M9 1H92V33H9ZM26 9V13H75V9ZM26 21V25H75V21ZM21 35H37V39H64V35H80V39H99L95 48H80V52H104L100 62H79L100 73H78L64 62H37L23 73H1L21 62H-2L3 52H21V48H4V39H21ZM37 48V52H64V48ZM43 65H59V97H34L36 89H43ZM21 74H36L41 81H25ZM22 84H41L23 96H1ZM68 74H83L76 81H61ZM61 84H80L102 96H79Z',
  'M40 0H58V11H96L89 26H58V34H102L95 49H58V57H91L84 71H58V81L69 83H106L94 98H60L38 92L25 82L13 98H-6L10 72L14 55H32L29 68L40 75V49H-1L5 34H40V26H9V11H40Z'
]
export function logo(){
  return `<svg class="brand" viewBox="-22 -13 475 153" aria-label="零点暴走 Zero Rush" role="img">
  <defs>
  <linearGradient id="ice" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#9edfff"/></linearGradient>
  <linearGradient id="sun" x2="0" y2="1"><stop stop-color="#fff777"/><stop offset=".58" stop-color="#ffcf26"/><stop offset="1" stop-color="#ff7612"/></linearGradient>
  <g id="mark" fill-rule="evenodd">${glyphs.map((d,i)=>`<path transform="translate(${i*107} 0)" d="${d}"/>`).join('')}</g>
  </defs>
  <g transform="translate(14 1) skewX(-12) rotate(-3 207 50)">
   <path fill="#f12c74" d="M-18 59H60L-5 66H-18ZM362 14 443 6 405 20ZM39 101H397L421 96 414 109 10 112Z"/>
   <use href="#mark" stroke="#060823" stroke-width="11" stroke-linejoin="bevel" y="5"/>
   <use href="#mark" fill="#fa226d" stroke="#fa226d" stroke-width="2" y="5" x="-2"/>
   ${glyphs.map((d,i)=>`<path transform="translate(${i*107} 0)" fill="url(#${i<2?'ice':'sun'})" fill-rule="evenodd" stroke="${i<2?'#ffffff':'#fffc8f'}" stroke-width="1" d="${d}"/>`).join('')}
   <path fill="#0a0d28" d="M48 104H383L371 132H33Z"/>
   <path fill="#ffd337" d="M52 112H105V117H48ZM314 112H365V117H310Z"/>
   <text x="210" y="126" fill="white" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="19" font-weight="1000" letter-spacing="6">ZERO RUSH</text>
  </g></svg>`
}
