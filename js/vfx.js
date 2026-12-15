/* =========================================================================
 * 착귀갑사-연  js/vfx.js
 * [v63.10.1] 전투 타격감·검궤 연출 — 커스텀 수묵·불티 투명 WebP 시트 검궤 · 수묵 임팩트 ·
 *            관통 참격선 · 스파크 · 적 경련/피격 플래시 · 방향성 카메라 펀치 · 강타 암전 대비 ·
 *            전진 스텝(Lunge) · 다수 피격 말풍선/데미지 숫자 완화 · 전진 베기 잔상
 *
 * [v63.10.2] 평타·무공의 검궤 오버레이는 그리지 않는다 — 캐릭터 시트가 이미 검궤를 갖고 있고,
 *            연타 시 3~4장이 겹쳐 캐릭터를 덮었다(VFX_ARC_SHEET_ON = 차지·검기만).
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 *
 * [v63.10.1] 검궤·임팩트는 **그림(투명 WebP 시트)** 이다 — assets/vfx/ 3종.
 *   · 3열×2행 시트의 **앞 5프레임(0~4)** 만 쓴다. 6번 칸(우하단)은 워터마크 자리라 아예 읽지 않는다.
 *   · 5번째 프레임(인덱스 4) 후반부에서 alpha 를 1 → 0 으로 부드럽게 빼서 다음 칸으로 넘어가지 않는다.
 *   · 미로드·로드 실패면 그냥 아무것도 안 그린다(에러 없이 안전 스킵).
 *
 * 지킬 것 (모바일 60fps)
 *   · 그림은 source-over 로만 찍는다 — ctx.shadowBlur · ctx.filter 사용 금지.
 *   · 이펙트는 전부 **위쪽 상한**을 두고, 배열은 매 프레임 새로 만들지 않고 제자리에서 압축한다.
 *   · 매 프레임 새 오프스크린 캔버스를 만들지 않는다(피격 플래시는 같은 구운 프레임을
 *     'lighter' 로 한 번 더 찍는 경량 합성). 프레임 재단도 drawImage 의 원본 사각형으로만 한다.
 *   · 이 파일은 **추가 전용**이다 — 기존 전투·렌더 함수는 부르기만 하고 바꾸지 않는다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (v63.10 신규 · v63.10.1 추가는 ★) ---
   VFX_CAP_ARC, VFX_CAP_LINE, VFX_CAP_SPARK, VFX_CAP_RING, VFX_CAP_DUST, VFX_GHOST_MAX
   VFX_KNOCK_HEAVY, VFX_DIM_ALPHA, VFX_PAL, VFX_COL, vfxCol, VFX_ARC, VFX_LINE, VFX_SPARK, VFX_RING, VFX_DUST
   VFX_PUNCH, VFX_DIM, VFX_STAT, VFX_HOLD, VFX_MOVE, VFX_DASH_KINDS, vfxDepthScale, vfxArcSpec
   spawnSlashArc, vfxMarkSwing, vfxTrailGhosts, vfxHit, vfxLine, vfxSparks, vfxRing, vfxDust, vfxDim, vfxPunch
   vfxSwingTick, vfxTick, drawSlashArcs, drawImpactFx, drawImpactDim, vfxPunchX, vfxPunchY, vfxDrawArc
   ★ VFX_SHEET, VFX_SHEET_VER, vfxSheetLoad, vfxSheetReady, vfxDrawSheetFrame, vfxFrameOf, vfxSheetSpec
   ★ VFX_CAP_IMPACT, VFX_IMPACT, vfxImpact, ★ VFX_LUNGE_MAX, vfxLunge
   ★ VFX_ARC_SHEET_ON ([v63.10.2] 시트 검궤를 그릴 동작 목록)
   ★ VFX_POPUP, vfxPopupSlot, ★ VFX_BUBBLE, vfxBubbleSlot
   ------------------------------------ */

/* ═══════════════════════════════════════════════════════════════════════
 * 0. 상한·팔레트
 * ═══════════════════════════════════════════════════════════════════════ */
    const VFX_CAP_ARC = 12;        // 초승달 검궤 상한
    const VFX_CAP_LINE = 12;       // 관통 참격선 상한
    const VFX_CAP_SPARK = 60;      // 비산 스파크 파편 상한
    const VFX_CAP_RING = 10;       // 발밑 충격파 링 상한
    const VFX_CAP_DUST = 24;       // 흙먼지 상한
    const VFX_CAP_IMPACT = 10;     // [v63.10.1] 수묵 임팩트 시트 상한
    const VFX_GHOST_MAX = 10;      // 잔상 상한 (player.afterimages 와 공유)
    const VFX_KNOCK_HEAVY = 1.35;  // 막타·강스킬 넉백 배율 (v63.9 값 × 이 배율)
    const VFX_DIM_ALPHA = 0.30;    // 강타 암전 대비 오버레이 최대 알파 (0.25~0.35)

    // 캐릭터별 2중 컬러 — 강찬: 적/주황 화염 + 흰금색 · 새령: 자줏·청색 영력 + 청백색
    const VFX_PAL = {
      kangchan:  { glow: [249, 120, 34],  body: [253, 198, 74],  core: [255, 252, 232], spark: [255, 214, 130] },
      saeryeong: { glow: [150, 84, 250],  body: [120, 180, 255], core: [236, 250, 255], spark: [196, 214, 255] }
    };
    // 알파를 1/20 눈금 문자열로 미리 만들어 둔다 — 매 프레임 rgba 문자열을 새로 만들지 않는다
    const VFX_COL = {};
    function vfxCol(palKey, layer, a) {
      const pk = VFX_PAL[palKey] ? palKey : "kangchan";
      const c = VFX_PAL[pk][layer] || VFX_PAL[pk].body;
      const step = Math.round(Math.max(0, Math.min(1, a)) * 20);
      const key = pk + ":" + layer + ":" + step;
      let s = VFX_COL[key];
      if (!s) {
        s = "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (step / 20).toFixed(2) + ")";
        VFX_COL[key] = s;
      }
      return s;
    }

