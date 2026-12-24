/* Flightboard's Cube Corner LAB page: Cube Lab's cube, flat move map and chunked algorithms on the 1024x600 stage.
   The other modules in this folder are Cube Lab's, unchanged; this file and css/cube-lab.css are the integration.
   The tree is built once (first attach) and moved into whichever theme is showing, so state is kept. */

let root = null;
const E = (tag, cls, parent, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  if (parent) parent.appendChild(el);
  return el;
};

function build() {
  root = E('div', 'lab');
  const left = E('section', 'lab-vis', root);
  const stage = E('div', 'lab-stage', left);
  stage.setAttribute('data-tap', '');            // touches in here belong to the Lab, not to swipe-to-change-view
  const right = E('section', 'lab-alg', root);
  E('div', 'lab-ph', right, 'Cube Lab');
}

/* Move the Lab into `parent` (a theme's LAB host). Safe to call on every show. */
export function attach(parent) {
  if (!root) build();
  for (const child of [...parent.children]) if (child !== root) child.remove();
  if (root.parentNode !== parent) parent.appendChild(root);
}
