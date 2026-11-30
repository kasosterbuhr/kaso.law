import {cover} from './surface-plots.mjs';
const host = document.getElementById('cover-map');
const chart = document.createElement('canvas');
chart.setAttribute('role', 'img');
chart.setAttribute('aria-label', 'Decision map. At the same 900-dollar budget, going from no AI to usable AI of 0.50 changes the highest-value feasible route from no filing to AI-assisted self-representation.');
host.replaceChildren(chart);
new ResizeObserver(() => cover(chart)).observe(chart);
