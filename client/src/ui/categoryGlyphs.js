// Solid category glyphs on a 150px grid, the size of the circle they sit in.
// shape: filled, with rounded corners. line: thick strokes. detail: drawn on top in the circle's colour.
// tilt: degrees. exact: the shape already has rounded corners, so it gets no extra outline.
export const GLYPHS = {
  burger: {
    shape: "M38 66a37 30 0 0 1 74 0ZM40 100H110V103a10 10 0 0 1-10 10H50a10 10 0 0 1-10-10Z",
    line: "M38 83H112",
    detail: "M62 54h.01M76 49h.01M89 55h.01",
  },
  basket: {
    shape: "M35 64H115L107 106Q106 113 99 113H51Q44 113 43 106Z",
    line: "M51 62 65 38M99 62 85 38",
    detail: "M60 78V99M75 78V99M90 78V99",
  },
  cloche: {
    shape: "M37 90a38 38 0 0 1 76 0Z",
    line: "M34 107H116M75 50V44",
    detail: "M52 80a24 24 0 0 1 14-17",
  },
  bus: {
    shape: "M53 37H97Q112 37 112 52V103H38V52Q38 37 53 37ZM47 50V79H103V50Z",
    line: "M53 105V113M97 105V113M29 60V72M121 60V72",
    detail: "M54 92h.01M96 92h.01",
  },
  home: {
    shape:
      "M75 37 116 72H106V106Q106 112 100 112H88V92Q88 85 81 85H69Q62 85 62 92V112H50Q44 112 44 106V72H34Z",
  },
  bag: {
    shape: "M45 60H105L111 105Q112 114 103 114H47Q38 114 39 105Z",
    line: "M59 60V52a16 16 0 0 1 32 0V60",
    detail: "M60 76a15 15 0 0 0 30 0",
  },
  heart: {
    shape:
      "M75 113C52 97 36 83 36 62C36 48 46 40 57 40C65 40 71 44 75 51C79 44 85 40 93 40C104 40 114 48 114 62C114 83 98 97 75 113Z",
  },
  ticket: {
    shape: "M34 51H116V65a10 10 0 0 0 0 20V99H34V85a10 10 0 0 0 0-20Z",
    detail: "M90 60V65M90 73V78M90 86V91",
    tilt: -20,
  },
  play: { shape: "M55 41 112 75 55 109Z" },
  code: { line: "M53 53 32 75 53 97M97 53 118 75 97 97M85 44 65 106" },
  music: {
    shape:
      "M58 44 106 35V52L58 61ZM58 103a11 10 0 1 1-22 0 11 10 0 0 1 22 0ZM106 94a11 10 0 1 1-22 0 11 10 0 0 1 22 0Z",
    line: "M57 48V102M105 40V93",
  },
  cloud: { shape: "M52 105a22 22 0 0 1-3-43.8A31 31 0 0 1 107 66a19.7 19.7 0 0 1-3 39Z" },
  dumbbell: {
    shape: "M46 50H54V100H46ZM96 50H104V100H96Z",
    line: "M54 75H96M35 64V86M115 64V86",
    tilt: -35,
  },
  bolt: {
    shape:
      "M41 84.5 83.5 16C86 15.3 86.7 15.7 87 18L77.5 64 104.5 62C108.2 61.9 109 62.5 108 65L65.5 133C62.6 134.1 62 133.6 62 131.5L71.5 85.5 43.5 87.5C41.3 86.9 40.5 86.4 41 84.5Z",
    exact: true,
  },
  tag: {
    shape:
      "M42 47Q42 41 48 41H74L112 79Q116 83 112 87L87 112Q83 116 79 112L42 75ZM67 57a9 9 0 1 0-18 0 9 9 0 0 0 18 0Z",
  },
  key: {
    shape: "M78 92a21 21 0 1 1-42 0 21 21 0 0 1 42 0ZM64 92a10 10 0 1 0-20 0 10 10 0 0 0 20 0Z",
    line: "M73 77 109 41M97 53 108 64M84 66 93 75",
  },
};
