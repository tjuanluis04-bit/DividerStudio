DS.history = (() => {
  let list = [], at = 0;
  const snap = p => JSON.stringify([p.orientation, p.length, p.thickness, p.objects]);
  const sync = () => {
    document.querySelector('#undo').disabled = at === 0;
    document.querySelector('#redo').disabled = at >= list.length - 1;
  };
  return {
    reset(p) { list = [snap(p)]; at = 0; sync(); },
    push(p) {
      const s = snap(p);
      if (s === list[at]) return;
      list = [...list.slice(0, at + 1), s].slice(-50);
      at = list.length - 1;
      sync();
    },
    step(p, d) {
      if (!list[at + d]) return false;
      at += d;
      const [orientation, length, thickness, objects] = JSON.parse(list[at]);
      Object.assign(p, { orientation, length, thickness, objects });
      sync();
      return true;
    }
  };
})();
