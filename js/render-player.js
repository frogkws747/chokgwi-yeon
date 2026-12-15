/* =========================================================================
 * 착귀갑사-연  js/render-player.js
 * 원근(depth)·회피 잔상·플레이어 그리기
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (16개) ---
   townDepth, FIELD_DEPTH_TOP, FIELD_DEPTH_BOTTOM, FIELD_DEPTH_MIN, FIELD_DEPTH_MAX, FIELD_DEPTH_JEONLA_V
   FIELD_DEPTH_JEONLA_KNEE, FIELD_DEPTH_JEONLA_V2, FIELD_DEPTH_JEONLA_KNEE2, fieldDepth, zoneDepth, dodgeFrameIdx
   CAVE2_DEPTH_STAIR, CAVE2_DEPTH_Y0, CAVE2_DEPTH_Y1
   DODGE_GHOST_CACHE, dodgeGhostFrame, drawDodgeGhost, drawCastCutinShade, drawPlayer
   ------------------------------------ */
    function townDepth(y) {
      if (!state || state.zoneType !== "town") return 1;
      const span = Math.max(1, bandBottom() - bandTop());
      // [v61.1] 문 앞 마당(360) 0.68 ~ 화면 앞 돌길(562) 1.04.
      //   마당 안에 서 있는 주민(y 330~352)은 같은 기울기로 조금 더 줄어들되
      //   0.60 아래로는 내려가지 않는다 — 집 문·처마와 비율이 맞는 선.
      const t = (Number(y) - bandTop()) / span;
      return Math.max(0.60, Math.min(1.04, 0.68 + 0.36 * t));
    }

    // ═══════════════════════════════════════════════════════════════════════
    // [v62.1] 🏞️ 필드 Y축 원근 — 마을과 같은 방식으로, y 가 위(깊이)로 갈수록 작아진다.
    //   필드 걷기 띠(실측)가 200(맨 뒤)~516(맨 앞)이라 그 사이를 0.74 ~ 1.06 으로 편다.
    //   값은 x 와 무관하게 y 만으로 정한다 — 같은 y 에 선 둘은 늘 같은 크기여야 한다.
    // ═══════════════════════════════════════════════════════════════════════
    const FIELD_DEPTH_TOP = 200;      // 띠 맨 뒤(가장 작은 y)
    const FIELD_DEPTH_BOTTOM = 516;   // 띠 맨 앞
    const FIELD_DEPTH_MIN = 0.74;
    const FIELD_DEPTH_MAX = 1.06;
    // [v62.2] 전라도는 돌계단 꼭대기(130 부근)까지 걸어 올라가므로 그 위에서도
    //   원근이 꺾이지 않고 이어져 0.60 까지 작아진다 (200 → 0.74 · 150 → 0.63 · 130 → 0.60)
    const FIELD_DEPTH_JEONLA_V = 0.60;
    const FIELD_DEPTH_JEONLA_KNEE = 70;    // 200 ~ 130 구간
    // [v62.3] 계단 위에 또 계단이 있는 곳(ent 산문 윗계단·mid 마애불 윗마당 y 94)까지
    //   올라가므로 130 아래로도 원근이 끊기지 않고 이어져 70 에서 0.48 이 된다.
    //   사용자: "계단위로 계단이더있는데는못가더라고??"
    const FIELD_DEPTH_JEONLA_V2 = 0.48;
    const FIELD_DEPTH_JEONLA_KNEE2 = 130;
    // ═══════════════════════════════════════════════════════════════════════
    // [v63.7] ⛰️ 산적 소굴 전용 원근 — 계단 위(245)에서 마당(348)까지를 넓게 펼친다.
    //   계단 상단 y≈248 에서 **0.52** 로 작게 보이고, 한 걸음씩 내려오며 커져
    //   마당에 도착하는 y≈348 에서는 평소 전투 크기(0.89)가 된다. 그 아래는 기존 곡선 그대로.
    //   ※ 타 구역·타 막의 배율은 절대 건드리지 않는다 (이 방에서만 적용).
    // ═══════════════════════════════════════════════════════════════════════
    const CAVE2_DEPTH_STAIR = 0.52;    // 계단 상단(제단 앞)에서의 배율
    const CAVE2_DEPTH_Y0 = 248;        // 계단 상단 y
    const CAVE2_DEPTH_Y1 = 348;        // 마당 도착 y (여기서부터 기존 곡선)
    function fieldDepth(y) {
      if (!state || state.zoneType !== "stage") return 1;
      const yv = Number(y) || 0;
      const t = (yv - FIELD_DEPTH_TOP) / (FIELD_DEPTH_BOTTOM - FIELD_DEPTH_TOP);
      const k = Math.max(0, Math.min(1, t));
      let d = FIELD_DEPTH_MIN + (FIELD_DEPTH_MAX - FIELD_DEPTH_MIN) * k;
      // [v63.7] 산적 소굴 — 계단 구간만 따로 편다 (끝값은 위 기본 곡선과 정확히 이어진다)
      if (isCave2Room()) {
        if (yv <= CAVE2_DEPTH_Y0) return CAVE2_DEPTH_STAIR;
        if (yv < CAVE2_DEPTH_Y1) {
          const u = (yv - CAVE2_DEPTH_Y0) / (CAVE2_DEPTH_Y1 - CAVE2_DEPTH_Y0);
          const dEnd = FIELD_DEPTH_MIN + (FIELD_DEPTH_MAX - FIELD_DEPTH_MIN) *
            ((CAVE2_DEPTH_Y1 - FIELD_DEPTH_TOP) / (FIELD_DEPTH_BOTTOM - FIELD_DEPTH_TOP));
          return +(CAVE2_DEPTH_STAIR + (dEnd - CAVE2_DEPTH_STAIR) * Math.pow(u, 0.72)).toFixed(4);
        }
      }
      if ((state.doIndex | 0) === 0 && yv < FIELD_DEPTH_TOP) {
        if (yv >= FIELD_DEPTH_JEONLA_KNEE2) {
          const u = Math.max(0, Math.min(1, (FIELD_DEPTH_TOP - yv) / FIELD_DEPTH_JEONLA_KNEE));
          d = FIELD_DEPTH_MIN - (FIELD_DEPTH_MIN - FIELD_DEPTH_JEONLA_V) * Math.pow(u, 0.6);
        } else {
          const u2 = Math.max(0, Math.min(1, (FIELD_DEPTH_JEONLA_KNEE2 - yv) / 60));
          d = FIELD_DEPTH_JEONLA_V - (FIELD_DEPTH_JEONLA_V - FIELD_DEPTH_JEONLA_V2) * Math.pow(u2, 0.6);
        }
      }
      return +d.toFixed(4);
    }
    // 마을·필드 공통 — 그리는 쪽은 늘 이 값을 쓴다
    function zoneDepth(y) {
      if (!state) return 1;
      return state.zoneType === "town" ? townDepth(y) : fieldDepth(y);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // [v63.2] 🌀 회피 그림자 잔상 — 회피 6컷을 '어두운 먹빛·남빛' 실루엣으로 굽는다.
    //   몸(본체)이 그리는 컷과 잔상 컷이 어긋나지 않도록, 둘 다 진행도 하나에서 뽑는다.
    // ═══════════════════════════════════════════════════════════════════════
    function dodgeFrameIdx() {
      const live = Math.max(0, Math.min(DODGE_TIME, player.dodgeTimer || 0));
      const p = 1 - live / DODGE_TIME;                       // 0(출발) → 1(착지)
      return Math.max(0, Math.min(DODGE_FRAMES - 1, Math.floor(p * DODGE_FRAMES)));
    }
    const DODGE_GHOST_CACHE = new Map();                     // "kc_dodge#3" → tinted canvas
    function dodgeGhostFrame(sheetKey, frameIdx) {
      const key = sheetKey + "#" + frameIdx;
      if (DODGE_GHOST_CACHE.has(key)) return DODGE_GHOST_CACHE.get(key);
      let res = null;
      try {
        const cfg = EMBEDDED_SPRITES[sheetKey], entry = spriteCache[sheetKey];
        if (cfg && entry && entry.ready && entry.img && typeof document !== "undefined") {
          const boxes = charFrameBoxes(sheetKey, cfg, entry);
          const b = boxes && boxes[frameIdx];
          if (b) {
            const sc = heroFrameScale(sheetKey, cfg, frameIdx);
            const cv = document.createElement("canvas");
            cv.width = Math.max(1, Math.round(b.w * sc));
            cv.height = Math.max(1, Math.round(b.h * sc));
            const c = cv.getContext("2d");
            if (c) {
              c.imageSmoothingEnabled = true;
              if ("imageSmoothingQuality" in c) c.imageSmoothingQuality = "high";
              const gpx = cfg.px || 1;
              c.drawImage(entry.img,
                (b.sx != null) ? b.sx * gpx : (frameIdx % cfg.cols) * cfg.frameW + b.x,
                (b.sy != null) ? b.sy * gpx : Math.floor(frameIdx / cfg.cols) * cfg.frameH + b.y,
                b.w * gpx, b.h * gpx,
                0, 0, cv.width, cv.height);
              // 형태는 그대로 두고 색만 먹빛 → 남빛으로 덮는다(안쪽 결이 살아 있다)
              c.globalCompositeOperation = "source-atop";
              c.fillStyle = "rgba(17, 24, 39, 0.80)";
              c.fillRect(0, 0, cv.width, cv.height);
              c.fillStyle = "rgba(30, 27, 75, 0.34)";
              c.fillRect(0, 0, cv.width, cv.height);
              c.globalCompositeOperation = "source-over";
              cv.__bx = b.x; cv.__by = b.y; cv.__sc = sc;
              res = cv;
            }
          }
        }
      } catch (_) { res = null; }
      DODGE_GHOST_CACHE.set(key, res);
      return res;
    }
    // 잔상 한 장 — 본체와 같은 자리 규칙(발끝·좌우 반전·필드 원근)으로 찍는다
    function drawDodgeGhost(img) {
      const cfg = EMBEDDED_SPRITES[img.sheet];
      if (!cfg) return false;
      const fr = dodgeGhostFrame(img.sheet, img.frameIdx | 0);
      if (!fr) return false;
      const sm = zoneDepth(img.y);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, img.alpha));
      ctx.translate(Math.round(img.x), Math.round(img.y - (img.z || 0) + charTuneFoot(img.sheet, "dodge")));
      ctx.scale((img.facing || 1) * sm, sm);
      ctx.imageSmoothingEnabled = Math.abs(sm - 1) > 0.006;
      ctx.drawImage(fr,
        Math.round(-cfg.drawW * fr.__sc / 2 + fr.__bx * fr.__sc),
        Math.round(-cfg.drawH * fr.__sc + cfg.offsetY * fr.__sc + fr.__by * fr.__sc),
        fr.width, fr.height);
      ctx.restore();
      return true;
    }

    // ═══════════════════════════════════════════════════════════════════════
    // [v63.8] 🎬 3/4 시점 시전 시트 격리 — 강찬이 주문을 외우는 1초 동안(kangchan_cast)
    //   화면을 살짝 눌러 어둡게 하고 위아래에 검은 띠를 넣는다. 이 시트만 정면 3/4 각도라
    //   옆모습 전투 컷 사이에 섞이면 어색했는데, 이제 '컷인' 한 장면으로 읽힌다.
    //   0.18초 페이드 인 → 유지 → 마지막 0.28초 페이드 아웃. 띠는 밀려 들어오고 빠진다.
    // ═══════════════════════════════════════════════════════════════════════
    function drawCastCutinShade(x, y, s) {
      if (typeof YIGI === "undefined" || typeof yigi === "undefined") return;
      const passed = Math.max(0, YIGI.castTime - yigi.cast);         // 경과(초)
      const k = Math.min(1, passed / 0.18) * Math.min(1, Math.max(0, yigi.cast) / 0.28);
      if (k <= 0.01) return;
      // 화면 좌표 — drawPlayer 는 카메라 변환 안에서 그리므로 cameraX/Y 만큼 되돌려 잡는다
      const cx = state.cameraX, cy = state.cameraY, W = canvas.width, H = canvas.height;
      const bar = Math.round(92 * Math.min(1, k * 1.2));             // 위아래 검은 띠가 밀려 들어온다(HUD 아래까지)
      ctx.save();
      // 1) 화면 전체를 살짝 눌러 일반 전투 컷과 분리
      ctx.fillStyle = "rgba(6,9,18," + (0.36 * k).toFixed(3) + ")";
      ctx.fillRect(cx, cy, W, H);
      // 2) 위·아래 띠 — 컷인 프레임 (가장자리가 곧은 것이 이 연출의 문법이다)
      if (bar > 0) {
        ctx.fillStyle = "rgba(4,6,12," + (0.88 * k).toFixed(3) + ")";
        ctx.fillRect(cx, cy, W, bar);
        ctx.fillRect(cx, cy + H - bar, W, bar);
        // 금빛 테 — 어두운 밤 배경에서도 '컷인'임이 읽히게 (게임 UI 의 금테와 같은 색)
        ctx.fillStyle = "rgba(251,191,36," + (0.42 * k).toFixed(3) + ")";
        ctx.fillRect(cx, cy + bar - 1, W, 1);
        ctx.fillRect(cx, cy + H - bar, W, 1);
      }
      ctx.restore();
    }

    function drawPlayer() {
      // [v60.0] 주인공 몸집 × 마을 원근 배율 (그림자·오라·게이지도 같은 값으로)
      const heroDep = zoneDepth(player.y);   // [v62.1] 필드에서도 위로 갈수록 작아진다
      if (typeof window !== "undefined" && window.__v621) window.__v621._pd = heroDep;
      const pS = HERO_S * heroDep;
      // 잔상 그리기 (본체 애니메이션 타이머를 건드리지 않고 fixedFrameIdx로 렌더)
      player.afterimages.forEach((img) => {
        // [v63.2] 🌀 회피 그림자 잔상 — 구워 둔 먹빛 컷을 찍는다(본체 시트를 건드리지 않는다)
        if (img.ink && drawDodgeGhost(img)) return;
        const ok = drawSpriteFrameAt(
          img.char || state.activeChar,
          img.x, img.y, img.z, img.facing,
          false, false, false, img.color, Math.max(0, img.alpha * 0.55),
          null, null, img.frameIdx ?? 50, false, false, zoneDepth(img.y)
        );
        if (!ok) {
          drawCharacterSilhouette(img.x, img.y, img.z, img.facing, img.char, 0, false, img.color, Math.max(0, img.alpha * 0.55));
        }
      });

      const py = player.y - player.z;
      const stride = player.isMoving ? Math.sin(state.animTime * 15) * 11 : 0;
      // [v63.8] 🕯️ 바닥 그림자 — 적·NPC 와 같은 공통 타원(drawGroundShadow)으로 통일.
      //   원근(pS)에 따라 커지고, 점프(z)하면 작고 옅어진다.
      drawGroundShadow(player.x, player.y, 26 * pS, 9 * pS, player.z, 0.45);

      // [v36] 달리기 흙먼지 — 발밑에서 뒤로 흩날린다
      player.dust.forEach((d) => {
        const a = Math.max(0, d.life / d.maxLife);
        ctx.fillStyle = `rgba(226, 210, 178, ${(a * 0.62).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(150, 128, 96, ${(a * 0.22).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(d.x, d.y + d.r * 0.25, d.r * 0.62, 0, Math.PI * 2); ctx.fill();
      });

      ctx.save();

      // [v42] 이기어검술 시전 중에는 전용 '주문 외우기' 시트를 재생한다
      const castingSeal = player.castTimer > 0 && state.activeChar === "kangchan" &&
        player.knockdownTimer <= 0 && player.hurtTimer <= 0;
      // [v63.8] 🎬 3/4 시점 시전 시트는 어두워지는 컷인으로 격리한다(일반 전투 컷과 섞이지 않게)
      if (castingSeal) drawCastCutinShade(player.x, player.y, pS);
      const drewSprite = castingSeal
        ? drawKangchanCastSprite(player.x, player.y, player.z, player.facing, YIGI.castTime - yigi.cast)
        : drawSpriteFrameAt(
          state.activeChar,
          player.x, player.y, player.z, player.facing,
          player.isMoving, player.attackTimer > 0, player.skillActiveTimer > 0,
          player.skillColor, 1.0, player.attackKind, player.skillId, null,
          player.knockdownTimer > 0, player.hurtTimer > 0, heroDep
        );

      if (!drewSprite) {
        drawCharacterSilhouette(
          player.x, player.y, player.z, player.facing, state.activeChar, stride,
          player.skillActiveTimer > 0, player.skillColor, 1.0
        );
      }

      // [v36] 반격 태세 — 파란/금빛 테두리 + 정면 방패 막기 궤적
      if (player.parryTimer > 0 || player.parryFlashTimer > 0) {
        const flash = player.parryFlashTimer > 0;
        const pulse = 0.5 + 0.5 * Math.sin(state.animTime * 20);
        const a = flash ? 0.95 : 0.45 + 0.35 * pulse;
        const cx = player.x, cy = player.y - player.z - 50 * pS;      // [v60.0]
        ctx.save();
        ctx.strokeStyle = `rgba(103, 232, 249, ${a.toFixed(2)})`;
        ctx.lineWidth = flash ? 4.5 : 3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, (38 + (flash ? 30 : 0)) * pS, (54 + (flash ? 34 : 0)) * pS, 0, 0, Math.PI * 2);   // [v60.0]
        ctx.stroke();
        ctx.strokeStyle = `rgba(253, 224, 71, ${(a * 0.9).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, (28 + (flash ? 24 : 0)) * pS, (42 + (flash ? 28 : 0)) * pS, 0, 0, Math.PI * 2);   // [v60.0]
        ctx.stroke();
        // 정면으로 세운 방패 궤적
        const sx = player.x + player.facing * 12;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(a * 0.9).toFixed(2)})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(sx, cy, 36 * pS, player.facing > 0 ? -1.15 : Math.PI - 1.15, player.facing > 0 ? 1.15 : Math.PI + 1.15);   // [v60.0]
        ctx.stroke();
        ctx.restore();
      }

      // [v25] 공격 모으기 오라 + 발밑 게이지 — 0.38초가 차면 발동 가능 색으로 바뀐다
      if (player.isCharging) {
        const t = Math.min(1, player.chargeTime / CHARGE_THRESHOLD);
        const ready = player.chargeTime >= CHARGE_THRESHOLD;
        const pulse = 0.5 + 0.5 * Math.sin(state.animTime * 14);
        const isKc = state.activeChar === "kangchan";
        const ringCol = isKc ? "253, 224, 71" : "192, 132, 252";
        const fillCol = isKc ? "253, 224, 71" : "168, 85, 247";
        // 발밑 게이지 바
        const gw = 46, gh = 6;
        ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
        ctx.fillRect(player.x - gw / 2 - 1.5, player.y + 5, gw + 3, gh + 3);
        ctx.fillStyle = ready ? `rgba(254, 240, 138, ${0.85 + pulse * 0.15})` : `rgba(${fillCol}, 0.85)`;
        ctx.fillRect(player.x - gw / 2, player.y + 6.5, gw * t, gh);
        // 기 모으는 링
        ctx.strokeStyle = `rgba(${ringCol}, ${(ready ? 0.5 + pulse * 0.45 : 0.22 + t * 0.38).toFixed(2)})`;
        ctx.lineWidth = ready ? 3.5 : 2;
        ctx.beginPath();
        ctx.ellipse(player.x, player.y - 4, (30 + t * 14 + pulse * 3) * pS, (12 + t * 5) * pS, 0, 0, Math.PI * 2);   // [v60.0]
        ctx.stroke();
        if (ready) {
          ctx.fillStyle = `rgba(${ringCol}, 0.9)`;
          for (let i = 0; i < 6; i++) {
            const a = state.animTime * 3.4 + i * 1.047;
            ctx.beginPath();
            ctx.arc(player.x + Math.cos(a) * 33 * pS, player.y - 42 * pS + Math.sin(a) * 19 * pS, 2.3 * pS, 0, Math.PI * 2);   // [v60.0]
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }

