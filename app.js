'use strict';

/* Burushaski Bol — voice-first prototype.
   All client-side. Speech recognition: Web Speech API (English / Urdu / Hindi input only).
   Burushaski is never transcribed — it is played back from real elder recordings. */

let ENTRIES = [];
const player = document.getElementById('player');
let currentEntry = null;
let practiceEntry = null;
let userRecordingUrl = null;
let mediaRecorder = null;
let recordedChunks = [];

/* ---------- audio: play an elder pronunciation, trimmed to play_bounds ---------- */
function playElder(entry, onEnded) {
  player.pause();
  player.src = 'audio/words/' + entry.audio_file;
  player.currentTime = entry.play_start || 0;
  const end = entry.play_end;
  const watcher = () => {
    if (end !== null && end !== undefined && player.currentTime >= end) {
      player.pause();
      player.removeEventListener('timeupdate', watcher);
      if (onEnded) onEnded();
    }
  };
  player.addEventListener('timeupdate', watcher);
  player.onended = () => {
    player.removeEventListener('timeupdate', watcher);
    if (onEnded) onEnded();
  };
  const p = player.play();
  if (p) p.catch(() => { /* autoplay blocked: user can tap the Hear button */ });
}

/* ---------- query matching ---------- */
const FILLER = [
  'what is the burushaski word for', 'what is the word for', 'burushaski word for',
  'word for', 'what is', "what's", 'in burushaski', 'burushaski for',
  'how do you say', 'how to say', 'meaning of', 'translate', 'burushaski',
  'the word', 'please', 'tell me'
];

function normalizeLatin(s) {
  return (s || '').toLowerCase().replace(/[?.!,;:'"“”‘’]/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractQuery(raw) {
  let q = normalizeLatin(raw);
  for (const f of FILLER) q = q.split(f).join(' ');
  return q.replace(/\s+/g, ' ').trim();
}

function findEntry(raw) {
  const rawTrim = (raw || '').trim();
  const q = extractQuery(raw);
  if (!q && !rawTrim) return null;

  let best = null, bestScore = 0;
  for (const e of ENTRIES) {
    let score = 0;
    const word = normalizeLatin(e.word);
    const meaning = normalizeLatin(e.meaning);
    // Latin-script matches
    if (q) {
      if (word === q) score = Math.max(score, 100);
      if (meaning === q) score = Math.max(score, 100);
      if (meaning.split(' ').includes(q)) score = Math.max(score, 80);
      if (q.length > 2 && meaning.includes(q)) score = Math.max(score, 60);
      if (q.length > 2 && word.includes(q)) score = Math.max(score, 55);
      if (q.length > 2 && q.includes(meaning) && meaning.length > 2) score = Math.max(score, 50);
    }
    // Perso-Arabic matches (spoken Urdu input arrives in Urdu script)
    if (rawTrim) {
      if (e.urdu && rawTrim.includes(e.urdu)) score = Math.max(score, 95);
      if (e.kashmiri && rawTrim.includes(e.kashmiri)) score = Math.max(score, 95);
      if (e.bur_perso_srinagar && rawTrim.includes(e.bur_perso_srinagar)) score = Math.max(score, 95);
    }
    if (score > bestScore) { bestScore = score; best = e; }
  }
  return bestScore >= 50 ? best : null;
}

/* ---------- answer card ---------- */
const card = document.getElementById('answerCard');
const notFound = document.getElementById('notFound');

function setText(id, txt) { document.getElementById(id).textContent = txt || ''; }

function showCard(entry, autoplay) {
  currentEntry = entry;
  notFound.hidden = true;
  setText('aWord', entry.word);
  setText('aPerso', entry.bur_perso_srinagar);
  setText('aIpa', entry.bur_ipa_srinagar);
  setText('aPos', entry.pos);
  setText('aMeaning', entry.meaning);
  setText('aUrdu', entry.urdu);
  setText('aKashmiri', entry.kashmiri);
  setText('aKashIpa', entry.kash_ipa);
  setText('aExS', entry.example_srinagar);
  setText('aExSEn', entry.example_en_srinagar);
  setText('aExG', entry.example_gilgit);
  setText('aExGEn', entry.example_en_gilgit);
  card.hidden = false;
  card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  if (autoplay) playElder(entry);
}

function answerQuery(raw) {
  const entry = findEntry(raw);
  if (entry) {
    showCard(entry, true);
  } else {
    card.hidden = true;
    notFound.textContent = 'That word is not in the archive yet. The archive holds ' +
      ENTRIES.length + ' verified words — try “house”, “water”, “dog”, or browse below.';
    notFound.hidden = false;
    notFound.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

document.getElementById('aPlay').addEventListener('click', () => {
  if (currentEntry) playElder(currentEntry);
});
document.getElementById('aPractice').addEventListener('click', () => {
  if (currentEntry) setPractice(currentEntry);
  document.querySelector('.practice-section').scrollIntoView({ behavior: 'smooth' });
});

/* ---------- voice input ---------- */
const micBtn = document.getElementById('micBtn');
const micStatus = document.getElementById('micStatus');
const heard = document.getElementById('heard');
const langSelect = document.getElementById('langSelect');
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SR) {
  document.getElementById('noSpeech').hidden = false;
  micBtn.style.opacity = '.45';
} else {
  const rec = new SR();
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  micBtn.addEventListener('click', () => {
    rec.lang = langSelect.value;
    try {
      rec.start();
      micBtn.classList.add('listening');
      micStatus.textContent = 'Listening… speak now.';
    } catch (e) { /* already running */ }
  });
  rec.addEventListener('result', (ev) => {
    const transcript = ev.results[0][0].transcript;
    heard.textContent = 'You said: “' + transcript + '”';
    answerQuery(transcript);
  });
  rec.addEventListener('end', () => {
    micBtn.classList.remove('listening');
    micStatus.textContent = 'Tap the mic and ask another word.';
  });
  rec.addEventListener('error', (ev) => {
    micBtn.classList.remove('listening');
    micStatus.textContent = ev.error === 'not-allowed'
      ? 'Microphone permission was blocked — you can type your question below instead.'
      : 'Could not hear that — please try again, or type below.';
  });
}

/* typed fallback */
document.getElementById('typeForm').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const v = document.getElementById('typeInput').value;
  if (v.trim()) { heard.textContent = ''; answerQuery(v); }
});

/* ---------- Listen & Repeat ---------- */
const pStatus = document.getElementById('pStatus');
const pCompare = document.getElementById('pCompare');

function setPractice(entry) {
  practiceEntry = entry;
  setText('pWord', entry.word + ' (' + (entry.bur_perso_srinagar || '') + ')');
  setText('pMeaning', entry.meaning);
  pStatus.textContent = '';
}
function wordOfTheDay() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const day = Math.floor((now - start) / 86400000);
  return ENTRIES[day % ENTRIES.length];
}
document.getElementById('pPlayElder').addEventListener('click', () => {
  if (practiceEntry) { pStatus.textContent = 'Listen carefully…'; playElder(practiceEntry); }
});
document.getElementById('pNew').addEventListener('click', () => {
  setPractice(ENTRIES[Math.floor(Math.random() * ENTRIES.length)]);
});