/* ═══════════════════════════════════════════════════════════════════════
 * 0-b. [v63.10.1] 수묵·불티 VFX 시트 3종 (assets/vfx/)
 *   투명 WebP · source-over · 3열×2행 · **앞 5프레임(0~4)만** · 6번 칸은 워터마크 자리라 읽지 않는다.
 *   로드 시점에 실행되는 코드는 `new Image()` + src 지정뿐이다(다른 파일의 함수를 부르지 않는다).
 * ═══════════════════════════════════════════════════════════════════════ */
    const VFX_SHEET_VER = "63.10.1b";
    const VFX_SHEET = {
      slash_kang: { src: "assets/vfx/slash_kang.webp?v=" + VFX_SHEET_VER, cols: 3, rows: 2, frames: 5,
        img: null, ready: false, error: false, asked: false },
      slash_sae:  { src: "assets/vfx/slash_sae.webp?v=" + VFX_SHEET_VER, cols: 3, rows: 2, frames: 5,
        img: null, ready: false, error: false, asked: false },
      hit_impact: { src: "assets/vfx/hit_impact.webp?v=" + VFX_SHEET_VER, cols: 3, rows: 2, frames: 5,
        img: null, ready: false, error: false, asked: false }
    };
    function vfxSheetLoad() {
      for (const key in VFX_SHEET) {
        const sh = VFX_SHEET[key];
        if (sh.asked) continue;
        sh.asked = true;
        const img = new Image();
        img.onload = () => { sh.ready = !!(img.naturalWidth > 0) && !!(img.naturalHeight > 0); sh.error = !sh.ready; };
        img.onerror = () => { sh.ready = false; sh.error = true; };
        img.src = sh.src;
        sh.img = img;
      }
    }
    try { if (typeof Image !== "undefined") vfxSheetLoad(); } catch (_) {}

    // 지금 쓸 수 있는 시트 수 (검수용)
    function vfxSheetReady(key) {
      if (key) { const sh = VFX_SHEET[key]; return !!(sh && sh.ready && sh.img); }
      let n = 0;
      for (const k in VFX_SHEET) if (VFX_SHEET[k].ready && VFX_SHEET[k].img) n += 1;
      return n;
    }

    // 진행도 k(0 시작~1 끝) → 시트 프레임 번호와 알파.
    //   ★ 인덱스는 0~4 를 절대 벗어나지 않고, 4번 프레임 후반부에서 1 → 0 으로 빠진다.
    function vfxFrameOf(k) {
      const n = 5;
      const t = Math.max(0, Math.min(0.99999, Number(k) || 0)) * n;
      const fi = Math.min(n - 1, Math.floor(t));
      const local = t - fi;                       // 그 프레임 안에서의 진행도
      let alpha = 1;
      if (fi === n - 1) alpha = local < 0.5 ? 1 : Math.max(0, 1 - (local - 0.5) / 0.5);
      return { fi: fi, alpha: alpha, local: local };
    }

    // 시트 한 칸을 그린다 — 미로드·실패면 false 만 돌려주고 아무것도 안 그린다(안전 스킵)
    function vfxDrawSheetFrame(key, fi, cx, cy, size, opt) {
      const sh = VFX_SHEET[key];
      if (!sh || !sh.ready || !sh.img) return false;
      const iw = sh.img.naturalWidth || 0, ih = sh.img.naturalHeight || 0;
      if (!(iw > 0) || !(ih > 0)) return false;
      const n = sh.frames || 5;
      const idx = Math.max(0, Math.min(n - 1, fi | 0));
      const cw = iw / sh.cols, chh = ih / sh.rows;
      const col = idx % sh.cols, row = Math.floor(idx / sh.cols);
      const a = (opt && opt.alpha != null) ? Math.max(0, Math.min(1, opt.alpha)) : 1;
      if (a <= 0.004) return true;
      const w = size, h = size * (chh / cw);
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = a;
      ctx.translate(Math.round(cx), Math.round(cy));
      if ((opt && opt.facing) < 0) ctx.scale(-1, 1);
      const rot = (opt && opt.rot) || 0;
      if (rot) ctx.rotate(rot);
      ctx.drawImage(sh.img, col * cw, row * chh, cw, chh, -w / 2, -h / 2, w, h);
      ctx.restore();
      return true;
    }

    // 콤보 타수별 미세 변주 — 1타 기본 / 2타 약반전·기울기 / 3타 살짝 비틀기 / 막타·강스킬 소폭 확대
    //   [회전 덧(rad), 배율]
    const VFX_SHEET_VARY = {
      kc1: [0.00, 1.00], kc2: [-0.22, 0.97], kc3: [0.16, 1.05], kc4: [-0.10, 1.12],
      sr1: [0.00, 1.00], sr2: [-0.22, 0.97], sr3: [0.16, 1.05], sr4: [-0.10, 1.12]
    };
    function vfxSheetSpec(kind, tier) {
      const v = VFX_SHEET_VARY[kind] || [0, 1];
      let sc = v[1];
      if (tier >= 3) sc *= 1.10;          // 차지·무공은 한 체급 더 크게
      else if (tier >= 2 && !VFX_SHEET_VARY[kind]) sc *= 1.04;
      return { rot: v[0], sc: sc };
    }

    // 다수 피격 완화 — 짧은 창 안의 데미지 숫자 상한 + 계단식 Y 오프셋 + 같은 기술명 중복 억제
    const VFX_POPUP = { max: 3, win: 0.16, at: [], textAt: {}, skipped: 0, peak: 0, textSkipped: 0 };
    function vfxPopupSlot(text, isDamage) {
      const now = (typeof state !== "undefined" && state && state.animTime) ? state.animTime : 0;
      while (VFX_POPUP.at.length && now - VFX_POPUP.at[0] > VFX_POPUP.win) VFX_POPUP.at.shift();
      // 같은 기술명(‘선비검!’ 등)은 한 번 휘두름에 한 번 — 다수 적이 맞아도 글자가 쌓이지 않는다
      let label = text || "";
      if (label) {
        const last = VFX_POPUP.textAt[label];
        if (last != null && now - last < VFX_POPUP.win) { label = ""; VFX_POPUP.textSkipped += 1; }
        else VFX_POPUP.textAt[label] = now;
      }
      // 상한은 **데미지 숫자에만** 건다(교대·포효 같은 연출 글자는 세지 않는다)
      let i = 0;
      if (isDamage) {
        if (VFX_POPUP.at.length >= VFX_POPUP.max) { VFX_POPUP.skipped += 1; return null; }
        VFX_POPUP.at.push(now);
        i = VFX_POPUP.at.length - 1;
        if (VFX_POPUP.at.length > VFX_POPUP.peak) VFX_POPUP.peak = VFX_POPUP.at.length;
      }
      return { dx: i === 0 ? 0 : (i % 2 ? 13 : -13), dy: -i * 14, text: label };
    }

    // 다수 피격 말풍선 완화 — 한 프레임에 2개까지만, 두 번째는 한 칸 위, 주인공 몸통과 걸치면 더 위로
    const VFX_BUBBLE = { max: 2, frame: -1, n: 0, peak: 0, skipped: 0, lifted: 0 };
    function vfxBubbleSlot(x, y, isBoss) {
      const t = (typeof state !== "undefined" && state && state.animTime) ? state.animTime : 0;
      if (t !== VFX_BUBBLE.frame) { VFX_BUBBLE.frame = t; VFX_BUBBLE.n = 0; }
      if (!isBoss && VFX_BUBBLE.n >= VFX_BUBBLE.max) { VFX_BUBBLE.skipped += 1; return null; }
      VFX_BUBBLE.n += 1;
      if (VFX_BUBBLE.n > VFX_BUBBLE.peak) VFX_BUBBLE.peak = VFX_BUBBLE.n;
      let dy = VFX_BUBBLE.n > 1 ? -30 : 0;                 // 두 번째 말풍선은 겹치지 않게 한 칸 위
      if (typeof player !== "undefined" && player && Math.abs(x - player.x) < 78) {
        const headY = player.y - (player.z || 0) - 196;      // 화면 키 ≈ 208px
        if ((y + dy) > headY + 26 && (y + dy) - 60 > 0) { dy -= 34; VFX_BUBBLE.lifted += 1; }
      }
      return { dy: dy };
    }

    // 순간 전진 스텝(Lunge) — 바라보는 방향으로 짧게 파고든다.
    //   걸음과 같은 보정(fieldStepClamp)을 5px 씩 나누어 타므로 물·절벽·담장·FIELD_BLOCK_BOXES_JEONLA·cave2 박스를 넘지 않는다.
    const VFX_LUNGE_MAX = 24;
    function vfxLunge(px) {
      if (typeof player === "undefined" || !player) return 0;
      const dist = Math.max(0, Math.min(VFX_LUNGE_MAX, Number(px) || 0));
      if (!(dist > 0)) return 0;
      const facing = player.facing || 1;
      const steps = Math.max(1, Math.ceil(dist / 5));
      const stepD = dist / steps;
      let moved = 0;
      for (let i = 0; i < steps; i++) {
        const preX = player.x, preY = player.y;
        player.x = Math.max(70, Math.min(zoneW() - 70, player.x + facing * stepD));
        if (typeof fieldStepClamp === "function") fieldStepClamp(preX, preY);
        const d = Math.abs(player.x - preX);
        moved += d;
        if (d < stepD * 0.35) break;                       // 막혔다 — 더 밀지 않는다
      }
      if (moved > 0.5) {
        VFX_STAT.lunge += 1;
        VFX_STAT.lastLunge = Math.round(moved);
        if (Math.round(moved) > (VFX_STAT.lungeMax || 0)) VFX_STAT.lungeMax = Math.round(moved);
      } else {
        VFX_STAT.lungeBlocked = (VFX_STAT.lungeBlocked || 0) + 1;
        VFX_STAT.lastLunge = 0;
      }
      return moved;
    }

