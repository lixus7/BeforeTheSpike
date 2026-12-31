// A small set of rules for price spikes in New South Wales, written by a language model. Nothing here was trained, and it is not the model behind the orange line.
//   run(day, { demand, vic, plant, qld })  gives for each of the next 32 half hours
//   chance  that it averages above 300 dollars
//   left    megawatts of supply left over, with what the neighbours can spare
//   climb   megawatts by which the spare supply shrinks within the hour before
// demand: extra megawatts at 17:30 market time, less towards noon and night. vic: megawatts the line from Victoria brings less.
// plant: megawatts of a power station that fails. qld: price in Queensland in the evening, 0 = as it was.
const clip = (x, a, b) => Math.min(Math.max(x, a), b), ramp = (x, a, b) => clip((x - a) / (b - a), 0, 1), ok = x => x !== null && x !== undefined && Number.isFinite(x), nz = (x, v = 0) => (ok(x) ? x : v), sub = (a, b) => (ok(a) && ok(b) ? a - b : null);
export const bell = hour => Math.exp(-(((hour - 17.5) / 3) ** 2));
function edge(L, own) { const t = clip((nz(own, 5000) + 1000) / 400 - 0.5, 0, L.length - 1.001), i = Math.floor(t), f = t - i; return L[i] * (1 - f) + L[i + 1] * f; }
export function run(c, turn = {}) {
  const t = { demand: 0, vic: 0, plant: 0, qld: 0, ...turn }, n = 32, w = c.hour.map(bell), chance = [], left = [], climb = [];
  const dem = c.demand.map((d, k) => (ok(d) ? d + t.demand * w[k] : null)), own = c.plants.map((p, k) => sub(ok(p) ? p - t.plant : null, dem[k])), vl = c.vic_limit.map(v => (ok(v) ? v - t.vic : null));
  const vf = c.vic_flow.map((v, k) => (ok(v) && ok(vl[k]) ? Math.min(v, vl[k]) : ok(v) ? v : vl[k])), pq = c.price_qld.map((p, k) => (t.qld > 0 && w[k] > 0.3 ? Math.max(nz(p, -1e9), t.qld) : p));
  const d2 = [...c.demand_before, ...dem], o2 = [0, 1].map(k => sub(c.plants_before[k], c.demand_before[k])).concat(own);
  for (let k = 0; k < n; k++) {
    const help = (limit, spare) => (ok(limit) && ok(spare) ? Math.min(limit, Math.max(spare - 1800, 0)) : 900), l = (ok(own[k]) ? own[k] + help(vl[k], c.east[k]) + help(c.qld_limit[k], c.north[k]) : 6000) / 1000, h = c.hour[k], p = c.path[k];
    let s = p - 0.3 * (l - 3) + 0.4 * edge(c.edge, own[k]); const shrink = nz(sub(o2[k], o2[k + 2])), grow = nz(sub(d2[k + 2], d2[k]));
    s += 0.7 * clip(shrink / 1000, -1, 2) + 0.6 * clip(grow / 1000, -1, 2) + (h === 17.5 ? 0.5 : 0) + c.now + c.days[k] - 0.7 * ramp(-nz(c.qld_limit[k], 1000), -1000, -500);
    const odd = nz(sub(dem[k], c.usual[k])) / 1000; s += 0.3 * clip(odd, -1, 2.5) + (c.warm[k] && h >= 14 && h < 20 ? 0.4 : 0);
    const calm = 1 / (1 + Math.exp((p + 2.5) / 0.5)), dear = x => ramp(nz(x), 300, 350) + ramp(nz(x), 350, 1000), near = Math.max(dear(pq[k]), dear(c.price_vic[k])), full = 0.6 * clip(1 - nz(sub(vl[k], vf[k]), 300) / 300, -1, 1) * (0.5 + 1.5 * ramp(c.short[k], 0, 0.15));
    s += 0.75 * calm * (near + full + clip(c.heat[k], 0, 1) + 0.7 * clip(odd - 1, 0, 1.5) + 0.5 * c.warm[k] + 0.5 * c.hot - 0.3 * (Math.min(l, 6) - 4));
    chance.push(1 / (1 + Math.exp(-(0.85 * s - 0.9)))); left.push(Math.round(l * 1000)); climb.push(Math.round(shrink));
  }
  return { chance, left, climb };
}
