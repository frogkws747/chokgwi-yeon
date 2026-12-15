/* =========================================================================
 * 착귀갑사-연  js/render-enemy.js
 * 적 스프라이트 그리기·적 탄막·검기/베기 이펙트
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (18개) ---
   drawSpeechBubble, enemySpriteKey, enemyStandoff, enemyReach, enemySpriteScale, enemyAnimPick, drawEnemySprite
   drawEnemyShots, charHeadTop, drawEnemy, fxSlashSheet, drawSlashCell, drawCrescentSlash
   drawSwordWave, drawHairpin, RENDER_POOL, RENDER_ORDER, RK_PROP, drawWalkBoundsDebug
   ------------------------------------ */
    function drawSpeechBubble(x, y, text, isBoss) {
      ctx.save();
      ctx.font = "bold 12px 'Malgun Gothic', sans-serif";
      const textW = ctx.measureText(text).width;
      const boxW = textW + 22;
      const boxH = 26;
      const bx = x - boxW / 2;
      const by = y - boxH;

      ctx.fillStyle = isBoss ? "rgba(46, 16, 101, 0.94)" : "rgba(255, 251, 235, 0.95)";
      ctx.strokeStyle = isBoss ? "#e879f9" : "#92400e";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 8);
      ctx.fill(); ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x - 5, by + boxH); ctx.lineTo(x + 5, by + boxH); ctx.lineTo(x, by + boxH + 7);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = isBoss ? "#fae8ff" : "#1c1917";
      ctx.textAlign = "center";
      ctx.fillText(text, x, by + 17);
      ctx.restore();
    }

    function enemySpriteKey(e) {
      return e.spriteKind || e.kind;
    }

    // [v28] 악귀 도트는 몸집이 커서 조금 더 멀리서 멈추고 그만큼 더 멀리까지 닿는다
    function enemyStandoff(e) {
      const cfg = EMBEDDED_SPRITES[enemySpriteKey(e)];
      const base = (!cfg || !cfg.ghoul) ? (e.isBoss ? 72 : 54)
        : e.kind === "geoshin" ? 94 : e.kind === "imugi" ? 88 : 78;
      return Math.round(base * HIT_S);      // [v59.0] 몸집 1.5배에 맞춰 붙는 거리 확대
    }

    function enemyReach(e) {
      const cfg = EMBEDDED_SPRITES[enemySpriteKey(e)];
      const base = e.isBoss ? 96 : 74;
      let r = base;
      if (cfg && cfg.ghoul) {
        if (e.kind === "geoshin") r = Math.max(base, 118);
        else if (e.kind === "imugi") r = Math.max(base, 106);
        else r = Math.max(base, 98);
      }
      return Math.round(r * HIT_S);          // [v59.0] 커진 몸집만큼 팔이 닿는 거리
    }

    function enemySpriteScale(e, cfg) {
      // [v28] 악귀 시트는 아틀라스 자체가 목표 크기라 배율 1.0, 보스만 크게
      if (cfg && cfg.ghoul) return e.isBoss ? (cfg.bossScale || 1.3) : 1.0;
      // [v63.0] 새 산적 시트는 몸 높이 100px(옛 164×138 시트의 몸통과 같은 크기) → 배율은 그대로
      if (e.kind === "bandit_boss") return 1.38;
      if (e.kind === "bandit_axe") return 1.28;
      if (e.kind && e.kind.startsWith("bandit_")) return 1.22;
      return 1.0;
    }
    // [v63.8] 🎞️ 적의 지금 동작 — 그리기와 피통·머리위치·튜닝표가 **같은 값**을 보도록 한 곳에서 고른다.
    function enemyAnimPick(e) {
      if (e.knockdownTimer > 0) return { key: "knockdown", progress: 1 - Math.max(0, e.knockdownTimer) / 0.95 };
      if (e.hurtTimer > 0) return { key: "hurt", progress: 1 - Math.max(0, e.hurtTimer) / (e.hurtMax || 0.22) };
      if (e.specialTimer > 0) return { key: "special", progress: 1 - Math.max(0, e.specialTimer) / (e.specialMax || 0.9) };
      if (e.attackTelegraph > 0) return { key: "attack", progress: 1 - Math.max(0, e.attackTelegraph) / (e.teleMax || (e.isRanged ? 0.55 : 0.46)) };
      if (e.isMoving) return { key: "walk", progress: null };
      return { key: "idle", progress: null };
    }

    function drawEnemySprite(e, bossMul, depth, pick) {
      const cfg = EMBEDDED_SPRITES[enemySpriteKey(e)];
      const entry = spriteCache[enemySpriteKey(e)];
      if (!cfg || !entry || !entry.ready || !entry.img) return false;
      const now = state.animTime;
      const pk = pick || enemyAnimPick(e);
      const key = pk.key;
      const progress = pk.progress;
      const anim = cfg.anims[key] || cfg.anims.idle;
      let idx;
      if (progress === null || anim.indices.length === 1) {
        const step = Math.floor(now * anim.fps + (e.animPhase || 0));
        idx = anim.loop ? step % anim.indices.length : Math.min(anim.indices.length - 1, step);
      } else {
        idx = Math.min(anim.indices.length - 1, Math.floor(progress * anim.indices.length));
      }
      const frame = anim.indices[idx] || 0;
      const col = frame % cfg.cols;
      const row = Math.floor(frame / cfg.cols);
      e.__drawnFrame = frame;                              // [v59.0] 피통을 머리 위에 놓을 때 쓴다
      // [v59.0] 보스 배율 × 1.5배 — 굽는 배율과 그리는 배율을 한 값으로 맞춘다
      // [v63.3] 원근 눈금까지 굽는 배율에 넣는다 — 그릴 때 다시 줄이면 또 뭉개진다
      const edq = depthQuant(depth || 1);
      // [v63.8] 🎛️ 튜닝표의 배율을 **굽는 값 안에** 한 번만 곱한다(그리기에서 또 곱하지 않는다)
      const tuneSc = charTuneScale(enemySpriteKey(e), key);
      const enemyScale = enemySpriteScale(e, cfg) * (bossMul || 1) * CHAR_S * tuneSc * edq;
      // [v63.3] 시트를 통째로 굽으면 눈금이 바뀔 때마다 수십 ms 멈춘다 → 그리는 프레임만 그 자리에서
      const set = charFrameSet(enemySpriteKey(e), cfg, entry, enemyScale, null, true, true);
      let baked = set.frames[frame];                       // [v32] 미리 구워 둔 프레임(알파 경계 크롭·1.5배)
      if (baked === undefined && !set.dropped) baked = bakeCharFrame(set, enemySpriteKey(e), cfg, entry, frame);
      if (baked) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(baked,
          Math.round(-set.w / 2 + baked.__bx * enemyScale),
          Math.round(-set.h + cfg.offsetY * enemyScale + baked.__by * enemyScale),
          baked.width, baked.height);
      } else {
        const dw = cfg.drawW * enemyScale, dh = cfg.drawH * enemyScale;
        const oy = cfg.offsetY * enemyScale;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(
          entry.img,
          col * cfg.frameW, row * cfg.frameH, cfg.frameW, cfg.frameH,
          -set.w / 2, -set.h + oy, set.w, set.h
        );
      }
      return true;
    }

    function drawEnemyShots() {
      const cfg = EMBEDDED_SPRITES.bandit_bow;
      const entry = spriteCache.bandit_bow;
      enemyShots.forEach((sh) => {
        // [v45] 여우구슬 — 화살 시트 대신 보랏빛 구슬로 그린다
        if (sh.orb) {
          ctx.save();
          ctx.translate(sh.x, sh.y - 4);
          ctx.globalAlpha = 0.32; ctx.fillStyle = "#a78bfa";
          ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 0.82; ctx.fillStyle = "#ddd6fe";
          ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1; ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          return;
        }
        ctx.save();
        ctx.translate(sh.x, sh.y - 24);
        ctx.rotate(Math.atan2(sh.vy, sh.vx));
        if (entry && entry.ready) {
          const aw = (cfg.arrowW || 84) * 1.25, ah = (cfg.arrowH || 20) * 1.25;
          const cell = cfg.anims.arrow.indices[0];
          const col = cell % cfg.cols, row = Math.floor(cell / cfg.cols);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(entry.img, col * cfg.frameW, row * cfg.frameH, cfg.frameW, cfg.frameH,
            -aw / 2, -ah / 2, aw, ah);
        } else {
          ctx.strokeStyle = "#93c5fd"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.stroke();
        }
        ctx.restore();
      });
    }

    // [v59.0] 발밑에서 머리끝까지 — 알파 경계를 재 두었으니 피통·이름표가 머리 바로 위에 온다
    function charHeadTop(key, frame, cfg, scale) {
      const boxes = CHAR_BBOX_CACHE.get(key);
      const b = boxes && boxes[frame];
      const topPad = b ? b.y : 0;
      return (cfg.drawH - (cfg.offsetY || 0) - topPad) * scale;
    }

    function drawEnemy(e) {
      const ey = e.y - e.z;
      const eCfg = EMBEDDED_SPRITES[enemySpriteKey(e)];
      const isGhoul = !!(eCfg && eCfg.ghoul);
      // 악귀 도트 보스는 시트 안에서 이미 큰 몸이라 바깥 배율을 쓰지 않는다
      // [v59.0] 여기에 캐릭터 공통 1.5배를 합쳐 그림자·오라·피통 위치를 한 값으로 맞춘다
      const bossMul = (e.isBoss && !isGhoul) ? 1.55 : 1.0;
      const ed = zoneDepth(e.y);                     // [v62.1] 필드 Y축 원근
      // [v63.8] 화면에 실제로 찍히는 적 원근 = depthQuant(ed) × ed (굽기 눈금 × 그리기 변환).
      //   그림 크기는 v63.7 그대로 두고, 그림자·피통 높이만 이 값(edz)에 맞춰 발끝·머리에 붙인다.
      const edz = depthQuant(ed) * ed;
      const scale = bossMul * CHAR_S * edz;
      // [v63.8] 🎛️ 튜닝표 — 이번 프레임 동작의 발높이·좌우반전
      const pick = enemyAnimPick(e);
      const tuneKey = enemySpriteKey(e);
      const tuneFoot = charTuneFoot(tuneKey, pick.key);
      const tuneFlip = charTuneFlip(tuneKey, pick.key);
      // [v63.8] 🕯️ 바닥 그림자 — 플레이어·NPC 와 같은 공통 타원. 원근·점프 높이에 반응
      drawGroundShadow(e.x, e.y, 24 * scale, 8 * scale, e.z, 0.45);

      const spriteKind = !!eCfg;
      const walkBob = (!spriteKind && e.knockdownTimer <= 0 && e.hurtTimer <= 0 && e.stunTimer <= 0) ? Math.abs(Math.sin(state.animTime * 9 + e.x * 0.05)) * 3 : 0;
      const legSwing = (e.knockdownTimer <= 0 && e.hurtTimer <= 0) ? Math.sin(state.animTime * 9 + e.x * 0.05) * 6 : 0;

      ctx.save();
      // [v63.10] 👊 적 경련(Hit-Shake) — 히트스톱이 걸린 동안 맞은 적만 제자리에서 좌우 3~5px 진동
      let hitShakeX = 0;
      if ((e.hitstop || 0) > 0 && (e.hitShakeAmp || 0) > 0) {
        hitShakeX = Math.round(Math.sin((state.animTime - (e.hitShakeAt || 0)) * 68 + (e.hitShakeSeed || 0)) * e.hitShakeAmp);
      }
      ctx.translate(e.x + hitShakeX, ey - walkBob + tuneFoot);
      if (!spriteKind) {
        if (e.knockdownTimer > 0) ctx.rotate(e.facing > 0 ? Math.PI / 2.2 : -Math.PI / 2.2);
        else if (e.hurtTimer > 0) ctx.rotate(-e.facing * 0.16);
      } else if (isGhoul || (eCfg && eCfg.banditFall)) {
        // [v28] 악귀 도트는 다운 시 발끝을 축으로 쓰러진다 · [v63.0] 새 산적 시트도 같은 방식
        if (e.knockdownTimer > 0) {
          const kd = Math.min(1, 1 - Math.max(0, e.knockdownTimer) / 0.95);
          ctx.rotate(-e.facing * 1.15 * kd);
        } else if (e.hurtTimer > 0) {
          ctx.rotate(-e.facing * 0.10);
        }
      }
      // [v45] mirror 시트(구미호)는 facing 과 한 번 더 곱해 방향을 맞춘다
      // [v59.0] 배율은 스프라이트 그리기 쪽에서 곱한다(베이크한 그림을 1:1 로 찍기 위해)
      // [v63.8] 튜닝표 flipX 도 같은 자리에서 XOR 로 합친다
      ctx.scale(e.facing * (eCfg && eCfg.mirror ? -1 : 1) * (tuneFlip ? -1 : 1), 1);
      // [v63.7 화면 보존] 적 그림에는 여기서 ed 가 한 번 더 걸린다 — 굽는 배율(enemyScale)에도
      //   원근 눈금이 들어 있어 화면상 원근은 edz = depthQuant(ed) × ed 다. v63.8 은 이 그림 크기를
      //   그대로 두고(특히 cave2 두목 계단 하강), 그림자·피통만 같은 edz 로 맞춰 정렬을 고쳤다.
      ctx.scale(ed, ed);                              // [v62.1] 뒤에 선 몹은 작게

      if (e.isBoss || e.isMidBoss) {   // [v63.1] 중간보스도 같은 보라 오라
        const pulse = 1 + Math.sin(state.animTime * 7) * 0.08;
        ctx.strokeStyle = e.attackTelegraph > 0 ? "rgba(239,68,68,0.85)" : "rgba(192,132,252,0.45)";
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(0, -34 * CHAR_S, 28 * CHAR_S * pulse, 40 * CHAR_S * pulse, 0, 0, Math.PI * 2); ctx.stroke();
      }

      const drewSprite = drawEnemySprite(e, bossMul, ed, pick);
      // [v63.10] ✨ 피격 플래시 — 적중 직후 40~60ms, 같은 구운 프레임을 'lighter' 로 한 번 더 찍는다.
      //   (새 오프스크린 캔버스를 만들지 않는 경량 합성 — 모바일 GC·메모리 부담 없음)
      if (drewSprite && (e.hitFlash || 0) > 0) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.min(0.85, (e.hitFlash / (e.hitFlashMax || 0.05)) * 0.85);
        drawEnemySprite(e, bossMul, ed, pick);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
      if (!drewSprite) {
      ctx.scale(CHAR_S, CHAR_S);      // [v59.0] 시트가 없을 때의 도형 몹도 같은 몸집
      
      // 다리
      ctx.fillStyle = "#18181b";
      ctx.fillRect(-9 - legSwing * 0.6, -15, 7, 15);
      ctx.fillRect(2 + legSwing * 0.6, -15, 7, 15);

      // 도포/갑옷 몸통
      ctx.fillStyle = e.isBoss ? "#4c1d95" : (e.isGhost ? (GHOST_BODY[e.kind] || "#27272a") : "#713f12");
      ctx.beginPath();
      ctx.moveTo(-15, -47); ctx.lineTo(15, -47); ctx.lineTo(18, -13); ctx.lineTo(-18, -13);
      ctx.closePath(); ctx.fill();

      // 허리띠 & 어깻죽지
      ctx.fillStyle = e.isBoss ? "#f59e0b" : (e.isGhost ? "#7f1d1d" : "#a16207");
      ctx.fillRect(-15, -31, 30, 4);

      // 얼굴
      ctx.fillStyle = e.isGhost ? (GHOST_FACE[e.kind] || "#cbd5e1") : (e.isBoss ? "#fde68a" : "#eab308");
      ctx.beginPath(); ctx.arc(0, -56, 11, 0, Math.PI * 2); ctx.fill();

      // 눈빛 (공격 예고 시 붉은 안광)
      ctx.fillStyle = e.attackTelegraph > 0 ? "#ef4444" : (e.isGhost ? "#dc2626" : "#1c1917");
      ctx.fillRect(3, -58, 4, 3);

      // 머리 장식 (보스: 투구/관, 창귀: 헝클어진 머리, 산적: 패랭이)
      if (e.isBoss) {
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(-12, -68, 24, 5);
        ctx.beginPath(); ctx.moveTo(-10, -68); ctx.lineTo(-6, -77); ctx.lineTo(0, -68); ctx.lineTo(6, -77); ctx.lineTo(10, -68); ctx.fill();
      } else if (e.isGhost) {
        ctx.fillStyle = "#18181b";
        ctx.beginPath(); ctx.arc(-2, -64, 9, Math.PI, 0); ctx.fill();
      } else {
        ctx.fillStyle = "#78350f";
        ctx.fillRect(-15, -65, 30, 3);
        ctx.fillRect(-7, -72, 14, 7);
      }

      // 무기 (공격 예고 시 위로 치켜듦)
      const atkLift = e.attackTelegraph > 0 ? -18 : 0;
      ctx.strokeStyle = e.isBoss ? "#f0abfc" : (e.isGhost ? "#f87171" : "#e2e8f0");
      ctx.lineWidth = e.isBoss ? 4.5 : 3;
      ctx.beginPath();
      ctx.moveTo(10, -32 + atkLift * 0.4);
      ctx.lineTo(e.isBoss ? 34 : 25, -42 + atkLift);
      ctx.stroke();
      }

      ctx.restore();

      const bw = (e.isMidBoss ? 128 : e.isBoss ? 110 : 44) * edz;   // [v63.1] 중간보스는 조금 넓게
      // [v63.7] 👹 계단을 내려오는 동안에는 피통·이름표를 감춘다 — 마당에 서면 나타난다
      const barHidden = !!(e.introDescent && e.introDescent.phase !== "done");
      const spriteCfg = eCfg;
      // [v59.0] 커진 몸집 위로 피통·이름표가 올라간다
      // [v63.8] 🎛️ 튜닝 배율까지 같은 값으로 — 피통이 머리 위에 정확히 온다
      const spScale = (spriteCfg ? enemySpriteScale(e, spriteCfg) * bossMul * CHAR_S * charTuneScale(tuneKey, pick.key) : CHAR_S) * edz;
      const barY = (e.isBoss && !isGhoul)
        ? ey - Math.round(118 * CHAR_S * edz)
        : ey - (spriteCfg
          ? Math.round(charHeadTop(enemySpriteKey(e), e.__drawnFrame || 0, spriteCfg, spScale)) + Math.round(9 * ed)
          : Math.round(78 * CHAR_S * edz));
      if (!barHidden) {
        ctx.fillStyle = "rgba(0,0,0,0.65)"; ctx.fillRect(e.x - bw / 2, barY, bw, 6);
        ctx.fillStyle = (e.isBoss || e.isMidBoss) ? "#c084fc" : "#ef4444"; ctx.fillRect(e.x - bw / 2, barY, bw * Math.max(0, e.hp / e.maxHp), 6);
      }

      if (e.isBoss) {
        ctx.fillStyle = "#f5d0fe"; ctx.font = "bold 12px 'Malgun Gothic', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(e.name, e.x, barY - 7);
      }

      if (e.speechTimer > 0 && e.speechText) {
        // [v63.10.1] 다수 적 동시 피격 — 한 프레임 2개까지만(보스 예외), 두 번째는 한 칸 위,
        //   주인공 몸통과 걸치면 더 위로 올려 말풍선이 캐릭터를 덮지 않게 한다
        const by = barY - (e.isBoss ? 22 : 10);
        const slot = (typeof vfxBubbleSlot === "function") ? vfxBubbleSlot(e.x, by, e.isBoss) : { dy: 0 };
        if (slot) drawSpeechBubble(e.x, by + slot.dy, e.speechText, e.isBoss);
      }
    }

    // [v25] 금빛 외곽 + 흰 내핵 + 꼬리 잔상의 굵은 반달(초승달) 검기
    // [v31] 검기·참격 시트(124472 0행)의 한 칸을 그대로 그린다
    //   0 대각 베기 · 1 올려 베기 · 2 반달 검기 · 3 십자 · 4 쌍십자 · 5 잔광
    function fxSlashSheet() {
      const ent = EFFECT_CACHE.slashArc;
      const cfg = EFFECT_SPRITES.slashArc;
      if (!ent || !ent.ready || !ent.img || !cfg) return null;
      return { ent, cfg };
    }

    function drawSlashCell(frame, dx, dy, w, facing, alpha, rot) {
      const sheet = fxSlashSheet();
      if (!sheet) return false;
      const { ent, cfg } = sheet;
      const fw = cfg.frameW;
      const fh = cfg.frameH;
      const h = w * (fh / fw);
      const f = Math.max(0, Math.min((cfg.cols || 6) - 1, frame | 0));
      if (!(alpha > 0.01) || !(w > 2)) return false;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.scale(facing || 1, 1);
      if (rot) ctx.rotate(rot);
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(ent.img, f * fw, 0, fw, fh, -w / 2, -h / 2, w, h);
      // 빛 번짐 — 같은 칸을 가산으로 한 번 더
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.min(1, alpha * 0.55);
      ctx.drawImage(ent.img, f * fw, 0, fw, fh, -w / 2, -h / 2, w, h);
      ctx.restore();
      return true;
    }

    // 강찬 차지 — 시트의 반달 검기가 잔상을 끌며 10m를 날아간다
    function drawCrescentSlash(p) {
      const cy = p.y - (p.z || 34);
      const t = Math.max(0, Math.min(1, p.life / (p.maxLife || CHARGE_CRESCENT_LIFE)));
      const gone = 1 - t;                       // 0 → 1
      const size = (p.size || 176) * (0.88 + gone * 0.26);
      const alpha = Math.min(1, 0.55 + t * 0.5);
      ctx.save();
      ctx.translate(p.x, cy);
      ctx.scale(p.facing || 1, 1);
      // 1) 금빛 잔광 — 검기 뒤로 번지는 빛
      for (let i = 3; i >= 1; i--) {
        ctx.globalAlpha = 0.11 * i * alpha;
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 13 - i * 2.6;
        ctx.beginPath(); ctx.arc(-i * 9, 0, size * 0.40, -1.18, 1.18); ctx.stroke();
      }
      // 2) 시트 반달 — 뒤로 갈수록 옅은 잔상 3장
      if (fxSlashSheet()) {
        for (let i = 3; i >= 1; i--) {
          drawSlashCell(2, -i * 30, 0, size * (1 - i * 0.06), 1, alpha * (0.20 - i * 0.045), 0);
        }
        // 3) 본체 — 청백 검기 한 장
        drawSlashCell(2, 0, 0, size, 1, alpha, 0);
      } else {
        // 시트가 없을 때를 위한 코드 반달
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 16;
        ctx.beginPath(); ctx.arc(0, 0, size * 0.40, -1.2, 1.2); ctx.stroke();
      }
      // 4) 흰 심 — 칼날 선명도
      ctx.globalAlpha = alpha * 0.92;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(0, 0, size * 0.31, -1.02, 1.02); ctx.stroke();
      ctx.restore();
    }

    // 각성 패시브 '검기 발산' — 전방으로 날아가는 작은 검기
    function drawSwordWave(p) {
      const cy = p.y - (p.z || 34);
      const t = Math.max(0, Math.min(1, p.life / (p.maxLife || 0.72)));
      const alpha = Math.min(1, 0.55 + t * 0.55);
      const size = 116;
      ctx.save();
      ctx.translate(p.x, cy);
      ctx.scale(p.facing || 1, 1);
      if (fxSlashSheet()) {
        for (let i = 2; i >= 1; i--) drawSlashCell(2, -i * 17, 0, size - i * 10, 1, alpha * (0.18 - i * 0.05), 0);
        drawSlashCell(2, 0, 0, size, 1, alpha, 0);
      } else {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, 30, -1.1, 1.1); ctx.stroke();
      }
      ctx.restore();
    }

    // 금비녀 투사체 — 가는 금빛 침 + 반짝임
    function drawHairpin(p) {
      const cy = p.y - (p.z || 34);
      ctx.save();
      ctx.translate(p.x, cy);
      ctx.scale(p.facing || 1, 1);
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.moveTo(-17, 6); ctx.lineTo(12, -6); ctx.stroke();
      ctx.strokeStyle = "#fffbeb"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-17, 6); ctx.lineTo(12, -6); ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.arc(14, -7, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // [v59.0] y정렬 그리기 풀 — 프레임마다 새 배열·클로저를 만들지 않는다
    const RENDER_POOL = [];
    const RENDER_ORDER = [];
    const RK_PROP = 1, RK_DECOR = 2, RK_CUSTOM = 3, RK_SEAL = 4, RK_NPC = 5, RK_PLAYER = 6, RK_SWORD = 7, RK_ENEMY = 8;

    // [v62.1] 검수용 — 걷기 가능 띠 시각화 (window.__v621.debug = true 일 때만)
    //   빨간 선 = walkTop(x)(물·계곡·절벽·담장 위 차단), 초록 선 = 앞 돌길 끝, 초록 띠 = 걸을 수 있는 땅
    function drawWalkBoundsDebug() {
      if (typeof window === "undefined" || !window.__v621 || !window.__v621.debug) return;
      if (!state || state.zoneType !== "stage") return;
      const t = fieldWalkTable();
      if (!t) return;
      const x0 = Math.max(0, Math.round(state.cameraX) - 40);
      const x1 = Math.min(TUNING.worldW, x0 + canvas.width + 80);
      const topScreen = Math.round(state.cameraY) - 40;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);          // 이 자리는 화면 좌표계 — 월드 좌표를 화면으로 옮긴다
      ctx.translate(-Math.round(state.cameraX), -Math.round(state.cameraY));
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      // 못 가는 땅(물·계곡·폭포·절벽·담장 위) = 붉은 안개
      ctx.beginPath();
      ctx.moveTo(x0, topScreen);
      for (let x = x0; x <= x1; x += 6) ctx.lineTo(x, fieldWalkTopAt(x));
      ctx.lineTo(x1, topScreen);
      ctx.closePath();
      ctx.fillStyle = "rgba(255, 40, 40, 0.22)";
      ctx.fill();
      // 경계선 = 노랑, 앞 돌길 끝 = 초록
      ctx.beginPath();
      for (let x = x0; x <= x1; x += 6) { const y = fieldWalkTopAt(x); if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.strokeStyle = "rgba(255, 236, 0, 1)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0, FIELD_WALK_BOTTOM); ctx.lineTo(x1, FIELD_WALK_BOTTOM);
      ctx.strokeStyle = "rgba(60, 255, 120, 1)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