/* ═══════════════════════════════════════════════════════════════════════
 * 1. 살아 있는 이펙트 배열 (전부 여기서만 만지고, 위 상한을 넘지 않는다)
 * ═══════════════════════════════════════════════════════════════════════ */
    const VFX_ARC = [];    // 초승달 검궤
    const VFX_LINE = [];   // 관통 참격선
    const VFX_SPARK = [];  // 스파크 파편
    const VFX_RING = [];   // 발밑 충격파 링
    const VFX_DUST = [];   // 흙먼지
    const VFX_IMPACT = []; // [v63.10.1] 수묵 임팩트 시트(hit_impact) 인스턴스
    // 카메라 펀치 — 감쇠 스프링(방향성). draw() 가 world 변환에 이 값을 더한다
    const VFX_PUNCH = { x: 0, y: 0, vx: 0, vy: 0, k: 640, c: 27 };
    // 강타 암전 대비 오버레이
    const VFX_DIM = { t: 0, dur: 0, alpha: VFX_DIM_ALPHA };
    // 검수용 계수 — 상한 검증(다수 적 동시 타격)에 쓴다
    const VFX_STAT = { arc: 0, arcSkipped: 0, line: 0, spark: 0, peakArc: 0, peakSpark: 0, peakLine: 0, hits: 0,
      impact: 0, peakImpact: 0, lunge: 0, lungeMax: 0, lastLunge: 0, lungeBlocked: 0,
      drawn: 0, frameMax: 0, impactFrameMax: 0, alphaMin: 1 };
    let VFX_HOLD = null;   // DEV 검수용 — 숫자면 그 진행도에서 이펙트를 얼려 둔다(null = 정상)