const pRecord = document.getElementById('pRecord');
pRecord.addEventListener('click', async () => {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
    return;
  }
  if (!navigator.mediaDevices || !window.MediaRecorder) {
    pStatus.textContent = 'Recording is not supported in this browser.';
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = (e) => { if (e.data.size) recordedChunks.push(e.data); };
    mediaRecorder.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      if (userRecordingUrl) URL.revokeObjectURL(userRecordingUrl);
      userRecordingUrl = URL.createObjectURL(new Blob(recordedChunks, { type: mediaRecorder.mimeType || 'audio/webm' }));
      pRecord.textContent = '2 · Record yourself';
      pRecord.classList.remove('recording');
      pStatus.textContent = 'Recorded. Now tap step 3 to hear the elder and yourself, back to back.';
      pCompare.disabled = false;
    };
    mediaRecorder.start();
    pRecord.textContent = '■ Stop recording';
    pRecord.classList.add('recording');
    pStatus.textContent = 'Recording… say the word, then tap Stop.';
  } catch (e) {
    pStatus.textContent = 'Microphone permission was blocked — recording needs it.';
  }
});

pCompare.addEventListener('click', () => {
  if (!practiceEntry || !userRecordingUrl) return;
  pStatus.textContent = 'First: the elder…';
  playElder(practiceEntry, () => {
    pStatus.textContent = 'Now: you.';
    const a = new Audio(userRecordingUrl);
    a.play().catch(() => {});
  });
});

/* ---------- Browse ---------- */
const grid = document.getElementById('browseGrid');
function renderBrowse(filter) {
  const f = normalizeLatin(filter || '');
  const rawF = (filter || '').trim();
  grid.innerHTML = '';
  let shown = 0;
  for (const e of ENTRIES) {
    const hay = normalizeLatin(e.word + ' ' + e.meaning);
    const scriptHay = (e.urdu || '') + (e.kashmiri || '') + (e.bur_perso_srinagar || '');
    if (f && !hay.includes(f) && !(rawF && scriptHay.includes(rawF))) continue;
    shown++;
    const b = document.createElement('button');
    b.className = 'browse-item';
    const w = document.createElement('span'); w.className = 'bw'; w.textContent = e.word;
    const p = document.createElement('span'); p.className = 'bp'; p.textContent = e.bur_perso_srinagar || '';
    const m = document.createElement('span'); m.className = 'bm'; m.textContent = e.meaning;
    b.append(w, p, document.createElement('br'), m);
    b.addEventListener('click', () => showCard(e, true));
    grid.appendChild(b);
  }
  if (!shown) {
    const p = document.createElement('p');
    p.textContent = 'No words match that search.';
    grid.appendChild(p);
  }
}
document.getElementById('browseSearch').addEventListener('input', (ev) => renderBrowse(ev.target.value));

/* ---------- init ---------- */
fetch('data.json')
  .then(r => { if (!r.ok) throw new Error('data load failed'); return r.json(); })
  .then(data => {
    ENTRIES = data;
    setText('browseCount', String(ENTRIES.length));
    renderBrowse('');
    setPractice(wordOfTheDay());
  })
  .catch(() => {
    notFound.textContent = 'The dictionary data could not be loaded. Please open this page through a web server (see README).';
    notFound.hidden = false;
  });
