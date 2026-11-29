export default {
  patches: [
    ['transport: Play / pause icon replaced only when the state changes',
      'on(e).appendChild(Ut(T.playing?"pause":"play",18))',
      'e.dataset.icon!==(T.playing?"pause":"play")&&(e.dataset.icon=T.playing?"pause":"play",on(e).appendChild(Ut(e.dataset.icon,18)))'],
  ],
};