/* ═══════════════════════════════════════════════════════════════════════
 * 2. 검궤 규격 — [등급, 좌우 벌어짐(rad), 반지름(px), 두께(px), 기울기(rad), 수명(초)]
 *    1 = 평타 1~3타(날카롭고 빠른 호)
 *    2 = 막타·특수(더 두껍고 큰 호)
 *    3 = 차지·강스킬(가장 두껍고 긴 호)
 *    반지름·두께는 캐릭터 체급(화면 키 ≈ 208px)의 1.5~2배 크기 곡선이 되도록 잡았다.
 * ═══════════════════════════════════════════════════════════════════════ */
    const VFX_MOVE = {
      kc1:              [1, 1.50, 112, 30, -0.28, 0.155],
      kc2:              [1, 1.56, 116, 31,  0.32, 0.165],
      kc3:              [2, 1.95, 138, 40,  1.00, 0.205],   // 회전 참격
      kc4:              [2, 2.00, 142, 44, -0.48, 0.225],   // 발차기 마무리
      kc_headbutt_kick: [2, 1.95, 138, 42,  0.14, 0.225],   // 박치기 → 발차기
      kc_sweep:         [2, 1.85, 146, 38,  0.86, 0.205],   // 하단 다리걸기
      kc_air:           [1, 1.45, 108, 26,  0.42, 0.155],
      kc_air_kick:      [2, 1.80, 124, 36,  1.10, 0.195],
      kc_run:           [2, 1.95, 140, 40, -0.18, 0.205],
      kc_charge:        [3, 2.20, 166, 54,  0.00, 0.265],   // 강찬 차지 반달
      sr1:              [1, 1.40, 102, 26, -0.24, 0.135],
      sr2:              [1, 1.45, 106, 27,  0.28, 0.145],
      sr3:              [2, 1.76, 130, 36,  0.94, 0.195],
      sr4:              [2, 1.80, 136, 40, -0.44, 0.205],
      sr_air:           [1, 1.40, 100, 25,  0.38, 0.135],
      sr_run:           [2, 1.85, 128, 36, -0.14, 0.195],
      sr_charge:        [3, 2.02, 160, 50,  0.66, 0.255],   // 새령 배후 기습
      sr_charge_dash:   [3, 2.02, 160, 50,  0.18, 0.255],
      skill:            [3, 2.10, 172, 56,  0.24, 0.275],   // 무공 발동(공용)
      sr_backstab:      [2, 1.60, 130, 34,  0.90, 0.190],   // 새령 배후 역습
      sr_counter_stance:[1, 1.40, 110, 26, -0.30, 0.160],   // 새령 회피 반격
      cmd_dash:         [2, 1.90, 150, 42, -0.20, 0.200],   // 커맨드 무공 — 돌진
      cmd_launch:       [3, 2.00, 160, 48,  0.40, 0.240],   // 커맨드 무공 — 띄우기
      cmd_ultimate:     [3, 2.20, 180, 58,  0.20, 0.280]    // 커맨드 무공 — 오의
    };
    // 전진 베기·돌진 구간 — 이 동작에서는 잔상 2~3장을 남긴다
    const VFX_DASH_KINDS = ["kc_headbutt_kick", "kc_run", "kc_sweep", "sr_run", "kc_charge", "sr_charge", "sr_charge_dash"];
    // ═══════════════════════════════════════════════════════════════════════
    // [v63.10.2] 🚫 평타·무공의 검궤 '오버레이'를 끈다 — 캐릭터 시트가 이미 검궤를 갖고 있다.
    //   강찬·새령 공격 시트(40~59번 컷)에는 칼이 지나간 자리가 그림으로 들어 있어서,
    //   그 위에 330~356px 짜리 수묵 검궤를 또 얹으면 (1) 검궤가 둘이 되고
    //   (2) 특히 무공을 연타할 때 3~4장이 겹쳐 캐릭터가 통째로 덮여 '작아진' 것처럼 보였다.
    //   → 아래 표에 **있는 동작만** 시트 검궤를 그린다(지금은 차지·검기 3종만).
    //   ※ 파일(assets/vfx/slash_kang·slash_sae.webp)과 그리기 코드는 그대로 둔다 —
    //     v63.10.3 차지/검기 연출에서 이 표에 동작을 추가하면 바로 되살아난다.
    const VFX_ARC_SHEET_ON = { kc_charge: 1, sr_charge: 1, sr_charge_dash: 1 };
    function vfxArcSpec(kind) {
      return VFX_MOVE[kind] || VFX_MOVE.kc1;
    }
    // 원근 — 뒤에 서면 검궤도 조금 작아진다(마을 0.60~1.04 · 필드 0.48~1.06)
    function vfxDepthScale(y) {
      let d = 1;
      try { d = zoneDepth(y); } catch (_) { d = 1; }
      return Math.max(0.72, Math.min(1.10, d));
    }

