/* Mélodies du domaine public.
   m  : notes « nom+octave:durée en temps », une barre | sépare deux phrases à apprendre
   c  : un accord par mesure ; + partage la mesure en deux
   bar: temps par mesure, pick : temps avant la première mesure (levée) */
(function (root, songs) {
  if (typeof module !== 'undefined') module.exports = songs; else root.SONGS = songs;
})(this, [
  {
    id: 'mary', title: 'Mary avait un petit agneau', by: 'Traditionnel américain', lvl: 1, key: 'C', bar: 4, pick: 0, bpm: 108,
    tip: 'Trois touches suffisent presque. Idéal pour un tout premier morceau.',
    m: 'E4 D4 C4 D4 E4 E4 E4:2 | D4 D4 D4:2 E4 G4 G4:2 | E4 D4 C4 D4 E4 E4 E4 E4 | D4 D4 E4 D4 C4:4',
    c: 'C C G7 C C C G7 C'
  },
  {
    id: 'clair', title: 'Au clair de la lune', by: 'Traditionnel', lvl: 1, key: 'C', bar: 4, pick: 0, bpm: 104,
    tip: 'La plus douce pour commencer : la main ne bouge presque pas.',
    m: 'C4 C4 C4 D4 E4:2 D4:2 | C4 E4 D4 D4 C4:4 | C4 C4 C4 D4 E4:2 D4:2 | C4 E4 D4 D4 C4:4 | D4 D4 D4 D4 A3:2 A3:2 | D4 C4 B3 A3 G3:4 | C4 C4 C4 D4 E4:2 D4:2 | C4 E4 D4 D4 C4:4',
    c: 'C C+G7 C+G7 C C C+G7 C+G7 C G D7 G G C C+G7 C+G7 C'
  },
  {
    id: 'frere', title: 'Frère Jacques', by: 'Traditionnel', lvl: 1, key: 'C', bar: 4, pick: 0, bpm: 108,
    tip: "Chaque petit bout se joue deux fois : parfait pour s'entraîner.",
    m: 'C4 D4 E4 C4 C4 D4 E4 C4 | E4 F4 G4:2 E4 F4 G4:2 | G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 | C4 G3 C4:2 C4 G3 C4:2',
    c: 'C C C C C C C C'
  },
  {
    id: 'maman', title: 'Ah ! vous dirai-je, maman', by: 'Traditionnel', lvl: 1, key: 'C', bar: 4, pick: 0, bpm: 108,
    tip: 'Elle monte d’un grand saut, puis redescend marche par marche.',
    m: 'C4 C4 G4 G4 A4 A4 G4:2 | F4 F4 E4 E4 D4 D4 C4:2 | G4 G4 F4 F4 E4 E4 D4:2 | G4 G4 F4 F4 E4 E4 D4:2 | C4 C4 G4 G4 A4 A4 G4:2 | F4 F4 E4 E4 D4 D4 C4:2',
    c: 'C F+C F+C G7+C C+F C+G7 C+F C+G7 C F+C F+C G7+C'
  },
  {
    id: 'row', title: 'Row, row, row your boat', by: 'Traditionnel anglais', lvl: 1, key: 'C', bar: 2, pick: 0, bpm: 72,
    tip: 'Une comptine qui se balance comme une barque.',
    m: 'C4 C4 C4:.667 D4:.333 E4 | E4:.667 D4:.333 E4:.667 F4:.333 G4:2 | C5:.333 C5:.333 C5:.334 G4:.333 G4:.333 G4:.334 E4:.333 E4:.333 E4:.334 C4:.333 C4:.333 C4:.334 | G4:.667 F4:.333 E4:.667 D4:.333 C4:2',
    c: 'C C C C C C G7 C'
  },
  {
    id: 'ode', title: 'Ode à la joie', by: 'Beethoven', lvl: 1, key: 'C', bar: 4, pick: 0, bpm: 112,
    tip: 'Presque toutes les notes se suivent : tes doigts restent posés de Do à Sol.',
    m: 'E4 E4 F4 G4 G4 F4 E4 D4 | C4 C4 D4 E4 E4:1.5 D4:.5 D4:2 | E4 E4 F4 G4 G4 F4 E4 D4 | C4 C4 D4 E4 D4:1.5 C4:.5 C4:2 | D4 D4 E4 C4 D4 E4:.5 F4:.5 E4 C4 | D4 E4:.5 F4:.5 E4 D4 C4 D4 G3:2 | E4 E4 F4 G4 G4 F4 E4 D4 | C4 C4 D4 E4 D4:1.5 C4:.5 C4:2',
    c: 'C G7 C C+G7 C G7 C G7+C G7+C G7+C G7+C C+G C G7 C G7+C'
  },
  {
    id: 'london', title: 'Le pont de Londres', by: 'Traditionnel anglais', lvl: 1, key: 'C', bar: 4, pick: 0, bpm: 112,
    tip: 'Une ronde anglaise toute simple, entre Do et La.',
    m: 'G4:1.5 A4:.5 G4 F4 E4 F4 G4:2 | D4 E4 F4:2 E4 F4 G4:2 | G4:1.5 A4:.5 G4 F4 E4 F4 G4:2 | D4:2 G4:2 E4 C4:3',
    c: 'C C G7 C C C G7 C'
  },
  {
    id: 'amazing', title: 'Amazing Grace', by: 'Traditionnel américain', lvl: 2, key: 'C', bar: 3, pick: 1, bpm: 84,
    tip: 'Cinq notes différentes, pas une de plus. Elle respire : prends ton temps.',
    m: 'G3 C4:2 E4:.5 C4:.5 E4:2 | D4 C4:2 A3 G3:2 | G3 C4:2 E4:.5 C4:.5 E4:2 | D4 G4:5 | E4 G4:2 E4:.5 C4:.5 E4:2 | D4 C4:2 A3 G3:2 | G3 C4:2 E4:.5 C4:.5 E4:2 | D4 C4:3',
    c: 'C C F C C C G G7 C C F C C G7 C'
  },
  {
    id: 'anniv', title: 'Joyeux anniversaire', by: 'Mildred et Patty Hill', lvl: 2, key: 'C', bar: 3, pick: 1, bpm: 100,
    tip: 'Elle te servira toute l’année ! Attention au grand saut vers l’aigu.',
    m: 'G3:.75 G3:.25 A3 G3 C4 B3:2 | G3:.75 G3:.25 A3 G3 D4 C4:2 | G3:.75 G3:.25 G4 E4 C4 B3 A3 | F4:.75 F4:.25 E4 C4 D4 C4:2',
    c: 'C G7 G7 C C F C+G7 C'
  },
  {
    id: 'gymno', title: 'Gymnopédie n° 1 (le thème)', by: 'Erik Satie', lvl: 2, key: 'D', bar: 3, pick: 2, bpm: 76, pat: 'gym',
    tip: 'Très lente, presque suspendue. Laisse chaque note résonner.',
    m: 'F#5 A5 G5 F#5 C#5 | B4 C#5 D5 A4:3 F#4:7 | F#5 A5 G5 F#5 C#5 | B4 C#5 D5 A4:3 F#4:9',
    c: 'DM7 GM7 DM7 GM7 DM7 GM7 DM7 GM7 DM7 GM7 DM7 DM7'
  },
  {
    id: 'brahms', title: 'Berceuse', by: 'Brahms', lvl: 2, key: 'C', bar: 3, pick: 1, bpm: 84,
    tip: 'La berceuse la plus connue au monde. Elle se balance, à trois temps.',
    m: 'E4:.5 E4:.5 G4:1.5 E4:.5 E4 G4:2 | E4:.5 G4:.5 C5 B4:1.5 A4:.5 A4 G4 | D4:.5 E4:.5 F4 D4 D4:.5 E4:.5 F4:2 | D4:.5 F4:.5 B4:.5 A4:.5 G4 B4 C5:2 | C4:.5 C4:.5 C5:2 A4:.5 F4:.5 G4:2 | E4:.5 C4:.5 F4 G4 A4 E4:.5 G4:1.5 | C4:.5 C4:.5 C5:2 A4:.5 F4:.5 G4:2 | E4:.5 C4:.5 F4 E4 D4 C4:2',
    c: 'C C C C G7 G7 G7 C F C F C F C G7 C'
  },
  {
    id: 'auld', title: "Ce n'est qu'un au revoir", by: 'Traditionnel écossais', lvl: 2, key: 'C', bar: 4, pick: 1, bpm: 96,
    tip: 'Le chant du Nouvel An : pile pour le 31 décembre !',
    m: 'G3 C4:1.5 C4:.5 C4 E4 D4:1.5 C4:.5 D4 | E4 C4:1.5 C4:.5 E4 G4 A4:3 | A4 G4:1.5 E4:.5 E4 C4 D4:1.5 C4:.5 D4 | E4 C4:1.5 A3:.5 A3 G3 C4:3',
    c: 'C G7 C F C G7 F+G7 C'
  },
  {
    id: 'grieg', title: 'Dans l’antre du roi de la montagne', by: 'Grieg', lvl: 2, key: 'Am', bar: 4, pick: 0, bpm: 92,
    tip: 'À pas de loup au début… et de plus en plus vite quand tu la connais !',
    m: 'A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4 | D#4:.5 B3:.5 D#4 D4:.5 A#3:.5 D4 | A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4:.5 A4:.5 | G4:.5 E4:.5 C4:.5 E4:.5 G4:2',
    c: 'Am B+A# Am C'
  },
  {
    id: 'mozart', title: 'Petite musique de nuit', by: 'Mozart', lvl: 2, key: 'G', bar: 4, pick: 0, bpm: 120,
    tip: 'Ça sonne comme un appel, puis ça s’envole.',
    m: 'G4:1.5 D4:.5 G4:1.5 D4:.5 | G4:.5 D4:.5 G4:.5 B4:.5 D5:2 | C5:1.5 A4:.5 C5:1.5 A4:.5 | C5:.5 A4:.5 F#4:.5 A4:.5 D4:2',
    c: 'G G D7 D7'
  },
  {
    id: 'canon', title: 'Canon de Pachelbel', by: 'Pachelbel', lvl: 2, key: 'D', bar: 4, pick: 0, bpm: 88,
    tip: 'Le thème des mariages : de longues notes qui descendent doucement.',
    m: 'F#5:2 E5:2 D5:2 C#5:2 | B4:2 A4:2 B4:2 C#5:2 | D5:2 C#5:2 B4:2 A4:2 | G4:2 F#4:2 G4:2 E4:2 D4:4',
    c: 'D+A Bm+F#m G+D G+A D+A Bm+F#m G+D G+A D'
  },
  {
    id: 'green', title: 'Greensleeves', by: 'Traditionnel anglais', lvl: 3, key: 'Am', bar: 3, pick: 1, bpm: 108,
    tip: 'Une vieille mélodie anglaise, un peu mélancolique, avec deux touches noires.',
    m: 'A4 C5:2 D5 E5:1.5 F#5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4 | C5:2 A4 A4:1.5 G#4:.5 A4 | B4:2 G#4 E4:2 | A4 C5:2 D5 E5:1.5 F#5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4 | C5:1.5 B4:.5 A4 G#4:1.5 F#4:.5 G#4 A4:3 | G5:3 G5:1.5 F#5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4 | C5:2 A4 A4:1.5 G#4:.5 A4 | B4:2 G#4 E4:3 | G5:3 G5:1.5 F#5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4 | C5:1.5 B4:.5 A4 G#4:1.5 F#4:.5 G#4 A4:3',
    c: 'Am C G G Am Am E7 E7 Am C G G Am E7 Am C C G G Am Am E7 E7 C C G G Am E7 Am'
  },
  {
    id: 'cygnes', title: 'Le Lac des cygnes', by: 'Tchaïkovski', lvl: 3, key: 'Am', bar: 4, pick: 0, bpm: 84,
    tip: 'Le grand thème du ballet. Une longue note, puis quatre petites qui remontent.',
    m: 'E5:2 A4:.5 B4:.5 C5:.5 D5:.5 | E5:1.5 C5:.5 E5:1.5 C5:.5 | E5:1.5 A4:.5 C5:.5 A4:.5 F4:.5 C5:.5 A4:2.5 | D5:.5 C5:.5 B4:.5 E5:2 A4:.5 B4:.5 C5:.5 D5:.5 | E5:1.5 C5:.5 E5:1.5 C5:.5 | E5:1.5 A4:.5 C5:.5 A4:.5 F4:.5 C5:.5 A4:4',
    c: 'Am Am Am+F Am Am Am Am+F Am'
  },
  {
    id: 'turque', title: 'Marche turque', by: 'Mozart', lvl: 3, key: 'Am', bar: 4, pick: 2, bpm: 132,
    tip: 'Rapide et pétillante : commence tout doucement.',
    m: 'B4:.5 A4:.5 G#4:.5 A4:.5 C5:2 | D5:.5 C5:.5 B4:.5 C5:.5 E5:2 | F5:.5 E5:.5 D#5:.5 E5:.5 B5:.5 A5:.5 G#5:.5 A5:.5 | B5:.5 A5:.5 G#5:.5 A5:.5 C6:2 | A5 C6 B5 A5 G5 A5 | B5 A5 G5 A5 B5 A5 G5 F#5 E5:2',
    c: 'Am Am Am Am Em Em Em+B7 Em'
  },
  {
    id: 'elise', title: 'Lettre à Élise', by: 'Beethoven', lvl: 3, key: 'Am', bar: 3, pick: 1, bpm: 120,
    tip: 'Le thème hésite entre deux touches voisines, avant de redescendre.',
    m: 'E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5 | C4:.5 E4:.5 A4:.5 B4:1.5 | E4:.5 G#4:.5 B4:.5 C5:1.5 | E4:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5 | C4:.5 E4:.5 A4:.5 B4:1.5 | E4:.5 C5:.5 B4:.5 A4:2',
    c: 'E7 Am E7 Am E7 Am E7 Am'
  },
  {
    id: 'vent', title: 'Vive le vent (le refrain)', by: 'James Pierpont', lvl: 1, noel: 1, key: 'C', bar: 4, pick: 0, bpm: 132,
    tip: 'Beaucoup de Mi : facile à repérer !',
    m: 'E4 E4 E4:2 E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 E4:4 | F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 | E4 D4 D4 E4 D4:2 G4:2 | E4 E4 E4:2 E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 E4:4 | F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 | G4 G4 F4 D4 C4:4',
    c: 'C C C C F C D7 G7 C C C C F C G7 C'
  },
  {
    id: 'nuit', title: 'Douce nuit', by: 'Franz Gruber', lvl: 2, noel: 1, key: 'C', bar: 3, pick: 0, bpm: 84,
    tip: 'Lente et calme : prends ton temps sur les notes longues.',
    m: 'G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 | D5:2 D5 B4:3 C5:2 C5 G4:3 | A4:2 A4 C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 E4:3 | A4:2 A4 C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 E4:3 | D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 | C5 G4 E4 G4:1.5 F4:.5 D4 C4:6',
    c: 'C C C C G7 G7 C C F F C C F F C C G7 G7 C C C G7 C C'
  },
  {
    id: 'sapin', title: 'Mon beau sapin', by: 'Traditionnel allemand', lvl: 2, noel: 1, key: 'C', bar: 3, pick: 1, bpm: 96,
    tip: 'Trois fois la même idée, avec un petit détour au milieu.',
    m: 'G3 C4:.75 C4:.25 C4 D4 E4:.75 E4:.25 E4:1.5 | E4:.5 D4:.5 E4:.5 F4 B3 D4 C4 | G3 C4:.75 C4:.25 C4 D4 E4:.75 E4:.25 E4:1.5 | E4:.5 D4:.5 E4:.5 F4 B3 D4 C4:1.5 | G4:.5 G4:.5 E4:.5 A4:1.5 G4:.5 G4:.5 F4:.5 F4:1.5 | F4:.5 F4:.5 D4:.5 G4:1.5 F4:.5 F4:.5 E4:.5 E4 | G3 C4:.75 C4:.25 C4 D4 E4:.75 E4:.25 E4:1.5 | E4:.5 D4:.5 E4:.5 F4 B3 D4 C4:2',
    c: 'C C G7 G7+C C C G7 G7+C F Dm G7 C C C G7 G7+C'
  },
  {
    id: 'noel', title: 'Nous vous souhaitons un joyeux Noël', by: 'Traditionnel anglais', lvl: 2, noel: 1, key: 'C', bar: 3, pick: 1, bpm: 132,
    tip: 'Une valse joyeuse, qui monte un peu plus haut à chaque phrase.',
    m: 'G3 C4 C4:.5 D4:.5 C4:.5 B3:.5 A3 A3 | A3 D4 D4:.5 E4:.5 D4:.5 C4:.5 B3 G3 | G3 E4 E4:.5 F4:.5 E4:.5 D4:.5 C4 A3 | G3:.5 G3:.5 A3 D4 B3 C4:2 | G3 C4 C4 C4 B3:2 | B3 C4 B3 A3 G3:2 | D4 E4 D4 C4 G4 G3 | G3:.5 G3:.5 A3 D4 B3 C4:2',
    c: 'C F D7 G C F Dm+G7 C C G D7 G C C Dm+G7 C'
  },
  {
    id: 'joy', title: 'Joy to the World', by: 'Haendel et Lowell Mason', lvl: 3, noel: 1, key: 'C', bar: 2, pick: 0, bpm: 84,
    tip: 'Elle commence par une gamme qui descend tout droit, de Do à Do.',
    m: 'C5 B4:.75 A4:.25 G4:1.5 F4:.5 E4 D4 C4:1.5 | G4:.5 A4:1.5 A4:.5 B4:1.5 B4:.5 C5:1.5 | C5:.5 C5:.5 B4:.5 A4:.5 G4:.5 G4:.75 F4:.25 E4:.5 | C5:.5 C5:.5 B4:.5 A4:.5 G4:.5 G4:.75 F4:.25 E4:.5 | E4:.5 E4:.5 E4:.5 E4:.5 E4:.25 F4:.25 G4:1.5 | F4:.25 E4:.25 D4:.5 D4:.5 D4:.5 D4:.25 E4:.25 F4:1.5 | E4:.25 D4:.25 C4:.5 C5 A4:.5 G4:.75 F4:.25 E4:.5 | F4:.5 E4 D4 C4:2',
    c: 'C C C+G7 C F G7 C C C C C C C G7 G7 C C C+G7 C'
  }
]);
