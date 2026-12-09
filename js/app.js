/* 原生静态生日游戏。状态只用于关卡顺序，不是安全认证。 */
(() => {
  'use strict';
  const C = window.BIRTHDAY_CONFIG;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const stages = ['password', 'welcome', 'quiz', 'captcha', 'puzzle', 'unlock', 'gifts'];
  const freshState = () => ({ stage: 'password', answers: [], captchaPassed: false, puzzlePassed: false, giftsUnlocked: false, openedGifts: [], revealedGifts: [] });
  let state = freshState();
  let quizIndex = 0;
  let passwordBusy = false;
  let passwordAttempts = 0;
  let selection = new Set();
  let puzzle = null;
  let holdStart = 0;
  let holdFrame = 0;
  let holdPointer = null;
  let holdKey = null;
  let toastTimer;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const icon = (name, extra = '') => `<svg class="icon ${extra}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const stageIndex = (name) => stages.indexOf(name);
  const configSignature = JSON.stringify([C.password, C.questions, C.captchaImages, C.puzzle, C.gifts, C.letter]);

  function notify(message) {
    clearTimeout(toastTimer);
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3000);
  }

  function save() {
    if (!C.persistProgress) return;
    try { localStorage.setItem(C.storageKey, JSON.stringify({ signature: configSignature, state })); }
    catch { /* Safari 隐私模式或存储被禁用时继续游戏。 */ }
  }

  function restore() {
    if (!C.persistProgress) return;
    try {
      const stored = JSON.parse(localStorage.getItem(C.storageKey));
      const s = stored?.state;
      if (stored?.signature !== configSignature || !s || !stages.includes(s.stage)) return;
      if (!Array.isArray(s.answers) || !Array.isArray(s.openedGifts)) return;
      if (s.answers.length > C.questions.length || s.answers.some((a, i) => !Number.isInteger(a) || a < 0 || a >= C.questions[i].options.length)) return;
      if (stageIndex(s.stage) >= stageIndex('captcha') && s.answers.length !== C.questions.length) return;
      if (stageIndex(s.stage) >= stageIndex('puzzle') && s.captchaPassed !== true) return;
      if (stageIndex(s.stage) >= stageIndex('unlock') && s.puzzlePassed !== true) return;
      if (s.stage === 'gifts' && s.giftsUnlocked !== true) return;
      const knownIds = [...C.gifts.map(g => g.id), 'letter'];
      const revealIds = C.gifts.filter(g => g.reveal).map(g => g.id);
      const revealed = Array.isArray(s.revealedGifts) ? s.revealedGifts : [];
      state = {
        ...freshState(), ...s,
        openedGifts: s.openedGifts.filter(id => knownIds.includes(id)),
        revealedGifts: revealed.filter(id => revealIds.includes(id) && s.openedGifts.includes(id))
      };
      quizIndex = Math.min(state.answers.length, C.questions.length);
    } catch { /* 损坏或过期的本地记录不会阻止进入。 */ }
  }

  function reveal(name, scroll = true) {
    const section = $(`#${name}`);
    if (!section) return;
    section.hidden = false;
    if (scroll) requestAnimationFrame(() => section.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' }));
  }

  function transition(next) {
    if (stageIndex(next) !== stageIndex(state.stage) + 1) return false;
    if (next === 'captcha' && state.answers.length !== C.questions.length) return false;
    if (next === 'puzzle' && !state.captchaPassed) return false;
    if (next === 'unlock' && !state.puzzlePassed) return false;
    if (next === 'gifts' && !state.giftsUnlocked) return false;
    state.stage = next;
    save();
    updateProgress();
    if (next === 'welcome') showArchive();
    else reveal(next);
    return true;
  }

  function updateProgress() {
    $$('#mission-progress li').forEach(item => {
      const index = stageIndex(item.dataset.step);
      const complete = stageIndex(state.stage) > index;
      item.classList.toggle('complete', complete);
      item.classList.toggle('active', stageIndex(state.stage) === index);
      if (stageIndex(state.stage) === index) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
      item.querySelector('span').textContent = complete ? '✓' : String(index - 1).padStart(2, '0');
    });
  }

  function showArchive() {
    $('#gate').hidden = true;
    $('#archive').hidden = false;
    for (const name of ['quiz', 'captcha', 'puzzle', 'unlock', 'gifts']) {
      if (stageIndex(state.stage) >= stageIndex(name)) reveal(name, false);
    }
    if (state.stage !== 'welcome' && state.stage !== 'password') {
      $('#begin-button').innerHTML = `<span>继续生日认证</span>${icon('arrow')}`;
    }
    updateProgress();
  }

  function validateConfig() {
    if (!C || !/^\d{4}$/.test(C.password)) throw new Error('config.js 中的 password 必须是四位数字字符串。');
    if (!Array.isArray(C.questions) || !C.questions.length || C.questions.some(q => !Array.isArray(q.options) || q.options.length !== 4 || !Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3)) throw new Error('请为每道题配置四个选项及 0～3 的 correctIndex。');
    if (!Array.isArray(C.captchaImages) || C.captchaImages.length !== 9 || new Set(C.captchaImages.map(i => i.id)).size !== 9 || !C.captchaImages.some(i => i.isCorrect)) throw new Error('九宫格需要九个唯一 id 的图片，并至少指定一张正确图片。');
    if (!Array.isArray(C.gifts) || C.gifts.some(g => !g.id || g.id === 'letter') || new Set(C.gifts.map(g => g.id)).size !== C.gifts.length) throw new Error('礼物 id 不能为空、重复或使用保留名称 letter。');
  }

  function fillContent() {
    document.title = C.websiteTitle;
    $$('[data-file]').forEach(el => { el.textContent = C.archiveNumber; });
    const year = C.letter.date?.match(/^\d{4}/)?.[0] || String(new Date().getFullYear());
    $$('[data-year]').forEach(el => { el.textContent = year; });
    $('#password-hint').textContent = C.passwordHint;
    $('#archive-name').textContent = `${C.girlfriendNickname} · 本人认证档案`;
    $('#subject-name').textContent = C.girlfriendName;
    $('#hero-image').src = C.heroImage;
    $('#hero-image').alt = C.heroImageAlt || `${C.girlfriendNickname}的生日档案照片`;
    const birthdayLabel = `${C.birthday.replaceAll('-', '.')} / ${C.age} 岁生日`;
    $('#hero-image').title = birthdayLabel;
    $('#subject-birthday').textContent = `${C.birthday.replaceAll('-', '.')} / ${C.age} 岁`;
    $('.hero-postscript').textContent = `3 项趣味验证 · ${C.gifts.length} 份神秘礼物 · 1 封心意`;
  }

  function setupPassword() {
    $('#password').addEventListener('input', e => {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
      e.target.removeAttribute('aria-invalid');
      $('#password-message').textContent = '';
    });
    $('#password-form').addEventListener('submit', e => {
      e.preventDefault();
      if (passwordBusy || state.stage !== 'password') return;
      const input = $('#password');
      if (input.value !== C.password) {
        const errors = C.passwordErrors?.length ? C.passwordErrors : ['再试一次，惊喜会等你。'];
        $('#password-message').textContent = input.value.length === 4 ? errors[passwordAttempts++ % errors.length] : '请先输入完整的四位数字口令。';
        input.setAttribute('aria-invalid', 'true');
        $('.password-card').classList.remove('shake');
        void $('.password-card').offsetWidth;
        $('.password-card').classList.add('shake');
        input.focus();
        input.select();
        return;
      }
      passwordBusy = true;
      input.blur();
      input.disabled = true;
      $('#password-submit').disabled = true;
      $('#password-submit span').textContent = '恭喜开锁成功！';
      $('#password-message').textContent = '正在调取寿星专属档案……';
      $('.password-card').classList.add('opening');
      $('#loading-bar').hidden = false;
      setTimeout(() => {
        $('#gate').classList.add('exiting');
        setTimeout(() => { transition('welcome'); window.scrollTo({ top: 0, behavior: 'instant' }); $('#begin-button').focus({ preventScroll: true }); }, reducedMotion ? 0 : 320);
      }, reducedMotion ? 150 : 1150);
    });
    $('#begin-button').addEventListener('click', () => {
      if (state.stage === 'welcome') transition('quiz');
      else reveal(state.stage);
    });
    $$('[data-nav]').forEach(button => button.addEventListener('click', () => {
      const name = button.dataset.nav;
      if (name === 'hero') reveal(name);
      else if (name === 'quiz' && state.stage === 'welcome') transition('quiz');
      else if (stageIndex(state.stage) >= stageIndex(name)) reveal(name);
      else notify('惊喜正在保管中，请先完成当前验证。');
    }));
  }

  function score() {
    return state.answers.reduce((total, answer, index) => total + Number(answer === C.questions[index].correctIndex), 0);
  }

  function renderQuiz() {
    const total = C.questions.length;
    const isResult = quizIndex >= total;
    $('#question-count').textContent = isResult ? 'MEMORY CHECK / COMPLETE' : `QUESTION ${String(quizIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    $('#question-score').textContent = `得分 ${score()} / ${total}`;
    const nextButton = $('#quiz-next');
    $('#quiz-feedback').textContent = '';
    $('#quiz-feedback').className = 'feedback';
    if (isResult) {
      const percentage = Math.round(score() / total * 100);
      const comment = [...C.scoreComments].sort((a, b) => b.min - a.min).find(c => percentage >= c.min) || { title: '生日快乐！', text: '所有的心意，都属于你。' };
      $('#quiz-content').innerHTML = `<div class="quiz-result"><p class="eyebrow">我们的默契指数</p><div class="result-number">${percentage}<small> / 100</small></div><h3>${esc(comment.title)}</h3><p>${esc(comment.text)}</p></div>`;
      nextButton.disabled = stageIndex(state.stage) > stageIndex('quiz');
      nextButton.querySelector('span').textContent = nextButton.disabled ? '专属记忆验证已完成' : '继续，接受可爱认证';
      return;
    }
    const q = C.questions[quizIndex];
    $('#quiz-content').innerHTML = `<h3>${esc(q.question)}</h3><div class="quiz-options">${q.options.map((option, i) => `<button class="quiz-option" data-answer="${i}" aria-label="${String.fromCharCode(65 + i)}、${esc(option)}"><span class="option-letter">${String.fromCharCode(65 + i)}</span><span>${esc(option)}</span></button>`).join('')}</div>`;
    nextButton.querySelector('span').textContent = quizIndex === total - 1 ? '查看我们的默契分数' : '下一题';
    nextButton.disabled = state.answers[quizIndex] === undefined;
    $$('.quiz-option').forEach(button => button.addEventListener('click', () => {
      if (state.stage !== 'quiz' || state.answers[quizIndex] !== undefined) return;
      state.answers[quizIndex] = Number(button.dataset.answer);
      save();
      paintAnswer();
    }));
    if (state.answers[quizIndex] !== undefined) paintAnswer();
  }

  function paintAnswer() {
    const q = C.questions[quizIndex];
    const answer = state.answers[quizIndex];
    $$('.quiz-option').forEach(button => {
      button.disabled = true;
      const index = Number(button.dataset.answer);
      button.classList.toggle('correct', index === q.correctIndex);
      button.classList.toggle('wrong', index === answer && answer !== q.correctIndex);
    });
    $('#question-score').textContent = `得分 ${score()} / ${C.questions.length}`;
    $('#quiz-feedback').textContent = `${answer === q.correctIndex ? '✓ 答对了！' : `正确答案：${String.fromCharCode(65 + q.correctIndex)}。`}${q.explanation}`;
    $('#quiz-feedback').className = `feedback ${answer === q.correctIndex ? 'success' : 'error'}`;
    $('#quiz-next').disabled = false;
  }

  function setupQuiz() {
    renderQuiz();
    $('#quiz-next').addEventListener('click', () => {
      if (state.stage !== 'quiz') return;
      if (quizIndex >= C.questions.length) {
        if (transition('captcha')) renderQuiz();
        return;
      }
      if (state.answers[quizIndex] === undefined) return;
      quizIndex++;
      renderQuiz();
    });
  }

  function setupCaptcha() {
    const photos = [...C.captchaImages];
    if (C.shuffleCaptcha) for (let i = photos.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [photos[i], photos[j]] = [photos[j], photos[i]];
    }
    $('#photo-grid').innerHTML = photos.map(photo => `<button class="photo-tile" data-photo="${esc(photo.id)}" aria-label="${esc(photo.alt)}" aria-pressed="false"><img src="${esc(photo.src)}" alt="${esc(photo.alt)}" loading="lazy"><span class="photo-check">${icon('check')}</span></button>`).join('');
    $$('.photo-tile').forEach(button => button.addEventListener('click', () => {
      if (state.stage !== 'captcha' || state.captchaPassed) return;
      const id = button.dataset.photo;
      if (selection.has(id)) selection.delete(id); else selection.add(id);
      button.classList.toggle('selected', selection.has(id));
      button.setAttribute('aria-pressed', String(selection.has(id)));
      $('#selection-count').textContent = `已选择 ${selection.size} 张`;
    }));
    $('#captcha-submit').addEventListener('click', () => {
      if (state.stage !== 'captcha') return;
      if (state.captchaPassed) { if (transition('puzzle')) renderCaptchaPassed(); return; }
      const expected = C.captchaImages.filter(photo => photo.isCorrect).map(photo => photo.id);
      const correct = selection.size === expected.length && expected.every(id => selection.has(id));
      if (!correct) {
        $('#captcha-feedback').className = 'feedback error';
        $('#captcha-feedback').textContent = selection.size ? '还有小可爱被漏选或认错啦。点一下可以取消，再仔细看看。' : '先选出你心中最可爱的小猫咪吧。';
        return;
      }
      state.captchaPassed = true;
      save();
      renderCaptchaPassed();
    });
    if (state.captchaPassed) renderCaptchaPassed();
  }

  function renderCaptchaPassed() {
    selection = new Set(C.captchaImages.filter(i => i.isCorrect).map(i => i.id));
    $$('.photo-tile').forEach(button => {
      button.disabled = true;
      button.classList.toggle('selected', selection.has(button.dataset.photo));
      button.setAttribute('aria-pressed', String(selection.has(button.dataset.photo)));
    });
    $('#selection-count').textContent = `已选择 ${selection.size} 张`;
    $('#captcha-feedback').className = 'feedback success';
    $('#captcha-feedback').textContent = `✓ 验证通过！系统确认：你就是全世界最可爱的${C.girlfriendNickname}。`;
    $('#captcha-submit span').textContent = stageIndex(state.stage) > stageIndex('captcha') ? '图像身份验证已完成' : '继续验证';
    $('#captcha-submit').disabled = stageIndex(state.stage) > stageIndex('captcha');
  }

  function puzzlePath(x, y) {
    // 72×72 主体，上右两侧凸起、下左两侧凹槽；真正的拼图轮廓。
    return `M${x} ${y}h23c-8-20 34-20 26 0h23v23c20-8 20 34 0 26v23h-23c8-20-34-20-26 0H${x}v-23c20 8 20-34 0-26Z`;
  }

  function setupPuzzle() {
    const startX = 17;
    const targetX = 245 + Math.round(Math.random() * 155);
    const y = 125 + Math.round(Math.random() * 80);
    puzzle = { startX, targetX, y, max: 480, position: 0, dragging: false, resetting: false, pointerId: null, grabOffset: 0, resetTimer: null };
    $('#puzzle-photo').src = C.puzzle.image;
    $('#puzzle-photo').alt = C.puzzle.alt;
    $('#puzzle-piece-image').setAttribute('href', C.puzzle.image);
    const path = puzzlePath(targetX, y);
    $('#piece-clip-path').setAttribute('d', path);
    $('#puzzle-hole').setAttribute('d', path);
    $('#puzzle-piece-outline').setAttribute('d', path);
    $('#puzzle-slider').setAttribute('aria-valuemax', String(puzzle.max));
    const slider = $('#puzzle-slider');
    function usable() { return state.stage === 'puzzle' && !state.puzzlePassed && !puzzle.resetting; }
    function moveFromPointer(event) {
      const rect = slider.getBoundingClientRect();
      const travel = rect.width - 2 - $('#slider-handle').offsetWidth;
      if (travel <= 0) return;
      setPuzzlePosition((event.clientX - rect.left - 1 - puzzle.grabOffset) / travel * puzzle.max);
    }
    slider.addEventListener('pointerdown', e => {
      if (!usable() || (e.pointerType === 'mouse' && e.button !== 0)) return;
      // 仅拖动手柄才开始；点击轨道不会直接通过。
      if (!e.target.closest('#slider-handle')) return;
      e.preventDefault();
      puzzle.dragging = true;
      puzzle.pointerId = e.pointerId;
      puzzle.grabOffset = e.clientX - $('#slider-handle').getBoundingClientRect().left;
      slider.setPointerCapture(e.pointerId);
      slider.focus({ preventScroll: true });
      slider.classList.add('dragging');
    });
    slider.addEventListener('pointermove', e => {
      if (!puzzle.dragging || e.pointerId !== puzzle.pointerId) return;
      e.preventDefault();
      moveFromPointer(e);
    });
    slider.addEventListener('pointerup', e => {
      if (!puzzle.dragging || e.pointerId !== puzzle.pointerId) return;
      moveFromPointer(e);
      puzzle.dragging = false;
      puzzle.pointerId = null;
      slider.classList.remove('dragging');
      if (slider.hasPointerCapture(e.pointerId)) slider.releasePointerCapture(e.pointerId);
      verifyPuzzle();
    });
    function cancelDrag() {
      if (!puzzle.dragging) return;
      puzzle.dragging = false;
      puzzle.pointerId = null;
      slider.classList.remove('dragging');
      resetPuzzle();
    }
    slider.addEventListener('pointercancel', cancelDrag);
    slider.addEventListener('lostpointercapture', cancelDrag);
    slider.addEventListener('keydown', e => {
      if (!usable()) return;
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', ' '].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowLeft') setPuzzlePosition(puzzle.position - (e.shiftKey ? 20 : 5));
      if (e.key === 'ArrowRight') setPuzzlePosition(puzzle.position + (e.shiftKey ? 20 : 5));
      if (e.key === 'Home') setPuzzlePosition(0);
      if (e.key === 'End') setPuzzlePosition(puzzle.max);
      if (e.key === 'Enter' || e.key === ' ') verifyPuzzle();
    });
    $('#puzzle-next').addEventListener('click', () => {
      if (transition('unlock')) {
        $('#puzzle-next').disabled = true;
        $('#puzzle-next span').textContent = '照片拼图验证已完成';
      }
    });
    new ResizeObserver(() => setPuzzlePosition(puzzle.position)).observe(slider);
    setPuzzlePosition(state.puzzlePassed ? targetX - startX : 0);
    if (state.puzzlePassed) paintPuzzleSolved();
  }

  function setPuzzlePosition(value) {
    puzzle.position = Math.max(0, Math.min(puzzle.max, value));
    const slider = $('#puzzle-slider');
    const travel = Math.max(0, slider.clientWidth - $('#slider-handle').offsetWidth);
    const offset = puzzle.position / puzzle.max * travel;
    $('#puzzle-piece').setAttribute('transform', `translate(${puzzle.startX + puzzle.position - puzzle.targetX} 0)`);
    // CSS transform 也用于失败复位过渡（SVG 属性仅作为兼容后备）。
    $('#puzzle-piece').style.transform = `translateX(${puzzle.startX + puzzle.position - puzzle.targetX}px)`;
    $('#slider-handle').style.transform = `translateX(${offset}px)`;
    $('#slider-fill').style.width = `${offset + 25}px`;
    slider.setAttribute('aria-valuenow', String(Math.round(puzzle.position)));
    slider.setAttribute('aria-valuetext', state.puzzlePassed ? '拼图验证完成' : `拼图位置 ${Math.round(puzzle.position)}，使用方向键移动，回车确认`);
  }

  function verifyPuzzle() {
    if (state.stage !== 'puzzle' || state.puzzlePassed || puzzle.resetting) return;
    // 真实位置误差判定：拼图片的当前位置与随机目标位置比较。
    const error = Math.abs(puzzle.startX + puzzle.position - puzzle.targetX);
    if (error <= Math.min(25, Math.max(3, Number(C.puzzle.tolerance) || 12))) {
      state.puzzlePassed = true;
      setPuzzlePosition(puzzle.targetX - puzzle.startX);
      save();
      paintPuzzleSolved();
    } else {
      $('#puzzle-feedback').textContent = '差一点点。把这一小块对准照片里的缺口，再试一次。';
      $('#puzzle-feedback').className = 'feedback error';
      resetPuzzle();
    }
  }

  function resetPuzzle() {
    puzzle.resetting = true;
    $('#puzzle-slider').classList.add('resetting');
    $('#puzzle-piece').classList.add('resetting');
    setPuzzlePosition(0);
    clearTimeout(puzzle.resetTimer);
    puzzle.resetTimer = setTimeout(() => {
      puzzle.resetting = false;
      $('#puzzle-slider').classList.remove('resetting');
      $('#puzzle-piece').classList.remove('resetting');
    }, reducedMotion ? 20 : 380);
  }

  function paintPuzzleSolved() {
    $('#puzzle-board').classList.add('solved');
    $('#puzzle-slider').classList.add('solved');
    $('#puzzle-slider').setAttribute('aria-disabled', 'true');
    $('#slider-handle').innerHTML = icon('check');
    $('#slider-instruction').textContent = '照片完整了，心意也准备好了。';
    $('#puzzle-feedback').className = 'feedback success';
    $('#puzzle-feedback').textContent = '✓ 拼图成功！又多了一张值得好好收藏的画面。';
    $('#puzzle-next').hidden = false;
    if (stageIndex(state.stage) > stageIndex('puzzle')) {
      $('#puzzle-next').disabled = true;
      $('#puzzle-next span').textContent = '照片拼图验证已完成';
    }
  }

  function cancelHold() {
    if (!holdStart) return;
    holdStart = 0;
    holdPointer = null;
    holdKey = null;
    cancelAnimationFrame(holdFrame);
    if (!state.giftsUnlocked) {
      $('#hold-fill').style.transform = 'scaleX(0)';
      $('#hold-label').textContent = `长按 ${Math.max(500, Number(C.holdDuration) || 2000) / 1000} 秒，解锁你的生日礼物`;
      $('#hold-feedback').textContent = '差一点就拆开了，再长按一次吧。';
    }
  }

  function beginHold() {
    if (state.stage !== 'unlock' || state.giftsUnlocked || holdStart) return;
    holdStart = performance.now();
    const duration = Math.max(500, Number(C.holdDuration) || 2000);
    function tick(now) {
      if (!holdStart) return;
      const ratio = Math.min(1, (now - holdStart) / duration);
      $('#hold-fill').style.transform = `scaleX(${ratio})`;
      $('#hold-label').textContent = `惊喜正在靠近…… ${Math.round(ratio * 100)}%`;
      if (ratio < 1) holdFrame = requestAnimationFrame(tick);
      else unlockGifts();
    }
    holdFrame = requestAnimationFrame(tick);
  }

  function unlockGifts() {
    if (state.stage !== 'unlock' || state.giftsUnlocked) return;
    holdStart = 0;
    holdPointer = null;
    holdKey = null;
    state.giftsUnlocked = true;
    save();
    paintUnlocked();
    $('.unlock-emblem').classList.add('opening');
    celebrate();
    setTimeout(() => transition('gifts'), reducedMotion ? 0 : 650);
  }

  function paintUnlocked() {
    $('#hold-button').disabled = true;
    $('#hold-fill').style.transform = 'scaleX(1)';
    $('#hold-label').textContent = '生日礼物已解锁，所有心意都属于你';
    $('.hold-symbol').textContent = '✓';
    $('#hold-feedback').textContent = 'SIGNED, SEALED, DELIVERED. 生日快乐！';
  }

  function setupHold() {
    const button = $('#hold-button');
    const duration = Math.max(500, Number(C.holdDuration) || 2000);
    $('#hold-label').textContent = `长按 ${duration / 1000} 秒，解锁你的生日礼物`;
    button.addEventListener('contextmenu', e => e.preventDefault());
    button.addEventListener('pointerdown', e => {
      if (state.stage !== 'unlock' || holdStart || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      holdPointer = e.pointerId;
      button.setPointerCapture(e.pointerId);
      beginHold();
    });
    button.addEventListener('pointermove', e => {
      if (holdPointer !== e.pointerId) return;
      const r = button.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cancelHold();
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(event, e => { if (e.pointerId === holdPointer) cancelHold(); });
    }
    button.addEventListener('keydown', e => {
      if (![' ', 'Enter'].includes(e.key)) return;
      e.preventDefault();
      if (e.repeat || holdStart) return;
      holdKey = e.key;
      beginHold();
    });
    button.addEventListener('keyup', e => { if (e.key === holdKey) { e.preventDefault(); cancelHold(); } });
    button.addEventListener('blur', cancelHold);
    window.addEventListener('blur', cancelHold);
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancelHold(); });
    if (state.giftsUnlocked) paintUnlocked();
  }

  function celebrate() {
    if (reducedMotion) return;
    const colors = ['#e65b38', '#568ba5', '#dce8dd', '#d9b35d', '#202c28'];
    $('#confetti').innerHTML = Array.from({ length: 42 }, (_, i) => `<i style="--x:${Math.random() * 100}%;--color:${colors[i % colors.length]};--duration:${2 + Math.random() * 1.8}s;--delay:${Math.random() * .5}s"></i>`).join('');
    setTimeout(() => { $('#confetti').innerHTML = ''; }, 4500);
  }

  function voucherBody(gift) {
    const isRevealed = state.revealedGifts.includes(gift.id);
    const content = isRevealed && gift.reveal ? { ...gift, ...gift.reveal } : gift;
    const revealButton = gift.reveal && !isRevealed
      ? `<button class="button gift-reveal-button" data-reveal-gift="${esc(gift.id)}" aria-controls="detail-${esc(gift.id)}"><span>${esc(gift.reveal.buttonText || '我听见啦，揭晓礼物')}</span>${icon('arrow')}</button>` : '';
    return `<div class="voucher-visual"><img src="${esc(content.image)}" alt="${esc(content.imageAlt || content.name)}" loading="lazy"><span class="mono">${esc(gift.voucherNumber)}</span></div><div class="voucher-copy"><p class="eyebrow">${esc(content.voucherTitle || C.voucherTitle)}</p><h3 id="title-${esc(gift.id)}">${esc(content.name)}</h3><p class="redeem-text">${esc(content.redeemText)}</p><p class="gift-description">${esc(content.description)}</p><h4>${esc(content.reasonTitle || '为什么想送给你？')}</h4><p class="reason">${esc(content.reason)}</p>${revealButton}<span class="stamp">${esc(content.stamp)}</span></div><div class="voucher-stub mono">BIRTHDAY GIFT VOUCHER · FOR ${esc(C.girlfriendNickname)} ONLY</div>`;
  }

  function voucher(gift) {
    return `<article class="gift-detail voucher${state.revealedGifts.includes(gift.id) ? ' revealed' : ''}" id="detail-${esc(gift.id)}" hidden aria-labelledby="title-${esc(gift.id)}">${voucherBody(gift)}</article>`;
  }

  function revealGift(id) {
    if (state.stage !== 'gifts' || !state.giftsUnlocked || !state.openedGifts.includes(id) || state.revealedGifts.includes(id)) return;
    const gift = C.gifts.find(g => g.id === id);
    const detail = document.getElementById(`detail-${id}`);
    if (!gift?.reveal || !detail || detail.hidden) return;
    state.revealedGifts.push(id);
    save();
    // 确认后才创建第二步的图片与文案，不提前请求实车图片。
    detail.innerHTML = voucherBody(gift);
    detail.classList.add('revealed', 'reveal-animation');
    const heading = document.getElementById(`title-${id}`);
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    openGift(id, true);
    setTimeout(() => detail.classList.remove('reveal-animation'), 650);
  }

  function letter() {
    const L = C.letter;
    return `<article id="detail-letter" class="gift-detail letter" hidden aria-labelledby="letter-title"><div class="letter-meta mono"><span>A LETTER, JUST FOR YOU.</span><time>${esc(L.date)}</time></div><h3 id="letter-title">${esc(L.title)}</h3><div class="letter-body"><p>${esc(L.salutation)}</p>${L.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}</div>${L.photo ? `<img class="letter-photo" src="${esc(L.photo)}" alt="${esc(L.photoAlt)}" loading="lazy">` : ''}<div class="letter-signature">${esc(L.signature)}<br><span class="mono">${esc(L.date)}</span></div><p class="letter-final">${esc(L.finalWish)}</p></article>`;
  }

  function setupGifts() {
    const gifts = [...C.gifts, { id: 'letter', label: '一封只写给你的信' }];
    $('#gift-grid').innerHTML = gifts.map((gift, index) => `<button class="gift-card" data-gift="${esc(gift.id)}" aria-expanded="false" aria-controls="detail-${esc(gift.id)}"><span class="gift-code mono">${gift.id === 'letter' ? 'THE LAST, BUT NOT LEAST.' : `SURPRISE ${String(index + 1).padStart(2, '0')}`}</span>${icon(gift.id === 'letter' ? 'letter' : 'gift')}<strong>${esc(gift.label)}</strong><span class="gift-action">点击拆开 ＋</span></button>`).join('');
    $('#gift-details').innerHTML = C.gifts.map(voucher).join('') + letter();
    $('#gift-details').addEventListener('click', event => {
      const button = event.target.closest('[data-reveal-gift]');
      if (button) revealGift(button.dataset.revealGift);
    });
    $$('.gift-card').forEach(button => button.addEventListener('click', () => {
      if (state.stage !== 'gifts' || !state.giftsUnlocked) return;
      const id = button.dataset.gift;
      if (!state.openedGifts.includes(id)) {
        state.openedGifts.push(id);
        save();
        button.classList.add('animating');
        setTimeout(() => button.classList.remove('animating'), 650);
      }
      openGift(id, true);
    }));
    if (state.giftsUnlocked) state.openedGifts.forEach(id => openGift(id, false));
  }

  function openGift(id, scroll) {
    if (!state.giftsUnlocked) return;
    const button = $$('.gift-card').find(b => b.dataset.gift === id);
    const detail = document.getElementById(`detail-${id}`);
    if (!button || !detail) return;
    button.classList.add('opened');
    button.setAttribute('aria-expanded', 'true');
    button.querySelector('.gift-action').textContent = state.revealedGifts.includes(id) ? '已揭晓 · 再看一次' : '已开启 · 再看一次';
    detail.hidden = false;
    if (scroll) requestAnimationFrame(() => detail.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' }));
  }

  function setupImages() {
    // 捕获图片错误，动态加入的礼物和九宫格图片同样适用。
    document.addEventListener('error', e => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement) || img.dataset.fallback) return;
      img.dataset.fallback = 'true';
      img.classList.add('image-fallback');
      img.src = 'assets/images/placeholder.svg';
      if (img.id === 'puzzle-photo') $('#puzzle-piece-image').setAttribute('href', 'assets/images/placeholder.svg');
    }, true);
    const photo = $('#puzzle-photo');
    if (photo.complete && !photo.naturalWidth && photo.getAttribute('src')) photo.dispatchEvent(new Event('error'));
  }

  function setupMusic() {
    if (!C.music?.src) return;
    const audio = new Audio(C.music.src);
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = Math.max(0, Math.min(1, C.music.volume ?? .35));
    const toggle = $('#music-toggle');
    toggle.hidden = false;
    toggle.addEventListener('click', async () => {
      if (!audio.paused) { audio.pause(); toggle.setAttribute('aria-pressed', 'false'); toggle.setAttribute('aria-label', '开启背景音乐'); return; }
      try { await audio.play(); toggle.setAttribute('aria-pressed', 'true'); toggle.setAttribute('aria-label', '关闭背景音乐'); }
      catch { notify('音乐暂时无法播放，请检查音频文件是否存在。'); }
    });
  }

  function setupDebug() {
    if (!C.debug) return;
    const panel = document.createElement('div');
    panel.className = 'debug-panel';
    panel.innerHTML = '开发调试 · 送出前关闭<br><button data-debug="puzzle">跳到拼图</button><button data-debug="unlock">跳到长按</button><button data-debug="reset">重置</button>';
    document.body.append(panel);
    panel.addEventListener('click', e => {
      const action = e.target.dataset.debug;
      if (!action) return;
      if (action === 'reset') {
        try { localStorage.removeItem(C.storageKey); } catch { /* 忽略禁用存储 */ }
        location.reload();
        return;
      }
      state.answers = C.questions.map(q => q.correctIndex);
      state.captchaPassed = true;
      state.puzzlePassed = action === 'unlock';
      state.stage = action;
      quizIndex = C.questions.length;
      renderQuiz();
      renderCaptchaPassed();
      if (state.puzzlePassed) paintPuzzleSolved();
      showArchive();
      reveal(action);
      save();
    });
  }

  try {
    validateConfig();
    restore();
    setupImages();
    fillContent();
    setupPassword();
    setupQuiz();
    setupCaptcha();
    setupPuzzle();
    setupHold();
    setupGifts();
    setupMusic();
    setupDebug();
    if (state.stage !== 'password') showArchive();
    // 礼物已经解锁但动画中刷新时，从最终礼物区继续。
    if (state.giftsUnlocked && state.stage === 'unlock') transition('gifts');
  } catch (error) {
    $('#password-message').textContent = `配置需要调整：${error.message}`;
    $('#password-submit').disabled = true;
    console.error(error);
  }
})();
