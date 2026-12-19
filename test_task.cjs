// Minimal DOM for the controls used by task.js. Images and clock are driven by each test.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const script = new vm.Script(readFileSync(join(__dirname, 'task.js'), 'utf8'));

function run(tasks, { minimum = 2, search = '', live = false } = {}) {
  const nodes = {};
  class Element {
    constructor() { this.children = []; }
    append(...items) { this.children.push(...items); }
    after(node) { nodes[node.id] = node; }
    replaceChildren() { this.children = []; }
    setAttribute(key, value) { this[key] = value; }
    removeAttribute(key) { delete this[key]; }
    focus() {}
    click() { if (!this.disabled) this.onclick(); }
  }
  const document = {
    hidden: false,
    addEventListener(name, fn) { this[name] = fn; },
    createElement(tag) {
      assert.notEqual(tag, 'form', 'Preview must never create a submission form');
      return new Element();
    },
    getElementById(id) { return nodes[id] ||= new Element(); }
  };
  let now = 0;
  const context = vm.createContext({
    URLSearchParams, location: { search }, Image: Element, document,
    performance: { now: () => now }
  });
  script.runInContext(context);
  context.start(tasks, minimum, live);
  return {
    nodes,
    advance(ms) { now += ms; },
    hide(hidden) { document.hidden = hidden; document.visibilitychange(); },
    load(failed = '') {
      const ref = nodes.reference.children[0];
      if (ref) ref.onload();
      for (const button of nodes.choices.children) {
        const img = button.children[0];
        if (button.value === failed) img.onerror();
        else img.onload();
      }
      return nodes.choices.children;
    },
    result() { return JSON.parse(nodes.output.textContent); }
  };
}

const multi = { examples: { A: 'a.jpg', B: 'b.jpg', C: 'c.jpg' } };
const single = { options: { A: 'a.jpg', B: 'b.jpg' }, example: 'ref.jpg' };

test('empty batches and impossible or invalid selection limits block navigation', () => {
  for (const [tasks, minimum] of [[[], 1], [[null], 1], [[multi], 4], [[multi], 0],
    [[{examples:{A:' ', B:' zzzz ', C:null}}], 1]]) {
    const { nodes } = run(tasks, { minimum });
    assert.ok(nodes.next.disabled && nodes.back.disabled);
    assert.equal(nodes.notice.role, 'alert');
  }
});

test('skip placeholders, enforce minimum, export locally and invalidate stale results', () => {
  const task = { examples: { ...multi.examples, D: null, E: ' ', F: 'zzzz' } };
  const app = run([task]);
  const { nodes } = app;
  const [a, b] = app.load();
  assert.equal(nodes.choices.children.length, 3);
  a.click();
  assert.ok(nodes.next.disabled);
  b.click();
  nodes.next.click();
  assert.deepEqual(app.result().answer.group1, ['A', 'B']);
  assert.equal(nodes.download.hidden, false);
  b.click();
  assert.ok(nodes.next.disabled && nodes.output.hidden && nodes.download.hidden);
});

test('single choice replaces old answer and survives back navigation', () => {
  const app = run([single, single]);
  const { nodes } = app;
  const [a, b] = app.load();
  a.click();
  b.click();
  nodes.next.click();
  app.load()[0].click();
  nodes.back.click();
  assert.equal(app.load()[1]['aria-pressed'], 'true');
  nodes.next.click();
  app.load();
  nodes.next.click();
  assert.deepEqual(app.result().answer, {group1:['B'], group2:['A']});
});

test('timer omits hidden time and accumulates revisits', () => {
  const app = run([single, single]);
  const { nodes } = app;
  app.load()[0].click();
  app.advance(40);
  app.hide(true);
  app.advance(3000);
  app.hide(false);
  app.advance(10);
  nodes.next.click();
  app.load()[0].click();
  app.advance(20);
  nodes.back.click();
  app.load();
  app.advance(25);
  nodes.next.click();
  app.load();
  nodes.next.click();
  assert.deepEqual(app.result().timer, {group1:75, group2:20});
});

test('failed reload removes a retained answer and keeps the next button disabled', () => {
  const app = run([single, single]);
  const { nodes } = app;
  app.load()[1].click();
  nodes.next.click();
  const stale = nodes.choices.children[0].children[0];
  nodes.back.click();
  assert.ok(nodes.next.disabled);
  const [a, b] = app.load('B');
  assert.ok(nodes.next.disabled && b.disabled);
  assert.equal(b['aria-pressed'], 'false');
  a.click();
  stale.onerror();
  assert.equal(nodes.next.disabled, false);
});

test('a broken reference prevents completion even if an option is selected', () => {
  const { nodes } = run([single]);
  nodes.reference.children[0].onerror();
  for (const choice of nodes.choices.children) choice.children[0].onload();
  nodes.choices.children[0].click();
  assert.ok(nodes.next.disabled);
  assert.equal(nodes.notice.role, 'alert');
});

test('preview, missing assignments and unknown destinations never submit', () => {
  const dest = 'turkSubmitTo=https://workersandbox.mturk.com';
  for (const [live, search] of [[false, '?assignmentId=demo&' + dest],
    [true, '?' + dest], [true, '?assignmentId=ASSIGNMENT_ID_NOT_AVAILABLE&' + dest],
    [true, '?assignmentId=demo&turkSubmitTo=https://invalid.example']]) {
    const app = run([single], { live, search });
    app.load()[0].click();
    assert.equal(app.nodes.next.textContent, 'View JSON');
    app.nodes.next.click();
    assert.deepEqual(app.result().answer.group1, ['A']);
  }
});