/* ═══════════════════════════════════════════════════════════════════════
 * 3. 생성 — 검궤 / 잔상 / 적중 이펙트
 * ═══════════════════════════════════════════════════════════════════════ */
    function spawnSlashArc(kind) {
      if (typeof player === "undefined" || !player) return null;
      const k = kind || player.attackKind || "kc1";
      const spec = vfxArcSpec(k);
      const ds = vfxDepthScale(player.y);
      const pal = (state && state.activeChar === "saeryeong") ? "saeryeong" : "kangchan";
      const a = {
        kind: k, pal: pal, tier: spec[0],
        sweep: spec[1], r: spec[2] * ds, thick: spec[3] * ds,
        tilt: spec[4], life: spec[5], dur: spec[5],
        x: Math.round(player.x + (player.facing || 1) * 26),
        y: player.y - (player.z || 0) - Math.round(104 * ds),   // [v63.10.1] 칼날이 지나는 몸통 한가운데
        facing: player.facing || 1
      };
      // [v63.10.1] 시트 검궤 — 셀 크기·회전·전방 밀착 오프셋 (칼날 궤적 쪽으로, 본체는 가리지 않게)
      const vs = vfxSheetSpec(k, spec[0]);
      a.size = Math.round(spec[2] * ds * 1.85 * vs.sc);
      a.rot = spec[4] * 0.34 + vs.rot;
      a.dx = Math.round(a.size * 0.17);
      // [v63.10.2] 평타·무공은 시트에 이미 검궤가 있다 — 오버레이는 만들지 않는다.
      //   (잔상은 그대로 남긴다: 돌진·전진 베기의 궤적은 시트 그림에 없는 정보다)
      if (!VFX_ARC_SHEET_ON[k]) {
        VFX_STAT.arcSkipped += 1;
        if (VFX_DASH_KINDS.indexOf(k) >= 0) vfxTrailGhosts(spec[0] >= 3 ? 3 : 2);
        return null;
      }
      if (VFX_ARC.length >= VFX_CAP_ARC) VFX_ARC.shift();
      VFX_ARC.push(a);
      VFX_STAT.arc += 1;
      if (VFX_ARC.length > VFX_STAT.peakArc) VFX_STAT.peakArc = VFX_ARC.length;
      // 돌진·전진 베기·강스킬 이동 구간 — 반투명 잔상 2~3장
      if (VFX_DASH_KINDS.indexOf(k) >= 0) vfxTrailGhosts(spec[0] >= 3 ? 3 : 2);
      return a;
    }

    // 잔상 — 본체가 지금 그린 컷(lastRenderedFrameIdx)을 그대로 옅게 남긴다.
    //   player.afterimages 는 drawPlayer 가 이미 그리는 통로이고 상한(14)이 있으므로 10 안에서만 채운다.
    function vfxTrailGhosts(n) {
      if (typeof player === "undefined" || !player) return 0;
      if (typeof lastRenderedFrameIdx !== "number") return 0;
      const room = Math.min(n, VFX_GHOST_MAX - player.afterimages.length);
      for (let i = 0; i < room; i++) {
        player.afterimages.push({
          x: player.x - (player.facing || 1) * (12 + i * 16), y: player.y, z: player.z,
          facing: player.facing || 1, char: state.activeChar, frameIdx: lastRenderedFrameIdx,
          color: state.activeChar === "kangchan" ? "#fb923c" : "#a78bfa",
          alpha: 0.55 - i * 0.14, decay: 3.4
        });
      }
      return room > 0 ? room : 0;
    }

    // 적중 순간의 묵직함 — 피격 플래시 · 적 경련 시드 · 방향성 카메라 펀치 · 참격선 · 스파크 · (강타) 암전+링
    function vfxHit(e, heavy) {
      if (!e) return;
      const ds = vfxDepthScale(e.y);
      const dir = (player && player.facing) ? player.facing : 1;
      const pal = (state && state.activeChar === "saeryeong") ? "saeryeong" : "kangchan";
      // 1) 피격 플래시 — 적중 직후 40~60ms (그리는 쪽이 같은 프레임을 'lighter' 로 한 번 더 찍는다)
      e.hitFlash = heavy ? 0.058 : 0.042;
      e.hitFlashMax = e.hitFlash;
      // 2) 적 경련 — 히트스톱이 걸린 동안만 좌우 3~5px (그리기에서 진동을 만든다)
      e.hitShakeAmp = heavy ? 5 : 3;
      e.hitShakeAt = (state && state.animTime) || 0;
      e.hitShakeSeed = Math.random() * 6.283;
      // 3) 방향성 카메라 펀치 — 약타 2~3px · 막타·강스킬 5~7px, 스프링으로 탄성 복귀
      vfxPunch(dir, heavy ? 4.0 : 1.7);
      // 4) 관통 참격선 (80~110ms) + 비산 스파크 6~10개
      vfxLine(e.x + dir * 6, e.y - (e.z || 0) - Math.round(56 * ds), dir, heavy);
      vfxSparks(e.x + dir * 10, e.y - (e.z || 0) - Math.round(52 * ds), dir, heavy ? 9 : 6, pal);
      // 4-2) [v63.10.1] 수묵 임팩트 시트 — 피격 적 몸통 중심에 절제된 크기로(주인공 시야 확보)
      vfxImpact(e.x + dir * 4, e.y - (e.z || 0) - Math.round(104 * ds),
        (heavy ? 196 : 146) * ds, heavy ? 0.30 : 0.23, heavy);
      // 5) 막타·강스킬 — 발밑 타원형 충격파 링 + 흙먼지 + 아주 짧은 암전 대비
      if (heavy) {
        vfxRing(e.x, e.y, 96, pal);
        vfxDust(e.x, e.y, dir, 4);
        vfxDim(0.055);
      }
      VFX_STAT.hits += 1;
    }

    // [v63.10.1] 수묵 임팩트 시트 한 장 — 피격 적 몸통 중심, 작은 랜덤 회전·지터
    function vfxImpact(x, y, size, life, heavy) {
      const dur = Math.max(0.12, Math.min(0.40, Number(life) || 0.23));
      if (VFX_IMPACT.length >= VFX_CAP_IMPACT) VFX_IMPACT.shift();
      VFX_IMPACT.push({
        x: x + (Math.random() - 0.5) * 9, y: y + (Math.random() - 0.5) * 9,
        size: Math.round(Math.max(48, Number(size) || 124) * (0.94 + Math.random() * 0.12)),
        rot: (Math.random() - 0.5) * (heavy ? 0.62 : 0.46),
        life: dur, dur: dur, heavy: !!heavy
      });
      VFX_STAT.impact += 1;
      if (VFX_IMPACT.length > VFX_STAT.peakImpact) VFX_STAT.peakImpact = VFX_IMPACT.length;
    }

    // 관통 참격선 — 적을 대각선으로 가르는 흰빛 직선
    function vfxLine(x, y, dir, heavy) {
      if (VFX_LINE.length >= VFX_CAP_LINE) VFX_LINE.shift();
      const len = heavy ? 92 : 72;
      const ang = (Math.random() < 0.5 ? -1 : 1) * (0.42 + Math.random() * 0.20);
      VFX_LINE.push({ x: x, y: y, dir: dir, ang: ang, len: len, w: heavy ? 2.4 : 1.9,
        life: heavy ? 0.11 : 0.09, dur: heavy ? 0.11 : 0.09 });
      VFX_STAT.line += 1;
      if (VFX_LINE.length > VFX_STAT.peakLine) VFX_STAT.peakLine = VFX_LINE.length;
    }

    // 비산 스파크 — 공격 방향으로 길쭉하게 튀는 파편
    function vfxSparks(x, y, dir, n, pal) {
      const base = dir > 0 ? 0 : Math.PI;
      for (let i = 0; i < n; i++) {
        if (VFX_SPARK.length >= VFX_CAP_SPARK) break;
        const ang = base + (Math.random() - 0.5) * 1.5;
        const spd = 250 + Math.random() * 320;
        const life = 0.15 + Math.random() * 0.12;
        VFX_SPARK.push({
          x: x, y: y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 60,
          len: 9 + Math.random() * 13, w: 1.5 + Math.random() * 1.7,
          life: life, dur: life, pal: pal, core: Math.random() < 0.42
        });
      }
      if (VFX_SPARK.length > VFX_STAT.peakSpark) VFX_STAT.peakSpark = VFX_SPARK.length;
    }

    // 발밑 타원형 충격파 링
    function vfxRing(x, y, rMax, pal) {
      // 같은 자리에서 여러 적이 동시에 맞으면 링이 겹쳐 타 버린다 — 방금 생긴 링과 가까우면 건너뛴다
      for (let i = 0; i < VFX_RING.length; i++) {
        const o = VFX_RING[i];
        if (Math.abs(o.x - x) < 64 && Math.abs(o.y - y) < 40 && (o.dur - o.life) < 0.16) return;
      }
      if (VFX_RING.length >= VFX_CAP_RING) VFX_RING.shift();
      VFX_RING.push({ x: x, y: y, r0: 16, r1: rMax, pal: pal || "kangchan", life: 0.34, dur: 0.34 });
    }

    // 흙먼지 — 강타 순간 발밑에서 옆으로 퍼진다
    function vfxDust(x, y, dir, n) {
      for (let i = 0; i < n; i++) {
        if (VFX_DUST.length >= VFX_CAP_DUST) break;
        const life = 0.30 + Math.random() * 0.18;
        VFX_DUST.push({
          x: x + (Math.random() - 0.5) * 26, y: y - Math.random() * 6,
          vx: (dir * (40 + Math.random() * 130)) + (Math.random() - 0.5) * 40,
          vy: -18 - Math.random() * 44,
          r: 3 + Math.random() * 4.5, life: life, dur: life
        });
      }
    }

    // 강타 암전 대비 — 45~65ms, alpha 0.25~0.35
    function vfxDim(sec) {
      const d = Math.max(0.045, Math.min(0.065, Number(sec) || 0.055));
      VFX_DIM.dur = Math.max(VFX_DIM.dur, d);
      VFX_DIM.t = Math.max(VFX_DIM.t, d);
    }

    // 방향성 카메라 펀치 — 공격 방향으로 밀렸다가 스프링으로 돌아온다(무작위 흔들림 아님)
    function vfxPunch(dir, amp) {
      const A = Math.max(0, Math.min(9, amp));
      if (!(A > 0)) return;
      const vx = (dir || 1) * A * 92;
      // 같은 프레임에 여러 적이 맞아도 '더하지' 않는다 — 센 쪽만 남겨 9px 를 넘지 않는다
      if (Math.abs(vx) > Math.abs(VFX_PUNCH.vx)) VFX_PUNCH.vx = vx;
      const vy = -A * 7;           // 아주 살짝 위로 — 발밑 충격의 반동
      if (Math.abs(vy) > Math.abs(VFX_PUNCH.vy)) VFX_PUNCH.vy = vy;
    }
    function vfxPunchX() { return VFX_PUNCH.x; }
    function vfxPunchY() { return VFX_PUNCH.y; }

