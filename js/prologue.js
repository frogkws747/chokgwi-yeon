/* =========================================================================
 * 착귀갑사-연  js/prologue.js
 * 프롤로그 컷신(5장면)·타이틀 화면·이어하기·부팅(bootLoad)
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (46개) ---
   PROLOGUE_LINES, prologueStep, PROLOGUE_ACT2_LINES, activePrologueLines, activePrologueCallback, finishPrologue
   advancePrologue, startPrologue, PF_SCENES, PF_BGM_SRC, PF_BGM_VOL, PF_GAP
   PF_DIP, PF_TITLE_MS, PF_CHAPTER_MS, pfNarEl, pfBgmEl, pfOn
   pfTimer, pfDone, pfNarUnlocked, pfNarActive, pfHint, pfStartBgm
   pfStopBgm, pfRelockNar, pfUnlockNar, pfStopNar, pfNarBlockedAt, pfNarStart
   pfNarResume, pfSetStep, pfShowScene, pfPlay, pfFinishFilm, pfClose
   pfStart, pfFilmEl, pfMenuBtn, continueSavedJourney, setTitleOn, unlockTitleAudio
   resetBtn, rcOk, rcCancel, rcWrap
   ------------------------------------ */
    const PROLOGUE_LINES = [
      { text: "조선·왜·명나라 삼국 모두를 자기들 손에 쥐려는 거대 비밀 집단이 각국 주술사를 모아 조선 변두리에서 몰래 요괴 실험을 벌이던 중, 그들 손에서 제어가 안 된 일이 발생하며 변두리 고을마다 기이한 원한과 이변이 번지기 시작한다.", accent: false },
      { text: "조정은 민심을 달래기 위해 '호랑이와 들짐승의 소행'이라 공표하고 착호갑사를 내보내지만, 그 이면엔 악귀를 베는 그림자—착귀갑사가 움직이고 있었다.", accent: false },
      { text: "역병과 대토벌로 모든 것을 잃고 왕을 구해낸 그림자무사 단장 새령, 그리고 모함으로 반역자의 아들이 되었으나 산신 호랑이와 소통하며 단련된 사내 강찬.", accent: false },
      { text: "전임 단장인 친척이 남긴 증거와 왕의 밀명을 품은 새령이 누명을 풀어주겠다는 약속으로 강찬을 움직이게 하면서—", accent: false },
      { text: "정체 모를 탁기의 근원과 삼국 비밀 집단의 음모를 막고, 서로의 마음에 깊게 스며들 두 사람의 여정이 지금 시작된다.", accent: true }
    ];
    let prologueStep = 0;

    const PROLOGUE_ACT2_LINES = [
      { text: "그림자 전령의 '궁이 위험하다'는 급보에 나머지 과제를 돌파하며 신속히 달려왔으나, 당도한 궁은 이미 짙은 탁기에 점령당해 있었다.", accent: false },
      { text: "변두리에서 시작된 탁기는 단순한 실험 실패가 아니었다. 조선·왜·명나라 삼국을 집어삼키려던 비밀 집단들조차, 이제는 한 남자의 발밑에 무릎 꿇고 있었다.", accent: false },
      { text: "삼국의 비급과 약점을 모두 움켜쥐고, 궁중 모함의 원한을 품은 채 조선의 심장부를 겨눈 조선계 명나라 무당—이한.", accent: false },
      { text: "가려졌던 진짜 흑막이 마침내 모습을 드러내며, 강찬과 새령의 여정은 궁을 지키기 위한 최후의 격돌로 접어든다.", accent: true }
    ];
    let activePrologueLines = PROLOGUE_LINES;
    let activePrologueCallback = null;

    function finishPrologue() {
      document.getElementById("prologue-overlay").classList.remove("active");
      if (activePrologueCallback) {
        const cb = activePrologueCallback;
        activePrologueCallback = null;
        cb();
      } else {
        enterZone(0, "town", 0);
      }
    }

    function advancePrologue() {
      const container = document.getElementById("prologue-lines");
      const lines = container.querySelectorAll(".prologue-line");
      if (prologueStep < lines.length) {
        lines[prologueStep].classList.add("show");
        prologueStep += 1;
        if (prologueStep >= lines.length) {
          const isAct2 = activePrologueLines === PROLOGUE_ACT2_LINES;
          document.getElementById("btn-prologue-next").textContent = isAct2 ? "궁으로 진격 ▶" : "여정 시작 ▶";
          document.getElementById("prologue-hint").textContent = isAct2
            ? "계속을 누르면 한양 남대문 밖 전투와 이한의 등장이 이어집니다"
            : "여정 시작을 누르면 전라도 거점 마을로 들어갑니다";
        }
      } else {
        finishPrologue();
      }
    }

    function startPrologue(lines = PROLOGUE_LINES, badgeText = "序幕 · 한양을 떠나 남도로", onDone = null) {
      activePrologueLines = lines;
      activePrologueCallback = onDone;
      const overlay = document.getElementById("prologue-overlay");
      const badge = overlay.querySelector(".prologue-badge");
      if (badge) badge.textContent = badgeText;
      const container = document.getElementById("prologue-lines");
      container.innerHTML = lines.map((item) =>
        `<p class="prologue-line${item.accent ? " accent" : ""}">${item.text}</p>`
      ).join("");
      prologueStep = 0;
      document.getElementById("btn-prologue-next").textContent = "다음";
      document.getElementById("prologue-hint").textContent = "화면을 터치하면 다음 문장이 이어집니다";
      overlay.classList.add("active");
      requestAnimationFrame(() => advancePrologue());
    }

    document.getElementById("btn-prologue-next").onclick = (e) => { e.stopPropagation(); advancePrologue(); };
    document.getElementById("btn-prologue-skip").onclick = (e) => { e.stopPropagation(); finishPrologue(); };
    document.getElementById("prologue-overlay").addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      if (e.target.closest && e.target.closest(".full-modal, .menu-panel, .scroll-grid")) return;
      e.preventDefault();
      advancePrologue();
    });


    // =========================================================================
    // [v41] 프롤로그 컷신 — '착귀갑사' 5장면 (일러스트 · 나레이션 · BGM · 자막)
    //   · 처음 시작 / 새 게임: 컷신 → 제1막(전라도 거점 마을)
    //   · 이어하기: 컷신 없이 저장 지점으로 바로 진입
    //   · ☰ 메뉴 '📖 프롤로그 다시 보기': 보던 게임 상태 그대로 복귀
    //   · 나레이션이 끝나면 0.6초 뒤 다음 장면 / 재생이 막히면 글자 수 기준 타이머로 폴백
    // -------------------------------------------------------------------------
    // [v41.1] 모바일 나레이션 무음 수정
    //   모바일 크롬·안드로이드 WebView는 사용자 제스처가 끝난 setTimeout 안에서
    //   새로 만든 Audio의 play()를 NotAllowedError로 막는다. 그래서 나레이션·BGM은
    //   페이지 전체에서 하나뿐인 Audio 엘리먼트(pfNarEl · pfBgmEl)를 만들어 두고,
    //   시작 버튼 탭(제스처) 안에서 무음으로 한 번 재생해 잠금을 풀어 둔 뒤에는
    //   같은 엘리먼트의 src만 바꿔 이어서 재생한다(장면마다 new Audio 금지).
    //   그래도 막히면 자막 폴백 타이머는 그대로 돌리고, 컷신 화면을 한 번 탭하면
    //   그 장면 나레이션을 처음부터 다시 재생한다(작은 안내 한 줄만 띄운다).
    // =========================================================================
    const PF_SCENES = [
      { img: "assets/cutscene/scene1.webp?v=63.8.1",
        audio: "assets/audio/cutscene/scene1.mp3?v=63.8.1",
        text: "참혹했던 전란이 잦아든 조선. 평온도 잠시... 남쪽 변방에서 기괴한 실종이 이어지기 시작했다." },
      { img: "assets/cutscene/scene2.webp?v=63.8.1",
        audio: "assets/audio/cutscene/scene2.mp3?v=63.8.1",
        text: "백성을 해친 것은 범도, 들짐승도 아니었다. 어둠 속에서 깨어난 끔찍한 악귀들." },
      { img: "assets/cutscene/scene3.webp?v=63.8.1",
        audio: "assets/audio/cutscene/scene3.mp3?v=63.8.1",
        text: "민심의 혼란을 막기 위해, 왕은 범을 잡는 부대 '착호갑사'의 출정을 명한다." },
      { img: "assets/cutscene/scene4.webp?v=63.8.1",
        audio: "assets/audio/cutscene/scene4.mp3?v=63.8.1",
        text: "그러나 그 이면엔 금기된 사내 '강찬'과 비밀무사 '새령'을 향한 은밀한 밀명이 숨겨져 있었다." },
      { img: "assets/cutscene/scene5.webp?v=63.8.1",
        audio: "assets/audio/cutscene/scene5.mp3?v=63.8.1",
        text: "세상엔 범을 잡는 군사로, 어둠 속에선 악귀를 베는 자들로 불리는 이름... '착귀갑사'. 조선을 집어삼키려는 거대한 음모에 맞서, 지금 사냥이 시작된다." }
    ];
    const PF_BGM_SRC = "assets/audio/cutscene/cutscene_bgm.mp3?v=63.8.1";
    const PF_BGM_VOL = 0.25;      // 배경 음악은 나레이션을 덮지 않게 25%
    const PF_GAP = 600;           // 대사 종료 → 다음 장면 (0.6초)
    const PF_DIP = 300;           // 장면 전환 시 이미지가 잠깐 가라앉는 시간
    const PF_TITLE_MS = 1900;     // 금색 타이틀 카드 (이후 0.7초 페이드아웃 → 서막 1)
    const PF_CHAPTER_MS = 1700;   // '제 1 장 : 어둠의 밀명' 카드

    // 나레이션·BGM 전용 단일 엘리먼트 (재사용 — new Audio() 반복 생성 금지)
    const pfNarEl = new Audio();
    pfNarEl.preload = "auto";
    pfNarEl.volume = 1.0;
    try { pfNarEl.setAttribute("playsinline", ""); } catch (e) {}
    const pfBgmEl = new Audio();
    pfBgmEl.preload = "auto";
    pfBgmEl.loop = true;
    pfBgmEl.volume = PF_BGM_VOL;

    let pfOn = false, pfIdx = 0;
    let pfTimer = null, pfNarWatch = null, pfFade = null, pfStepTimer = null;
    let pfDone = null, pfReplay = false, pfSavedMode = null;
    let pfNarUnlocked = false, pfUnlocking = false, pfNarSeq = 0;
    let pfNarActive = false, pfNarBlocked = false;

    function pfHint(on) {
      const h = document.getElementById("pf-hint");
      if (h) h.classList[on ? "add" : "remove"]("on");
    }

    // ── BGM (단일 엘리먼트 재사용)
    function pfStartBgm() {
      if (!PF_BGM_SRC) return;
      if (pfFade) { clearInterval(pfFade); pfFade = null; }
      try { pfBgmEl.pause(); } catch (e) {}
      try {
        pfBgmEl.src = PF_BGM_SRC;
        pfBgmEl.loop = true;
        pfBgmEl.volume = PF_BGM_VOL;
        pfBgmEl.currentTime = 0;
      } catch (e) {}
      const p = pfBgmEl.play();
      if (p && p.catch) p.catch(() => {});
    }
    function pfStopBgm(immediate) {
      if (pfFade) { clearInterval(pfFade); pfFade = null; }
      if (!pfBgmEl.getAttribute("src")) return;
      if (immediate) { try { pfBgmEl.pause(); } catch (e) {} return; }
      pfFade = setInterval(() => {
        if (pfBgmEl.paused) { clearInterval(pfFade); pfFade = null; return; }
        if (pfBgmEl.volume > 0.02) pfBgmEl.volume = Math.max(0, pfBgmEl.volume - 0.02);
        else { clearInterval(pfFade); pfFade = null; try { pfBgmEl.pause(); } catch (e) {} }
      }, 60);
    }

    // ── 나레이션 잠금 해제 — 사용자 탭(제스처) 안에서만 호출한다
    function pfRelockNar(gen) {
      if (gen !== pfNarSeq) return;          // 그 사이 다음 장면이 시작됐으면 건드리지 않는다
      try { pfNarEl.pause(); } catch (e) {}
      try { pfNarEl.currentTime = 0; } catch (e) {}
      pfNarEl.muted = false;
    }
    function pfUnlockNar() {
      if (pfNarUnlocked || pfUnlocking) return;
      pfUnlocking = true;
      const gen = pfNarSeq;
      try {
        pfNarEl.onended = null;
        pfNarEl.muted = true;                // 무음 재생은 제스처 없이도 허용된다
        pfNarEl.volume = 1.0;
        if (PF_SCENES[0] && PF_SCENES[0].audio) pfNarEl.src = PF_SCENES[0].audio;
        pfNarEl.load();
        const p = pfNarEl.play();
        if (p && p.then) {
          p.then(() => { pfNarUnlocked = true; pfUnlocking = false; pfRelockNar(gen); },
                 () => { pfUnlocking = false; pfRelockNar(gen); });
        } else {
          pfNarUnlocked = !pfNarEl.paused;
          pfUnlocking = false;
          pfRelockNar(gen);
        }
      } catch (e) {
        pfUnlocking = false;
        pfNarEl.muted = false;
      }
    }

    // ── 나레이션 정지(엘리먼트는 그대로 둔다)
    function pfStopNar() {
      if (pfTimer) { clearTimeout(pfTimer); pfTimer = null; }
      if (pfNarWatch) { clearTimeout(pfNarWatch); pfNarWatch = null; }
      pfNarActive = false;
      pfNarBlocked = false;
      pfHint(false);
      pfNarEl.onended = null;
      try { pfNarEl.pause(); } catch (e) {}
      try { pfNarEl.currentTime = 0; } catch (e) {}
      pfNarSeq++;
    }

    // ── 재생이 막혔을 때: 폴백 타이머는 그대로, 안내 한 줄만 조용히
    function pfNarBlockedAt(i) {
      if (!pfOn || pfIdx !== i || pfNarBlocked) return;
      pfNarBlocked = true;
      pfHint(true);
      const s = PF_SCENES[i];
      if (pfTimer) { clearTimeout(pfTimer); pfTimer = null; }
      pfTimer = setTimeout(() => {
        if (pfOn && pfIdx === i) pfPlay(i + 1);
      }, Math.max(4500, (s.text || "").length * 120));
    }

    // ── 현재 장면 나레이션 시작 (단일 엘리먼트의 src만 교체)
    function pfNarStart(i) {
      const s = PF_SCENES[i];
      if (!s || !s.audio) return;
      const gen = ++pfNarSeq;
      pfNarActive = true;
      pfNarBlocked = false;
      pfHint(false);
      if (pfTimer) { clearTimeout(pfTimer); pfTimer = null; }   // 이전 폴백 타이머 정리
      if (pfNarWatch) { clearTimeout(pfNarWatch); pfNarWatch = null; }
      try {
        pfNarEl.onended = null;
        pfNarEl.pause();
        pfNarEl.src = s.audio;
        pfNarEl.muted = false;
        pfNarEl.volume = 1.0;
        pfNarEl.load();
      } catch (e) {}
      pfNarEl.onended = () => {
        if (!pfOn || pfIdx !== i || gen !== pfNarSeq) return;
        pfNarEl.onended = null;
        if (pfTimer) { clearTimeout(pfTimer); pfTimer = null; }
        pfTimer = setTimeout(() => { if (pfOn && pfIdx === i) pfPlay(i + 1); }, PF_GAP);
      };
      let p = null;
      try { p = pfNarEl.play(); } catch (e) { p = null; }
      if (p && p.then) {
        p.then(() => {
          if (!pfOn || pfIdx !== i) return;
          if (pfTimer) { clearTimeout(pfTimer); pfTimer = null; }   // 재생됐으니 폴백 취소
        }, () => { if (pfOn && pfIdx === i) pfNarBlockedAt(i); });
      }
      // play()가 프라미스를 주지 않는 WebView에서도 멈추지 않도록 감시
      pfNarWatch = setTimeout(() => {
        pfNarWatch = null;
        if (!pfOn || pfIdx !== i || gen !== pfNarSeq) return;
        if (pfNarEl.paused || pfNarEl.currentTime <= 0.02) pfNarBlockedAt(i);
      }, 1600);
    }

    // ── 컷신 화면 탭: 막혀 있던 나레이션을 지금 장면부터 다시 튼다
    function pfNarResume() {
      if (!pfOn || !pfNarActive) return;
      if (!pfNarBlocked && !pfNarEl.paused && pfNarEl.currentTime > 0.05) return;
      if (!pfNarUnlocked) pfUnlockNar();
      pfNarStart(pfIdx);
    }

    function pfSetStep(i) {
      const el = document.getElementById("pf-step");
      if (el) el.textContent = "서막 " + (i + 1) + " / " + PF_SCENES.length;
    }
    function pfShowScene(i) {
      const s = PF_SCENES[i];
      const img = document.getElementById("pf-img");
      const bg = document.getElementById("pf-bg");
      const sub = document.getElementById("pf-sub");
      img.classList.remove("active");
      bg.classList.remove("active");
      sub.classList.remove("visible");
      pfStepTimer = setTimeout(() => {
        if (!pfOn || pfIdx !== i) return;
        if (s.img) { img.style.visibility = "visible"; img.src = s.img; bg.style.backgroundImage = "url(\"" + s.img + "\")"; }
        else { img.style.visibility = "hidden"; bg.style.backgroundImage = "none"; }
        sub.textContent = s.text;
        void img.offsetWidth;
        img.classList.add("active");
        bg.classList.add("active");
        sub.classList.add("visible");
      }, PF_DIP);
    }
    function pfPlay(i) {
      if (!pfOn) return;
      if (i >= PF_SCENES.length) { pfFinishFilm(); return; }
      pfIdx = i;
      const s = PF_SCENES[i];
      pfSetStep(i);
      pfStopNar();
      pfShowScene(i);
      // 나레이션은 장면이 바뀌는 순간 바로 시작 (자막보다 반 박자 앞서 깔린다)
      if (s.audio) {
        pfNarStart(i);
      } else {
        pfTimer = setTimeout(() => { if (pfOn && pfIdx === i) pfPlay(i + 1); }, Math.max(4500, s.text.length * 120));
      }
    }
    function pfFinishFilm() {
      if (!pfOn) return;
      pfStopNar();
      if (pfStepTimer) { clearTimeout(pfStepTimer); pfStepTimer = null; }
      pfStopBgm(false);
      document.getElementById("pf-img").classList.remove("active");
      document.getElementById("pf-sub").classList.remove("visible");
      document.getElementById("pf-chapter").classList.add("on");
      if (pfTimer) clearTimeout(pfTimer);
      pfTimer = setTimeout(pfClose, PF_CHAPTER_MS);
    }
    function pfClose() {
      if (!pfOn) return;
      pfOn = false;
      if (pfTimer) { clearTimeout(pfTimer); pfTimer = null; }
      if (pfStepTimer) { clearTimeout(pfStepTimer); pfStepTimer = null; }
      pfStopNar();
      pfStopBgm(true);
      const film = document.getElementById("pf-film");
      if (film) { film.classList.remove("on"); film.setAttribute("aria-hidden", "true"); }
      document.getElementById("pf-chapter").classList.remove("on");
      document.getElementById("pf-img").classList.remove("active");
      document.getElementById("pf-bg").classList.remove("active");
      document.getElementById("pf-bg").style.backgroundImage = "none";
      document.getElementById("pf-sub").classList.remove("visible");
      document.getElementById("pf-sub").textContent = "";
      pfIdx = 0;
      state.mode = pfSavedMode || "playing";
      const cb = pfDone;
      pfDone = null;
      if (cb) cb();
      else if (!pfReplay) enterZone(0, "town", 0);
      if (typeof BGM !== "undefined" && BGM) BGM.resumeAfterCutscene();   // [v55]
    }
    function pfStart(opts) {
      const o = opts || {};
      if (pfOn) return;
      pfOn = true;
      pfReplay = !!o.replay;
      pfDone = (typeof o.onDone === "function") ? o.onDone : null;
      pfSavedMode = state.mode;
      pfIdx = 0;
      const film = document.getElementById("pf-film");
      if (!film) { pfOn = false; return; }
      film.classList.add("on");
      film.setAttribute("aria-hidden", "false");
      if (typeof BGM !== "undefined" && BGM) BGM.pauseForCutscene();   // [v55]
      document.getElementById("pf-chapter").classList.remove("on");
      document.getElementById("pf-sub").textContent = "";
      document.getElementById("pf-sub").classList.remove("visible");
      document.getElementById("pf-img").classList.remove("active");
      document.getElementById("pf-img").removeAttribute("src");
      const pfbg = document.getElementById("pf-bg");
      pfbg.classList.remove("active");
      pfbg.style.backgroundImage = "none";
      const title = document.getElementById("pf-title");
      title.classList.remove("gone");
      title.style.display = "flex";
      pfSetStep(0);
      pfHint(false);
      // ▼ 탭(제스처)이 살아 있는 이 순간에 오디오 잠금을 풀어 둔다 — 이게 모바일 재생의 핵심
      pfUnlockNar();
      pfStartBgm();                       // 시작 버튼 탭(제스처) 안에서 BGM을 연다
      if (pfTimer) clearTimeout(pfTimer);
      pfTimer = setTimeout(() => {
        if (!pfOn) return;
        title.classList.add("gone");                 // 타이틀이 완전히 사라진 뒤에야 서막 1을 띄운다
        pfTimer = setTimeout(() => {
          if (!pfOn) return;
          title.style.display = "none";
          pfPlay(0);
        }, 700);
      }, PF_TITLE_MS);
    }
    window.__pfCutscene = {
      start: pfStart, close: pfClose, isOn: () => pfOn,
      nar: () => pfNarEl, bgm: () => pfBgmEl,
      state: () => ({
        on: pfOn, idx: pfIdx, unlocked: pfNarUnlocked, blocked: pfNarBlocked, active: pfNarActive,
        paused: pfNarEl.paused, muted: pfNarEl.muted, t: +pfNarEl.currentTime.toFixed(2),
        srcLen: (pfNarEl.getAttribute("src") || "").length, bgmPaused: pfBgmEl.paused,
      })
    };

    document.getElementById("pf-skip").onclick = (e) => {
      if (e && e.stopPropagation) e.stopPropagation();
      if (!pfOn) return;
      if (pfTimer) { clearTimeout(pfTimer); pfTimer = null; }
      pfFinishFilm();
    };

    // 재생이 막힌 뒤 컷신 화면을 한 번 탭하면 그 장면 나레이션을 다시 튼다
    const pfFilmEl = document.getElementById("pf-film");
    if (pfFilmEl) {
      pfFilmEl.addEventListener("pointerdown", (e) => {
        if (!pfOn) return;
        const t = e.target;
        if (t && t.closest && t.closest("#pf-skip")) return;
        pfNarResume();
      }, { passive: true });
      pfFilmEl.addEventListener("touchstart", (e) => {
        if (!pfOn) return;
        const t = e.target;
        if (t && t.closest && t.closest("#pf-skip")) return;
        pfNarResume();
      }, { passive: true });
    }
    // 잠금 해제가 미뤄졌다면 컷신 중 첫 터치/클릭으로 한 번 더 시도
    ["pointerdown", "touchstart", "mousedown"].forEach((ev) => {
      document.addEventListener(ev, () => {
        if (pfOn && !pfNarUnlocked) pfUnlockNar();
      }, { passive: true, capture: true });
    });

    // ☰ 메뉴 — 📖 프롤로그 다시 보기 (보던 게임 상태는 그대로 두고 돌아온다)
    const pfMenuBtn = document.getElementById("menu-prologue");
    if (pfMenuBtn) pfMenuBtn.onclick = () => {
      if (window.__menuPanel && window.__menuPanel.setOpen) window.__menuPanel.setOpen(false);
      pfStart({ replay: true });
    };

    // [v52] 타이틀 — 모험 시작 / 이어하기 / 프롤로그 세 갈래
    function continueSavedJourney() {
      const d = pendingContinue;
      if (!d) return false;
      pendingContinue = null;
      gameStarted = true;          // [v38] 이제부터 자동 저장 대상
      document.getElementById("start-modal").classList.remove("active");
      const st = d.state || {};
      enterZone(st.doIndex | 0, st.zoneType === "stage" ? "stage" : "town", st.stageIndex | 0);
      state.mode = "playing";
      state.bannerText = `${savedPlaceLabel(d)} — 저장 지점에서 이어서`;
      state.bannerTimer = 2.8;
      updateHud();
      SFX.playCoin();
      return true;
    }
    // [v52] 타이틀 화면이 떠 있는 동안 HUD 를 감춘다
    function setTitleOn(v) {
      if (!document.body || !document.body.classList) return;
      document.body.classList.toggle("title-on", !!v);
    }
    function unlockTitleAudio() {
      // ▼ 탭(제스처) 안에서 오디오 잠금 해제 + 효과음 16종 메모리 디코딩
      SFX.ensure();
      if (typeof SFX.decodeAll === "function") SFX.decodeAll();
      if (typeof BGM !== "undefined" && BGM) BGM.prime();   // [v55] BGM 자동재생 잠금 해제
    }
    setTitleOn(document.getElementById("start-modal").classList.contains("active"));
    document.getElementById("btn-start").onclick = () => {
      unlockTitleAudio();
      setTitleOn(false);
      // 저장본 위에 새로 시작하면 되돌릴 수 없으므로, 페이지 안 확인창에서 한 번 묻는다
      if (pendingContinue) { openResetConfirm(); return; }
      gameStarted = true;
      document.getElementById("start-modal").classList.remove("active");
      // [v41] 저장본이 없으면 '착귀갑사' 프롤로그 컷신을 먼저 재생하고 제1막으로 들어간다
      pfStart({ onDone: () => enterZone(0, "town", 0) });
    };
    document.getElementById("btn-continue").onclick = () => {
      unlockTitleAudio();
      setTitleOn(false);
      continueSavedJourney();
    };
    document.getElementById("btn-title-prologue").onclick = () => {
      unlockTitleAudio();
      // 타이틀은 그대로 두고 서막만 다시 본다 (pfClose 가 원래 상태로 되돌린다)
      pfStart({ replay: true });
    };

    // [v38] ☰ 메뉴 — 새 게임(초기화): 페이지 안 확인창에서 '초기화'를 눌러야 지운다
    const resetBtn = document.getElementById("reset-game");
    if (resetBtn) resetBtn.onclick = () => resetGame();
    const rcOk = document.getElementById("rc-ok");
    if (rcOk) rcOk.onclick = () => doResetGame();
    const rcCancel = document.getElementById("rc-cancel");
    if (rcCancel) rcCancel.onclick = () => closeResetConfirm();
    const rcWrap = document.getElementById("reset-confirm");
    if (rcWrap) rcWrap.addEventListener("click", (ev) => { if (ev.target === rcWrap) closeResetConfirm(); });

    // [v38] 저장본이 있으면 시작 화면에 '이어서 계속하기'로 표시
    (function bootLoad() {
      layoutHud();
      const d = loadGame();
      if (d) applySaveUi(d);
      updateHud();
      renderMinimap();
      updateOrbHud();
    })();


    // =========================================================================
    // [v39] 비밀 개발자 맵 에디터 — 마을·필드 공용
    //   · 일반 유저 화면·메뉴에는 어떤 버튼도 보이지 않는다
    //     ☰ 메뉴의 [v39] 배지를 5번 연속 빠르게 탭하거나 ?dev=1 로만 열린다
    //   · 배치는 존(zoneKey)별로 localStorage(hanyang-combo.customMaps.v1)에 저장되고
    //     에디터를 닫고 실제 플레이해도 길·개울·소품·나무가 그대로 그려진다
    // =========================================================================
