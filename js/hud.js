/* =========================================================================
 * 착귀갑사-연  js/hud.js
 * 최상단 듀얼 HUD(강찬·새령)·미니맵·퀘스트 칸·터치 스크롤 가드
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (50개) ---
   SCROLL_AREA_SELECTOR, touchInScrollArea, isInsideScrollArea, guardTouchStart, guardTouchMove, HUD_SRC_W
   HUD_FONT, HUD_FRAME_SRC, HUD_CELLS, HUD_CELL_TOP_W, HUD_CELL_BOT_W, HUD_HP_Y0
   HUD_MP_Y0, HUD_TRACK_L, HUD_PLATE, HUD_PILL, DHR, DH_TIERS
   dhLevel, dhTierFor, HUD_SIDES, HUD_NAME, dhInitFrames, dhFrameImg
   dhCellQuad, dhSetupGrads, dhFillBar, dhPaintPanel, dhFit, dhPaintPanelText
   dhPaint, dhTick, dhPaintTierUi, dhSyncTier, hudSetActive, dhLayout
   dhBindQuestBox, dhBindTagTap, orbShown, layoutHud, orbHeights, updateOrbHud
   mmAccum, mmSig, mmPlayerPct, mmY, mmItems, mmZoneLabel
   renderMinimap, tickMinimap
   ------------------------------------ */
    const SCROLL_AREA_SELECTOR = "#gear-modal, #inv-modal, .full-modal, .menu-panel, .scroll-grid, .gear-list, .gear-detail, #editor-palette, #editor-bar, #editor-export";
    let touchInScrollArea = false;

    function isInsideScrollArea(el) {
      if (!el || typeof el.closest !== "function") return false;
      try { return !!el.closest(SCROLL_AREA_SELECTOR); } catch (e) { return false; }
    }

    function guardTouchStart(e) {
      touchInScrollArea = isInsideScrollArea(e && e.target);
      // 스크롤 영역 안이면 아무것도 막지 않는다 (브라우저가 스크롤을 처리)
      if (touchInScrollArea) return;
    }

    function guardTouchMove(e) {
      if (!e) return;
      if (touchInScrollArea || isInsideScrollArea(e.target)) return;   // ← 인벤토리·모달 안은 예외
      if (e.cancelable === false) return;
      if (typeof e.preventDefault === "function") e.preventDefault();
    }

    if (typeof document !== "undefined" && document.addEventListener) {
      document.addEventListener("touchstart", guardTouchStart, { passive: true });
      document.addEventListener("touchmove", guardTouchMove, { passive: false });
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") saveGame();
      });
    }
    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("pagehide", () => saveGame());
      window.addEventListener("beforeunload", () => saveGame());
    }

    // =========================================================================
    // =========================================================================
    // [v59.2] 최상단 좌우 듀얼 HUD — 강찬(좌) · 새령(우)
    //   · 사용자가 보낸 프레임 2장(보라 크로마키)을 디프린지해 WebP 로 내장했다.
    //     프레임 안쪽 10칸 슬롯만 칠하므로 금테·장식·초상화는 한 픽셀도 덮지 않는다.
    //   · 좌상단 = 강찬(원본), 우상단 = 새령(좌우 반전 — 초상화가 바깥, 게이지가 가운데).
    //   · 위 칸 = HP(빨강) · 아래 칸 = 기력(파랑). 지금 조작 중인 쪽만 선명하고,
    //     대기 중인 파트너 HUD 를 톡 누르면 기존 tagSwitch() 로 교대한다.
    //   · 아래 백호/호랑이 HUD(프레임 5장 + 창 그림 30프레임 시트)는 통째로 걷어 냈다.
    // =========================================================================
    const HUD_SRC_W = 1600, HUD_SRC_H = 454;
    const HUD_FONT = '"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    // 프레임 그림 — 사용자 원본 124846.jpg 에서 누끼만 딴 두 장
    const HUD_FRAME_SRC = {
      kc: "assets/ui/hud_frame_kc.webp?v=63.8.1",
      sr: "assets/ui/hud_frame_sr.webp?v=63.8.1"
    };
    // 프레임 그림 안쪽 10칸 슬롯 [x, y, w, h] — 금테 안쪽만 뽑은 좌표
    const HUD_CELLS = {
      kc: [[540, 252, 110, 71], [622, 258, 96, 65], [706, 258, 95, 65], [789, 258, 98, 65], [873, 258, 98, 65], [959, 258, 96, 65], [1044, 258, 97, 65], [1130, 258, 96, 65], [1216, 258, 95, 65], [1301, 258, 96, 65]],
      sr: [[549, 256, 95, 66], [631, 256, 94, 66], [713, 256, 95, 66], [795, 252, 94, 70], [877, 256, 95, 66], [961, 256, 96, 65], [1045, 256, 97, 66], [1131, 256, 96, 66], [1216, 256, 97, 66], [1302, 255, 96, 67]]
    };
    const HUD_CELL_TOP_W = 58;                        // 칸 사각형의 위 폭 (비스듬한 모양)
    const HUD_CELL_BOT_W = 62;                        // 아래 폭
    const HUD_HP_Y0 = 258, HUD_HP_Y1 = 296;           // 위 칸 = HP 띠
    const HUD_MP_Y0 = 298, HUD_MP_Y1 = 321;           // 아래 칸 = 기력 띠
    const HUD_TRACK_L = 545, HUD_TRACK_R = 1400;      // 바깥(초상화 쪽) → 안쪽
    // 이름판 — 프레임 그림 좌표(1600x454) 기준
    const HUD_PLATE = { x: 664, nameY: 202, subY: 238, gap: 14, maxW: 350 };
    // 재화 줄 — 슬롯 아래 좁은 어두운 띠
    const HUD_PILL = { x0: 660, x1: 1180, y0: 344, y1: 392, padX: 24 };

    const DHR = {
      cv: { kc: null, sr: null }, ctx: { kc: null, sr: null },
      panelW: 0, panelH: 0, dpr: 1, portrait: false, left: 0, top: 0,
      imgs: { kc: null, sr: null }, ready: false, needSetup: true,
      grads: {}, hp: 1, mp: 0, hpDisp: 1, mpDisp: 0,
      active: "kc", tier: 0, lastLevel: 0,
      cur: { yeop: 0, silver: 0, gold: 0 },
      time: 0, dirty: true, lastSig: "", drawn: 0
    };

    // ── 레벨 = 도(道)×10 + 막 — 1~100 (등급 이름표용) ──────────────────────
    const DH_TIERS = [
      { max: 7,   name: "무쇠 호랑이·적" },
      { max: 14,  name: "무쇠 호랑이·청" },
      { max: 20,  name: "무쇠 호랑이·흑" },
      { max: 27,  name: "청동 호랑이·주홍" },
      { max: 34,  name: "청동 호랑이·황동" },
      { max: 40,  name: "청동 호랑이·녹청" },
      { max: 47,  name: "은옥 도깨비·비취" },
      { max: 54,  name: "은옥 도깨비·청옥" },
      { max: 60,  name: "은옥 도깨비·은월" },
      { max: 67,  name: "황금 불꽃·주금" },
      { max: 74,  name: "황금 불꽃·금홍" },
      { max: 80,  name: "황금 불꽃·적염" },
      { max: 87,  name: "신수 옥보석·금" },
      { max: 94,  name: "신수 옥보석·옥" },
      { max: 100, name: "신수 옥보석·오색" }
    ];

    function dhLevel() {
      const d = (typeof state !== "undefined" && state) ? (state.doIndex | 0) : 0;
      const st = (typeof state !== "undefined" && state) ? (state.stageIndex | 0) : 0;
      const lv = stageTierNo(d, st);   // [v62.2] 전라도 4막은 3막과 4막 사이 레벨
      return Math.max(1, Math.min(100, lv));
    }

    function dhTierFor(level) {
      const lv = Math.max(1, Math.min(100, Math.round(level) || 1));
      for (let i = 0; i < DH_TIERS.length; i++) if (lv <= DH_TIERS[i].max) return i;
      return DH_TIERS.length - 1;
    }

    const HUD_SIDES = ["kc", "sr"];
    const HUD_NAME = { kc: "강찬", sr: "새령" };

    // ── 프레임 그림 로딩 ────────────────────────────────────────────────────
    function dhInitFrames() {
      if (DHR.ready) return;
      DHR.ready = true;
      if (typeof Image === "undefined") return;
      for (const side of HUD_SIDES) {   // [v59.2] 생성 배열 대신 상수 목록
        const img = new Image();
        img.__key = "__hud_frame_" + side;
        img.onload = () => { DHR.needSetup = true; DHR.dirty = true; };
        img.src = HUD_FRAME_SRC[side];
        img.__key = "__hud_frame_" + side;      // 검수용 표식 (src 대입 뒤에 붙여야 유지된다)
        DHR.imgs[side] = img;
      }
    }

    function dhFrameImg(side) {
      const img = DHR.imgs[side];
      if (!img) return null;
      if (img.complete === false) return null;
      if (!img.width && !img.naturalWidth) return null;
      return img;
    }

    // 칸 안쪽 사각형(비스듬한 평행사변형) 네 점
    function dhCellQuad(c) {
      const x = c[0], y = c[1], w = c[2], h = c[3];
      return [
        [x + w - HUD_CELL_TOP_W, y],
        [x + w, y],
        [x + HUD_CELL_BOT_W, y + h],
        [x, y + h]
      ];
    }

    function dhSetupGrads(side) {
      const c = DHR.ctx[side];
      if (!c) return;
      const hp = c.createLinearGradient(0, HUD_HP_Y0, 0, HUD_HP_Y1);
      hp.addColorStop(0, "#ffb9c2"); hp.addColorStop(0.14, "#ff4a60");
      hp.addColorStop(0.56, "#cb142c"); hp.addColorStop(1, "#5c020f");
      const mp = c.createLinearGradient(0, HUD_MP_Y0, 0, HUD_MP_Y1);
      mp.addColorStop(0, "#cdeeff"); mp.addColorStop(0.22, "#5cbaff");
      mp.addColorStop(0.64, "#1a64c6"); mp.addColorStop(1, "#08234a");
      DHR.grads[side] = { hp: hp, mp: mp };
    }

    // ── 칸 안쪽만 채우는 게이지 ─────────────────────────────────────────────
    function dhFillBar(c, side, kind, f) {
      if (!isFinite(f) || f <= 0.002) return;
      const v = Math.max(0, Math.min(1, f));
      const cells = HUD_CELLS[side];
      const y0 = kind === "hp" ? HUD_HP_Y0 : HUD_MP_Y0;
      const y1 = kind === "hp" ? HUD_HP_Y1 : HUD_MP_Y1;
      c.save();
      c.beginPath();
      for (let i = 0; i < cells.length; i++) {
        const q = dhCellQuad(cells[i]);
        c.moveTo(q[0][0], q[0][1]);
        for (let k = 1; k < 4; k++) c.lineTo(q[k][0], q[k][1]);
        c.closePath();
      }
      c.clip();                                   // 금테는 그대로 남는다
      c.beginPath();
      c.rect(0, y0 - 2, HUD_SRC_W, y1 - y0 + 4);
      c.clip();
      const x1 = HUD_TRACK_L + (HUD_TRACK_R - HUD_TRACK_L) * v;
      const gr = DHR.grads[side] || {};
      c.fillStyle = (kind === "hp" ? gr.hp : gr.mp) || (kind === "hp" ? "#e0304a" : "#2f8be0");
      c.fillRect(HUD_TRACK_L - 6, y0 - 2, x1 - HUD_TRACK_L + 6, y1 - y0 + 4);
      // 채워진 끝 — 액체가 멈춘 자리
      c.fillStyle = kind === "hp" ? "rgba(255,226,231,0.9)" : "rgba(219,241,255,0.9)";
      c.fillRect(x1 - 2.6, y0 - 2, 2.6, y1 - y0 + 4);
      c.restore();
    }

    // ── 한쪽 패널 그리기 ────────────────────────────────────────────────────
    function dhPaintPanel(side) {
      const cv = DHR.cv[side], c = DHR.ctx[side];
      if (!cv || !c) return;
      const pw = DHR.panelW, ph = DHR.panelH, s = pw / HUD_SRC_W, dpr = DHR.dpr;
      const mirror = side === "sr";
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cv.width, cv.height);
      // 1) 프레임 그림 — 새령 쪽은 좌우 반전(초상화가 바깥, 게이지가 가운데)
      if (mirror) c.setTransform(-dpr * s, 0, 0, dpr * s, dpr * pw, 0);
      else c.setTransform(dpr * s, 0, 0, dpr * s, 0, 0);
      const img = dhFrameImg(side);
      if (img) {
        c.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in c) c.imageSmoothingQuality = "high";
        c.drawImage(img, 0, 0, HUD_SRC_W, HUD_SRC_H);
      }
      // 2) HP · 기력 — 칸 안쪽만
      dhFillBar(c, side, "hp", DHR.hpDisp);
      dhFillBar(c, side, "mp", DHR.mpDisp);
      // 3) 글자 (반전과 무관하게 똑바로 읽히게)
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      dhPaintPanelText(c, side, pw, ph, s, mirror);
      // 4) 대기 중인 쪽은 한 겹 어둡게 — 지금 조작 중인 캐릭터가 한눈에 보이게
      const isActive = (side === DHR.active);
      if (!isActive) {
        c.globalCompositeOperation = "source-atop";
        c.fillStyle = "rgba(6,10,18,0.42)";
        c.fillRect(0, 0, pw, ph);
        c.globalCompositeOperation = "source-over";
      }
    }

    function dhFit(c, text, maxW, size, weight) {
      let fs = size;
      for (let i = 0; i < 26; i++) {
        c.font = (weight || 900) + " " + fs.toFixed(1) + "px " + HUD_FONT;
        if (c.measureText(text).width <= maxW || fs <= 5.2) break;
        fs = Math.max(5.2, fs - 0.4);
      }
      c.font = (weight || 900) + " " + fs.toFixed(1) + "px " + HUD_FONT;
      return fs;
    }

    function dhPaintPanelText(c, side, pw, ph, s, mirror) {
      const X = (x) => (mirror ? pw - x * s : x * s);
      const Y = (y) => y * s;
      const al = mirror ? "right" : "left";
      const isActive = (side === DHR.active);
      const nm = HUD_NAME[side];
      const lv = dhLevel();
      const fsName = Math.max(7.0, Math.min(13.0, ph * 0.088));
      const fsSub = Math.max(5.8, Math.min(10.0, ph * 0.070));
      const fsPill = Math.max(5.4, Math.min(9.5, ph * 0.066));
      const maxW = HUD_PLATE.maxW * s;
      const gap = HUD_PLATE.gap * s;
      c.textBaseline = "alphabetic";
      c.shadowColor = "rgba(0,0,0,0.92)";
      c.shadowBlur = Math.max(2, ph * 0.02);
      c.textAlign = al;

      // ── 이름 + 레벨 ──────────────────────────────────────────────────────
      const nameStr = nm, lvStr = "Lv." + lv;
      const nmFs = dhFit(c, nameStr, maxW * 0.62, fsName, 900);
      const nameW = c.measureText(nameStr).width;
      c.fillStyle = isActive ? "#fff6e6" : "#e4e8f0";
      c.fillText(nameStr, X(HUD_PLATE.x), Y(HUD_PLATE.nameY));
      c.font = "800 " + (nmFs * 0.74).toFixed(1) + "px " + HUD_FONT;
      const lvW = c.measureText(lvStr).width;
      c.fillStyle = isActive ? "#fde68a" : "#d8c69a";
      c.fillText(lvStr, mirror ? X(HUD_PLATE.x) - nameW - gap : X(HUD_PLATE.x) + nameW + gap, Y(HUD_PLATE.nameY));

      // ── HP · 기력 수치 ──────────────────────────────────────────────────
      const hpPct = Math.round(Math.max(0, Math.min(1, isFinite(DHR.hpDisp) ? DHR.hpDisp : 0)) * 100);
      const mpPct = Math.round(Math.max(0, Math.min(1, isFinite(DHR.mpDisp) ? DHR.mpDisp : 0)) * 100);
      const parts = [
        { t: "HP " + hpPct + "%", c: hpPct <= 28 ? "#ff9aa8" : "#ff7d8e" },
        { t: "기력 " + mpPct + "%", c: "#79c6ff" }
      ];
      c.font = "800 " + fsSub.toFixed(1) + "px " + HUD_FONT;
      let totalW = c.measureText(parts[0].t).width + c.measureText(parts[1].t).width + gap;
      const subFs = totalW > maxW ? Math.max(5.2, fsSub * (maxW / totalW)) : fsSub;
      c.font = "800 " + subFs.toFixed(1) + "px " + HUD_FONT;
      let cx = X(HUD_PLATE.x);
      for (let i = 0; i < parts.length; i++) {
        const w = c.measureText(parts[i].t).width;
        c.fillStyle = parts[i].c;
        if (mirror) { c.textAlign = "right"; c.fillText(parts[i].t, cx, Y(HUD_PLATE.subY)); cx -= w + gap * 0.6; }
        else { c.textAlign = "left"; c.fillText(parts[i].t, cx, Y(HUD_PLATE.subY)); cx += w + gap * 0.6; }
      }
      c.textAlign = al;

      // ── 재화 줄 — 슬롯 아래 어두운 띠 ─────────────────────────────────────
      const px0 = HUD_PILL.x0, px1 = HUD_PILL.x1, py0 = HUD_PILL.y0, py1 = HUD_PILL.y1;
      const rx0 = mirror ? X(px1) : X(px0);
      const rx1 = mirror ? X(px0) : X(px1);
      const rw = rx1 - rx0, rh = Y(py1) - Y(py0);
      c.save();
      c.shadowColor = "rgba(0,0,0,0.0)";
      c.beginPath();
      const rr = Math.max(2, Math.min(rh / 2, 13 * s));
      c.moveTo(rx0 + rr, Y(py0));
      c.lineTo(rx0 + rw - rr, Y(py0));
      c.quadraticCurveTo(rx0 + rw, Y(py0), rx0 + rw, Y(py0) + rr);
      c.lineTo(rx0 + rw, Y(py0) + rh - rr);
      c.quadraticCurveTo(rx0 + rw, Y(py0) + rh, rx0 + rw - rr, Y(py0) + rh);
      c.lineTo(rx0 + rr, Y(py0) + rh);
      c.quadraticCurveTo(rx0, Y(py0) + rh, rx0, Y(py0) + rh - rr);
      c.lineTo(rx0, Y(py0) + rr);
      c.quadraticCurveTo(rx0, Y(py0), rx0 + rr, Y(py0));
      c.closePath();
      c.fillStyle = "rgba(4,7,12,0.86)";
      c.fill();
      c.strokeStyle = "rgba(196,158,96,0.42)";
      c.lineWidth = Math.max(0.6, 1.1 * s);
      c.stroke();
      c.restore();
      c.shadowBlur = Math.max(1.5, ph * 0.015);

      const coinStr = "엽전 " + (DHR.cur.yeop | 0) + "   |   은 " + (DHR.cur.silver | 0) + "   |   금 " + (DHR.cur.gold | 0);
      const swapStr = "⇄ 교대";
      const innerW = (px1 - px0 - HUD_PILL.padX * 2) * s;
      const swapW = isActive ? 0 : 46 * s;
      const coinMax = innerW - swapW - (isActive ? 0 : gap);
      const coinFs = dhFit(c, coinStr, coinMax, fsPill, 800);
      const cy = Y((py0 + py1) / 2) + coinFs * 0.36;
      // 재화는 초상화 쪽(바깥) 끝에서 안쪽으로, 교대 힌트는 반대(가운데 쪽) 끝에서 안쪽으로
      c.textAlign = al;
      c.fillStyle = "#f7d67a";
      c.fillText(coinStr, X(px0 + HUD_PILL.padX), cy);
      if (!isActive) {
        c.font = "900 " + Math.min(fsPill, coinFs + 0.4).toFixed(1) + "px " + HUD_FONT;
        c.fillStyle = "#9fe4ff";
        c.textAlign = mirror ? "left" : "right";
        c.fillText(swapStr, X(px1 - HUD_PILL.padX), cy);
      }
      c.textAlign = "left";
      c.shadowBlur = 0;
    }

    function dhPaint() {
      if (!DHR.panelW) return;
      if (!DHR.grads.kc) { dhSetupGrads("kc"); dhSetupGrads("sr"); }
      for (const side of HUD_SIDES) dhPaintPanel(side);
      DHR.drawn++;
    }

    // ── 매 프레임 — 값이 움직일 때만 다시 그린다 ─────────────────────────────
    function dhTick(dt) {
      DHR.time += dt;
      if (DHR.needSetup) {
        dhInitFrames();
        dhSetupGrads("kc"); dhSetupGrads("sr");
        DHR.dirty = true;
        DHR.needSetup = false;
      }
      const k = 1 - Math.exp(-Math.max(0, dt) * 10);
      let moving = false;
      const tHp = isFinite(DHR.hp) ? Math.max(0, Math.min(1, DHR.hp)) : 0;
      const tMp = isFinite(DHR.mp) ? Math.max(0, Math.min(1, DHR.mp)) : 0;
      if (Math.abs(DHR.hpDisp - tHp) > 0.0015) { DHR.hpDisp += (tHp - DHR.hpDisp) * k; moving = true; }
      else if (DHR.hpDisp !== tHp) { DHR.hpDisp = tHp; moving = true; }
      if (Math.abs(DHR.mpDisp - tMp) > 0.0015) { DHR.mpDisp += (tMp - DHR.mpDisp) * k; moving = true; }
      else if (DHR.mpDisp !== tMp) { DHR.mpDisp = tMp; moving = true; }
      const sig = DHR.active + "|" + dhLevel() + "|" + Math.round(DHR.hpDisp * 1000) + "|" +
        Math.round(DHR.mpDisp * 1000) + "|" + DHR.cur.yeop + "." + DHR.cur.silver + "." + DHR.cur.gold +
        "|" + DHR.panelW;
      if (moving || DHR.dirty || sig !== DHR.lastSig) {
        DHR.lastSig = sig;
        DHR.dirty = false;
        dhPaint();
      }
    }

    // ── 레벨/구간 ───────────────────────────────────────────────────────────
    function dhPaintTierUi(lv, tier) {
      DHR.lastLevel = lv;
      DHR.tier = tier;
      DHR.dirty = true;
    }

    function dhSyncTier() {
      const lv = dhLevel();
      const tier = dhTierFor(lv);
      if (tier !== DHR.tier || lv !== DHR.lastLevel) dhPaintTierUi(lv, tier);
      return tier;
    }

    // 지금 조작 중인 캐릭터 — 그쪽 HUD 만 선명, 반대쪽은 어둡게 + 톡 누르면 교대
    function hudSetActive(char) {
      const side = char === "saeryeong" ? "sr" : "kc";
      if (DHR.active !== side) { DHR.active = side; DHR.dirty = true; }
      if (typeof document === "undefined") return;
      for (const sd of HUD_SIDES) {
        const el = document.getElementById("hudp-" + sd);
        if (!el || !el.classList) continue;
        const on = sd === side;
        el.classList.toggle("on", on);
        el.classList.toggle("alt", !on);
      }
    }

    // ── 크기 / 배치 ─────────────────────────────────────────────────────────
    function dhLayout() {
      if (typeof document === "undefined") return null;
      const wrap = document.getElementById("game-wrap");
      if (!wrap) return null;
      const wr = wrap.getBoundingClientRect();
      const W = Math.round(wr.width) || 1024;
      const H = Math.round(wr.height) || 576;
      // [v63.8.1] HUD 배율 — 1024×576 을 1 로 두고, 폰 가로·인앱 뷰처럼 상자가 작을 때만 비례해 줄인다.
      //   0.58 아래로는 내리지 않는다 (버튼이 손가락보다 작아지면 못 누른다)
      const uiS = Math.round(Math.max(0.58, Math.min(1, Math.min(W / 1024, H / 576))) * 1000) / 1000;
      // 화면 방향 — 게임 띠는 늘 16:9 라서 띠 비율이 아니라 창(뷰포트)으로 판단한다
      const portrait = (typeof window !== "undefined" && window.innerHeight > window.innerWidth);
      const aspect = HUD_SRC_W / HUD_SRC_H;
      // 좌우 두 장이 화면 폭의 47%씩 — 가운데는 배지·메뉴 자리
      // [v59.3] 사용자 요청 — 상단 HP UI 크기를 5분의 1(20%) 줄인다
      const maxByW = W * 0.468 * 0.8;
      const maxByH = H * (portrait ? 0.30 : 0.285) * aspect * 0.8;
      let pw = Math.max(96, Math.min(maxByW, maxByH));
      const ph = pw / aspect;

      const dpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 2);
      for (const side of HUD_SIDES) {
        const cv = document.getElementById("hud-" + side);
        if (!cv) continue;
        if (cv.style) { cv.style.width = pw + "px"; cv.style.height = ph + "px"; }
        const bw = Math.max(1, Math.round(pw * dpr));
        const bh = Math.max(1, Math.round(ph * dpr));
        if (cv.width !== bw) cv.width = bw;
        if (cv.height !== bh) cv.height = bh;
        DHR.cv[side] = cv;
        DHR.ctx[side] = cv.getContext("2d");
        if (DHR.ctx[side]) DHR.ctx[side].setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      DHR.panelW = pw;
      DHR.panelH = ph;
      DHR.dpr = dpr;
      DHR.portrait = portrait;
      DHR.uiScale = uiS;
      DHR.left = Math.round(wr.left);
      DHR.top = Math.round(wr.top);
      // 미니맵·퀘스트 칸이 이 높이 아래로 내려앉는다
      //   세로 화면은 띠가 낮아 가운데 배지·☰ 와 이름판이 겹치므로 패널을 20px 내려 앉힌다
      const panelTop = portrait ? 20 : 2;
      // 화면 위쪽에 그리는 게임 배너(마을 도착·보스 경고)가 HUD 아래로 내려오게 캔버스 y 를 잡아 둔다
      DHR.bannerY = Math.max(92, Math.round(((panelTop + ph) / Math.max(1, H)) * (canvas.height || 576)) + 14);
      if (wrap.style && wrap.style.setProperty) {
        wrap.style.setProperty("--ui-s", String(uiS));     // [v63.8.1] 작은 화면 HUD·버튼 배율 (CSS 가 쓴다)
        wrap.style.setProperty("--hudp-w", Math.round(pw) + "px");
        wrap.style.setProperty("--hudp-h", Math.round(ph) + "px");
        wrap.style.setProperty("--hudp-top", panelTop + "px");
      }
      DHR.grads = {};
      DHR.dirty = true;
      DHR.lastSig = "";
      DHR.needSetup = true;
      DHR.hpDisp = isFinite(DHR.hp) ? DHR.hp : 1;
      DHR.mpDisp = isFinite(DHR.mp) ? DHR.mp : 0;
      dhBindTagTap();
      dhBindQuestBox();
      return { W: W, H: H, portrait: portrait, w: Math.round(pw), h: Math.round(ph), uiScale: uiS,
               panel: { kc: { x: 4, y: 2 }, sr: { x: Math.round(W - pw - 4), y: 2 } } };
    }

    // [v48.1] 퀘스트 칸 — 톡 누르면 아래로 펼치고 다시 누르면 접힌다
    function dhBindQuestBox() {
      if (typeof document === "undefined") return;
      const box = document.getElementById("quest-box");
      if (!box || box.__qbBound || !box.addEventListener) return;
      box.__qbBound = true;
      const setOpen = (on) => {
        if (box.classList) box.classList.toggle("open", on);
        if (box.setAttribute) box.setAttribute("aria-expanded", on ? "true" : "false");
      };
      const toggle = (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        setOpen(!(box.classList && box.classList.contains("open")));
      };
      box.addEventListener("click", toggle);
      box.addEventListener("keydown", (e) => {
        if (!e) return;
        if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") { e.preventDefault(); toggle(e); }
      });
    }

    // [v59.2] 대기 중인 파트너 HUD 를 톡 누르면 교대 (기존 tagSwitch 그대로)
    function dhBindTagTap() {
      if (typeof document === "undefined") return;
      for (const side of HUD_SIDES) {
        const el = document.getElementById("hudp-" + side);
        if (!el || el.__tagBound || !el.addEventListener) continue;
        el.__tagBound = true;
        el.addEventListener("pointerdown", (e) => {
          if (e && e.stopPropagation) e.stopPropagation();
          const isActiveSide = (side === DHR.active);
          if (isActiveSide) return;                       // 조작 중인 쪽은 그냥 둔다
          if (typeof state !== "undefined" && state.mode !== "playing") return;
          if (typeof tagSwitch === "function") tagSwitch();
        });
      }
    }

    const orbShown = { hp: -1, sp: -1 };

    // 창 크기·화면 방향이 바뀌면 캔버스·기하·레이어를 다시 만든다
    function layoutHud() {
      const r = dhLayout();
      dhSyncTier();
      return r;
    }
    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("resize", () => { layoutHud(); });
      window.addEventListener("orientationchange", () => { setTimeout(layoutHud, 120); });
    }

    function orbHeights() {
      // [v58.2] NaN 방어 — 수치가 깨져 있어도 배지에 'NaN%'가 절대 찍히지 않는다
      const mx = (typeof state.maxHp === "number" && isFinite(state.maxHp) && state.maxHp > 0) ? state.maxHp : 130;
      const cur = (typeof state.hp === "number" && isFinite(state.hp)) ? state.hp : mx;
      const sp = (typeof state.spGauge === "number" && isFinite(state.spGauge)) ? state.spGauge : 0;
      const h = Math.round(Math.max(0, Math.min(100, (cur / mx) * 100)) * 10) / 10;
      const m = Math.round(Math.max(0, Math.min(100, (sp / 5) * 100)) * 10) / 10;
      return { hp: h, mp: m };
    }

    function updateOrbHud() {
      // [v59.2] HP·기력 비율을 최상단 듀얼 HUD 목표값으로 넘긴다 (NaN 방어 포함)
      const h = orbHeights();
      DHR.hp = isFinite(h.hp) ? h.hp / 100 : 0;
      DHR.mp = isFinite(h.mp) ? h.mp / 100 : 0;
      dhSyncTier();
      orbShown.hp = state.hp;
      orbShown.sp = state.spGauge;
    }

    // =========================================================================
    // [v38-4] 오른쪽 상단 미니맵 — 구역 가로 레이더
    // =========================================================================
    let mmAccum = 0;
    let mmSig = "";

    function mmPlayerPct() {
      const W = zoneW() || 3200;
      const x = Math.max(0, Math.min(W, player.x || 0));
      return Math.round((x / W) * 1000) / 10;
    }

    // [v48] 세로(y)도 정사각 지도 안에 넣는다 — 걷는 띠(walkTop~walkBottom)를 0~100%로
    function mmY(y) {
      const top = (bandTop() || 310) - 70;      // [v61.0] 마을은 좁아진 돌길 띠 기준
      const bot = (bandBottom() || 1380) + 30;
      const t = (Number(y) - top) / Math.max(1, bot - top);
      if (!isFinite(t)) return 50;
      return Math.round(Math.max(4, Math.min(96, t * 100)) * 10) / 10;
    }

    function mmItems() {
      const W = zoneW() || 3200;
      const out = [];
      const push = (x, kind, y) => {
        if (typeof x !== "number" || !isFinite(x)) return;
        const cx = Math.max(0, Math.min(W, x));
        out.push({ kind, x: cx, pct: Math.round((cx / W) * 1000) / 10, yp: mmY(y === undefined ? 900 : y) });
      };
      (npcs || []).forEach((n) => push(n.x, "npc", n.y));
      (portals || []).forEach((p) => push(p.x, "portal", p.y));
      if (state.sealNode) push(state.sealNode.x, "seal", state.sealNode.y);
      if (state.rescueEvent && state.rescueEvent.status !== "rescued") push(state.rescueEvent.x, "rescue", state.rescueEvent.y);
      const boss = (enemies || []).find((e) => e && (e.isBoss || e.isMidBoss));   // [v63.1] 중간보스 포함
      if (boss) push(boss.x, "boss", boss.y);
      out.sort((a, b) => a.x - b.x);
      return out;
    }

    function mmZoneLabel() {
      const d = JOSEON_DOS[state.doIndex] || JOSEON_DOS[0];
      if (state.zoneType === "town") return `${d.name} 마을`;
      // [v63.1] 산적 소굴은 막 번호 대신 이름으로
      if (state.zoneType === "stage" && isMidBossStage(state.stageIndex)) return `${d.name} · 산적 소굴`;
      return `${d.name} ${stageActNo(state.doIndex, state.stageIndex)}막 필드`;   // [v62.2]
    }

    function renderMinimap() {
      const field = document.getElementById("mm-field");
      if (!field) return;
      const items = mmItems();
      const py = mmY(player.y);
      const sig = `${state.doIndex}_${state.zoneType}_${state.stageIndex}_` +
        items.map((it) => it.kind + it.pct + ":" + it.yp).join("|");
      if (sig !== mmSig) {
        mmSig = sig;
        field.innerHTML = items.map((it) =>
          `<span class="mm-dot ${it.kind}" style="left:${it.pct}%; top:${it.yp}%"></span>`
        ).join("") + `<span class="mm-dot player" id="mm-player" style="left:${mmPlayerPct()}%; top:${py}%"></span>`;
        const zone = document.getElementById("mm-zone");
        if (zone) zone.textContent = mmZoneLabel();
      } else {
        const p = document.getElementById("mm-player");
        if (p && p.style) { p.style.left = mmPlayerPct() + "%"; p.style.top = py + "%"; }
      }
      const pc = document.getElementById("mm-pct");
      if (pc) pc.textContent = `${Math.round(mmPlayerPct())}%`;
      const lv = document.getElementById("mm-lv");
      const lvNow = String(dhLevel());
      if (lv && lv.textContent !== lvNow) lv.textContent = lvNow;
      // [v59.2] 최상단 가운데 배지 — 지역 | Lv.N · 진행%
      const zbZ = document.getElementById("zb-zone");
      const zl = mmZoneLabel();
      if (zbZ && zbZ.textContent !== zl) zbZ.textContent = zl;
      const zbL = document.getElementById("zb-lv");
      const zlv = "Lv." + dhLevel() + " · " + Math.round(mmPlayerPct()) + "%";
      if (zbL && zbL.textContent !== zlv) zbL.textContent = zlv;
    }

    function tickMinimap(dt) {
      mmAccum += dt;
      if (mmAccum < 0.12) return;
      mmAccum = 0;
      renderMinimap();
      updateSkillButtons();     // [v48] 콤보 버튼의 다음 스킬·기력 표시
    }

    window.__v38 = {
      SAVE_KEY, SAVE_VERSION, saveGame, loadGame, clearSave, requestSave, resetGame,
      orbHeights, updateOrbHud, layoutHud, mmItems, mmPlayerPct, renderMinimap, tickMinimap,
      dhLayout, dhTick, dhLevel, dhTierFor, dhSyncTier, DH_TIERS, DHR,
      HUD_CELLS, HUD_FRAME_SRC, HUD_HP_Y0, HUD_HP_Y1, HUD_MP_Y0, HUD_MP_Y1, HUD_TRACK_L, HUD_TRACK_R,
      hudSetActive, dhPaint, dhPaintPanel, tagSwitch: () => tagSwitch(),
      guardTouchStart, guardTouchMove, isInsideScrollArea, applySaveUi, savedPlaceLabel,
      getSave: () => (storageOk() ? localStorage.getItem(SAVE_KEY) : null)
    };

    // =========================================================================
    // [스탯 & HUD 갱신]
    // =========================================================================
