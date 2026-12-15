/* =========================================================================
 * 착귀갑사-연  js/dialogue.js
 * 대화창 큐·초상화 아틀라스(62종)·말풍선 배지
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (23개) ---
   cutsceneEl, speakerNameEl, routeTagEl, dialogueLineEl, dialogueQueue, startDialogue
   PORTRAIT_ATLAS_URI, PORTRAIT_CELL, PORTRAIT_COLS, PORTRAIT_ROWS, PORTRAIT_KEYS, PORTRAIT_INDEX
   portraitAtlasImg, portraitAtlasReady, portraitAtlasQueued, portraitThumbCanvas, initPortraitAtlas, portraitIdx
   portraitPos, portraitPosOf, setPortraitThumb, portraitThumbAtlas, drawPortraitBadge
   ------------------------------------ */
    const cutsceneEl = document.getElementById("cutscene");
    const speakerNameEl = document.getElementById("speaker-name");
    const routeTagEl = document.getElementById("route-tag");
    const dialogueLineEl = document.getElementById("dialogue-line");
    let dialogueQueue = [];

    function startDialogue(lines, routeLabel) {
      if (!lines || lines.length === 0) return;
      dialogueQueue = [...lines];
      routeTagEl.textContent = routeLabel || "서사 기록";
      cancelCharge();   // [v25] 컷신이 시작되면 모으던 기를 놓는다
      state.mode = "dialogue";
      cutsceneEl.classList.add("active");
      showNextDialogueLine();
    }

    // =========================================================================
    // [v44] 62종 초상화 아틀라스 — 5장 시트(몬스터12 · 궁궐12 · 백성16 · 마을12 · 촌장10)
    //   · 금테 프레임만 128px로 크롭해 라운드 알파로 잘라 8×8 WebP 1장에 담았다(약 233KB)
    //   · 로딩 1회: Image 1장 디코딩 + CSS 변수(--p-atlas) 1회 등록
    //   · 세계(캔버스) 표시는 40px 썸네일 아틀라스를 1회 구워 blit, 확대 샘플링 0회
    //   · DOM 썸네일은 background-position만 바꾼다(데이터 URI 재사용, 재디코딩 없음)
    // =========================================================================
    const PORTRAIT_ATLAS_URI = "assets/portraits/portrait_atlas.webp?v=63.8.1";
    const PORTRAIT_CELL = 128;
    const PORTRAIT_COLS = 8;
    const PORTRAIT_ROWS = 8;
    const PORTRAIT_KEYS = ["shadow_crier", "imugi", "baekho", "bandit", "eodoksini", "wonhonggwi", "cheonyeogwisin", "jeoseungsa", "dueoksini", "gumho", "dokkaebi", "yeokgwi", "king", "prince", "yeonguijeong", "sangseon_naesi", "doseungji", "naegeumwijang", "eoui", "sanggung", "gungnyeo", "uinyeo", "howimuisa", "heukjusulsa", "seonbi", "jumak_ilkkun", "seungnim", "baekjeong", "gwangdae", "eobu", "ibang", "onggijangi", "gyusu", "jeomsulga", "anak", "sanpa", "hakdong", "yeotjangsu", "howi_muisa", "daejanggan_josu", "chonjang", "daejangjangi", "jumo", "yakcho_sonyeo", "sanyangkkun", "halmeoni", "uiwon", "pojal", "maeul_sonyeon", "bobusang", "mudang", "namukkun", "chief_wongu", "chief_seungchon", "chief_baekseok", "chief_angaegol", "chief_daenamugol", "chief_sanmak", "chief_gangnaru", "chief_beodeul", "chief_geomeunbawi", "chief_hwangto"];
    const PORTRAIT_INDEX = {};
    PORTRAIT_KEYS.forEach((k, i) => { PORTRAIT_INDEX[k] = i; });
    let portraitAtlasImg = null;
    let portraitAtlasReady = false;
    let portraitAtlasQueued = false;
    let portraitThumbCanvas = null;

    function initPortraitAtlas() {
      if (portraitAtlasQueued) return;
      portraitAtlasQueued = true;
      const rootStyle = document.documentElement && document.documentElement.style;
      if (rootStyle && typeof rootStyle.setProperty === "function") {
        rootStyle.setProperty("--p-atlas", `url("${new URL(PORTRAIT_ATLAS_URI, document.baseURI).href}")`);   // [분리] CSS 변수 URL 은 css/style.css 안에서 풀린다 — 문서 기준 절대 URL 로 넣는다
      }
      const img = new Image();
      img.onload = () => { portraitAtlasReady = true; portraitThumbCanvas = null; };
      img.src = PORTRAIT_ATLAS_URI;
      if (typeof img.decode === "function") {
        try { img.decode().then(() => { portraitAtlasReady = true; }).catch(() => {}); } catch (e) {}
      }
      portraitAtlasImg = img;
    }

    function portraitIdx(key) {
      if (!key) return -1;
      const i = PORTRAIT_INDEX[key];
      return (i === undefined) ? -1 : i;
    }
    // 8×8 아틀라스에서 칸 하나의 background-position(%)
    function portraitPos(i) {
      if (i < 0) return "0% 0%";
      const c = i % PORTRAIT_COLS, r = Math.floor(i / PORTRAIT_COLS);
      return `${(c / (PORTRAIT_COLS - 1) * 100).toFixed(3)}% ${(r / (PORTRAIT_ROWS - 1) * 100).toFixed(3)}%`;
    }
    function portraitPosOf(key) { return portraitPos(portraitIdx(key)); }
    function setPortraitThumb(el, key) {
      if (!el || !el.style) return;
      const i = portraitIdx(key);
      if (i < 0) { el.style.display = "none"; return; }
      el.style.display = "block";
      el.style.backgroundPosition = portraitPos(i);
    }
    // 캔버스용 40px 썸네일 아틀라스 — 첫 사용 때 1회만 굽는다
    function portraitThumbAtlas() {
      if (portraitThumbCanvas) return portraitThumbCanvas;
      if (!portraitAtlasReady || !portraitAtlasImg) return null;
      const S = 40;
      const cv = document.createElement("canvas");
      cv.width = PORTRAIT_COLS * S;
      cv.height = PORTRAIT_ROWS * S;
      const c = cv.getContext("2d");
      if (!c) return null;
      c.imageSmoothingEnabled = true;
      for (let i = 0; i < PORTRAIT_COLS * PORTRAIT_ROWS; i++) {
        const cx = i % PORTRAIT_COLS, cy = Math.floor(i / PORTRAIT_COLS);
        c.drawImage(portraitAtlasImg, cx * PORTRAIT_CELL, cy * PORTRAIT_CELL, PORTRAIT_CELL, PORTRAIT_CELL,
          cx * S, cy * S, S, S);
      }
      portraitThumbCanvas = cv;
      return cv;
    }
    // 세계(캔버스)에 둥근 사각 초상화 배지
    function drawPortraitBadge(x, y, size, key) {
      const i = portraitIdx(key);
      const ta = portraitThumbAtlas();
      if (i < 0 || !ta) return false;
      const S = 40, cx = i % PORTRAIT_COLS, cy = Math.floor(i / PORTRAIT_COLS);
      const rad = size * 0.24;
      ctx.save();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, size, size, rad); else ctx.rect(x, y, size, size);
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.fill();
      ctx.clip();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(ta, cx * S, cy * S, S, S, x, y, size, size);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = "rgba(212, 163, 89, 0.92)";
      ctx.lineWidth = Math.max(1.5, size * 0.055);
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x + 1, y + 1, size - 2, size - 2, rad); else ctx.rect(x, y, size, size);
      ctx.stroke();
      ctx.restore();
      return true;
    }

    // ── [v44] 초상화 배정표 ──────────────────────────────────────────────
    // 도(道)마다 거점 마을 의뢰인 = 그 도의 촌장 얼굴(촌장 전용 10종을 1~10도에 한 분씩)
    //   전라도=양반 곰방대 · 경상도=거친 수염 · 충청도=갓 쓴 선비 · 강원도=두건 은둔자 · 경기도=두루마리 선비
    //   황해도=삿갓(바닷길) · 평안남도=밀짚갓(평야) · 평안북도=털옷(묘향산) · 함경남도=할머니 · 함경북도=무장(국경)
