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
  const list = Object.values(tasks || {});
  const usable = src => typeof src === 'string' && src.trim() && src.trim() !== 'zzzz';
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
  let generation = 0;
  let since = document.hidden ? null : performance.now();
  const download = document.createElement('button');
  download.id = 'download';
  download.textContent = 'Download JSON';
  download.hidden = true;
  byId('output').after(download);
  download.onclick = () => {
    const url = URL.createObjectURL(new Blob([byId('output').textContent], {type:'application/json'}));
    const link = document.createElement('a');
    link.download = 'annotations.json';
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  function invalidate() {
    download.hidden = true;
    byId('output').hidden = true;
  }
  const key = () => 'group' + (index + 1);

  function recordTime() {
    const now = performance.now();
    const elapsed = since === null ? 0 : Math.round(now - since);
    result.timer[key()] = (result.timer[key()] || 0) + elapsed;
    since = document.hidden ? null : now;
  }
  document.addEventListener('visibilitychange', recordTime);

  function render() {
    const current = ++generation;
    let pending = 0;
    let referenceFailed = false;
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
      loadImage(ref, item.example);
      byId('reference').append(ref);
    }
    back.disabled = index === 0;
    next.textContent = last ? (submit ? 'Submit' : 'View JSON') : 'Next';
    const notice = byId('notice');
    notice.removeAttribute('role');
    notice.textContent = submit ? 'Your answers will be sent to MTurk on submission.' :
      'Local preview · Answers stay in this tab. No submission or account required.';
    choices.replaceChildren();
    function loadImage(image, src, option) {
      pending++;
      if (option) option.disabled = true;
      image.onload = () => {
        if (generation !== current) return;
        pending--;
        if (option) option.disabled = false;
        refresh();
      };
      image.onerror = () => {
        if (generation !== current) return;
        pending--;
        if (option) {
          const at = selected.indexOf(option.value);
          if (at >= 0) selected.splice(at, 1);
          option.textContent = option.value + ' · Image unavailable';
        } else {
          referenceFailed = true;
        }
        invalidate();
        notice.setAttribute('role', 'alert');
        notice.textContent = referenceFailed ? 'Reference image unavailable. Check the image URL.' :
          'An image could not load. Unavailable choices are excluded.';
        refresh();
      };
      image.src = src;
    }
    function refresh() {
      for (const child of choices.children) {
        child.setAttribute('aria-pressed', String(selected.includes(child.value)));
      }
      byId('count').textContent = selected.length + ' selected';
      next.disabled = pending > 0 || referenceFailed || selected.length < (single ? 1 : minimum);
    }
    for (const [id, src] of Object.entries(item.options || item.examples)) {
      if (!usable(src)) continue;
      const option = document.createElement('button');
      option.value = id;
      const image = new Image();
      image.alt = '';
      option.append(image, id);
      loadImage(image, src, option);
      option.onclick = () => {
        if (single) selected.splice(0, selected.length, id);
        else if (selected.includes(id)) selected.splice(selected.indexOf(id), 1);
        else selected.push(id);
        invalidate();
        refresh();
      };
      choices.append(option);
    }
    refresh();
  }

  function move(step) {
    recordTime();
    index += step;
    invalidate();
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
      download.hidden = false;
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
  const invalid = list.findIndex(item => {
    if (!item || typeof item !== 'object') return true;
    const map = item.options || item.examples;
    const limit = item.options ? 1 : minimum;
    return !map || typeof map !== 'object' || !Number.isInteger(limit) || limit < 1 ||
      Object.values(map).filter(usable).length < limit;
  });
  if (!list.length || invalid !== -1) {
    next.disabled = back.disabled = true;
    byId('notice').setAttribute('role', 'alert');
    byId('notice').textContent = !list.length ? 'No tasks in this batch.' :
      'Task ' + (invalid+1) + ' has too few usable choices. Check the minimum and image URLs.';
    return;
  }
  render();
}
