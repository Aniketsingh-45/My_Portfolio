export function initVengenceMusicPlayer() {
  const player = document.getElementById('veng-music-player');
  if (!player) return;

  const audio = document.getElementById('veng-audio');
  const toggleBtn = document.getElementById('veng-collapse-btn');
  const iconExpand = document.getElementById('veng-icon-expand');
  const iconCollapse = document.getElementById('veng-icon-collapse');
  const playBtn = document.getElementById('veng-play-btn');
  const iconPlay = document.getElementById('veng-icon-play');
  const iconPause = document.getElementById('veng-icon-pause');
  const prevBtn = document.getElementById('veng-prev-btn');
  const nextBtn = document.getElementById('veng-next-btn');
  const title = document.getElementById('veng-title');
  const artist = document.getElementById('veng-artist');
  const avatar = document.getElementById('veng-avatar');

  // Hardcoded playlist matching the styling
  const tracks = [
    { title: "Samjhawan", artist: "Arijit Singh", src: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/65/06/39/65063981-71d1-0ac9-27a8-3d5d4aaae812/mzaf_10463263695656246233.plus.aac.p.m4a", artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/24/a5/a4/24a5a4bf-5854-abf3-a834-845c0fef65c6/886444676540.jpg/600x600bb.jpg" },
    { title: "Chaleya", artist: "Arijit Singh", src: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview126/v4/87/61/a9/8761a939-8e1c-678e-b186-09401480b314/mzaf_2211340113577128300.plus.aac.p.m4a", artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/1e/ff/32/1eff3216-190d-6fd9-8f68-acbba846e6ee/8903431956026_cover.jpg/600x600bb.jpg" }
  ];

  let currentTrackIndex = 0;
  let isPlaying = false;
  let isCollapsed = true;

  function loadTrack(index) {
    const track = tracks[index];
    title.textContent = track.title;
    artist.textContent = track.artist;
    avatar.src = track.artwork;
    audio.src = track.src;
    audio.load();
  }

  function play() {
    isPlaying = true;
    audio.play().catch(e => console.warn('Autoplay prevented', e));
    player.classList.add('playing');
    iconPlay.classList.add('hidden');
    iconPause.classList.remove('hidden');
  }

  function pause() {
    isPlaying = false;
    audio.pause();
    player.classList.remove('playing');
    iconPause.classList.add('hidden');
    iconPlay.classList.remove('hidden');
  }

  function togglePlay() {
    if (isPlaying) pause();
    else play();
  }

  function next() {
    currentTrackIndex = (currentTrackIndex + 1) % tracks.length;
    loadTrack(currentTrackIndex);
    if (isPlaying) play();
  }

  function prev() {
    currentTrackIndex = (currentTrackIndex - 1 + tracks.length) % tracks.length;
    loadTrack(currentTrackIndex);
    if (isPlaying) play();
  }

  function toggleCollapse() {
    isCollapsed = !isCollapsed;
    if (isCollapsed) {
      player.classList.add('collapsed');
      iconCollapse.classList.remove('hidden');
      iconExpand.classList.add('hidden');
    } else {
      player.classList.remove('collapsed');
      iconExpand.classList.remove('hidden');
      iconCollapse.classList.add('hidden');
    }
  }

  // Event Listeners
  toggleBtn.addEventListener('click', toggleCollapse);
  playBtn.addEventListener('click', togglePlay);
  nextBtn.addEventListener('click', next);
  prevBtn.addEventListener('click', prev);

  audio.addEventListener('ended', next);

  // Init
  loadTrack(currentTrackIndex);
}
