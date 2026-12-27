/* ============ 亡者世界 · 原声播放器 ============ */
(function () {
  "use strict";

  const KEY = "wz_music_v1";
  const TRACKS = [
    { id: "search", title: "搜寻", src: "../HTML/media/audio/search.m4a" },
    { id: "hope", title: "一线生机", src: "../HTML/media/audio/hope.m4a" },
    { id: "forgotten", title: "遗忘", src: "../HTML/media/audio/forgotten.m4a" },
    { id: "silhouettes", title: "曾经的身影", src: "../HTML/media/audio/silhouettes.m4a" },
    { id: "transformation", title: "我们的蜕变", src: "../HTML/media/audio/transformation.m4a" },
    { id: "we", title: "曾经的我们", src: "../HTML/media/audio/we.m4a" },
    { id: "broken", title: "残破", src: "../HTML/media/audio/broken.m4a" }
  ];
  const ARTIST = "TqLxQuanZ";
  const SOURCE_URL = "https://space.bilibili.com/373594976";
  // 区域 -> 进入后自动播放的 BGM（id 对应 TRACKS）
  const REGION_MAP = {
    suburb: ["hope"],
    residential: ["search"],
    office: ["we"],
    hotel: ["silhouettes"],
    retail: ["forgotten", "broken"],
    wasteland: ["transformation"]
  };
  let regionPlaylist = null;

  const ICONS = {
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    play: '<path d="M8 5v14l11-7-11-7z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M7 5h4v14H7zM14 5h4v14h-4z" fill="currentColor" stroke="none"/>',
    prev: '<path d="M18 5v14L8 12l10-7z" fill="currentColor" stroke="none"/><path d="M5 5v14"/>',
    next: '<path d="M6 5v14l10-7L6 5z" fill="currentColor" stroke="none"/><path d="M19 5v14"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    volume: '<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/>',
    mute: '<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/>',
    note: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'
  };
  function svg(name, size) {
    const s = size || 20;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || "") + "</svg>";
  }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { saved = {}; }
  let index = Number.isInteger(saved.index) && saved.index >= 0 && saved.index < TRACKS.length ? saved.index : 0;
  let volume = typeof saved.volume === "number" && saved.volume >= 0 && saved.volume <= 1 ? saved.volume : 0.55;
  let muted = !!saved.muted;
  let open = false;
  let seeking = false;
  let lastVolume = volume || 0.55;

  const audio = new Audio();
  audio.preload = "metadata";
  audio.volume = volume;
  audio.muted = muted;

  const host = document.createElement("div");
  host.className = "music-host";
  host.innerHTML =
    '<button class="music-fab" id="musicFab" type="button" aria-label="打开原声播放器" aria-expanded="false" aria-controls="musicPanel">' +
      '<span class="music-fab-disc">' + svg("music", 16) + '</span>' +
      '<span class="music-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
    '</button>' +
    '<div class="music-backdrop" id="musicBackdrop" hidden></div>' +
    '<section class="music-panel" id="musicPanel" aria-label="亡者世界原声播放器" hidden>' +
      '<div class="music-head">' +
        '<div class="music-head-main"><div class="music-kicker">DECEASEDCRAFT · OST</div><div class="music-head-title">末世原声</div></div>' +
        '<button class="music-icon-btn" type="button" data-music="close" aria-label="收起播放器">' + svg("close", 18) + '</button>' +
      '</div>' +
      '<div class="music-now">' +
        '<div class="music-cover" aria-hidden="true">' + svg("note", 26) + '</div>' +
        '<div class="music-now-main"><div class="music-now-title" id="musicNowTitle">搜寻</div><div class="music-now-sub" id="musicNowSub">' + ARTIST + ' · 官方配乐</div></div>' +
        '<button class="music-icon-btn music-stop" type="button" data-music="stop" aria-label="停止播放" title="停止播放">' + svg("stop", 17) + '</button>' +
      '</div>' +
      '<div class="music-progress"><input class="music-range" id="musicSeek" type="range" min="0" max="1000" value="0" step="1" aria-label="播放进度"><div class="music-times"><span id="musicTimeNow">0:00</span><span id="musicTimeAll">0:00</span></div></div>' +
      '<div class="music-controls">' +
        '<button class="music-icon-btn" type="button" data-music="prev" aria-label="上一首">' + svg("prev", 22) + '</button>' +
        '<button class="music-play" id="musicPlay" type="button" data-music="toggle" aria-label="播放">' + svg("play", 26) + '</button>' +
        '<button class="music-icon-btn" type="button" data-music="next" aria-label="下一首">' + svg("next", 22) + '</button>' +
      '</div>' +
      '<div class="music-volume"><button class="music-icon-btn" type="button" data-music="mute" id="musicMute" aria-label="静音">' + svg("volume", 18) + '</button><input class="music-range" id="musicVolume" type="range" min="0" max="100" step="1" aria-label="音量"><span class="music-status" id="musicStatus">点击播放</span></div>' +
      '<div class="music-list" id="musicList" role="list"></div>' +
      '<div class="music-src">音乐：' + ARTIST + '（B站 UID 373594976）· 2026-05-30 发布。版权归原作者，仅限非商业攻略试听。<a href="' + SOURCE_URL + '" target="_blank" rel="noopener noreferrer">作者主页</a></div>' +
    '</section>';
  document.body.appendChild(host);

  const fab = document.getElementById("musicFab");
  const panel = document.getElementById("musicPanel");
  const backdrop = document.getElementById("musicBackdrop");
  const nowTitle = document.getElementById("musicNowTitle");
  const nowSub = document.getElementById("musicNowSub");
  const playBtn = document.getElementById("musicPlay");
  const seek = document.getElementById("musicSeek");
  const volumeInput = document.getElementById("musicVolume");
  const muteBtn = document.getElementById("musicMute");
  const timeNow = document.getElementById("musicTimeNow");
  const timeAll = document.getElementById("musicTimeAll");
  const status = document.getElementById("musicStatus");
  const list = document.getElementById("musicList");

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ index: index, volume: volume, muted: muted })); } catch (e) {}
  }

  function updatePlayingUI() {
    const playing = !audio.paused && !audio.ended;
    playBtn.innerHTML = svg(playing ? "pause" : "play", 26);
    playBtn.setAttribute("aria-label", playing ? "暂停" : "播放");
    fab.classList.toggle("playing", playing);
    status.textContent = playing ? "正在播放" : (audio.currentTime > 0 ? "已暂停" : "点击播放");
    if ("mediaSession" in navigator) {
      try { navigator.mediaSession.playbackState = playing ? "playing" : "paused"; } catch (e) {}
    }
  }

  function updateMuteUI() {
    muteBtn.innerHTML = svg(muted || volume === 0 ? "mute" : "volume", 18);
    muteBtn.setAttribute("aria-label", muted ? "取消静音" : "静音");
    muteBtn.classList.toggle("is-muted", muted || volume === 0);
  }

  function renderList() {
    list.innerHTML = TRACKS.map(function (t, i) {
      return '<button class="music-track' + (i === index ? " active" : "") + '" type="button" role="listitem" data-track="' + i + '" aria-current="' + (i === index ? "true" : "false") + '">' +
        '<span class="music-track-no">' + (i === index ? '<span class="mini-bars" aria-hidden="true"><i></i><i></i><i></i></span>' : String(i + 1).padStart(2, "0")) + '</span>' +
        '<span class="music-track-title">' + esc(t.title) + '</span>' +
        '<span class="music-track-kind">配乐</span>' +
      '</button>';
    }).join("");
  }

  function updateMediaSession() {
    if (!("mediaSession" in navigator) || !window.MediaMetadata) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: TRACKS[index].title,
        artist: ARTIST,
        album: "亡者世界 DeceasedCraft",
        artwork: [{ src: location.protocol === "file:" ? "data:image/png;base64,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" : "../Images/icons/icon-192.png", sizes: "192x192", type: "image/png" }]
      });
    } catch (e) {}
  }

  function loadTrack(i, autoplay) {
    index = (i + TRACKS.length) % TRACKS.length;
    const t = TRACKS[index];
    // Changing the selected track while idle does not prefetch its audio.
    if(autoplay||open||audio.getAttribute('src')){
      audio.src=t.src;audio.load()
    }
    nowTitle.textContent = t.title;
    nowSub.textContent = ARTIST + " · 官方配乐";
    seek.value = "0";
    timeNow.textContent = "0:00";
    timeAll.textContent = "0:00";
    renderList();
    updatePlayingUI();
    updateMediaSession();
    save();
    if (autoplay) play();
  }

  function playRegion(id) {
    const ids = REGION_MAP[id];
    if (!ids || !ids.length) return;
    regionPlaylist = ids.slice();
    const idx = TRACKS.findIndex(function (t) { return t.id === ids[0]; });
    if (idx >= 0) loadTrack(idx, false);
  }
  function stopRegion() {
    regionPlaylist = null;
  }
  // A film can temporarily borrow audio focus without rewinding the playlist.
  let filmFocus = null;
  function focusFilm(onManualPlay) {
    const slot = { index: index, resume: !audio.paused && !audio.ended, onManualPlay: onManualPlay };
    filmFocus = slot;
    if (slot.resume) audio.pause();
    return function () {
      if (filmFocus !== slot) return;
      filmFocus = null;
      if (slot.resume && index === slot.index && audio.paused && !document.hidden) play();
    };
  }
  function play() {
    if(!audio.getAttribute('src'))audio.src=TRACKS[index].src;
    if (filmFocus) {
      const slot = filmFocus;
      filmFocus = null;
      slot.onManualPlay();
    }
    const p = audio.play();
    if (p && p.catch) {
      p.catch(function () {
        status.textContent = "点击播放";
        updatePlayingUI();
      });
    }
  }

  function stop() {
    if (filmFocus) filmFocus.resume = false;
    audio.pause();
    try { audio.currentTime = 0; } catch (e) {}
    seek.value = "0";
    timeNow.textContent = "0:00";
    updatePlayingUI();
  }

  function togglePanel(force) {
    open = typeof force === "boolean" ? force : !open;
    fab.setAttribute("aria-expanded", open ? "true" : "false");
    fab.setAttribute("aria-label", open ? "收起原声播放器" : "打开原声播放器");
    panel.hidden = !open;
    backdrop.hidden = !open;
    document.body.classList.toggle("music-open", open);
    if (open) {
      if(!audio.getAttribute('src'))audio.src=TRACKS[index].src;
      panel.classList.remove("music-in");
      void panel.offsetWidth;
      panel.classList.add("music-in");
    }
  }

  function toggle() {
    if (audio.paused || audio.ended) {
      if (audio.ended) audio.currentTime = 0;
      if (!audio.src) loadTrack(index, true);
      else play();
    } else {
      audio.pause();
    }
  }

  function changeVolume(v) {
    volume = Math.max(0, Math.min(1, v));
    audio.volume = volume;
    if (volume > 0 && muted) {
      muted = false;
      audio.muted = false;
    }
    volumeInput.value = String(Math.round(volume * 100));
    updateMuteUI();
    save();
  }

  function toggleMute() {
    if (muted || volume === 0) {
      if (volume === 0) volume = lastVolume;
      muted = false;
      audio.volume = volume;
      audio.muted = false;
      volumeInput.value = String(Math.round(volume * 100));
    } else {
      lastVolume = volume;
      muted = true;
      audio.muted = true;
    }
    updateMuteUI();
    save();
  }

  fab.addEventListener("click", function () { togglePanel(); });
  backdrop.addEventListener("click", function () { togglePanel(false); });
  panel.addEventListener("click", function (e) {
    const action = e.target.closest("[data-music]");
    if (action) {
      const a = action.getAttribute("data-music");
      if (a === "toggle") toggle();
      else if (a === "prev") loadTrack(index - 1, true);
      else if (a === "next") loadTrack(index + 1, true);
      else if (a === "stop") stop();
      else if (a === "mute") toggleMute();
      else if (a === "close") togglePanel(false);
      return;
    }
    const track = e.target.closest("[data-track]");
    if (track) {
      const i = Number(track.getAttribute("data-track"));
      if (i === index) toggle();
      else loadTrack(i, true);
    }
  });

  list.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const rows = Array.from(list.querySelectorAll("[data-track]"));
    const i = rows.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length;
    rows[next].focus();
  });

  seek.addEventListener("input", function () {
    seeking = true;
    if (audio.duration && isFinite(audio.duration)) {
      timeNow.textContent = fmtTime((Number(seek.value) / 1000) * audio.duration);
    }
  });
  seek.addEventListener("change", function () {
    if (audio.duration && isFinite(audio.duration)) {
      audio.currentTime = (Number(seek.value) / 1000) * audio.duration;
    }
    seeking = false;
  });
  volumeInput.addEventListener("input", function () { changeVolume(Number(volumeInput.value) / 100); });

  audio.addEventListener("loadedmetadata", function () {
    timeAll.textContent = fmtTime(audio.duration);
    updatePlayingUI();
  });
  audio.addEventListener("timeupdate", function () {
    if (!seeking && audio.duration && isFinite(audio.duration)) {
      seek.value = String(Math.round((audio.currentTime / audio.duration) * 1000));
      timeNow.textContent = fmtTime(audio.currentTime);
    }
  });
  audio.addEventListener("play", updatePlayingUI);
  audio.addEventListener("pause", updatePlayingUI);
  audio.addEventListener("ended", function () {
    if (regionPlaylist && regionPlaylist.length) {
      const cur = TRACKS[index].id;
      const pos = regionPlaylist.indexOf(cur);
      if (pos >= 0 && pos < regionPlaylist.length - 1) {
        const nextId = regionPlaylist[pos + 1];
        const ni = TRACKS.findIndex(function (t) { return t.id === nextId; });
        if (ni >= 0) { loadTrack(ni, true); return; }
      }
    }
    loadTrack(index + 1, true);
  });
  audio.addEventListener("error", function () {
    status.textContent = "音频加载失败";
    updatePlayingUI();
  });

  if ("mediaSession" in navigator) {
    try {
      navigator.mediaSession.setActionHandler("play", toggle);
      navigator.mediaSession.setActionHandler("pause", toggle);
      navigator.mediaSession.setActionHandler("previoustrack", function () { loadTrack(index - 1, true); });
      navigator.mediaSession.setActionHandler("nexttrack", function () { loadTrack(index + 1, true); });
      navigator.mediaSession.setActionHandler("stop", stop);
    } catch (e) {}
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && open) { e.preventDefault(); togglePanel(false); fab.focus({preventScroll:true}); }
  });

  renderList();
  updateMuteUI();
  volumeInput.value = String(Math.round(volume * 100));
  loadTrack(index, false);
  window.WZMusic = {
    focusFilm: focusFilm,
    play: play,
    stop: stop,
    playRegion: playRegion,
    stopRegion: stopRegion,
    next: function () { loadTrack(index + 1, true); },
    prev: function () { loadTrack(index - 1, true); },
    tracks: TRACKS.map(function (t) { return t.title; }),
    state: function () {
      return { index: index, title: TRACKS[index].title, paused: audio.paused, currentTime: audio.currentTime, duration: audio.duration, volume: volume, muted: muted };
    }
  };
})();
