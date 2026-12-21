const classifications = {
  wrong: '오답', unstudied: '미학습 개념', english: '영어 단어 때문에 틀림',
  guessed: '찍어서 맞힘', understood: '완전히 이해함'
};
const lectures = [
  ['law', 'Business Law', true],
  ['tax1-itemized', 'Taxation 1 · Itemized Deductions까지', true],
  ['tax1-rest', 'Taxation 1 · 이후 범위', false],
  ['tax2', 'Taxation 2', false],
  ['review', 'Tax Review', false]
];
const deadline = '2026-12-31';
const bucket = 'reg-private-materials';
const reviewDays = [1, 3, 7];
const nameKey = value => String(value ?? '').normalize('NFKC').trim()
  .replace(/\s+/g, ' ').toLocaleLowerCase('en');
const lines = value => String(value ?? '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
const uniqueNames = values => [...new Map(values.map(value => [nameKey(value), value])).values()];
const dateLabel = date => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(date);
const shift = (date, days) => {
  const value = new Date(date + 'T12:00:00Z');
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
};

function aggregate(questions, field, keyOf) {
  const index = new Map();
  for (const question of questions) {
    for (const item of question[field]) {
      const key = nameKey(keyOf(item));
      if (!key) continue;
      if (!index.has(key)) index.set(key, { item, questions: new Map(), meanings: new Set(), expressions: new Set() });
      const entry = index.get(key);
      entry.questions.set(question.id, question);
      if (item.meaning) entry.meanings.add(item.meaning);
      if (item.expression) entry.expressions.add(item.expression);
    }
  }
  return [...index].sort((a, b) => b[1].questions.size - a[1].questions.size || a[0].localeCompare(b[0]));
}

export function setupWorkspace(supa) {
  let owner = null;
  let rows = [];
  let generation = 0;
  const status = $('workspaceStatus');
  const form = $('attemptForm');
  const bookForm = $('bookForm');
  form.elements.date.value = dateLabel(new Date());
  $('attemptClassification').innerHTML = Object.entries(classifications)
    .map(([key, label]) => `<option value="${key}">${label}</option>`).join('');
  form.elements.selected.value = 'B';
  const ofKind = kind => rows.filter(row => row.kind === kind);
  const find = (kind, key) => ofKind(kind).find(row => row.record_key === key)?.data;
  const option = (value, label) => `<option value="${safe(value)}">${safe(label)}</option>`;
  const button = (action, key, label) =>
    `<button type="button" data-work-action="${action}" data-key="${safe(key)}">${safe(label)}</button>`;
  const empty = '<p class="muted">기록 없음</p>';
  const questions = () => ofKind('attempt').map(row => ({ ...row.data, id: row.record_key }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.created.localeCompare(b.created));
  const legacyQuestions = () => (window.v5Notes || []).map(note => ({
    id: 'legacy-' + note.id, topic: note.topic, concepts: [note.topic || note.key_rule],
    words: Array.isArray(note.vocabulary) ? note.vocabulary.filter(Boolean) : []
  }));
  const allConcepts = () => aggregate([...questions(), ...legacyQuestions()], 'concepts', x => x);
  const lecturesRemaining = () => lectures.filter(([key, , initial]) =>
    !(find('lecture', key)?.done ?? initial));
  const scheduled = () => questions().filter(x => x.classification !== 'understood').flatMap(question =>
    reviewDays.map(day => ({
      key: question.id + ':' + day, title: question.topic, day,
      date: shift(question.date, day), completed: find('review', question.id + ':' + day)?.at
    }))
  ).sort((a, b) => a.date.localeCompare(b.date));

  async function connect(uid) {
    const request = ++generation;
    owner = uid;
    rows = [];
    $('workspaceContent').hidden = true;
    status.textContent = uid ? '학습 기록 불러오는 중…' : '클라우드에서 로그인하면 문제와 교재를 저장할 수 있어요.';
    if (!uid) return;
    const result = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await supa.from('reg_workspace').select('kind,record_key,data')
        .eq('user_id', uid).order('kind').order('record_key').range(offset, offset + 499);
      if (request !== generation) return;
      if (error) {
        status.textContent = '학습 기록 불러오기 오류 · ' + error.message;
        return;
      }
      result.push(...data);
      if (data.length < 500) break;
    }
    rows = result;
    $('workspaceContent').hidden = false;
    status.textContent = '';
    draw();
  }

  async function store(kind, key, data, once = false) {
    const uid = owner;
    if (!uid) throw Error('로그인이 필요합니다.');
    const record = { user_id: uid, kind, record_key: key, data };
    const { error } = await supa.from('reg_workspace').upsert(record, {
      onConflict: 'user_id,kind,record_key', ignoreDuplicates: once
    });
    if (error) throw error;
    if (owner === uid) {
      if (!once || !find(kind, key)) {
        rows = rows.filter(row => row.kind !== kind || row.record_key !== key);
        rows.push(record);
      }
      draw();
    }
  }

  async function upload(file, id) {
    const type = file.type;
    const extension = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[type];
    if (!extension || file.size > 50 * 1024 * 1024) throw Error('허용 파일은 PDF, PNG, JPEG, WebP이며 최대 50 MB입니다.');
    const path = owner + '/' + id + '.' + extension;
    const { error } = await supa.storage.from(bucket).upload(path, file, { contentType: type });
    if (error && error.statusCode !== '409' && error.status !== 409) throw error;
    return path;
  }

  async function run(control, task) {
    control.disabled = true;
    status.textContent = '처리 중…';
    try {
      await task();
      status.textContent = '완료';
    } catch (error) {
      status.textContent = '오류 · ' + error.message;
    } finally {
      control.disabled = false;
    }
  }

  let attemptId = null;
  form.addEventListener('submit', event => {
    event.preventDefault();
    run(event.submitter, async () => {
      const data = Object.fromEntries(new FormData(form));
      for (const key of ['title', 'unit', 'topic']) {
        data[key] = data[key].trim();
        if (!data[key]) throw Error('교재명, Unit, 소제목을 입력하세요.');
      }
      const correct = data.selected === data.correct;
      if (correct !== ['guessed', 'understood'].includes(data.classification)) {
        throw Error('오답 분류와 선택한 답을 확인하세요.');
      }
      if (data.book && (!data.page || !find('book', data.book))) throw Error('연결할 PDF의 페이지 번호를 입력하세요.');
      if (!data.question.trim() && !data.image.size) throw Error('영어 원문이나 문제 이미지를 입력하세요.');
      data.concepts = uniqueNames(lines(data.concepts));
      data.handwriting = uniqueNames(lines(data.handwriting)).map(nameKey);
      if (data.handwriting.some(key => !data.concepts.some(concept => nameKey(concept) === key))) {
        throw Error('손필기할 개념을 관련 개념에도 입력하세요.');
      }
      const existing = new Set(allConcepts().map(([key]) => key));
      data.handwriting = data.handwriting.filter(key => !existing.has(key));
      data.words = lines(data.words).map(line => {
        const [term, meaning = '', expression = ''] = line.split('|').map(part => part.trim());
        return { term, meaning, expression };
      }).filter(word => word.term);
      attemptId ||= crypto.randomUUID();
      data.image = data.image.size ? await upload(data.image, attemptId) : '';
      data.created = new Date().toISOString();
      await store('attempt', attemptId, data, true);
      attemptId = null;
      form.reset();
      form.elements.date.value = dateLabel(new Date());
      form.elements.selected.value = 'B';
    });
  });

  let bookId = null;
  bookForm.addEventListener('submit', event => {
    event.preventDefault();
    run(event.submitter, async () => {
      const fields = new FormData(bookForm);
      const title = fields.get('title').trim();
      if (!title) throw Error('교재명을 입력하세요.');
      bookId ||= crypto.randomUUID();
      const path = await upload(fields.get('file'), bookId);
      await store('book', bookId, { path, title, publisher: fields.get('publisher') }, true);
      bookId = null;
      bookForm.reset();
    });
  });

  function drawDay(date) {
    $('workspaceDay')?.remove();
    if (!owner || $('workspaceContent').hidden) return;
    const remaining = lecturesRemaining();
    const currentDay = dateLabel(new Date());
    const inPlan = date >= '2026-12-08' && date <= deadline;
    const weekday = ![0, 6].includes(new Date(date + 'T12:00:00Z').getUTCDay());
    const schedule = scheduled().filter(item => !item.completed &&
      (item.date === date || (date === currentDay && item.date < date)));
    const node = document.createElement('div');
    node.id = 'workspaceDay';
    if (inPlan && weekday) {
      const studied = lectures.some(([key]) => find('lecture', key)?.date === date);
      const lectureDay = studied || remaining.length > 0 && [1, 2, 4].includes(new Date(date + 'T12:00:00Z').getUTCDay());
      const count = lectureDay ? 20 : date === deadline ? 40 : 30;
      const target = lectureDay && !studied ? ' · 강의 ' + remaining[0][1] : '';
      const attempts = questions().filter(question => question.date === date && question.coverage === 'individual').length;
      const batches = db.scores.filter(score => score.date === date && String(score.kind || score.type || 'MCQ').toUpperCase() === 'MCQ')
        .reduce((sum, score) => sum + Number(score.total), 0);
      node.innerHTML = `<p>1회독 계획 · 120분 · MCQ ${attempts + batches}/${count}문제${safe(target)}</p>`;
    }
    node.innerHTML += schedule.map(item => `<div class="mini">${safe(item.title)} · ${item.day}일차 복습 · ${item.date}</div>`).join('');
    if (node.innerHTML) {
      node.append(buttonNode());
      $('todayTasks').append(node);
    }
  }

  function buttonNode() {
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = '문제 기록 · 복습 열기';
    control.onclick = () => document.querySelector('[data-tab="workspace"]').click();
    return control;
  }

  function drawMetrics() {
    const attemptRows = questions();
    const individual = attemptRows.filter(question => question.coverage === 'individual');
    const correct = individual.filter(question => question.correct === question.selected).length +
      db.scores.reduce((sum, score) => sum + Number(score.correct), 0);
    const total = individual.length + db.scores.reduce((sum, score) => sum + Number(score.total), 0);
    const modernConcepts = aggregate(attemptRows, 'concepts', x => x);
    const mastered = modernConcepts.filter(([, entry]) =>
      [...entry.questions.values()].at(-1).classification === 'understood').length;
    $('accuracyNum').textContent = total ? Math.round(100 * correct / total) + '%' : '—';
    $('questionsNum').textContent = total ? `${correct} / ${total}문제` : '기록 없음';
    $('workspaceMetrics').innerHTML = `<p>실제 정답률 · ${total ? Math.round(100 * correct / total) + '%' : '—'} (${correct}/${total})</p>
      <p>개념 숙련도 · ${mastered}/${modernConcepts.length}개 (개념별 마지막 풀이 기준)</p>
      <p class="muted">기존 MCQ·TBS 합계와 개별 풀이를 합산합니다. 이미 집계된 세션을 선택한 문제와 기존 복구 오답은 정답률에 추가하지 않습니다.</p>`;
  }

  function draw() {
    if (!owner || $('workspaceContent').hidden) return;
    const attemptRows = questions();
    const book = form.elements.book.value;
    form.elements.book.innerHTML = option('', '선택 안 함') + ofKind('book')
      .map(row => option(row.record_key, row.data.publisher + ' · ' + row.data.title)).join('');
    form.elements.book.value = book;
    if (form.elements.book.selectedIndex < 0) form.elements.book.value = '';
    const coverage = form.elements.coverage.value;
    form.elements.coverage.innerHTML = option('individual', '개별 풀이로 집계') +
      db.scores.map(score => option('batch:' + score.id, `기존 집계 · ${score.date} · ${score.correct}/${score.total} · Unit ${score.unit}`)).join('');
    form.elements.coverage.value = coverage;
    if (form.elements.coverage.selectedIndex < 0) form.elements.coverage.value = 'individual';
    $('workspaceBooks').innerHTML = ofKind('book').map(row =>
      `<div class="entry">${safe(row.data.publisher)} · ${safe(row.data.title)} ${button('book', row.record_key, 'PDF 열기')}</div>`
    ).join('') || empty;
    $('workspaceLectures').innerHTML = lectures.map(([key, label, initial]) => {
      const progress = find('lecture', key);
      const done = progress?.done ?? initial;
      return `<div class="entry">${safe(label)} · ${done ? '수강 완료' : '미수강'} ${progress?.date || ''}
        ${button('lecture', key, done ? '미수강으로 표시' : '수강 완료')}</div>`;
    }).join('');
    const currentDay = dateLabel(new Date());
    $('workspaceReviews').innerHTML = scheduled().map(item => {
      const done = item.completed ? '완료 ' + dateLabel(new Date(item.completed)) : item.date <= currentDay
        ? button('review', item.key, '복습 완료') : '예정';
      return `<div class="entry">${safe(item.title)} · ${item.day}일차 · ${item.date} · ${done}</div>`;
    }).join('') || empty;
    $('workspaceAttempts').innerHTML = [...attemptRows].reverse().map(question => `
      <details class="entry" id="attempt-${safe(question.id)}"><summary>${safe(question.topic)} · ${classifications[question.classification]}</summary>
        <p>${safe(question.date)} · ${safe(question.publisher)} · ${safe(question.title)} · Unit ${safe(question.unit)}</p>
        <p>인쇄 페이지 ${safe(question.printed || '—')} · PDF 페이지 ${safe(question.page || '—')}</p>
        ${question.book ? button('page', question.id, '관련 PDF 페이지 열기') : ''}
        ${question.image ? button('image', question.id, '문제 이미지 열기') : ''}
        <p class="preserve">${safe(question.question)}</p><p class="preserve">${safe(question.translation)}</p>
        <p>정답 ${safe(question.correct)} · 선택 ${safe(question.selected)}</p>
        ${['A', 'B', 'C', 'D'].map(letter => `<p class="preserve">${letter} · ${safe(question[letter])}</p>`).join('')}
        <p>관련 개념 · ${safe(question.concepts.join(', '))}</p>
      </details>`).join('') || empty;
    $('workspaceConcepts').innerHTML = allConcepts().map(([key, entry]) => {
      const related = [...entry.questions.values()];
      const handwriting = related.some(question => question.handwriting?.includes(key));
      const complete = find('handwriting', key)?.done;
      return `<div class="entry"><strong>${safe(entry.item)}</strong> · ${related.length}회
        <div>${related.map(question => button('question', question.id, question.topic)).join('')}</div>
        ${handwriting ? button('handwriting', key, complete ? '손필기 완료 ✓ · 취소' : '손필기 완료 체크') : ''}
      </div>`;
    }).join('') || empty;
    $('workspaceWords').innerHTML = aggregate([...attemptRows, ...legacyQuestions()], 'words', word => word.term)
      .map(([, entry], rank) => `<div class="entry">${rank + 1}. <strong>${safe(entry.item.term)}</strong> · ${entry.questions.size}회
        <p>${safe([...entry.meanings].join(' / '))}</p><small>${safe([...entry.expressions].join(' / '))}</small></div>`)
      .join('') || empty;
    drawMetrics();
    drawDay($('dayPicker').value || currentDay);
    window.dispatchEvent(new Event('reg-unit-data'));
  }

  $('workspace').addEventListener('click', event => {
    const control = event.target.closest('[data-work-action]');
    if (!control || !owner) return;
    const { workAction: action, key } = control.dataset;
    if (action === 'question') {
      if (key.startsWith('legacy-')) {
        document.querySelector('[data-tab="aiNotes"]').click();
        $('aiSearch').value = control.textContent;
        $('aiSearch').dispatchEvent(new Event('input'));
      } else {
        const item = $('attempt-' + key);
        item.open = true;
        item.scrollIntoView({ block: 'center' });
      }
      return;
    }
    const asset = ['book', 'page', 'image'].includes(action);
    const preview = asset ? window.open('about:blank', '_blank') : null;
    if (preview) preview.opener = null;
    run(control, async () => {
      if (asset) {
        if (!preview) throw Error('팝업을 허용한 다음 다시 열어 주세요.');
        try {
          const question = find('attempt', key);
          const path = action === 'image' ? question.image : find('book', action === 'page' ? question.book : key).path;
          const { data, error } = await supa.storage.from(bucket).createSignedUrl(path, 180);
          if (error) throw error;
          preview.location.replace(data.signedUrl + (action === 'page' ? '#page=' + Number(question.page) : ''));
        } catch (error) {
          preview.close();
          throw error;
        }
      }
      if (action === 'review') await store('review', key, { at: new Date().toISOString() }, true);
      if (action === 'handwriting') await store('handwriting', key, { done: !find('handwriting', key)?.done });
      if (action === 'lecture') {
        const initial = lectures.find(item => item[0] === key)[2];
        await store('lecture', key, { done: !(find('lecture', key)?.done ?? initial), date: dateLabel(new Date()) });
      }
    });
  });
  window.regWorkspaceDay = date => {
    if (!owner || $('workspaceContent').hidden) return;
    drawDay(date);
    drawMetrics();
  };
  window.regUnitWorkspace = {
    snapshot: () => {
      const ready = Boolean(owner && !$('workspaceContent').hidden);
      return { ready, attempts: ready ? questions() : [], books: ready ? ofKind('book') : [] };
    },
    savePractice: async (key, data) => {
      if (!owner || $('workspaceContent').hidden) throw Error('클라우드 기록을 먼저 불러오세요.');
      if (!key || !data.practice_id || !['A','B','C','D'].includes(data.selected) ||
          !['A','B','C','D'].includes(data.correct)) throw Error('유효하지 않은 풀이 기록입니다.');
      await store('attempt', 'practice-' + key, {
        ...data, date: dateLabel(new Date()), created: new Date().toISOString()
      }, true);
    }
  };
  return { connect, draw };
}