/* ═══════════════════════════════════════════════════════════════════════
 * 4. 매 프레임 갱신 — update() 에서 state.animTime 을 올린 직후 한 번
 *    (히트스톱·스킬 화면 정지 중에도 이펙트는 흐르도록 조기 return 앞에서 부른다)
 * ═══════════════════════════════════════════════════════════════════════ */
    let vfxSwingKind = null, vfxSwingDone = false, vfxSwingQ = 0;
    function vfxSwingTick() {
      if (typeof player === "undefined" || !player) return;
      const kind = player.attackKind;
      if (!kind) { vfxSwingKind = null; vfxSwingDone = false; vfxSwingQ = 0; return; }
      const max = player.attackMaxTimer || 0;
      if (!(max > 0)) return;
      const q = 1 - Math.max(0, Math.min(1, player.attackTimer / max));
      // 같은 동작을 다시 시작하면 q 가 0 쪽으로 되돌아온다 — 그때 새 타격으로 본다
      if (kind !== vfxSwingKind || q < vfxSwingQ - 0.2) { vfxSwingKind = kind; vfxSwingDone = false; }
      vfxSwingQ = q;
      if (vfxSwingDone) return;
      const hitAt = (PLAYER_HIT_PROGRESS[kind] != null) ? PLAYER_HIT_PROGRESS[kind] : 0.30;
      if (q >= Math.max(0.02, hitAt - 0.05)) {   // 실제 휘두름 구간에 맞춰
        vfxSwingDone = true;
        spawnSlashArc(kind);
      }
    }

    // 검궤를 이미 냈음을 표시 — 무공처럼 명시적으로 한 번 낸 동작에서 vfxSwingTick 이 또 내지 않게
    function vfxMarkSwing() {
      vfxSwingKind = (typeof player !== "undefined" && player) ? player.attackKind : null;
      vfxSwingDone = true;
    }

    function vfxTick(dt) {
      if (!(dt > 0)) return;
      vfxSwingTick();
      if (typeof VFX_HOLD === "number") {   // 검수용 — 지정 진행도에서 얼려 둔다
        const k = Math.max(0, Math.min(0.98, VFX_HOLD));
        for (let i = 0; i < VFX_ARC.length; i++) VFX_ARC[i].life = VFX_ARC[i].dur * (1 - k);
        for (let i = 0; i < VFX_LINE.length; i++) VFX_LINE[i].life = VFX_LINE[i].dur * (1 - k);
        return;
      }

      // 카메라 펀치 스프링 (감쇠) — 어지럽지 않게 약 0.15초에 0 으로
      const PU = VFX_PUNCH;
      PU.vx += (-PU.k * PU.x - PU.c * PU.vx) * dt;
      PU.vy += (-PU.k * PU.y - PU.c * PU.vy) * dt;
      PU.x += PU.vx * dt;
      PU.y += PU.vy * dt;
      if (Math.abs(PU.x) < 0.04 && Math.abs(PU.vx) < 0.6) { PU.x = 0; PU.vx = 0; }
      if (Math.abs(PU.y) < 0.04 && Math.abs(PU.vy) < 0.6) { PU.y = 0; PU.vy = 0; }
      if (PU.x > 7) { PU.x = 7; PU.vx = 0; }
      if (PU.x < -7) { PU.x = -7; PU.vx = 0; }

      // 강타 암전
      if (VFX_DIM.t > 0) {
        VFX_DIM.t = Math.max(0, VFX_DIM.t - dt);
        if (VFX_DIM.t <= 0) { VFX_DIM.dur = 0; }
      }

      // 적 피격 플래시 — 남은 시간만 줄인다 (그리기에서 알파로 쓴다)
      if (typeof enemies !== "undefined" && enemies) {
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        }
      }

      // 검궤
      let n = 0;
      for (let i = 0; i < VFX_ARC.length; i++) {
        const a = VFX_ARC[i];
        a.life -= dt;
        if (a.life > 0) VFX_ARC[n++] = a;
      }
      VFX_ARC.length = n;
      // 참격선
      n = 0;
      for (let i = 0; i < VFX_LINE.length; i++) {
        const l = VFX_LINE[i];
        l.life -= dt;
        if (l.life > 0) VFX_LINE[n++] = l;
      }
      VFX_LINE.length = n;
      // 스파크
      n = 0;
      for (let i = 0; i < VFX_SPARK.length; i++) {
        const s = VFX_SPARK[i];
        s.life -= dt;
        if (s.life > 0) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vy += 540 * dt;
          VFX_SPARK[n++] = s;
        }
      }
      VFX_SPARK.length = n;
      // 링
      n = 0;
      for (let i = 0; i < VFX_RING.length; i++) {
        const r = VFX_RING[i];
        r.life -= dt;
        if (r.life > 0) VFX_RING[n++] = r;
      }
      VFX_RING.length = n;
      // 흙먼지
      n = 0;
      for (let i = 0; i < VFX_DUST.length; i++) {
        const d = VFX_DUST[i];
        d.life -= dt;
        if (d.life > 0) {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.vx *= Math.pow(0.12, dt);
          d.vy *= Math.pow(0.3, dt);
          VFX_DUST[n++] = d;
        }
      }
      VFX_DUST.length = n;
      // 수묵 임팩트 시트
      n = 0;
      for (let i = 0; i < VFX_IMPACT.length; i++) {
        const im = VFX_IMPACT[i];
        im.life -= dt;
        if (im.life > 0) VFX_IMPACT[n++] = im;
      }
      VFX_IMPACT.length = n;
    }

