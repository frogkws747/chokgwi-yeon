/* =========================================================================
 * 착귀갑사-연  js/background.js
 * 계절 팔레트·바닥 타일·원경(파노라마)·지면·마을/필드 파노라마
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (38개) ---
   DO_SEASON_MAP, SEASON_PALETTES, TILE_URIS, TILE_IMGS, TILE_PATTERNS, VISTA_URIS
   VISTA_IMGS, VISTA_H, VISTA_BLEED, VISTA_PARALLAX, VISTA_SEASON_TINT, VISTA_FADE
   VISTA_MASKED, vistaKeyForZone, vistaStrip, vistaBake, vistaMistStrip, vistaTintStrip
   drawVistaBand, drawVistaHaze, getCurrentSeason, TOWN_GROUND, townGroundPlaza, townPlazaImg
   ensureTownGround, TOWN_PANO_SRC_H, TOWN_PANO_SCALE, TOWN_PANO_BOTTOM_Y, TOWN_PANO_TOP
   townPanoImg, fieldPanoKeyFor, FIELD_PANO_W, FIELD_PANO_SCALE, FIELD_PANO_SRC_Y
   FIELD_PANO_BOTTOM_Y, fieldPanoEnt, drawFieldPano, drawTownPano
   ------------------------------------ */
    const DO_SEASON_MAP = ["spring", "summer", "summer", "winter", "spring", "autumn", "spring", "autumn", "winter", "winter"];
    const SEASON_PALETTES = {
      spring: {
        label: "봄 · 벚꽃 산자락",
        sky: ["#2c1f3d", "#5c3b5c", "#7c5268"],
        townSky: ["#191318", "#221a1c", "#2b2320"],
        mtn: "#384b47",
        ground: ["#6b5344", "#513e33", "#362821"],
        line: "rgba(244, 114, 182, 0.18)",
        bush: "rgba(244, 114, 182, 0.35)",
        treeLeaf: "#f9a8d4",
        particle: "#fbcfe8"
      },
      summer: {
        label: "여름 · 짙은 녹음 계곡",
        sky: ["#0f2f3f", "#1e4d4f", "#2f6b56"],
        townSky: ["#101715", "#18211c", "#212a22"],
        mtn: "#193f37",
        ground: ["#475a3e", "#33422e", "#202b1e"],
        line: "rgba(52, 211, 153, 0.16)",
        bush: "rgba(34, 197, 94, 0.35)",
        treeLeaf: "#15803d",
        particle: "#bef264"
      },
      autumn: {
        label: "가을 · 붉은 단풍 산길",
        sky: ["#2d1b2e", "#6b2d26", "#9a4424"],
        townSky: ["#180f0e", "#231812", "#2e221a"],
        mtn: "#4a251d",
        ground: ["#6d452e", "#523221", "#351f15"],
        line: "rgba(251, 146, 60, 0.18)",
        bush: "rgba(234, 88, 12, 0.38)",
        treeLeaf: "#ea580c",
        particle: "#fb923c"
      },
      winter: {
        label: "겨울 · 설산 빙결",
        sky: ["#0f1b2e", "#223b59", "#3c5e7d"],
        townSky: ["#101620", "#182029", "#202830"],
        mtn: "#cbd5e1",
        ground: ["#64748b", "#475569", "#334155"],
        line: "rgba(224, 242, 254, 0.25)",
        bush: "rgba(226, 232, 240, 0.45)",
        treeLeaf: "#e2e8f0",
        particle: "#ffffff"
      }
    };

    // [v62.0] 🧹 계절 바닥 타일(봄·여름·가을·겨울)은 필드 파노라마로 대체 — 마을 첫 프레임용 town 한 장만 남긴다
    const TILE_URIS = {
      town: "assets/bg/tile_town.jpg?v=63.9.1"
    };
    const TILE_IMGS = {};
    const TILE_PATTERNS = {};
    Object.keys(TILE_URIS).forEach((k) => {
      const img = new Image();
      img.onload = () => {
        TILE_IMGS[k] = img;
        // [v59.0] ⚡ 바닥 위에 매 프레임 덮던 어둡기(0.28)를 타일 그림에 미리 입혀 둔다.
        //   화면 전체를 두 번 칠하던 것이 한 번으로 줄어 래스터 부하가 절반이 된다(보이는 결과는 동일).
        try {
          const tc = document.createElement("canvas");
          tc.width = img.width; tc.height = img.height;
          const tg = tc.getContext("2d");
          if (tg) {
            tg.drawImage(img, 0, 0);
            tg.fillStyle = "rgba(10, 14, 24, 0.28)";
            tg.fillRect(0, 0, tc.width, tc.height);
            TILE_PATTERNS[k] = ctx.createPattern(tc, "repeat");
          } else {
            TILE_PATTERNS[k] = ctx.createPattern(img, "repeat");
          }
        } catch (_) {
          try { TILE_PATTERNS[k] = ctx.createPattern(img, "repeat"); } catch (__) {}
        }
      };
      img.src = TILE_URIS[k];
    });

    // =========================================================================
    // [v53] 원경 벽타일 — 사용자가 보낸 야경 산맥 2종을 게임 위쪽 하늘/벽면 자리에 깐다
    //   · A(마을 외곽·논밭)  : 마을 · 각 도 1~2막(외곽·산초입) 필드
    //   · B(안개 바위산)     : 각 도 3막~ (산속·깊은 산길·봉인/보스) 필드
    //   · 좌우 미러링 타일링 : [정방향] → [좌우 반전] → [정방향] ... 이음매 0
    //   · 시차(패럴랙스)     : 카메라 camX의 0.40배만 흐른다 (깊이감)
    //   · 성능: 내장 WebP를 매 프레임 drawImage로만 찍는다 — 재가공 0
    // =========================================================================
    // [v62.0] 🧹 필드 원경 a(마을 외곽)·b(안개 바위산)는 필드 파노라마로 대체 — 자산·코드 모두 정리
    const VISTA_URIS = {};
    // [v60.0] 🌕 마을 원경 — 사용자가 보낸 보름달 밤하늘(2048×704). 마을에서만 이 장을 쓴다
    // [v61.0] 🌕 보름달 밤하늘 — 124836(2048×704)을 위 400px 만 남겨 1:1(2048px)로 깐다.
    //   달이 110px 로 크게 뜨고, 타일 폭이 2048 이라 한 화면에 달이 두 개 보이지 않는다.
    VISTA_URIS.town = "assets/bg/vista_town.webp?v=63.9.1";
    const VISTA_IMGS = {};
    const VISTA_H = 320;          // 벽타일 높이(canvas px)
    const VISTA_BLEED = 24;       // [v55] 지면과 겹쳐 끝을 안개에 묻는다 (14 → 24)
    const VISTA_PARALLAX = 0.40;  // camX × 0.40
    // 원경은 계절과 무관한 한 장이라, 바닥(눈·단풍)과 톤이 어긋나지 않게 계절 안개만 살짝 덮는다
    const VISTA_SEASON_TINT = {
      spring: null,
      summer: "rgba(104, 156, 92, 0.10)",
      autumn: "rgba(208, 138, 58, 0.18)",
      winter: "rgba(158, 186, 216, 0.32)"
    };
    let VISTA_FADE = null, VISTA_HAZE = null, VISTA_SEAT = null;
    const VISTA_MASKED = {}, VISTA_TINT = {}, VISTA_TINT_STRIP = {}, VISTA_MIST = {};   // [v55] 끝을 녹인 사본·평균색
    Object.keys(VISTA_URIS).forEach((k) => {
      const img = new Image();
      img.onload = () => { VISTA_IMGS[k] = img; vistaBake(k); };
      img.src = VISTA_URIS[k];
    });

    // [v62.0] 🌕 하늘은 마을·필드 모두 이 한 장(보름달 밤하늘) — 필드는 필드 파노라마의
    //   뚫린 하늘(보라 크로마키를 딴 자리)로 이 밤하늘이 비친다. 옛 산맥 원경 a/b 는 쓰지 않는다.
    function vistaKeyForZone() {
      return "town";
    }

    // 경계 안개 스트립 — 1px 폭으로 한 번만 굽고 가로로 늘려 쓴다 (프레임당 그라디언트 0)
    //   [v55] fade 60px(원경 아래 끝을 살짝 앉힘) · haze 330px(지평선 위아래로 길게 스며드는 안개)
    function vistaStrip(kind) {
      const isFade = kind === "fade";
      const isTint = kind === "tint";
      const isSeat = kind === "seat";
      const h = isFade ? 60 : (isSeat ? 130 : 330);
      const c = document.createElement("canvas");
      c.width = 1; c.height = h;
      const g = c.getContext("2d");
      if (!g) return c;
      const grad = g.createLinearGradient(0, 0, 0, h);
      if (isFade) {
        grad.addColorStop(0, "rgba(9, 8, 13, 0)");
        grad.addColorStop(1, "rgba(9, 8, 13, 0.28)");
      } else if (isSeat) {
        // [v55] 지평선 바로 아래 땅 — 바닥 첫 줄을 원경 끝과 같은 어둠에 앉혀 밝기 단차를 없앤다
        grad.addColorStop(0, "rgba(9, 8, 13, 0.36)");
        grad.addColorStop(0.28, "rgba(9, 8, 13, 0.21)");
        grad.addColorStop(0.60, "rgba(9, 8, 13, 0.09)");
        grad.addColorStop(1, "rgba(9, 8, 13, 0)");
      } else if (isTint) {
        // [v55] 원경 아래쪽 평균색 — 바닥에 같은 색을 길게 끌어 색이 튀지 않게 한다
        grad.addColorStop(0, "rgba(140, 150, 170, 0)");
        grad.addColorStop(0.26, "rgba(140, 150, 170, 0.30)");
        grad.addColorStop(0.34, "rgba(140, 150, 170, 0.52)");
        grad.addColorStop(0.50, "rgba(140, 150, 170, 0.40)");
        grad.addColorStop(0.74, "rgba(140, 150, 170, 0.18)");
        grad.addColorStop(1, "rgba(140, 150, 170, 0)");
      } else {
        // [v55] 지평선(0.26 지점)에서 가장 짙고, 위는 원경·아래는 바닥으로 길게 사라진다
        grad.addColorStop(0, "rgba(9, 8, 13, 0)");
        grad.addColorStop(0.14, "rgba(9, 8, 13, 0.22)");
        grad.addColorStop(0.26, "rgba(9, 8, 13, 0.50)");
        grad.addColorStop(0.38, "rgba(9, 8, 13, 0.40)");
        grad.addColorStop(0.58, "rgba(10, 9, 14, 0.24)");
        grad.addColorStop(0.80, "rgba(10, 9, 14, 0.09)");
        grad.addColorStop(1, "rgba(10, 9, 14, 0)");
      }
      g.fillStyle = grad;
      g.fillRect(0, 0, 1, h);
      return c;
    }

    // [v55] 원경 그림의 아래·위 끝을 미리 녹여 둔 사본을 한 번만 굽는다.
    //   벽 이미지의 마지막 픽셀 줄이 바닥 타일과 정면으로 맞닿지 않게 하는 것이 핵심.
    function vistaBake(key) {
      const img = VISTA_IMGS[key];
      if (!img || !img.width || !img.height) return;
      if (VISTA_MASKED[key]) return;
      try {
        const w = img.width, h = img.height;
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        c.__key = "vistaMask_" + key;
        const g = c.getContext("2d");
        if (!g) return;
        g.drawImage(img, 0, 0);
        const cut = (from, to, stops) => {
          g.globalCompositeOperation = "destination-out";
          const gr = g.createLinearGradient(0, from, 0, to);
          stops.forEach((st) => gr.addColorStop(st[0], st[1]));
          g.fillStyle = gr;
          g.fillRect(0, Math.min(from, to), w, Math.abs(to - from));
          g.globalCompositeOperation = "source-over";
        };
        const fadeH = Math.max(40, Math.round(h * 0.30));
        // 아래 끝 — 바닥과 만나는 자리를 완전히 투명하게 (원경이 땅으로 스며든다)
        cut(h - fadeH, h, [[0, "rgba(0,0,0,0)"], [0.45, "rgba(0,0,0,0.55)"], [0.8, "rgba(0,0,0,0.92)"], [1, "rgba(0,0,0,1)"]]);
        // 위 끝 — 하늘 그라디언트와 만나는 자리도 살짝
        cut(0, Math.round(h * 0.10), [[0, "rgba(0,0,0,0.85)"], [1, "rgba(0,0,0,0)"]]);
        VISTA_MASKED[key] = c;
        // 아래 20% 평균색 — 지평선 안개 색을 원경 색에 맞춘다
        const sc = document.createElement("canvas");
        sc.width = 1; sc.height = 1;
        const sg = sc.getContext("2d");
        if (sg) {
          sg.drawImage(img, 0, Math.round(h * 0.78), w, Math.round(h * 0.22), 0, 0, 1, 1);
          const px = sg.getImageData(0, 0, 1, 1).data;
          VISTA_TINT[key] = { r: px[0] || 0, g: px[1] || 0, b: px[2] || 0 };
        }
      } catch (e) {}
    }
    // [v55] 지평선 안개 한 장 — 색안개(tint) + 어둠안개(haze) + 땅 앉힘(seat)을 한 줄짜리
    //   RGBA 로 미리 합성해 둔다. 매 프레임 전폭 블렌딩 3회 → 1회 (모바일 렉 방지)
    function vistaMistStrip(key, isField) {
      const ck = key + (isField ? "_f" : "_t");
      if (VISTA_MIST[ck]) return VISTA_MIST[ck];
      const H = 330;
      const c = document.createElement("canvas");
      c.width = 1; c.height = H;
      const g = c.getContext("2d");
      if (!g) return null;
      const tint = vistaTintStrip(key);
      if (tint) { g.globalAlpha = 0.8; g.drawImage(tint, 0, 0); g.globalAlpha = 1; }
      g.drawImage(vistaStrip("haze"), 0, 0);
      if (isField !== false) g.drawImage(vistaStrip("seat"), 0, Math.round(H * 0.26) - 2);
      VISTA_MIST[ck] = c;
      return c;
    }

    // 원경 평균색 안개 스트립 (키별 캐시)
    function vistaTintStrip(key) {
      const t = VISTA_TINT[key];
      if (!t) return null;
      const ck = key + "_" + t.r + "_" + t.g + "_" + t.b;
      if (VISTA_TINT_STRIP[ck]) return VISTA_TINT_STRIP[ck];
      const c = vistaStrip("tint");
      const g = c.getContext("2d");
      if (g) {
        g.globalCompositeOperation = "source-atop";
        g.fillStyle = "rgb(" + t.r + "," + t.g + "," + t.b + ")";
        g.fillRect(0, 0, 1, c.height);
      }
      VISTA_TINT_STRIP[ck] = c;
      return c;
    }

    // 원경 벽타일 그리기 — 지면이 시작하는 세계 Y(horizonY)에 아래 끝을 맞춘다
    function drawVistaBand(key, horizonY, seasonKey) {
      const img = VISTA_MASKED[key] || VISTA_IMGS[key];
      if (!img || !img.width || !img.height) return false;
      // [v60.0] 마을 원경(보름달) — 원본 위 18% 에 뜬 달이 화면 위로 잘려 나가지 않게
      //   마을만 띠를 375px 로 키우고 아래로 127px 더 내려 깐다(아래쪽은 지면·건물이 덮는다).
      const h = (key === "town") ? 400 : VISTA_H;    // [v61.0] 2048×400 하늘을 1:1 로
      const w = Math.round(h * img.width / img.height);
      const oy = Math.round(state.cameraY), ox = Math.round(state.cameraX);
      // [v60.0] 마을 보름달 띠는 127px 더 내려 깐다 — 아래쪽은 지면·건물이 덮는다
      // [v61.0] 마을 하늘 띠는 171px 더 내려 깔아 보름달이 지붕 바로 위(화면 y≈130)에 뜨게 한다
      const bottom = horizonY + VISTA_BLEED - oy + ((key === "town") ? 171 : 0);
      const top = bottom - h;
      window.__v53 = window.__v53 || {};
      window.__v53.vistaKey = key;
      window.__v53.vistaW = w;
      window.__v53.horizonY = horizonY;
      window.__v53.masked = !!VISTA_MASKED[key];
      if (bottom <= 0) { window.__v53.drawn = false; return true; }   // 지면이 화면 위를 덮은 구역
      ctx.save();
      ctx.translate(ox, oy);
      // [v61.0] 마을 보름달은 화면 안에 계속 떠 있도록 타일을 800px 밀어 둔다
      //   (마을 폭 2600 을 걸어도 달이 x 700 → 70 로 천천히 흐른다)
      const scroll = Math.round(ox * VISTA_PARALLAX) + ((key === "town") ? 800 : 0);   // 원경은 카메라보다 느리게 흐른다
      for (let m = Math.floor(scroll / w) - 1; m * w - scroll < canvas.width; m++) {
        const xs = m * w - scroll;
        if (Math.abs(m % 2) === 1) {
          // 좌우 반전 타일 — 정방향 끝과 픽셀이 그대로 맞물려 이음매가 없다
          ctx.save();
          ctx.translate(xs + w, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(img, 0, top, w, h);
          ctx.restore();
        } else {
          ctx.drawImage(img, xs, top, w, h);
        }
      }
      // 계절 톤 — 겨울 눈밭·가을 단풍 위에서 원경만 초록으로 뜨지 않게
      const seasonTint = VISTA_SEASON_TINT[seasonKey];
      if (seasonTint) {
        ctx.fillStyle = seasonTint;
        ctx.fillRect(0, top, canvas.width, h);
      }
      // 마을은 폐허 야경 톤에 맞춰 살짝 어둡게 — 필드는 원경 색을 그대로 살린다
      if (state.zoneType === "town") {
        // [v60.0] 새 보름달 원경은 그 자체가 밤 장면 — 덮는 어둠을 0.22 → 0.10 으로 옅게
        ctx.fillStyle = "rgba(6, 5, 9, 0.10)";
        ctx.fillRect(0, top, canvas.width, h);
      }
      if (!VISTA_FADE) VISTA_FADE = vistaStrip("fade");
      ctx.drawImage(VISTA_FADE, 0, 0, 1, VISTA_FADE.height,
        0, bottom - VISTA_FADE.height, canvas.width, VISTA_FADE.height);
      ctx.restore();
      window.__v53.drawn = true;
      return true;
    }

    // 지평선 안개 — [v55] 원경 아래 끝과 바닥 타일이 뚝 끊기지 않게 지평선 위아래로 길게 녹인다
    //   (1) 원경 아래쪽 평균색을 같은 자리에 길게 끌어 색을 잇고
    //   (2) 그 위에 어둠 안개를 위·아래로 사라지게 겹친다 — 일직선 경계가 사라진다
    function drawVistaHaze(horizonY, key, isField) {
      if (!VISTA_HAZE) VISTA_HAZE = vistaStrip("haze");
      if (!VISTA_SEAT) VISTA_SEAT = vistaStrip("seat");
      const mist = vistaMistStrip(key, isField);
      if (!mist) return;
      const oy = Math.round(state.cameraY), ox = Math.round(state.cameraX);
      const w = canvas.width + 4;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.drawImage(mist, 0, 0, 1, mist.height,
        0, horizonY - 86 - oy, w, mist.height);
      ctx.restore();
      window.__v53 = window.__v53 || {};
      window.__v53.hazeAt = horizonY;
      window.__v53.hazeH = VISTA_HAZE.height;
      window.__v53.seatH = VISTA_SEAT.height;
      window.__v53.tint = !!(key && VISTA_TINT[key]);
    }


    function getCurrentSeason() {
      const key = DO_SEASON_MAP[state.doIndex % DO_SEASON_MAP.length] || "spring";
      return { key, ...SEASON_PALETTES[key] };
    }

    // =========================================================================
    // [v33] 거점 마을 바닥 — 마당은 0행 흙길, 대로는 1행 0칸(가로 직선 골목길)만.
    //   1행 1~5칸(삼거리·커브길)은 대로에 절대 섞지 않는다 — 길이 딴 데로 새지 않게.
    //   0행 1칸(가로 수레바퀴 흙길)은 길 안쪽에만 옅게 겹쳐 바퀴 자국 결을 보탠다.
    //   "길만 환하게" 만드는 밝기 필터는 쓰지 않고, 마당과 같은 흙빛으로 잇는다.
    // =========================================================================
    let TOWN_GROUND = null;
    let townGroundPlaza = false;      // [v57] 이 지면을 광장 그림으로 깔았는지
    function townPlazaImg() {
      const p = (typeof IMG_CACHE !== "undefined") ? IMG_CACHE.plaza : null;
      if (p && p.ready && p.img) return p.img;
      // [v63.5] ⚡ 광장 그림은 이제 '마을 통 파노라마가 못 떴을 때의 폴백' 전용이다.
      //   부팅 프리로드를 빼두어 정상 경로에서는 150KB·디코드 11.4MB 를 아예 쓰지 않고,
      //   파노라마 로드가 실제로 실패했을 때만 이 자리에서 늦게 받는다.
      const pano = (typeof IMG_CACHE !== "undefined") ? IMG_CACHE.pano : null;
      if (pano && pano.error && typeof ensureTownPlaza === "function") {
        const e = ensureTownPlaza();
        return (e && e.ready && e.img) ? e.img : null;
      }
      return null;
    }
    function ensureTownGround() {
      // [v63.5] 광장 그림이 뒤늦게 디코딩되면 옛 타일 지면을 버리고 한 번만 다시 굽는다
      if (TOWN_GROUND && TOWN_GROUND.ready && !townGroundPlaza && townPlazaImg()) TOWN_GROUND = null;
      if (TOWN_GROUND) return TOWN_GROUND.ready ? TOWN_GROUND : null;
      // [v63.6] 바닥 타일 아틀라스도 이제 부팅 프리로드가 아니다 — 폴백 지면을 구울 때 1회만 받는다.
      //   (아직 다운로드 중이면 null 을 돌려주고 이 프레임은 폴백을 건너뛰다 — 준비되면 아래에서 굽는다)
      ensureTileAtlas();
      const tiles = IMG_CACHE.tiles;
      const debris = IMG_CACHE.debris;
      if (!tiles || !tiles.ready || !tiles.img) return null;
      const W = TUNING.worldW;
      // [v59.1] 📏 지평선 고정 — 마을 지면도 필드와 같은 세계 Y=270(지평선)에서 시작한다
      const top = HORIZON_Y;
      const H = Math.max(600, TUNING.groundBottom + 120 - top);
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      c.__key = "townGround";   // 하네스/검수에서 타일맵 캔버스를 식별
      const g = c.getContext("2d");
      if (!g) return null;
      const rnd = (a, b) => {
        const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
        return v - Math.floor(v);
      };

      // ── [v57] 마당 — 광장 돌길 그림 한 장을 마을 전체 가로 폭에 통째로 깐다 (타일 반복 없음)
      //   흙언덕 밑(PLAZA_TOP)부터 캔버스 끝까지. 그림은 이미 이 영역 비율로 잘라 두어
      //   가로/세로가 같은 배율(1.176배)로 늘어난다 — 돌이 찌그러지지 않는다.
      const plazaImg = townPlazaImg();
      g.fillStyle = "rgb(83, 77, 68)";
      g.fillRect(0, 0, W, H);
      const stepX = Math.round(TILE_TW * 0.72);
      const stepY = Math.round(TILE_TH * 0.72);
      // [v59.1] 📏 광장 그림을 '지평선 아래 보이는 띠'에 맞춰 잘라 쓴다.
      //   가로·세로 같은 배율(k = W / 그림 너비 = 1.176)이라 돌이 찌그러지지 않고,
      //   원본에서 PLAZA_SRC_Y 만큼 내려온 돌길 한가운데가 화면 바닥 띠에 들어온다.
      const PLAZA_TOP = 0;                   // 지면 캔버스 맨 위 = 지평선(270)
      const PLAZA_SRC_Y = 470;               // 원본 세로 470px 지점부터 보여 준다 (돌길이 캐릭터 발밑에)
      if (plazaImg) {
        const k = W / plazaImg.width;
        const ih = Math.round(plazaImg.height * k);
        g.imageSmoothingEnabled = true;
        g.drawImage(plazaImg, 0, 0, plazaImg.width, plazaImg.height,
          0, PLAZA_TOP - Math.round(PLAZA_SRC_Y * k), W, ih);
        // [v59.1] 밤 광장 돌길이 어둠에 묻히지 않게 은은한 달빛 한 겹
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = 0.20;
        g.fillStyle = "#d8cbb4";
        g.fillRect(0, 0, W, Math.min(H, 700));
        g.globalAlpha = 1;
        g.globalCompositeOperation = "source-over";
      } else {
        // 그림이 아직 안 실린 첫 프레임에만 옛 흙길 타일로 대신 깐다
        const baseCols = [0, 2, 3];
        for (let ty = -stepY; ty < H + stepY; ty += stepY) {
          for (let tx = -stepX; tx < W + stepX; tx += stepX) {
            const col = baseCols[Math.floor(rnd(Math.round(tx / 11), Math.round(ty / 11)) * baseCols.length) % baseCols.length];
            g.drawImage(tiles.img, col * TILE_TW, 0, TILE_TW, TILE_TH,
              tx, ty, TILE_TW, TILE_TH);
          }
        }
      }

      // ── 메인 대로 — 왼쪽 끝에서 오른쪽 포탈까지 곧게 뻗는 한 줄
      //   아틀라스 1행은 [골목길·길목 경계]라 0칸만 가로 직선이다(1~5칸은 삼거리·커브).
      //   1행 0칸의 위·아래 흙둑만 길가 커브로 잘라 붙이고, 길바닥은 0행 흙길 +
      //   0행 1칸(가로 수레바퀴 흙길)의 결로 채운다. 폭 전체를 한 번만 그려 캐시한다.
      const ROAD_TOP = 610;                    // 길가 흙둑 위쪽이 시작하는 세계 Y
      const CURB = 96;                         // 길가 커브 높이(1행 0칸 위/아래 96px)
      const ROAD_H = CURB * 3;                 // 커브 + 길바닥 + 커브 = 288
      const roadTop = ROAD_TOP - top;
      const roadStep = Math.round(TILE_TW * 0.84);  // 테두리 페더(26px)만큼만 겹친다
      let roadC = window.__townRoad;
      if (!roadC && !plazaImg) {
        roadC = document.createElement("canvas");
        roadC.width = W;
        roadC.height = ROAD_H;
        roadC.__key = "townRoad";   // 하네스/검수에서 대로 캔버스를 식별
        const rg = roadC.getContext("2d");
        if (rg) {
          // 길바닥 — 0행 흙길을 무작위로 깔아 반복되는 무늬를 지운다
          const laneCols = [0, 0, 2, 3, 1];
          for (let ty = -stepY; ty < ROAD_H + stepY; ty += stepY) {
            for (let tx = -stepX; tx < W + stepX; tx += stepX) {
              const col = laneCols[Math.floor(rnd(Math.round(tx / 13), Math.round(ty / 7)) * laneCols.length) % laneCols.length];
              rg.drawImage(tiles.img, col * TILE_TW, 0, TILE_TW, TILE_TH,
                tx, ty, TILE_TW, TILE_TH);
            }
          }
          // 수레바퀴 결 — 0행 1칸(가로 수레바퀴 흙길)을 길 안쪽에만 옅게 겹친다
          const rutC = document.createElement("canvas");
          rutC.width = W;
          rutC.height = ROAD_H;
          const rcg = rutC.getContext("2d");
          if (rcg) {
            let rf = 0;
            for (let tx = -TILE_TW; tx < W + TILE_TW; tx += roadStep) {
              if (rf++ % 2 === 0) {
                rcg.drawImage(tiles.img, 1 * TILE_TW, 0, TILE_TW, TILE_TH,
                  tx, -22, TILE_TW, TILE_TH);
              } else {
                rcg.save();
                rcg.translate(tx + TILE_TW, -22);
                rcg.scale(-1, 1);
                rcg.drawImage(tiles.img, 1 * TILE_TW, 0, TILE_TW, TILE_TH,
                  0, 0, TILE_TW, TILE_TH);
                rcg.restore();
              }
            }
            rcg.globalCompositeOperation = "destination-in";
            // 수레 두 바퀴가 지나간 두 줄로만 결을 남긴다 (길 전체에 깔면 무늬가 도드라진다)
            const vm = rcg.createLinearGradient(0, 0, 0, ROAD_H);
            vm.addColorStop(0.00, "rgba(0,0,0,0)");
            vm.addColorStop(0.30, "rgba(0,0,0,0)");
            vm.addColorStop(0.35, "rgba(0,0,0,1)");
            vm.addColorStop(0.45, "rgba(0,0,0,1)");
            vm.addColorStop(0.50, "rgba(0,0,0,0)");
            vm.addColorStop(0.60, "rgba(0,0,0,0)");
            vm.addColorStop(0.65, "rgba(0,0,0,1)");
            vm.addColorStop(0.75, "rgba(0,0,0,1)");
            vm.addColorStop(0.80, "rgba(0,0,0,0)");
            vm.addColorStop(1.00, "rgba(0,0,0,0)");
            rcg.fillStyle = vm;
            rcg.fillRect(0, 0, W, ROAD_H);
            rg.globalAlpha = 0.10;
            rg.drawImage(rutC, 0, 0);
            rg.globalAlpha = 1;
          }
          // 길가 흙둑 — 1행 0칸의 위/아래 96px만 잘라 쓴다 (안쪽 끝은 부드럽게 지움)
          const curbCanvas = (sy, fadeTop) => {
            const sc = document.createElement("canvas");
            sc.width = TILE_TW;
            sc.height = CURB;
            const scg = sc.getContext("2d");
            if (!scg) return sc;
            scg.drawImage(tiles.img, 0, TILE_TH + sy, TILE_TW, CURB,
              0, 0, TILE_TW, CURB);
            scg.globalCompositeOperation = "destination-in";
            const gm = scg.createLinearGradient(0, 0, 0, CURB);
            if (fadeTop) {
              gm.addColorStop(0, "rgba(0,0,0,0)");
              gm.addColorStop(0.3, "rgba(0,0,0,1)");
              gm.addColorStop(1, "rgba(0,0,0,1)");
            } else {
              gm.addColorStop(0, "rgba(0,0,0,1)");
              gm.addColorStop(0.7, "rgba(0,0,0,1)");
              gm.addColorStop(1, "rgba(0,0,0,0)");
            }
            scg.fillStyle = gm;
            scg.fillRect(0, 0, TILE_TW, CURB);
            return sc;
          };
          const topCurb = curbCanvas(0, false);
          const botCurb = curbCanvas(TILE_TH - CURB, true);
          let cf = 0;
          for (let tx = -TILE_TW; tx < W + TILE_TW; tx += roadStep) {
            if (cf++ % 2 === 0) {
              rg.drawImage(topCurb, tx, 0);
              rg.drawImage(botCurb, tx, ROAD_H - CURB);
            } else {
              // 같은 커브를 좌우로 뒤집어 이어, 반복되는 무늬가 눈에 띄지 않게 한다
              rg.save();
              rg.translate(tx + TILE_TW, 0);
              rg.scale(-1, 1);
              rg.drawImage(topCurb, 0, 0);
              rg.drawImage(botCurb, 0, ROAD_H - CURB);
              rg.restore();
            }
          }
        }
        window.__townRoad = roadC;
      }
      // [v57] 광장 그림 바닥에서는 옛 타일 대로를 깔지 않는다 (그림의 길이 대로를 대신한다)
      if (!plazaImg) g.drawImage(roadC, 0, roadTop);

      // [v59.1] 지평선 쪽을 밤안개 흙빛으로 녹여 원경 벽과 뚝 끊기지 않게 한다
      const cap = g.createLinearGradient(0, 0, 0, 70);
      cap.addColorStop(0, "rgba(14, 11, 13, 0.30)");
      cap.addColorStop(0.5, "rgba(16, 12, 14, 0.10)");
      cap.addColorStop(1, "rgba(16, 12, 14, 0)");
      g.fillStyle = cap;
      g.fillRect(0, 0, W, 72);
      // [v43] ⚡ 탁기 안개 그라디언트를 지면 캔버스에 한 번만 굽는다 — 프레임당 전면 블렌드 0회
      {
        const haze = g.createLinearGradient(0, 0, 0, H);
        haze.addColorStop(0, "rgba(52, 40, 46, 0.22)");
        haze.addColorStop(0.55, "rgba(38, 32, 36, 0.12)");
        haze.addColorStop(1, "rgba(22, 18, 22, 0.26)");
        g.fillStyle = haze;
        g.fillRect(0, 0, W, H);
      }
      townGroundPlaza = !!plazaImg;
      TOWN_GROUND = { canvas: c, ready: true, top, width: W, height: H,
        plaza: !!plazaImg, plazaTop: PLAZA_TOP,
        roadTop: ROAD_TOP, roadBottom: ROAD_TOP + ROAD_H,
        roadPathTop: ROAD_TOP + 68, roadPathBottom: ROAD_TOP + ROAD_H - 53 };
      if (typeof window !== "undefined") {
        window.__v57Ground = { plaza: !!plazaImg, plazaTop: PLAZA_TOP, w: W, h: H };
      }
      return TOWN_GROUND;
    }

    // ═════════════════════════════════════════════════════════════════════
    // [v60.0] 🏘️ 마을 통 파노라마 — 마을 폭(TOWN_W)에 딱 맞춰 깔고, 건물 기단(원본 y=530)을
    //   걷는 띠 맨 윗줄(walkTop)에 앉힌다. 그래서 주인공이 돌단 앞까지 걸어 올라가면
    //   바로 건물 앞마당에 서게 된다. 아래 끝 13%는 지면(광장 돌길)으로 녹여 이음매를 지운다.
    // ═════════════════════════════════════════════════════════════════════
    // [v61.0] 🏘️ 파노라마를 통째로 아래로 내린다 — 예전에는 건물 기단을 걷는 띠 맨 위(262)에
    //   앉혀서 지붕 위가 화면 위로 잘려 나가고, 아래에는 v57 광장 돌타일이 섞여 이질감이 났다.
    //   이제 파노라마 '바닥 끝'(원본 y=683)이 화면 하단(=세계 Y 584, 카메라 8)에 딱 닿는다:
    //   → 화면 아래까지 100% 젖은 돌길·불빛 반사가 이어지고,
    //   → 건물 지붕이 내려오면서 지붕 위로 보름달 밤하늘(124836)이 시원하게 열린다.
    const TOWN_PANO_SRC_H = 683;            // 원본 높이
    const TOWN_PANO_SCALE = TOWN_W / 2048;  // 1.2695배 (마을 폭 2600)
    const TOWN_PANO_BOTTOM_Y = 584;          // 파노라마 바닥 끝이 놓이는 세계 Y (화면 576)
    const TOWN_PANO_TOP = TOWN_PANO_BOTTOM_Y - TOWN_PANO_SRC_H * TOWN_PANO_SCALE;
    function townPanoImg() {
      const p = IMG_CACHE.pano;
      return (p && p.ready && p.img) ? p.img : null;
    }
    // [v63.5] 🧹 굽기 사본 제거 — preloadSpriteSet 이 이미 그림을 캔버스 한 장으로 디코드해 두므로
    //   (IMG_CACHE.pano.img) 같은 크기의 캔버스를 한 번 더 만들어 복사할 이유가 없다.
    //   마을 파노라마는 잘라 그리기만 하므로 원본 사본 캔버스를 그대로 쓴다 (디코드 5.34MB 한 번).
    // [v62.0] 🏞️ 필드 파노라마 — 구역(10막 구조)에 맞춰 5단계 중 한 장만 깐다.
    //   마을 외곽(0·3·6막) → 산 초입(1·4·7막) → 산 중간(2·5·8막) → 산 정상(9막 아님)
    //   · 각 마을은 필드 3~4개를 거느린다: 1마을 0~2 · 2마을 3~5 · 3마을 6~9
    //   · 3마을의 네 번째 필드(9막)는 보스전 동굴 — 천장·벽·바닥이 한 장인 동굴 파노라마
    function fieldPanoKeyFor(stageIdx) {
      const st = (stageIdx == null ? state.stageIndex : stageIdx) | 0;
      if (st === 9) return "cave";                       // 대보스전 — 동굴 안(천장·벽·바닥 한 장)
      // [v63.1] 산적 소굴 — 124950 제단 동굴(통배경)
      if (doHasMidBossCave(state.doIndex) && st === MIDBOSS_STAGE_INDEX) return "cave2";
      // [v62.2] 전라도 4막 — 산 정상 파노라마(124916)로 오르는 새 필드
      if (doHasExtraStage(state.doIndex) && st === EXTRA_STAGE_INDEX) return "top";
      const town = getBelongingTownIdx(st);              // 1마을 0~2 · 2마을 3~5 · 3마을 6~9
      const rel = st - [0, 3, 6][town];
      // 마을 밖으로 나가면 늘 '마을 외곽' → '산 초입' 순서로 오르고,
      // 마지막 마을(명산 아래)의 세 번째 필드가 '산 정상' — 그 오른쪽 동굴 입구로 대보스 동굴에 든다.
      const keys = (town === 2) ? ["out", "ent", "top"] : ["out", "ent", "mid"];
      return keys[Math.max(0, Math.min(keys.length - 1, rel))];
    }
    const FIELD_PANO_W = 2600;              // = TOWN_W — 파노라마 2048px × 1.2695
    const FIELD_PANO_SCALE = FIELD_PANO_W / 2048;
    const FIELD_PANO_SRC_Y = 200;           // 원본에서 잘라 낸 위 여백
    const FIELD_PANO_BOTTOM_Y = 584;        // 파노라마 바닥 끝이 놓이는 세계 Y (화면 576)
    function fieldPanoEnt(key) {
      const k = key || fieldPanoKeyFor();
      // [v63.5] ⚡ 지연 로드 — 그 막에 처음 들어설 때 그 한 장만 받는다 (부팅 6장 일괄 → 0장)
      const ent = IMG_CACHE[k] || ensureFieldPano(k);
      return (ent && ent.ready && ent.img && ent.img.width) ? ent : null;
    }
    // 마을 파노라마와 달리 캔버스 사본을 만들지 않는다 — 그림 5장을 통째로 굽으면 메모리가 20MB 늘어난다.
    //   drawImage 로 원본 사본 캔버스를 그대로 잘라 쓴다(1회 디코드).
    function drawFieldPano(viewX, viewW) {
      const key = fieldPanoKeyFor();
      const ent = fieldPanoEnt(key);
      if (!ent) return false;
      const img = ent.img;
      // [v63.7] ⛰️ 산적 소굴 — 1024×576 한 화면 고정 보스방.
      //   기존 가로 확대(FIELD_PANO_W/SCALE = 1.2695배) 대신 **원본 16:9 비율 그대로 캔버스에 1:1**로 깐다.
      //   그래서 위쪽 제단·가운데 계단·양옆 횃불·아래 돌바닥 전투 마당이 한 화면에 모두 들어온다.
      //   (그림 아래끝은 마을 파노라마와 같은 세계 Y 584 — 화면 아래끝에 다았다)
      if (key === "cave2") {
        const top = Math.round(FIELD_PANO_BOTTOM_Y - canvas.height);
        ctx.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, img.width, img.height, 0, top, canvas.width, canvas.height);
        if (typeof window !== "undefined") {
          window.__v62 = window.__v62 || {};
          window.__v62.pano = {
            key: key, drawn: true, top: top, h: canvas.height, w: canvas.width,
            scale: +(canvas.width / img.width).toFixed(4), fit: "16:9", srcW: img.width, srcH: img.height,
            srcY: FIELD_PANO_SRC_Y,
            screenBottomPct: +((100 * (top + canvas.height - state.cameraY) / canvas.height).toFixed(2))
          };
        }
        return true;
      }
      const sc = FIELD_PANO_SCALE;
      const dh = Math.round(img.height * sc);
      const top = FIELD_PANO_BOTTOM_Y - dh;
      const sx = Math.max(0, Math.floor(viewX / sc));
      const sw = Math.min(img.width - sx, Math.ceil(viewW / sc) + 2);
      if (sw <= 0) return false;
      ctx.imageSmoothingEnabled = true;
      if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, sx, 0, sw, img.height,
        Math.round(sx * sc), top, Math.round(sw * sc), dh);
      // [v63.1] 🌑 카메라가 파노라마 위 끝보다 올라가면(1막 계단 꼭대기) 위쪽 빈 자리를
      //   밤 어둠 그라디언트로 덮는다 — 하늘이 뚝 끊겨 보이지 않게. 올라간 만큼만 칠한다.
      // [v63.5] 🧹 덮는 사각형을 화면 폭 전체로 — 예전에는 x=0(세계 좌표)에서 시작해
      //   카메라가 오른쪽으로 스크롤한 만큼 화면 오른쪽이 덮이지 않고 비었다.
      //   그라디언트도 카메라 Y 가 움직이면 다시 굽는다(높이만 보고 캐시하면 어둠 위치가 어긋난다).
      const gapPx = Math.round(top - state.cameraY);
      if (gapPx > 0) {
        const camX = Math.round(state.cameraX), camY = Math.round(state.cameraY);
        if (!drawFieldPano.__gap || drawFieldPano.__gapH !== gapPx || drawFieldPano.__gapY !== camY) {
          const gg = ctx.createLinearGradient(0, camY, 0, camY + gapPx);
          gg.addColorStop(0, "rgba(7,8,13,0.97)");
          gg.addColorStop(1, "rgba(7,8,13,0.0)");
          drawFieldPano.__gap = gg;
          drawFieldPano.__gapH = gapPx;
          drawFieldPano.__gapY = camY;
        }
        ctx.fillStyle = drawFieldPano.__gap;
        ctx.fillRect(camX - 2, camY, canvas.width + 4, gapPx);
      }
      if (typeof window !== "undefined") {
        window.__v62 = window.__v62 || {};
        window.__v62.pano = {
          key: key, drawn: true, top: top, h: dh, w: Math.round(img.width * sc), scale: sc,
          srcY: FIELD_PANO_SRC_Y,
          screenBottomPct: +((100 * (FIELD_PANO_BOTTOM_Y - state.cameraY) / canvas.height).toFixed(2))
        };
      }
      return true;
    }

    function drawTownPano(viewX, viewW) {
      const img = townPanoImg();
      if (!img) return false;
      const sc = TOWN_PANO_SCALE;
      const dh = Math.round(img.height * sc);
      const top = Math.round(TOWN_PANO_TOP);
      const sx = Math.max(0, Math.floor(viewX / sc));
      const sw = Math.min(img.width - sx, Math.ceil(viewW / sc) + 2);
      if (sw <= 0) return false;
      ctx.imageSmoothingEnabled = true;
      if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, sx, 0, sw, img.height, Math.round(sx * sc), top, Math.round(sw * sc), dh);
      if (typeof window !== "undefined") {
        window.__v60 = window.__v60 || {};
        window.__v60.pano = { drawn: true, top: top, h: dh, w: Math.round(img.width * sc), scale: sc };
      }
      return true;
    }

