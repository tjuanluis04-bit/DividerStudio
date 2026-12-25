// name, category, "colour weight" list (~ = gradient), "transition size count", "type colour size gap from to progression layout rotation opacity"
(() => {
  const T = [
    ['Burbujas', 'Orgánicos', 'e0601a 16,191a1a 25,2c4a45 14,72c3c2 25,c4deee 20', 'curve 60', ['dot 191a1a 15 2 4 26 -50 random', 'dot 72c3c2 12 4 40 66 -60 random']],
    ['Cortinas', 'Geométricos', '96c6d6 14,6b0017 26,bd2240 24,3a0a14 22,e52f50 9,96c6d6 15', 'straight'],
    ['Pinceladas', 'Abstractos', 'fc3d80 20,ff9d9a 20,d9d9a8 20,7cc7ab 20,3fb7ae 20', 'diagonal 150', ['stripes ffffff 3 16 8 92 0 random 40 30']],
    ['Atardecer curvo', 'Elegantes', 'f2b98d 28,4e0d3a 20,3a1b4b 15,35355a 15,3f0433 10,bd7a6e 10,f2b98d 8', 'curve 80'],
    ['Escalones lima', 'Modernos', '101d1b 12,15202e 14,353b55 22,d5ff84 25,8fb04c 27', 'round 70'],
    ['Arcoíris curvo', 'Coloridos', '583b73 12,5e7fd8 16,4cc3b7 14,98ec58 16,f0f464 42', 'curve 90'],
    ['Telón simétrico', 'Elegantes', '32142e 14,752a45 10,cc4353 10,f8e3b0 12,cc4353 10,752a45 10,32142e 14', 'diagonal 60'],
    ['Lava', 'Orgánicos', 'e8500e 20,ec2d20 20,f59a1f 30,ffc11f 30', 'irregular 90 3', ['blob f59a1f 20 4 15 75 0 random']],
    ['Confeti', 'Infantiles', '7f6878 30,c08499 30,f3b5a8 22,f7ecd2 18', 'blend 100', ['dot c08499 10 6 10 70 0 random', 'dot f7ecd2 8 8 55 100 0 random']],
    ['Magenta diagonal', 'Modernos', '151a3d 14,a0178a 30,ff4f72 26,ffdea8 30', 'diagonal 180'],
    ['Nubes', 'Naturales', 'f0a857 18,561f1d 30,2a1716 18,23403c 16,f4f4f2 18', 'round 90'],
    ['Corazones', 'Infantiles', '5e2748 18,a5405f 24,ee4a64 24,ffd166 14,17cfc9 20', 'wave 40 3', ['heart ee4a64 13 4 4 40 -30 random', 'heart 5e2748 11 8 52 82 0 random']],
    ['Flecha de puntos', 'Minimalistas', 'ffffff 35,0cab85 65', 'straight', ['dot 0cab85 9 4 10 35 90 random', 'chevron ffffff 24 4 36 46 0 line']],
    ['Cacao', 'Vintage', 'fdeecb 42,4d2f36 58', 'straight', ['dot 7a4b3f 10 5 12 48 70 line']],
    ['Menta', 'Naturales', 'ffffff 20,6dfab0 25,11b47b 30,4b3d63 25', 'curve 70', ['dot 4b3d63 16 4 0 28 -40 random', 'dot 11b47b 13 6 22 68 0 random']],
    ['Fuego', 'Degradados', '~ffffff,ffd21a,ff8a1a,f0333a,f0333a', 'straight', ['stripes f0333a 4 7 8 42 0 random 12']],
    ['Rombos', 'Geométricos', 'f3e0b8 30,e6b49a 25,9a7b74 25,5f4a52 20', 'straight', ['diamond 5f4a52 32 2 0 100 0 line 0 45']],
    ['Espirales', 'Ornamentales', 'fbe9c9 35,f7c9a0 30,fb8b8b 35', 'curve 80', ['spiral fbe9c9 30 4 40 100 0 line']],
    ['Barras digitales', 'Tecnológicos', '2f3140 100', 'straight', ['stripes d7ff1f 18 10 25 95 -70']],
    ['Marea', 'Asimétricos', 'ffffff 18,f59c8f 20,ea5a68 22,bd3350 20,82294e 20', 'wave 90 1']
  ];
  const build = ([name, category, colors, joint, patterns = []], i) => {
    const gradient = colors[0] === '~';
    const list = colors.replace('~', '').split(',').map(s => { const [c, w = 20] = s.split(' '); return { color: '#' + c, w: +w }; });
    const [type, size = 60, count = 2] = joint.split(' ');
    const o = {
      id: 'tpl' + i, name: 'Capa 1', type: 'rounded-rectangle', fill: list[0].color,
      paint: gradient ? 'linear' : list.length > 1 ? 'segments' : 'solid',
      segments: list, stops: list.map((s, k) => ({ color: s.color, at: Math.round(k * 100 / Math.max(1, list.length - 1)) })),
      joint: { type, size: +size, count: +count }, params: { tl: 8, tr: 8, br: 8, bl: 8 },
      border: { type: 'solid', color: '#000000', width: 4 },
      patterns: patterns.map(s => {
        const [t, c, sz, gap, from, to, progression = 0, layout = 'rows', rotation = 0, opacity = 100] = s.split(' ');
        return { type: t, color: '#' + c, size: +sz, gap: +gap, from: +from, to: +to, progression: +progression, layout, rotation: +rotation, opacity: +opacity, seed: i + 1 };
      })
    };
    return { id: 'tpl' + i, name, category, builtin: true, orientation: 'horizontal', length: 600, thickness: 60, objects: [o] };
  };
  DS.categories = [...new Set(T.map(t => t[1]))].sort();
  DS.templates = () => T.map(build);
})();
