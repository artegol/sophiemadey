(() => {
  const { photos, location } = greetingContent;
  const byId = id => document.getElementById(id);
  const screens = ['greeting', 'quiz', 'music', 'mail', 'note'].map(byId);
  const grid = byId('photos');
  const viewer = byId('viewer');
  const instructions = byId('guide').textContent;
  const choices = [];
  let opening = false;

  function show(id) {
    for (const screen of screens) screen.hidden = screen.id !== id;
    byId(id).querySelector('h1, h2').focus({ preventScroll: true });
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
    show('quiz');
    byId('quiz').scrollTop = 0;
  }

  viewer.onclick = () => viewer.close();
  byId('start').onclick = byId('retry').onclick = startRound;
  byId('back').onclick = () => show('greeting');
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
    byId('complete').hidden = false;
  };

  const tracks = byId('tracks');
  const player = byId('player');
  const checkMusic = byId('music-check');
  const status = byId('audio-status');
  const source = status.textContent;
  let activeCover;

  function pauseTrack() {
    player.pause();
    activeCover?.setAttribute('aria-pressed', 'false');
  }

  function listen(track, cover) {
    status.textContent = source;
    if (activeCover === cover && !player.paused) {
      pauseTrack();
      return;
    }
    pauseTrack();
    if (activeCover !== cover || player.error) player.src = track.preview;
    activeCover = cover;
    cover.setAttribute('aria-pressed', 'true');
    player.play().catch(error => {
      if (error.name === 'AbortError' || cover !== activeCover) return;
      pauseTrack();
      status.textContent = 'Не удалось включить фрагмент. Можно выбрать ответ без звука.';
    });
  }

  player.onended = pauseTrack;
  function makeTrack(track, index) {
    const row = document.createElement('div');
    row.className = 'track';
    row.innerHTML = '<button class="cover" aria-pressed="false"><img alt=""></button>' +
      '<label><span><strong></strong><small></small></span><input type="radio" name="song"></label>';
    const cover = row.querySelector('button');
    cover.setAttribute('aria-label', 'Слушать ' + track.artist + ' — ' + track.title);
    cover.onclick = () => listen(track, cover);
    const img = row.querySelector('img');
    img.onerror = () => { img.hidden = true; };
    img.src = track.cover;
    row.querySelector('strong').textContent = track.title;
    row.querySelector('small').textContent = track.artist;
    row.querySelector('input').value = index;
    return row;
  }

  byId('next').onclick = () => {
    tracks.replaceChildren(...greetingContent.tracks.map(makeTrack));
    checkMusic.textContent = 'Проверить';
    checkMusic.disabled = true;
    checkMusic.hidden = false;
    status.textContent = source;
    byId('music-success').hidden = true;
    show('music');
  };
  byId('music-back').onclick = () => {
    pauseTrack();
    show('quiz');
  };
  tracks.onchange = () => {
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
    pauseTrack();
    for (const input of tracks.querySelectorAll('input')) input.disabled = true;
    checkMusic.hidden = true;
    byId('music-success').hidden = false;
  };

  byId('open-letter').addEventListener('click', () => {
    if (opening) return;
    opening = true;
    byId('mail').classList.add('opening');
    const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 850;
    setTimeout(() => {
      byId('location').textContent = location;
      show('note');
      byId('mail').classList.remove('opening');
      opening = false;
    }, delay);
  });

  byId('restart').addEventListener('click', () => {
    choices.length = 0;
    byId('invitation').textContent = '';
    byId('location').textContent = '';
    show('greeting');
  });
})();
