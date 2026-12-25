DS.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
DS.limits = { length: [10, 4000], thickness: [2, 500], radius: [0, 250] };
DS.maxRadius = p => Math.floor(Math.min(p.length, p.thickness) / 2);
DS.clamp = (key, value, p) => {
  const n = Math.round(Number(value));
  if (value === '' || !Number.isFinite(n)) return null;
  const [min, max] = DS.limits[key];
  return Math.min(key === 'radius' ? DS.maxRadius(p) : max, Math.max(min, n));
};
DS.newProject = () => ({
  id: DS.uid(), name: 'Divisor sin nombre', created: Date.now(), updated: Date.now(),
  orientation: 'horizontal', length: 600, thickness: 40,
  objects: [{ id: DS.uid(), type: 'rounded-rectangle', radius: 20, fill: '#39bfa0' }]
});
