let currentUser = null;
let posts = [];

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function normalizeTrack(track) {
  return {
    id: Number(track.id),
    userId: Number(track.usuario_id),
    dj: track.dj_nombre || 'DJ',
    title: track.titulo,
    genre: track.genero || 'Sin genero',
    bpm: track.bpm ? Number(track.bpm) : null,
    desc: track.descripcion || '',
    audioUrl: track.audio_path || null,
    likes: Number(track.likes || 0),
    liked: false,
    time: 'AHORA'
  };
}

function setActiveNav(view) {
  document.querySelectorAll('.side-link').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
}

function updateSessionButton() {
  const btn = document.getElementById('session-btn');
  const icon = btn.querySelector('i');
  const label = btn.querySelector('span');

  if (currentUser) {
    btn.classList.add('is-logged');
    btn.setAttribute('onclick', 'logout()');
    icon.setAttribute('data-lucide', 'log-out');
    label.textContent = 'SALIR';
  } else {
    btn.classList.remove('is-logged');
    btn.setAttribute('onclick', "showView('auth')");
    icon.setAttribute('data-lucide', 'log-in');
    label.textContent = 'ENTRAR';
  }

  lucide.createIcons();
}

function showToast(message = 'Bienvenido') {
  const toast = document.getElementById('toast');
  toast.querySelector('span').textContent = message;
  toast.classList.remove('hidden');
  lucide.createIcons();

  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    toast.classList.add('hidden');
  }, 2600);
}

async function handleAuth(e) {
  e.preventDefault();

  const email = document.getElementById('auth-email').value.trim();
  const pass = document.getElementById('auth-pass').value.trim();
  const isRegister = !document.getElementById('register-fields').classList.contains('hidden');
  const name = isRegister ? document.getElementById('auth-name').value.trim() : email.split('@')[0];
  const url = isRegister ? 'backend/registro.php' : 'backend/login.php';

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: name, email, password: pass })
    });

    const data = await res.json();

    if (data.ok) {
      currentUser = { id: Number(data.id), name: data.nombre || name, email: data.email };
      updateProfile();
      updateSessionButton();
      showView('feed');
      showToast('Bienvenido');
    } else {
      if (data.error && data.error.includes('Email ya registrado')) {
        switchAuth('login');
      }
      alert(data.error || 'Error al iniciar sesion');
    }
  } catch (error) {
    alert('Error de conexion. Asegurate que XAMPP este encendido y la carpeta este en htdocs.');
  }
}

function switchAuth(mode) {
  const regFields = document.getElementById('register-fields');
  const loginTab = document.getElementById('btn-login-tab');
  const regTab = document.getElementById('btn-register-tab');
  const btnText = document.getElementById('auth-btn-text');

  if (mode === 'register') {
    regFields.classList.remove('hidden');
    regTab.classList.add('active');
    loginTab.classList.remove('active');
    btnText.textContent = 'CREAR CUENTA';
  } else {
    regFields.classList.add('hidden');
    loginTab.classList.add('active');
    regTab.classList.remove('active');
    btnText.textContent = 'ENTRAR';
  }
}

function logout() {
  currentUser = null;
  updateSessionButton();
  showView('feed');
}

function showView(view) {
  if ((view === 'upload' || view === 'profile') && !currentUser) {
    switchAuth('login');
    view = 'auth';
  }

  document.querySelectorAll('.view').forEach(section => {
    section.classList.add('hidden');
  });

  document.getElementById(`view-${view}`).classList.remove('hidden');
  setActiveNav(view === 'auth' ? '' : view);

  if (view === 'feed') loadTracks();
  if (view === 'profile') updateProfile();

  lucide.createIcons();
}

async function loadTracks() {
  const guestActions = document.getElementById('guest-actions');
  const container = document.getElementById('posts-container');

  guestActions.classList.toggle('hidden', Boolean(currentUser));
  container.innerHTML = '<div class="empty-panel"><p>CARGANDO TRACKS...</p></div>';

  try {
    const res = await fetch('backend/tracks.php');
    const data = await res.json();
    posts = data.ok && Array.isArray(data.tracks) ? data.tracks.map(normalizeTrack) : [];
  } catch (error) {
    posts = [];
  }

  renderFeed();
  updateProfile();
}

