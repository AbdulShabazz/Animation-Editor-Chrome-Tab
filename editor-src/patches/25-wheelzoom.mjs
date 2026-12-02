// Gentler wheel zoom on the timeline and in the Curves tab (Ctrl, Cmd or Alt + wheel).
// The 1.0 core zoomed by a fixed 15 % on every wheel event, whatever its size, so a trackpad or a high-resolution
// wheel (many small events) zoomed far too fast. The step now follows the distance the wheel reports:
// about 7 % for one notch of a standard mouse wheel (deltaY 100 px), less for small trackpad events, never more than
// 15 % for one event; with Shift as well, a fine step of about 2.5 % per notch. Lines and pages are converted to pixels.
const STEP = '(window.MEWheelZoom||(window.MEWheelZoom=e=>{let d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?120:1);'
  + 'return Math.exp(Math.max(-.14,Math.min(.14,-d*(e.shiftKey?25e-5:7e-4))))}))(s)';

export default {
  patches: [
    ['wheel zoom: timeline and Curves time axis, step in proportion to the wheel distance',
      'this.ppf*(s.deltaY<0?1.15:1/1.15)',
      `this.ppf*${STEP}`, 2],
    ['wheel zoom: Curves value axis, step in proportion to the wheel distance',
      'c=s.deltaY<0?1/1.15:1.15',
      `c=1/${STEP}`],
  ],
};
