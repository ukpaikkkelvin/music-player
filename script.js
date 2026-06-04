const trackList = [
  { title: "Song One", artist: "Artist A", src: "https://soundhelix.com" }
 
];

let trackIndex = 0;
let isPlaying = false;

const audio = document.getElementById('audio');
const title = document.getElementById('title');
const artist = document.getElementById('artist');
const playPauseBtn = document.getElementById('play-pause');
const prevBtn = document.getElementById('prev');
const nextBtn = document.getElementById('next');
const progress = document.getElementById('progress');
const currentTimeEl = document.getElementById('current-time');
const durationEl = document.getElementById('duration');
const volumeSlider = document.getElementById('volume');
const playlistEl = document.getElementById('playlist');
const fileUpload = document.getElementById('file-upload');

const canvas = document.getElementById('visualizer');
const canvasCtx = canvas.getContext('2d');

let audioContext;
let analyser;
let dataArray;
let bufferLength;
let source;
let isAudioContextInitialized = false;

loadTrack(trackList[trackIndex]);
buildPlaylist();

function loadTrack(track) {
  title.innerText = track.title;
  artist.innerText = track.artist;
  audio.src = track.src;
  updatePlaylistSelection();
}

function playTrack() {
  isPlaying = true;
  playPauseBtn.innerText = '⏸';
  audio.play();
}

function pauseTrack() {
  isPlaying = false;
  playPauseBtn.innerText = '▶';
  audio.pause();
}

function prevTrack() {
  trackIndex = (trackIndex - 1 + trackList.length) % trackList.length;
  loadTrack(trackList[trackIndex]);
  playTrack();
}

function nextTrack() {
  trackIndex = (trackIndex + 1) % trackList.length;
  loadTrack(trackList[trackIndex]);
  playTrack();
}

function formatTime(seconds) {
  const min = Math.floor(seconds / 60);
  const sec = Math.floor(seconds % 60);
  return `${min}:${sec < 10 ? '0' : ''}${sec}`;
}

function buildPlaylist() {
  playlistEl.innerHTML = '';
  trackList.forEach((track, index) => {
    const li = document.createElement('li');
    li.innerText = `${track.title} - ${track.artist}`;
    li.addEventListener('click', () => {
      trackIndex = index;
      loadTrack(trackList[trackIndex]);
      playTrack();
    });
    playlistEl.appendChild(li);
  });
}

function updatePlaylistSelection() {
  const items = playlistEl.querySelectorAll('li');
  items.forEach((item, index) => {
    if (index === trackIndex) item.classList.add('active');
    else item.classList.remove('active');
  });
}

function initVisualizer() {
  if (isAudioContextInitialized) return;

  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioContext.createAnalyser();
  
  source = audioContext.createMediaElementSource(audio);
  source.connect(analyser);
  analyser.connect(audioContext.destination);

  analyser.fftSize = 64; 
  bufferLength = analyser.frequencyBinCount;
  dataArray = new Uint8Array(bufferLength);

  isAudioContextInitialized = true;
  drawVisualizer();
}

function drawVisualizer() {
  requestAnimationFrame(drawVisualizer);

  analyser.getByteFrequencyData(dataArray);

  canvasCtx.fillStyle = '#1a1a24';
  canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

  const barWidth = (canvas.width / bufferLength) * 1.5;
  let barHeight;
  let x = 0;

  for (let i = 0; i < bufferLength; i++) {
    barHeight = dataArray[i] / 2.5;

    canvasCtx.fillStyle = `rgb(${barHeight + 100}, 50, 250)`;
    canvasCtx.fillRect(x, canvas.height - barHeight, barWidth - 2, barHeight);

    x += barWidth;
  }
}

playPauseBtn.addEventListener('click', () => {
  initVisualizer();
  isPlaying ? pauseTrack() : playTrack();
});

prevBtn.addEventListener('click', prevTrack);
nextBtn.addEventListener('click', nextTrack);

audio.addEventListener('timeupdate', () => {
  if (audio.duration) {
    const progressPercent = (audio.currentTime / audio.duration) * 100;
    progress.value = progressPercent;
    currentTimeEl.innerText = formatTime(audio.currentTime);
  }
});

audio.addEventListener('loadedmetadata', () => {
  durationEl.innerText = formatTime(audio.duration);
});

progress.addEventListener('input', () => {
  const scrubTime = (progress.value / 100) * audio.duration;
  audio.currentTime = scrubTime;
});

volumeSlider.addEventListener('input', (e) => {
  audio.volume = e.target.value;
});

audio.addEventListener('ended', nextTrack);

playlistEl.addEventListener('click', () => {
  initVisualizer();
});

fileUpload.addEventListener('change', (e) => {
  const files = e.target.files;
  if (files.length === 0) return;

  const originalLength = trackList.length;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const objectURL = URL.createObjectURL(file);
    
    let cleanName = file.name.replace(/\.[^/.]+$/, "");
    let songTitle = cleanName;
    let songArtist = "Local File";

    if (cleanName.includes("-")) {
      const parts = cleanName.split("-");
      songArtist = parts[0].trim();
      songTitle = parts[1].trim();
    }

    trackList.push({
      title: songTitle,
      artist: songArtist,
      src: objectURL
    });
  }

  buildPlaylist();
  
  trackIndex = originalLength;
  loadTrack(trackList[trackIndex]);
  initVisualizer();
  playTrack();
});