function renderFeed() {
  const container = document.getElementById('posts-container');

  if (!posts.length) {
    container.innerHTML = `
      <div class="empty-panel">
        <div>
          <p>AUN NO HAY TRACKS. SE EL PRIMERO.</p>
          <button type="button" onclick="showView('upload')" class="btn danger">SUBIR TRACK</button>
        </div>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  container.innerHTML = posts.map(post => `
    <article class="track-card">
      <div class="track-cover">
        <i data-lucide="disc-3"></i>
      </div>

      <div class="track-meta">
        <p>// ${escapeHtml(post.dj)} - ${escapeHtml(post.time)}</p>
        <h3>${escapeHtml(post.title)}</h3>
        <div class="desc">${escapeHtml(post.desc || 'Sin descripcion.')}</div>
        <div class="track-tags">
          <span>${escapeHtml(post.genre)}</span>
          ${post.bpm ? `<span>${post.bpm} BPM</span>` : ''}
          <span>${post.likes} LIKES</span>
        </div>
        ${post.audioUrl ? `<audio controls preload="none" class="track-player" src="${escapeHtml(post.audioUrl)}"></audio>` : ''}
      </div>

      <div class="track-actions">
        <button type="button" class="icon-btn primary" title="Reproducir">
          <i data-lucide="play"></i>
        </button>
        <button type="button" onclick="toggleLike('${post.id}')" class="icon-btn ${post.liked ? 'liked' : ''}" title="Like">
          <i data-lucide="heart"></i>
        </button>
        <button type="button" class="icon-btn" title="Comentarios">
          <i data-lucide="message-circle"></i>
        </button>
      </div>
    </article>
  `).join('');

  lucide.createIcons();
}

async function handleUpload(e) {
  e.preventDefault();

  if (!currentUser) {
    switchAuth('login');
    showView('auth');
    return;
  }

  const audioInput = document.getElementById('track-audio');
  const audioFile = audioInput.files[0];

  if (!audioFile) {
    alert('Selecciona un archivo MP3 o WAV para publicar el track.');
    return;
  }

  const formData = new FormData();
  formData.append('usuario_id', currentUser.id);
  formData.append('titulo', document.getElementById('track-title').value.trim());
  formData.append('genero', document.getElementById('track-genre').value.trim());
  formData.append('bpm', document.getElementById('track-bpm').value);
  formData.append('descripcion', document.getElementById('track-desc').value.trim());
  formData.append('audio', audioFile);

  try {
    const res = await fetch('backend/tracks.php', {
      method: 'POST',
      body: formData
    });

    const data = await res.json();

    if (!data.ok) {
      alert(data.error || 'No se pudo publicar el track.');
      return;
    }

    e.target.reset();
    setAudioFileLabel();
    showView('feed');
    showToast('Track publicado');
  } catch (error) {
    alert('Error al subir el audio. Revisa XAMPP y el tamano maximo de subida de PHP.');
  }
}

function toggleLike(id) {
  const post = posts.find(item => String(item.id) === String(id));
  if (!post) return;

  post.liked = !post.liked;
  post.likes += post.liked ? 1 : -1;
  renderFeed();
  updateProfile();
}

function updateProfile() {
  if (!currentUser) return;

  const ownTracks = posts.filter(post => Number(post.userId) === Number(currentUser.id));
  const ownLikes = ownTracks.reduce((total, post) => total + Number(post.likes || 0), 0);
  const handle = `@${currentUser.name.replace(/\s+/g, '').toUpperCase()}`;

  document.getElementById('profile-name').textContent = currentUser.name.toUpperCase();
  document.getElementById('profile-email').textContent = handle;
  document.getElementById('profile-tracks').textContent = ownTracks.length;
  document.getElementById('profile-likes').textContent = ownLikes;
}

function setAudioFileLabel(file) {
  const label = document.getElementById('audio-file-label');
  if (!label) return;
  label.textContent = file ? file.name : 'ARRASTRA O SELECCIONA MP3 / WAV';
}

function setupAudioDropZone() {
  const dropZone = document.getElementById('audio-drop-zone');
  const input = document.getElementById('track-audio');

  if (!dropZone || !input) return;

  input.addEventListener('change', () => {
    setAudioFileLabel(input.files[0]);
  });

  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, event => {
      event.preventDefault();
      dropZone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, event => {
      event.preventDefault();
      dropZone.classList.remove('drag-over');
    });
  });

  dropZone.addEventListener('drop', event => {
    const file = event.dataTransfer.files[0];
    if (!file) return;

    const extension = file.name.toLowerCase().split('.').pop();
    if (!['mp3', 'wav'].includes(extension)) {
      alert('Solo puedes subir archivos MP3 o WAV.');
      return;
    }

    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    setAudioFileLabel(file);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  switchAuth('login');
  updateSessionButton();
  setupAudioDropZone();
  showView('feed');
  lucide.createIcons();
});
