// The samples are drawn locally so the preview also works without a network.
function tile(shape, color, angle = 0) {
  const paths = {
    Circle: '<circle cx="60" cy="60" r="38"/>',
    Square: '<rect x="24" y="24" width="72" height="72" rx="9"/>',
    Triangle: '<path d="M60 16 105 98H15Z"/>'
  };
  const ink = { Coral: '#ef7555', Teal: '#188a82', Gold: '#eeb52c' };
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
    '<g fill="' + ink[color] + '" transform="rotate(' + angle + ' 60 60)">' +
    paths[shape] + '</g></svg>';
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

function start(tasks, minimum, live = false) {
  const list = Object.values(tasks);
  const byId = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const assignment = params.get('assignmentId');
  const allowed = ['https://www.mturk.com', 'https://workersandbox.mturk.com'];
  const destination = (params.get('turkSubmitTo') || '').replace(/\/$/, '');
  const submit = live && assignment && assignment !== 'ASSIGNMENT_ID_NOT_AVAILABLE'
    && allowed.includes(destination);
  const result = {timer: {}, answer: {}};
  const next = byId('next');
  const back = byId('back');
  const choices = byId('choices');
  let index = 0;
  let since = Date.now();
  const key = () => 'group' + (index + 1);

  function recordTime() {
    const now = Date.now();
    result.timer[key()] = (result.timer[key()] || 0) + now - since;
    since = now;
  }

  function render() {
    const item = list[index];
    const single = !!item.options;
    const selected = result.answer[key()] ||= [];
    const last = index === list.length - 1;
    byId('mode').textContent = single ? 'Qualification' : 'Image selection';
    byId('progress').textContent = 'Task ' + (index + 1) + ' / ' + list.length;
    byId('question').textContent = item.instruction_1 || item.instruction;
    byId('detail').textContent = item.task || item.instruction_2 || '';
    byId('reference').replaceChildren();
    if (item.example) {
      const ref = new Image();
      ref.alt = item.alt || 'Reference image';
      ref.src = item.example;
      byId('reference').append(ref);
    }
    back.disabled = index === 0;
    next.textContent = last ? (submit ? 'Submit' : 'View JSON') : 'Next';
    byId('notice').textContent = submit ? 'Your answers will be sent to MTurk on submission.' :
      'Local preview · Answers stay in this tab. No submission or account required.';
    choices.replaceChildren();
    function refresh() {
      for (const child of choices.children) {
        child.setAttribute('aria-pressed', String(selected.includes(child.value)));
      }
      byId('count').textContent = selected.length + ' selected';
      next.disabled = selected.length < (single ? 1 : minimum);
    }
    for (const [id, src] of Object.entries(item.options || item.examples)) {
      if (src === 'zzzz') continue;
      const option = document.createElement('button');
      option.value = id;
      const image = new Image();
      image.alt = '';
      image.src = src;
      option.append(image, id);
      option.onclick = () => {
        if (single) selected.splice(0, selected.length, id);
        else if (selected.includes(id)) selected.splice(selected.indexOf(id), 1);
        else selected.push(id);
        byId('output').hidden = true;
        refresh();
      };
      choices.append(option);
    }
    refresh();
  }

  function move(step) {
    recordTime();
    index += step;
    byId('output').hidden = true;
    render();
    byId('question').focus();
  }
  back.onclick = () => move(-1);
  next.onclick = () => {
    if (index + 1 < list.length) return move(1);
    recordTime();
    if (!submit) {
      const output = byId('output');
      output.textContent = JSON.stringify(result, null, 2);
      output.hidden = false;
      output.focus();
      return;
    }
    const form = document.createElement('form');
    form.method = 'post';
    form.action = destination + '/mturk/externalSubmit';
    for (const [name, value] of Object.entries({assignmentId: assignment, result: JSON.stringify(result)})) {
      const input = document.createElement('input');
      Object.assign(input, {type: 'hidden', name, value});
      form.append(input);
    }
    document.body.append(form);
    next.disabled = true;
    form.submit();
  };
  render();
}
