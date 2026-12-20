(() => {
  const stickers = document.querySelector('.stickers');
  const animals = ['bunnies', 'fox', 'deer', 'bear', 'squirrel'];
  function layoutStickers() {
    const width = stickers.clientWidth;
    const height = stickers.clientHeight;
    if (!width || !height) return;
    // Odd columns alternate the tilt on successive rows.
    const columns = Math.max(5, 2 * Math.round((width / 130 - 1) / 2) + 1);
    const rows = height > width ? 11 : Math.max(1, Math.ceil(height / (width / columns * .88)));
    stickers.style.setProperty('--size', Math.min(width / columns, height / rows) * .68 + 'px');
    if (stickers.dataset.layout === columns + 'x' + rows) return;
    stickers.dataset.layout = columns + 'x' + rows;
    stickers.style.gridTemplateColumns = 'repeat(' + columns + ', 1fr)';
    stickers.replaceChildren(...Array.from({ length: columns * rows }, (_, i) => {
      const sticker = document.createElement('span');
      sticker.className = animals[(i % columns + 2 * Math.floor(i / columns)) % animals.length];
      return sticker;
    }));
  }
  layoutStickers();
  window.addEventListener('resize', layoutStickers);

  const { photos, location } = greetingContent;
  const byId = id => document.getElementById(id);
  const grid = byId('photos');
  const viewer = byId('viewer');
  const instructions = byId('guide').textContent;
  const choices = [];
  let opening = false;

  function show(id) {
    sleigh.stop();
    for (const screen of document.querySelectorAll('.card > section')) screen.hidden = screen.id !== id;
    byId(id).scrollTop = 0;
    byId(id).querySelector('h1, h2').focus({ preventScroll: true });
  }

  function celebrate(success) {
    success.hidden = false;
    sleigh.fly();
  }

  function updateNumbers() {
    for (const tile of grid.children) {
      const button = tile.querySelector('.photo');
      const number = choices.indexOf(tile) + 1;
      button.querySelector('span').textContent = number || '';
      button.setAttribute('aria-pressed', String(number > 0));
      button.setAttribute('aria-label', 'Снимок ' + tile.dataset.position +
        (number ? ', номер в твоём порядке ' + number : ''));
    }
    byId('check').disabled = choices.length !== photos.length;
    byId('check').textContent = 'Проверить · ' + choices.length + ' из ' + photos.length;
  }

  function makeTile(id, position) {
    const tile = document.createElement('div');
    tile.dataset.position = position + 1;
    tile.dataset.id = id;
    tile.innerHTML = '<button class="photo"><img alt="" draggable="false"><span></span></button>' +
      '<button class="zoom"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6M10 7v6"/></svg></button>';
    const img = tile.querySelector('img');
    img.src = 'img/' + id + '.jpg';
    tile.querySelector('.photo').onclick = () => {
      const index = choices.indexOf(tile);
      if (index < 0) choices.push(tile);
      else choices.splice(index, 1);
      updateNumbers();
    };
    const zoom = tile.querySelector('.zoom');
    zoom.setAttribute('aria-label', 'Увеличить снимок ' + (position + 1));
    zoom.onclick = () => {
      viewer.querySelector('img').src = img.src;
      viewer.showModal();
    };
    return tile;
  }

  function startRound() {
    const shuffled = [...photos];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    if (shuffled.every((id, i) => id === photos[i])) shuffled.reverse();

    choices.length = 0;
    grid.replaceChildren(...shuffled.map(makeTile));
    byId('guide').textContent = instructions;
    byId('check').hidden = false;
    byId('retry').hidden = byId('complete').hidden = true;
    updateNumbers();
  }

  viewer.onclick = () => viewer.close();
  byId('retry').onclick = startRound;
  byId('check').onclick = () => {
    if (choices.length !== photos.length) return;
    const correct = choices.every((tile, i) => Number(tile.dataset.id) === photos[i]);
    for (const button of grid.querySelectorAll('.photo')) button.disabled = true;
    byId('check').hidden = true;
    if (!correct) {
      byId('guide').textContent = 'Пока не по порядку. Давай попробуем ещё раз!';
      byId('retry').hidden = false;
      byId('retry').focus();
      return;
    }
    grid.replaceChildren(...choices);
    byId('guide').textContent = 'Вот каким был наш год вместе!';
    celebrate(byId('complete'));
  };

  const tracks = byId('tracks');
  const player = byId('player');
  const soundtrack = byId('soundtrack');
  const soundToggle = byId('sound-toggle');
  const soundPrompt = soundToggle.querySelector('span');
  let soundEnabled = true;
  soundtrack.volume = .2;

  function showSoundState(on, blocked = false) {
    soundPrompt.hidden = !blocked;
    soundToggle.setAttribute('aria-label', blocked ? soundPrompt.textContent : 'Звук открытки');
    soundToggle.setAttribute('aria-pressed', String(on));
    soundToggle.title = on ? 'Выключить звук' : 'Включить звук';
  }

  function syncBackground() {
    if (!soundEnabled || !player.paused) {
      soundtrack.pause();
      return;
    }
    if (!soundtrack.paused) return;
    soundtrack.play().catch(error => {
      if (error.name !== 'AbortError' && soundtrack.paused && player.paused) {
        showSoundState(false, soundEnabled && error.name === 'NotAllowedError');
      }
    });
  }

  soundtrack.onplaying = player.onplaying = () => showSoundState(soundEnabled);
  soundToggle.onclick = () => {
    soundEnabled = soundToggle.getAttribute('aria-pressed') !== 'true';
    player.muted = !soundEnabled;
    showSoundState(soundEnabled);
    syncBackground();
  };
  // Start at the first browser-permitted gesture, even before the quiz begins.
  function retryAutoplay(event) {
    if (soundPrompt.hidden || event.repeat || soundToggle.contains(event.target)) return;
    if (event.type === 'pointerdown' && event.pointerType !== 'mouse') return;
    syncBackground();
  }
  for (const type of ['pointerdown', 'pointerup', 'keydown', 'click']) {
    document.addEventListener(type, retryAutoplay);
  }
  player.onplay = player.onpause = syncBackground;
  syncBackground();
  const checkMusic = byId('music-check');
  const status = byId('audio-status');
  const musicHint = byId('music').querySelector('.hint');
  let activeCover;

  function pauseTrack() {
    player.pause();
    activeCover?.setAttribute('aria-pressed', 'false');
  }

  function playSelection(selection) {
    const cover = selection.closest('.track').querySelector('.cover');
    if (activeCover === cover && !player.paused) return;
    status.textContent = '';
    pauseTrack();
    if (activeCover !== cover || player.error) {
      player.src = greetingContent.tracks[selection.value].preview;
    }
    activeCover = cover;
    cover.setAttribute('aria-pressed', 'true');
    soundtrack.pause();
    player.play().catch(error => {
      if (error.name === 'AbortError' || cover !== activeCover) return;
      pauseTrack();
      status.textContent = 'Не удалось включить фрагмент. Можно выбрать ответ без звука.';
    });
  }

  function revealTrack(selection) {
    const winner = selection.closest('.track');
    const cover = winner.querySelector('.cover');
    playSelection(selection);

    const start = winner.getBoundingClientRect();
    musicHint.hidden = true;
    const grid = tracks.getBoundingClientRect();
    winner.style.setProperty('--start-inset', [
      start.top - grid.top, grid.right - start.right,
      grid.bottom - start.bottom, start.left - grid.left
    ].map(n => n + 'px').join(' '));

    for (const row of tracks.children) {
      if (row !== winner) row.inert = true;
    }
    selection.disabled = true;
    // Keep the original grid cell occupied while the card expands over it.
    const spacer = document.createElement('div');
    spacer.className = 'track-spacer';
    winner.before(spacer);
    winner.classList.add('winner');
    tracks.setAttribute('role', 'group');
    cover.focus({ preventScroll: true });
  }

  function makeTrack(track, index) {
    const row = document.createElement('div');
    row.className = 'track';
    row.innerHTML = '<button class="cover" aria-pressed="false"><img alt=""></button>' +
      '<label><span><strong></strong><small></small></span><input type="radio" name="song"></label>';
    const cover = row.querySelector('button');
    cover.setAttribute('aria-label', 'Слушать ' + track.artist + ' — ' + track.title);
    const input = row.querySelector('input');
    input.value = index;
    cover.onclick = () => {
      if (!input.checked) input.click();
      else if (player.paused) playSelection(input);
      else pauseTrack();
    };
    const img = row.querySelector('img');
    img.onerror = () => { img.hidden = true; };
    img.src = track.cover;
    row.querySelector('strong').textContent = track.title;
    row.querySelector('small').textContent = track.artist;
    return row;
  }

  function startMusic() {
    activeCover = null;
    tracks.setAttribute('role', 'radiogroup');
    musicHint.hidden = false;
    tracks.replaceChildren(...greetingContent.tracks.map(makeTrack));
    checkMusic.textContent = 'Проверить';
    checkMusic.disabled = true;
    checkMusic.hidden = false;
    status.textContent = '';
    byId('music-success').hidden = true;
    show('music');
  }
  tracks.onchange = event => {
    playSelection(event.target);
    checkMusic.disabled = false;
    checkMusic.textContent = 'Проверить';
  };
  checkMusic.onclick = () => {
    const selection = tracks.querySelector('input:checked');
    if (!selection) return;
    if (!greetingContent.tracks[selection.value].correct) {
      checkMusic.textContent = 'Попробуй ещё раз';
      checkMusic.disabled = true;
      return;
    }
    revealTrack(selection);
    checkMusic.hidden = true;
    celebrate(byId('music-success'));
  };

  function createChoice(question, index) {
    const screen = byId('choice-template').content.firstElementChild.cloneNode(true);
    screen.id = 'choice-' + index;
    const title = screen.querySelector('h2');
    title.id = screen.id + '-title';
    title.textContent = question.title;
    screen.setAttribute('aria-labelledby', title.id);
    const answers = screen.querySelector('.answers');
    const check = screen.querySelector('.check');
    const success = screen.querySelector('.success');
    question.answers.forEach((text, i) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = screen.id;
      input.value = i;
      label.append(input, text);
      answers.append(label);
    });
    answers.onchange = () => {
      check.disabled = false;
      check.textContent = 'Проверить';
    };
    check.onclick = () => {
      if (Number(answers.querySelector(':checked').value) !== question.correctIndex) {
        check.textContent = 'Попробуй ещё раз';
        check.disabled = true;
        return;
      }
      for (const input of answers.querySelectorAll('input')) input.disabled = true;
      if (question.reveal) title.textContent = question.reveal;
      check.hidden = true;
      celebrate(success);
      success.querySelector('button').focus();
    };
    byId('mail').before(screen);
    return {
      screen,
      reset() {
        title.textContent = question.title;
        for (const input of answers.querySelectorAll('input')) {
          input.checked = false;
          input.disabled = false;
        }
        check.hidden = false;
        check.disabled = true;
        check.textContent = 'Проверить';
        success.hidden = true;
      }
    };
  }

  const questionTypes = {
    photos: () => ({ screen: byId('quiz'), reset: startRound }),
    music: () => ({ screen: byId('music'), reset: startMusic, leave: pauseTrack }),
    choice: createChoice
  };
  const questions = greetingContent.questions.map((question, index) =>
    questionTypes[question.type](question, index)
  );

  function openQuestion(index, reset) {
    if (index < 0) return show('greeting');
    if (index === questions.length) return show('mail');
    const question = questions[index];
    if (reset) question.reset();
    show(question.screen.id);
  }

  questions.forEach(({ screen, leave }, index) => {
    const category = greetingContent.questions[index].category;
    screen.querySelector('.step').textContent = 'Вопрос ' + (index + 1) + (category ? ' · ' + category : '');
    const next = screen.querySelector('.success button');
    next.textContent = index === questions.length - 1 ? 'К подарку →' : 'Дальше →';
    next.setAttribute('aria-label', 'Ответ верный. ' + next.textContent);
    next.onclick = () => {
      leave?.();
      openQuestion(index + 1, true);
    };
    screen.querySelector('.back').onclick = () => {
      leave?.();
      openQuestion(index - 1, false);
    };
  });
  byId('start').onclick = () => openQuestion(0, true);

  byId('open-letter').addEventListener('click', () => {
    if (opening) return;
    opening = true;
    const mail = byId('mail');
    const note = byId('note');
    byId('location').textContent = location;

    function finish() {
      note.inert = false;
      show('note');
      mail.classList.remove('opening');
      opening = false;
    }

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }

    // Measure the actual letter and envelope before starting their shared animation.
    note.inert = true;
    note.hidden = false;
    note.scrollTop = 0;
    const envelope = mail.querySelector('.envelope').getBoundingClientRect();
    const sheet = note.getBoundingClientRect();
    const scale = Math.min(envelope.width * .92 / sheet.width, envelope.height * .91 / sheet.height);
    const offset = envelope.top + envelope.height / 2 - sheet.top - sheet.height / 2;
    note.style.setProperty('--folded-scale', scale);
    note.style.setProperty('--lift-scale', Math.min(.46, scale * 1.65));
    note.style.setProperty('--start-y', offset + 'px');
    note.style.setProperty('--lift-y', -sheet.height * .21 + 'px');
    mail.style.setProperty('--drop', envelope.height * 1.05 + 'px');
    mail.classList.add('opening');
    function onFinish(event) {
      if (event.animationName !== 'draw-letter') return;
      note.removeEventListener('animationend', onFinish);
      note.removeEventListener('animationcancel', onFinish);
      finish();
    }
    note.addEventListener('animationend', onFinish);
    note.addEventListener('animationcancel', onFinish);
  });

  byId('restart').addEventListener('click', () => {
    choices.length = 0;
    byId('location').textContent = '';
    show('greeting');
  });
})();
