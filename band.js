// The soundtrack. Off on every visit: nothing is requested until the button is used.
const button = document.querySelector('#band');
const status = document.querySelector('#status');
const FAILED = "The band couldn't start.";
const PLAYING = 'Stop the band';
let player = null;
let pausedByTab = false;

const label = () => {
  button.textContent = player && !player.paused && !player.ended ? PLAYING : 'Start the band';
};

// Stopping throws the player away. A player paused while still loading can start anyway in some browsers.
function discard() {
  player?.pause();
  player?.remove();
  player = null;
  label();
}

function fail() {
  status.textContent = FAILED;
  discard();
}

function create() {
  const audio = document.createElement('audio');
  audio.id = 'band-player';
  audio.preload = 'none';
  audio.src = audio.canPlayType('audio/mp4; codecs="mp4a.40.2"') ? 'audio/band-v1.m4a' : 'audio/band-v1.mp3';
  // The button follows the player, so it stays right when the phone's own controls pause the music.
  for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, label);
  audio.addEventListener('error', () => { if (audio === player) fail(); });
  document.body.append(audio);
  return audio;
}

// play() is called straight from the click, which iPhones require.
const start = () => {
  const audio = player;
  audio.play().catch((error) => {
    if (audio === player && error.name !== 'AbortError') fail();
  });
};

button.addEventListener('click', () => {
  pausedByTab = false;
  // Do what the button says, even if the player has not caught up with it yet.
  if (button.textContent === PLAYING) {
    discard();
    return;
  }
  player ??= create();
  start();
  button.textContent = PLAYING;
});

document.addEventListener('visibilitychange', () => {
  if (!player) return;
  if (document.hidden && !player.paused) {
    pausedByTab = true;
    player.pause();
  } else if (!document.hidden && pausedByTab) {
    pausedByTab = false;
    start();
  }
});