/* ═══════════════════════════════════════════════════════════════════════
 * 5. 그리기 — draw() 안, 월드 변환이 걸린 자리에서 부른다
 *    순서: drawImpactDim() → drawSlashArcs() → drawImpactFx()
 * ═══════════════════════════════════════════════════════════════════════ */

    // 강타 암전 대비 — 배경 위에 아주 짧게 깔아 검궤·스파크가 선명히 튀게
    function drawImpactDim() {
      if (VFX_DIM.t <= 0) return;
      const k = Math.min(1, VFX_DIM.t / (VFX_DIM.dur || 0.055));
      const a = VFX_DIM.alpha * k;
      if (a <= 0.005) return;
      const cx = Math.round(state.cameraX), cy = Math.round(state.cameraY);
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgba(6,8,16," + a.toFixed(3) + ")";
      ctx.fillRect(cx - 16, cy - 16, canvas.width + 32, canvas.height + 32);   // 카메라 펀치로 가장자리가 비지 않게
      ctx.restore();
    }

    // 시트 검궤 — 수묵·불티 투명 WebP 를 프레임 단위로 찍는다 (v63.10 벡터 초승달 제거)
    function drawSlashArcs() {
      if (!VFX_ARC.length) return;
      if (!vfxSheetReady("slash_kang")) return;          // 시트 미로드·실패 — 안전 스킵
      const camL = state.cameraX - 420, camR = state.cameraX + canvas.width + 420;
      ctx.save();
      ctx.globalCompositeOperation = "source-over";      // [v63.10.1] 그림 시트는 보통 합성
      for (let i = 0; i < VFX_ARC.length; i++) {
        const a = VFX_ARC[i];
        if (a.x < camL || a.x > camR) continue;
        vfxDrawArc(a);
      }
      ctx.restore();
    }

    // 검궤 한 장 — 진행도 → 시트 프레임(0~4)·알파. 캐릭터 방향으로 뒤집고 칼날 쪽에 밀착시킨다.
    //   ★ 4번 프레임 후반부에서 alpha 1 → 0 으로 빠지므로 6번 칸(워터마크)은 그리지 않는다.
    function vfxDrawArc(a) {
      const k = Math.max(0, Math.min(1, 1 - a.life / a.dur));       // 0 시작 → 1 끝
      const f = vfxFrameOf(k);
      const key = (a.pal === "saeryeong") ? "slash_sae" : "slash_kang";
      const dir = a.facing || 1;
      if (f.fi > VFX_STAT.frameMax) VFX_STAT.frameMax = f.fi;
      if (f.alpha < VFX_STAT.alphaMin) VFX_STAT.alphaMin = f.alpha;
      VFX_STAT.drawn += 1;
      vfxDrawSheetFrame(key, f.fi, a.x + dir * (a.dx || 0), a.y, a.size || 180,
        { rot: a.rot || 0, facing: dir, alpha: f.alpha });
    }

    // 참격선 · 스파크 · 충격파 링 · 흙먼지 · [v63.10.1] 수묵 임팩트 시트
    function drawImpactFx() {
      // 0) [v63.10.1] 수묵 임팩트 — 피격 적 몸통 중심에 절제된 크기로 (주인공 동작 시야 확보)
      if (VFX_IMPACT.length && vfxSheetReady("hit_impact")) {
        for (let i = 0; i < VFX_IMPACT.length; i++) {
          const im = VFX_IMPACT[i];
          const k = Math.max(0, Math.min(1, 1 - im.life / im.dur));
          const f = vfxFrameOf(k);
          if (f.fi > VFX_STAT.impactFrameMax) VFX_STAT.impactFrameMax = f.fi;
          if (f.alpha < VFX_STAT.alphaMin) VFX_STAT.alphaMin = f.alpha;
          vfxDrawSheetFrame("hit_impact", f.fi, im.x, im.y, im.size, { rot: im.rot, alpha: f.alpha });
        }
      }
      // 1) 관통 참격선 — 적을 대각선으로 가르는 흰빛 직선 (가운데가 밝고 양 끝이 옅다)
      if (VFX_LINE.length) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        for (let i = 0; i < VFX_LINE.length; i++) {
          const l = VFX_LINE[i];
          const k = Math.max(0, Math.min(1, 1 - l.life / l.dur));
          const L = l.len * (0.50 + 0.50 * Math.min(1, k * 2.2));
          const a = (k < 0.3 ? 1 : Math.max(0, 1 - (k - 0.3) / 0.7));
          const dx = Math.cos(l.ang) * L * 0.5, dy = Math.sin(l.ang) * L * 0.5;
          const x0 = l.x - dx * l.dir, y0 = l.y - dy;
          const x1 = l.x + dx * l.dir, y1 = l.y + dy;
          // 번짐 → 본체 → 심 (같은 선을 굵기만 바꿔 겹친다 — 옆으로 어긋나지 않는다)
          ctx.strokeStyle = "rgba(255,255,255," + (0.20 * a).toFixed(3) + ")";
          ctx.lineWidth = l.w * 3.0;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          ctx.strokeStyle = "rgba(255,255,255," + (0.55 * a).toFixed(3) + ")";
          ctx.lineWidth = l.w * 1.5;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          ctx.strokeStyle = "rgba(255,255,255," + (0.95 * a).toFixed(3) + ")";
          ctx.lineWidth = Math.max(0.9, l.w * 0.65);
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        }
        ctx.restore();
      }
      // 2) 스파크 파편 — 진행 방향으로 길쭉한 선
      if (VFX_SPARK.length) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        for (let i = 0; i < VFX_SPARK.length; i++) {
          const s = VFX_SPARK[i];
          const a = Math.max(0, Math.min(1, s.life / s.dur));
          const tx = s.x - s.vx * 0.030, ty = s.y - s.vy * 0.030;
          ctx.strokeStyle = vfxCol(s.pal, s.core ? "core" : "spark", a);
          ctx.lineWidth = s.w;
          ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(s.x, s.y); ctx.stroke();
        }
        ctx.restore();
      }
      // 3) 발밑 타원형 충격파 링 — 바닥에 퍼지는 얇은 테두리 하나 + 아주 옅은 먼지 채움
      if (VFX_RING.length) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < VFX_RING.length; i++) {
          const r = VFX_RING[i];
          const k = Math.max(0, Math.min(1, 1 - r.life / r.dur));
          const a = Math.max(0, 1 - k);
          const rad = r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - k, 2));
          ctx.fillStyle = vfxCol(r.pal, "glow", 0.10 * a);
          ctx.beginPath(); ctx.ellipse(r.x, r.y, rad, rad * 0.30, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = vfxCol(r.pal, "core", 0.62 * a);
          ctx.lineWidth = 2.6 * (0.4 + a);
          ctx.beginPath(); ctx.ellipse(r.x, r.y, rad, rad * 0.30, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }
      // 4) 흙먼지 — 가산이 아니라 보통 합성(먼지는 밝아지지 않는다)
      if (VFX_DUST.length) {
        ctx.save();
        ctx.globalCompositeOperation = "source-over";
        for (let i = 0; i < VFX_DUST.length; i++) {
          const d = VFX_DUST[i];
          const a = Math.max(0, Math.min(1, d.life / d.dur));
          ctx.fillStyle = "rgba(206,188,158," + (a * 0.42).toFixed(3) + ")";
          ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (1.25 - a * 0.35), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

/* ═══════════════════════════════════════════════════════════════════════
 * 6. 검수용 핸들 (일반 화면에는 영향 없음)
 * ═══════════════════════════════════════════════════════════════════════ */
    if (typeof window !== "undefined") {
      window.__v6310 = {
        version: "v63.10.1",
        caps: () => ({ arc: VFX_CAP_ARC, line: VFX_CAP_LINE, spark: VFX_CAP_SPARK,
          ring: VFX_CAP_RING, dust: VFX_CAP_DUST, ghost: VFX_GHOST_MAX, impact: VFX_CAP_IMPACT }),
        counts: () => ({ arc: VFX_ARC.length, line: VFX_LINE.length, spark: VFX_SPARK.length,
          ring: VFX_RING.length, dust: VFX_DUST.length, impact: VFX_IMPACT.length,
          ghost: (typeof player !== "undefined" && player) ? player.afterimages.length : 0 }),
        stat: () => ({ arc: VFX_STAT.arc, arcSkipped: VFX_STAT.arcSkipped, line: VFX_STAT.line, spark: VFX_STAT.spark, hits: VFX_STAT.hits,
          peakArc: VFX_STAT.peakArc, peakLine: VFX_STAT.peakLine, peakSpark: VFX_STAT.peakSpark,
          impact: VFX_STAT.impact, peakImpact: VFX_STAT.peakImpact,
          drawn: VFX_STAT.drawn, frameMax: VFX_STAT.frameMax, impactFrameMax: VFX_STAT.impactFrameMax,
          alphaMin: +VFX_STAT.alphaMin.toFixed(3),
          lunge: VFX_STAT.lunge, lungeMax: VFX_STAT.lungeMax, lastLunge: VFX_STAT.lastLunge, lungeBlocked: VFX_STAT.lungeBlocked }),
        // [v63.10.1] 시트 적재 상태 · 프레임 계산 · 전진 스텝 · 다수 피격 완화 계수
        sheets: () => {
          const out = {};
          for (const k in VFX_SHEET) {
            const sh = VFX_SHEET[k];
            out[k] = { ready: !!sh.ready, error: !!sh.error, w: sh.img ? (sh.img.naturalWidth || 0) : 0,
              h: sh.img ? (sh.img.naturalHeight || 0) : 0, cols: sh.cols, rows: sh.rows, frames: sh.frames };
          }
          return out;
        },
        frameOf: (k) => vfxFrameOf(k),
        impactSheet: () => VFX_IMPACT.map((im) => ({ x: Math.round(im.x), y: Math.round(im.y), size: im.size,
          rot: +im.rot.toFixed(2), life: +im.life.toFixed(3) })),
        lunge: (px) => Math.round(vfxLunge(px) * 10) / 10,
        popup: () => ({ max: VFX_POPUP.max, win: VFX_POPUP.win, n: VFX_POPUP.at.length,
          peak: VFX_POPUP.peak || 0, skipped: VFX_POPUP.skipped, textSkipped: VFX_POPUP.textSkipped }),
        bubbles: () => ({ max: VFX_BUBBLE.max, n: VFX_BUBBLE.n, peak: VFX_BUBBLE.peak,
          skipped: VFX_BUBBLE.skipped, lifted: VFX_BUBBLE.lifted }),
        arcs: () => VFX_ARC.map((a) => ({ kind: a.kind, tier: a.tier, pal: a.pal,
          r: +a.r.toFixed(1), thick: +a.thick.toFixed(1), sweep: a.sweep, life: +a.life.toFixed(3),
          size: a.size, rot: +(a.rot || 0).toFixed(3), dx: a.dx, facing: a.facing })),
        lines: () => VFX_LINE.map((l) => ({ life: +l.life.toFixed(3), len: Math.round(l.len) })),
        punch: () => ({ x: +VFX_PUNCH.x.toFixed(2), y: +VFX_PUNCH.y.toFixed(2), vx: +VFX_PUNCH.vx.toFixed(1) }),
        dim: () => ({ t: +VFX_DIM.t.toFixed(3), dur: +VFX_DIM.dur.toFixed(3), alpha: VFX_DIM.alpha }),
        flash: () => (typeof enemies === "undefined" || !enemies) ? [] : enemies.map((e) => ({
          hp: Math.round(e.hp), flash: +(e.hitFlash || 0).toFixed(3), amp: e.hitShakeAmp || 0,
          hitstop: +(e.hitstop || 0).toFixed(3) })),
        spec: (k) => { const s = vfxArcSpec(k); return { kind: k, tier: s[0], sweep: s[1], r: s[2], thick: s[3], tilt: s[4], life: s[5] }; },
        // 검수용 — 공격 타이밍과 상관없이 그 자리에서 검궤 한 장
        preview: (kind, char) => {
          if (char) state.activeChar = char;
          const a = spawnSlashArc(kind || "skill");
          return a ? { kind: a.kind, tier: a.tier, r: Math.round(a.r), thick: Math.round(a.thick) } : null;
        },
        // 검수용 — 지금 진행도에서 이펙트를 얼려 스크린샷을 안정시킨다 (false 면 해제)
        hold: (v) => { VFX_HOLD = (v === false || v == null) ? null : (typeof v === "number" ? v : 0.62); return VFX_HOLD; },
        reset: () => { VFX_ARC.length = 0; VFX_LINE.length = 0; VFX_SPARK.length = 0; VFX_RING.length = 0; VFX_DUST.length = 0;
          VFX_IMPACT.length = 0;
          VFX_DIM.t = 0; VFX_DIM.dur = 0; VFX_PUNCH.x = 0; VFX_PUNCH.y = 0; VFX_PUNCH.vx = 0; VFX_PUNCH.vy = 0;
          VFX_STAT.arc = VFX_STAT.arcSkipped = VFX_STAT.line = VFX_STAT.spark = VFX_STAT.hits = 0;
          VFX_STAT.impact = VFX_STAT.peakImpact = 0;
          VFX_STAT.drawn = VFX_STAT.frameMax = VFX_STAT.impactFrameMax = 0; VFX_STAT.alphaMin = 1;
          VFX_STAT.lunge = VFX_STAT.lungeMax = VFX_STAT.lastLunge = VFX_STAT.lungeBlocked = 0;
          VFX_POPUP.at.length = 0; VFX_POPUP.skipped = VFX_POPUP.peak = VFX_POPUP.textSkipped = 0;
          for (const tk in VFX_POPUP.textAt) delete VFX_POPUP.textAt[tk];
          VFX_BUBBLE.n = 0; VFX_BUBBLE.skipped = VFX_BUBBLE.peak = VFX_BUBBLE.lifted = 0;
          VFX_STAT.peakArc = VFX_STAT.peakLine = VFX_STAT.peakSpark = 0; return true; }
      };
    }
