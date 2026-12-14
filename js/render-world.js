/* =========================================================================
 * 착귀갑사-연  js/render-world.js
 * 봉인 호랑이·토템·NPC/주민/드롭 그리기·캐릭터 실루엣
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (17개) ---
   TIGER_APPEAR, TIGER_GATHER, TIGER_INFUSE, drawSealTiger, TOTEM_BY_DO, sealTotemIndex
   drawSealNode, FOLK_H_DEFAULT, FOLK_BY_ROLE, folkKeyForNpc, folkHeight, drawFolkNpc
   drawVillagerNpc, npcDrawsOnTop, drawNpc, drawDrops, drawCharacterSilhouette
   ------------------------------------ */
    const TIGER_APPEAR = 1.35;
    const TIGER_GATHER = 1.60;
    const TIGER_INFUSE = 1.50;

    function drawSealTiger(sn) {
      const cfg = EMBEDDED_SPRITES.sanshin_tiger;
      const entry = spriteCache.sanshin_tiger;
      const t = state.animTime;
      const tx = -126, ty = 14;
      // 바닥 그림자 + 봉인 기운 링
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.beginPath(); ctx.ellipse(sn.x + tx, sn.y + ty + 4, 74, 18, 0, 0, Math.PI * 2); ctx.fill();
      const ringA = 0.18 + 0.10 * Math.sin(t * 5);
      ctx.strokeStyle = `rgba(251, 191, 36, ${ringA.toFixed(2)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(sn.x + tx, sn.y + ty + 4, 84, 22, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      if (!cfg || !entry || !entry.ready || !entry.img) return;

      // 봉인이 끝나면 산신 호랑이는 하늘로 돌아간다 (2.2초 페이드아웃)
      let outFade = 0;
      if (sn.status === "sealed") {
        if (!sn.sealedAt) return;
        outFade = (t - sn.sealedAt) / 2.2;
        if (outFade >= 1) return;
      }
      const elapsed = sn.status === "sealed" ? null : (sn.timer || 0);
      let anim = cfg.anims.loop;
      let frame = 0;
      let alpha = 1;
      if (elapsed === null) {
        anim = cfg.anims.loop;
        const step = Math.floor(t * anim.fps);
        frame = anim.indices[step % anim.indices.length];
        alpha = 0.95;
      } else if (elapsed < TIGER_APPEAR) {
        anim = cfg.anims.appear;
        const p = Math.min(1, elapsed / TIGER_APPEAR);
        frame = anim.indices[Math.min(anim.indices.length - 1, Math.floor(p * anim.indices.length))];
        alpha = 0.35 + 0.65 * p;
      } else if (elapsed < TIGER_APPEAR + TIGER_GATHER) {
        anim = cfg.anims.gather;
        const step = Math.floor((elapsed - TIGER_APPEAR) * anim.fps);
        frame = anim.indices[step % anim.indices.length];
      } else if (elapsed < TIGER_APPEAR + TIGER_GATHER + TIGER_INFUSE) {
        anim = cfg.anims.infuse;
        const p = (elapsed - TIGER_APPEAR - TIGER_GATHER) / TIGER_INFUSE;
        frame = anim.indices[Math.min(anim.indices.length - 1, Math.floor(p * anim.indices.length))];
      } else {
        anim = cfg.anims.loop;
        const step = Math.floor((elapsed - TIGER_APPEAR - TIGER_GATHER - TIGER_INFUSE) * anim.fps);
        frame = anim.indices[step % anim.indices.length];
        // 봉인 완료 직전 잔떨림
        if (sn.duration && elapsed > sn.duration - 1.2) alpha = 0.85 + 0.15 * Math.sin(t * 22);
      }

      const col = frame % cfg.cols;
      const row = Math.floor(frame / cfg.cols);
      ctx.save();
      ctx.globalAlpha = alpha * (1 - outFade);
      if (outFade > 0) ctx.translate(0, -outFade * 26);   // 하늘로 떠오르며 사라짐
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        entry.img,
        col * cfg.frameW, row * cfg.frameH, cfg.frameW, cfg.frameH,
        tx - cfg.drawW / 2, ty - cfg.drawH + cfg.offsetY, cfg.drawW, cfg.drawH
      );
      ctx.restore();

      // 기운 집중~주입 동안 입에서 구조물로 흐르는 봉인 기운
      if (elapsed !== null && elapsed >= TIGER_APPEAR) {
        const mx = sn.x + tx + 74, my = sn.y + ty - 46;
        const tgtX = sn.x - 6, tgtY = sn.y - 96;
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 9);
        ctx.strokeStyle = "rgba(253, 224, 71, 0.75)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.quadraticCurveTo((mx + tgtX) / 2, my - 26, tgtX, tgtY);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const k = ((t * 0.9 + i * 0.25) % 1);
          const px = mx + (tgtX - mx) * k;
          const py = my + (tgtY - my) * k - Math.sin(k * Math.PI) * 22;
          ctx.fillStyle = i % 2 ? "#fef08a" : "#7dd3fc";
          ctx.beginPath();
          ctx.arc(px, py, 3.2 - k * 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // [v30] 도(道)마다 다른 탁기 조형물 — 10종 × 4프레임
    const TOTEM_BY_DO = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    function sealTotemIndex(sn) {
      const base = TOTEM_BY_DO[state.doIndex % TOTEM_BY_DO.length];
      return (base + (sn && sn.lockedByBoss ? 5 : 0)) % 10;
    }

    function drawSealNode(sn) {
      ctx.save();
      ctx.translate(sn.x, sn.y);
      ctx.scale(zoneDepth(sn.y), zoneDepth(sn.y));   // [v62.1] 필드 원근
      const t = state.animTime;
      const sealed = sn.status === "sealed";
      const sealing = sn.status === "sealing";

      // 바닥 탁기 / 정화 오라
      ctx.fillStyle = sealed
        ? "rgba(56, 189, 248, 0.22)"
        : (sealing ? "rgba(251, 191, 36, 0.26)" : "rgba(168, 85, 247, 0.28)");
      ctx.beginPath(); ctx.ellipse(0, 4, 70 + Math.sin(t * 4) * 5, 21, 0, 0, Math.PI * 2); ctx.fill();

      // 하늘로 치솟는 은은한 기운
      const beamCol = sealed ? "rgba(56, 189, 248, 0.20)" : "rgba(192, 132, 252, 0.24)";
      const beamG = cachedGrad("sealBeam_" + (sealed ? "blue" : "purple"), () => {
        const g = ctx.createLinearGradient(-34, 0, 34, 0);
        g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.5, beamCol); g.addColorStop(1, "rgba(0,0,0,0)");
        return g;
      });
      ctx.fillStyle = beamG;
      ctx.fillRect(-34, -240, 68, 240);

      // 정화된 뒤에는 조형물 위로 감도는 빛무리
      if (sealed) {
        const a = 0.16 + 0.09 * Math.sin(t * 3);
        ctx.fillStyle = `rgba(125, 211, 252, ${a.toFixed(2)})`;
        ctx.beginPath(); ctx.ellipse(0, -70, 62, 74, 0, 0, Math.PI * 2); ctx.fill();
      }

      // ── 조형물 스프라이트
      const ent = IMG_CACHE.totems;
      if (ent && ent.ready && ent.img) {
        const idx = sealTotemIndex(sn);
        const frames = 4;
        let fi = 0;
        if (!sealed) {
          // 미봉인·봉인 중 = 탁기 뿜는 4프레임 루프 (초당 5프레임)
          fi = Math.floor(t * 5 + idx * 0.7) % frames;
          if (fi < 0) fi += frames;
        }
        const dh = 132;
        const dw = dh * (TOTEM_FW / TOTEM_FH);
        ctx.imageSmoothingEnabled = true;
        // 봉인 완료 — 남은 연기가 정화된 푸른 기운으로 보이도록 색을 돌린다
        if (sealed) ctx.filter = "hue-rotate(155deg) saturate(0.75) brightness(1.06)";
        ctx.drawImage(ent.img, fi * TOTEM_FW, idx * TOTEM_FH, TOTEM_FW, TOTEM_FH, -dw / 2, -dh, dw, dh);
        if (sealed) ctx.filter = "none";
        if (sealed) {
          // 봉인 완료 — 남은 탁기연기를 덮는 옅은 정화 광채
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = 0.18 + 0.08 * Math.sin(t * 4);
          ctx.drawImage(ent.img, 0, idx * TOTEM_FH, TOTEM_FW, TOTEM_FH, -dw / 2, -dh, dw, dh);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = "source-over";
        }
      }

      // 봉인 중일 때: 산신 호랑이 소환
      if (sealing || sealed) drawSealTiger(sn);

      if (sealing) {
        const pct = Math.min(1, sn.timer / sn.duration);
        ctx.fillStyle = "rgba(0,0,0,0.75)";
        ctx.fillRect(-52, -150, 104, 11);
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(-50, -148, 100 * pct, 7);
        ctx.fillStyle = "#fef3c7"; ctx.font = "bold 11px 'Malgun Gothic', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(`🐯 호랑이 봉인 ${Math.floor(pct * 100)}%`, 0, -156);
      } else {
        ctx.fillStyle = sealed ? "#bae6fd" : "#f5d0fe";
        ctx.font = "bold 11px 'Malgun Gothic', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(sealed ? "✨ 봉인 완료" : "⚠ 탁기 조형물 (봉인 필요)", 0, -138);
      }
      ctx.restore();
    }

    // =========================================================================
    // [v61.0] 🧑‍🌾 실사풍 마을 주민 — 사용자가 보낸 두 시트(124822·124823)에서 한 사람씩
    //   보라 크로마키를 정밀하게 뽑아(프린지 0) WebP 로 내장했다. 강찬·새령과 같은 실사
    //   비율로 세우고 마을 Y축 원근(townDepth)을 똑같이 건다. 이름판은 머리 위, 키에 맞춰.
    // =========================================================================
    const FOLK_H_DEFAULT = 200;
    const FOLK_BY_ROLE = {
      jumo: "folk_jumo", medic: "folk_medic", kid: "folk_kid", smith: "folk_smith",
      master: "folk_master", quest: "folk_quest", guard1: "folk_guard1", guard2: "folk_guard2"
    };
    function folkKeyForNpc(npc) {
      if (npc && npc.folk && EMBEDDED_SPRITES[npc.folk]) return npc.folk;
      if (npc && FOLK_BY_ROLE[npc.id] && EMBEDDED_SPRITES[FOLK_BY_ROLE[npc.id]]) return FOLK_BY_ROLE[npc.id];
      // 예전 세이브·에디터가 vRow 로 남긴 주민도 사람 그림으로 — vRow 순환 배정
      const fallback = ["folk_quest", "folk_guard2", "folk_jumo", "folk_medic",
        "folk_master", "folk_smith", "folk_kid", "folk_guard1"];
      const vr = (npc && typeof npc.vRow === "number") ? npc.vRow : 0;
      return fallback[Math.abs(vr) % fallback.length];
    }
    function folkHeight(npc) {
      return (npc && npc.folkH) ? npc.folkH : FOLK_H_DEFAULT;
    }
    function drawFolkNpc(npc) {
      const key = folkKeyForNpc(npc);
      const cfg = EMBEDDED_SPRITES[key];
      const entry = spriteCache[key];
      const x = npc.x;
      const facing = npc.facing || 1;
      const nd = zoneDepth(npc.y);              // [v62.1] 구역 원근 — 뒤(집 앞·산 뒤)는 작게, 화면 앞은 크게
      const want = folkHeight(npc);             // 원근 1.0 기준 화면 키
      const pxH = want * nd;
      drawNpcGroundShadow(x, npc.y, Math.max(7, pxH * 0.125), Math.max(2.4, pxH * 0.042), -1);

      if (entry && entry.ready && cfg) {
        const sc = want / Math.max(1, cfg.drawH);   // 그림 원본 키 → 화면 키
        ctx.save();
        ctx.translate(Math.round(x), Math.round(npc.y));
        ctx.scale(facing * nd, nd);
        drawCharSheetFrame(key, cfg, entry, 0, 1, sc);
        ctx.restore();
        if (typeof window !== "undefined") {
          window.__v61 = window.__v61 || {};
          window.__v61.lastFolk = { key: key, name: npc.name, h: Math.round(pxH), sc: +sc.toFixed(3) };
        }
      } else {
        ctx.save();
        ctx.translate(x, npc.y);
        ctx.fillStyle = npc.color || "#94a3b8";
        ctx.fillRect(-11, -Math.round(pxH * 0.2), 22, Math.round(pxH * 0.2));
        ctx.fillStyle = "#fbd3b0";
        ctx.beginPath(); ctx.arc(0, -Math.round(pxH * 0.24), 9, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      if (npc.id === "quest") {
        ctx.fillStyle = "#fbbf24";
        ctx.font = "bold 16px 'Malgun Gothic', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("!", x, npc.y - Math.round(pxH) - 12);
      }
      // [v44] 얼굴이 붙은 이름판 — 왼쪽 초상화 + 오른쪽 이름
      const hasPic = !!npc.portrait && !!portraitThumbAtlas();
      const plateW = hasPic ? 156 : 132;
      const plateX = x - plateW / 2;
      const plateY = npc.y - Math.round(pxH) - 30;
      ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(plateX, plateY, plateW, 26, 9); ctx.fill(); }
      else ctx.fillRect(plateX, plateY, plateW, 22);
      if (hasPic) drawPortraitBadge(plateX + 3, plateY + 3, 20, npc.portrait);
      ctx.fillStyle = "#fef08a";
      ctx.font = "bold 11px 'Malgun Gothic', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(npc.name, x + (hasPic ? 13 : 0), plateY + 18);
    }
    // 예전 이름 그대로 부르는 곳(vRow 분기)을 위한 얇은 다리
    function drawVillagerNpc(npc) { drawFolkNpc(npc); }

    // [v51] y정렬을 건너뛰고 맨 앞에 그릴 NPC — 요괴에 둘러싸여도 정체·이름표가 보여야 하는 인물
    function npcDrawsOnTop(n) {
      return !!n && (n.id === "captive" || n.id === "egg_assi" || (!!n.eventKey && n.resIdx != null));
    }

    function drawNpc(npc) {
      // [v62.0] 🥀 쓰러진 주민 — 실사풍 누운 몸 20종 아틀라스
      if (npc.fallenIdx !== undefined && npc.fallenIdx !== null) {
        const F = drawFallenSprite(npc);
        let bubble = null;
        const p = npc.fallen || {};
        const seenKey = `fallen_${state.doIndex}_${state.stageIndex}_${Math.round(npc.x)}_${p.key || ""}`;
        if (!progress.fallenSeen[seenKey]) bubble = { text: "살려주시오...", bg: "rgba(185, 28, 28, 0.9)", fg: "#fef2f2" };
        drawResidentPlate(npc, F, 0);
        if (bubble) drawSpeechBubble(npc.x, npc.y - F.h * ((npc.resScale) || 1) * CHAR_S - 26 - 24, bubble.text, bubble.bg, bubble.fg);
        return;
      }
      // [v51] 주민·구출민 16종 아틀라스 — 성별·직업·자세에 맞춰 배정된 그림
      if (npc.resIdx !== undefined && npc.resIdx !== null) {
        const F = drawResidentSprite(npc);
        let bubble = null;
        if (npc.id === "captive") {
          bubble = { text: "살려주시옵소서!", bg: "rgba(190, 24, 93, 0.92)", fg: "#fff1f2" };
        } else if (npc.id === "fallen") {
          const p = npc.fallen || {};
          const seenKey = `fallen_${state.doIndex}_${state.stageIndex}_${Math.round(npc.x)}_${p.key || ""}`;
          if (!progress.fallenSeen[seenKey]) bubble = { text: "살려주시오...", bg: "rgba(185, 28, 28, 0.9)", fg: "#fef2f2" };
        } else if (npc.id === "egg_assi") {
          bubble = { text: "이 길이 맞나...", bg: "rgba(131, 24, 67, 0.88)", fg: "#fce7f3" };
        }
        drawResidentPlate(npc, F, 0);
        // 말풍선은 이름판 위에 — 판에 가리지 않게 마지막에 그린다
        if (bubble) drawSpeechBubble(npc.x, npc.y - F.h * ((npc.resScale) || 1) * CHAR_S - 26 - 24, bubble.text, bubble.bg, bubble.fg);   // [v59.0]
        return;
      }
      if (npc.id === "captive") {
        const bob = Math.sin(state.animTime * 4) * 1.5;
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.beginPath(); ctx.ellipse(npc.x, npc.y, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.translate(npc.x, npc.y + bob);
        ctx.scale(zoneDepth(npc.y), zoneDepth(npc.y));   // [v62.1] 원근
        // 치마 & 저고리
        ctx.fillStyle = "#f472b6";
        ctx.beginPath(); ctx.moveTo(-13, -34); ctx.lineTo(13, -34); ctx.lineTo(18, -4); ctx.lineTo(-18, -4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#fef3c7";
        ctx.fillRect(-10, -48, 20, 15);
        // 머리 & 비녀
        ctx.fillStyle = "#fde68a";
        ctx.beginPath(); ctx.arc(0, -56, 9.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111827";
        ctx.beginPath(); ctx.arc(0, -64, 6, 0, Math.PI * 2); ctx.fill();
        // 도움 요청 말풍선
        ctx.fillStyle = "rgba(190, 24, 93, 0.9)";
        ctx.fillRect(-44, -92, 88, 18);
        ctx.fillStyle = "#fff1f2"; ctx.font = "bold 10px 'Malgun Gothic', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("살려주시옵소서!", 0, -79);
        ctx.restore();
        if (npc.portrait) drawPortraitBadge(npc.x - 15, npc.y - 128, 30, npc.portrait);   // [v44]
        return;
      }
      if (npc.id === "fallen") {
        ctx.save();
        ctx.translate(npc.x, npc.y);
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.beginPath(); ctx.ellipse(0, 4, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
        // 쓰러진 한복 몸통
        ctx.fillStyle = "#475569";
        ctx.beginPath(); ctx.ellipse(-6, -6, 26, 10, -0.08, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(-16, -12, 18, 8);
        // 엎드린 머리 & 상투
        ctx.fillStyle = "#eab38f";
        ctx.beginPath(); ctx.arc(20, -10, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#1e293b";
        ctx.beginPath(); ctx.arc(25, -13, 4.5, 0, Math.PI * 2); ctx.fill();
        // 말풍선 힌트
        const fKey = `${state.doIndex}_${state.stageIndex}`;
        if (!progress.fallenSeen[fKey]) {
          ctx.fillStyle = "rgba(185, 28, 28, 0.85)";
          ctx.fillRect(-34, -38, 68, 17);
          ctx.fillStyle = "#fef2f2"; ctx.font = "bold 10px 'Malgun Gothic', sans-serif"; ctx.textAlign = "center";
          ctx.fillText("살려주시오...", 0, -26);
        }
        ctx.restore();
        if (npc.portrait) drawPortraitBadge(npc.x - 15, npc.y - 70, 30, npc.portrait);   // [v44]
        return;
      }
      if (npc.spriteKind) {
        // [v46] 필드 이벤트 NPC — 몹 시트를 그대로 세우고 얼굴 배지만 얹는다
        const cfg = EMBEDDED_SPRITES[npc.spriteKind];
        const ent = spriteCache[npc.spriteKind];
        drawNpcGroundShadow(npc.x, npc.y, 30 * CHAR_S, 9 * CHAR_S, -1);
        let top = npc.y - Math.round(116 * CHAR_S);
        if (cfg && ent && ent.ready) {
          // [v59.0] 필드 이벤트 NPC — 몹 시트를 1.06 × 1.5배로
          const sc = 1.06 * CHAR_S * zoneDepth(npc.y);   // [v62.1] 필드 원근
          const dw = cfg.drawW * sc, dh = cfg.drawH * sc;
          const set = charFrameSet(npc.spriteKind, cfg, ent, sc);
          const baked = set.frames[0];
          ctx.save();
          ctx.translate(Math.round(npc.x), Math.round(npc.y));
          if (baked) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(baked, Math.round(-dw / 2 + baked.__bx * sc), Math.round(-dh + cfg.offsetY * sc + baked.__by * sc),
              baked.width, baked.height);
          } else {
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(ent.img, 0, 0, cfg.frameW, cfg.frameH, -dw / 2, -dh + cfg.offsetY * sc, dw, dh);
          }
          ctx.restore();
          top = npc.y - dh + cfg.offsetY * sc - 34;
        }
        if (npc.portrait) drawPortraitBadge(npc.x - 15, top, 30, npc.portrait);
        return;
      }
      // [v54] 그림자 전령은 시트 스프라이트로 — 예전 파란 도트 도형은 쓰지 않는다
      if (npc.id === "messenger") {
        drawEnvoyNpc(npc);
        return;
      }
      if (npc.vRow !== undefined) {
        drawVillagerNpc(npc);
        return;
      }
      // [v54] bob 없이 발을 지면에 고정 — 그림자 가운데에 신발이 닿는다
      drawNpcGroundShadow(npc.x, npc.y, 22, 7, -1);

      ctx.save();
      ctx.translate(npc.x, npc.y);
      // 신발/바지
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-10, -14, 8, 14); ctx.fillRect(2, -14, 8, 14);
      // 한복 도포/저고리
      ctx.fillStyle = npc.color;
      ctx.beginPath();
      ctx.moveTo(-14, -46); ctx.lineTo(14, -46); ctx.lineTo(17, -12); ctx.lineTo(-17, -12);
      ctx.closePath(); ctx.fill();
      // 깃 & 허리띠
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath(); ctx.moveTo(-5, -46); ctx.lineTo(0, -37); ctx.lineTo(5, -46); ctx.fill();
      ctx.fillStyle = "#92400e";
      ctx.fillRect(-14, -30, 28, 4);
      // 얼굴
      ctx.fillStyle = "#fbd3b0";
      ctx.beginPath(); ctx.arc(0, -56, 10.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(-4, -57, 2.5, 2.5); ctx.fillRect(2, -57, 2.5, 2.5);
      // 관모 / 비녀 / 갓 (역할별)
      if (npc.id === "quest") {
        // 선비 갓
        ctx.fillStyle = "#111827";
        ctx.fillRect(-17, -65, 34, 3);
        ctx.fillRect(-8, -76, 16, 11);
      } else if (npc.id === "jumak") {
        // 주모 쪽머리 + 비녀
        ctx.fillStyle = "#111827";
        ctx.beginPath(); ctx.arc(0, -64, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-12, -64); ctx.lineTo(12, -64); ctx.stroke();
      } else {
        // 상인/대장장이 상투·건
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-9, -66, 18, 6);
        ctx.fillRect(-4, -71, 8, 5);
      }

      if (npc.id === "quest") {
        ctx.fillStyle = "#fbbf24";
        ctx.font = "bold 16px 'Malgun Gothic', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("!", 0, -98);
      }

      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillRect(-66, -90, 132, 22);
      ctx.fillStyle = "#fef08a"; ctx.font = "bold 11px 'Malgun Gothic', sans-serif"; ctx.textAlign = "center";
      ctx.fillText(npc.name, 0, -75);
      ctx.restore();
      // [v44] 필드 NPC(그림자 전령) 얼굴 배지
      if (npc.portrait) drawPortraitBadge(npc.x - 15, npc.y - 110, 30, npc.portrait);
    }

    function drawDrops() {
      drops.forEach((dr) => {
        const dy = dr.y - dr.z;
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.beginPath(); ctx.ellipse(dr.x, dr.y, 10, 4, 0, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.translate(dr.x, dy - 8);
        if (dr.kind === "yeop") {
          ctx.fillStyle = "#d97706"; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#111"; ctx.fillRect(-2, -2, 4, 4);
        } else if (dr.kind === "jade") {
          ctx.strokeStyle = "#10b981"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.stroke();
        } else if (dr.kind === "silver") {
          ctx.fillStyle = "#e2e8f0"; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
        } else if (dr.kind === "gold") {
          ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = "#ef4444"; ctx.fillRect(-5, -7, 10, 14);
        }
        ctx.restore();
      });
    }

    function drawCharacterSilhouette(x, y, z, facing, charKey, stride, isSkillActive, skillColor, alpha = 1.0) {
      const py = y - z;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, py);
      ctx.scale(facing, 1);

      if (isSkillActive) {
        // 스킬 발동 중: 캐릭터 주변에 불꽃/기운 오라 & 확대 포즈
        const pulse = 1 + Math.sin(state.animTime * 28) * 0.08;
        ctx.strokeStyle = skillColor || "#fbbf24";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -34, 28 * pulse, 40 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = skillColor || "#fbbf24";
        ctx.globalAlpha = alpha * 0.18;
        ctx.beginPath();
        ctx.ellipse(0, -34, 28 * pulse, 40 * pulse, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha;
      }

      if (charKey === "kangchan") {
        const furSpread = isSkillActive ? 25 : 19;
        ctx.fillStyle = "#262b38";
        ctx.fillRect(-6 - stride * 0.7, -15, 9, 15); ctx.fillRect(2 + stride * 0.7, -15, 9, 15);
        ctx.fillStyle = isSkillActive ? "#2a2338" : "#1d222e";
        ctx.fillRect(-14, -46, 28, 32);
        // 어깨 검은 털짐승(스킬 발동 시 털 기운 팽창)
        ctx.fillStyle = "#090a0d";
        ctx.beginPath(); ctx.ellipse(0, -45, furSpread, isSkillActive ? 12 : 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f1c7a3"; ctx.beginPath(); ctx.arc(0, -55, 10.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111318"; ctx.fillRect(-10, -65, 20, 6);
        ctx.strokeStyle = isSkillActive ? (skillColor || "#fde047") : "#e5e7eb";
        ctx.lineWidth = isSkillActive ? 5 : 3.5;
        ctx.beginPath(); ctx.moveTo(8, -32); ctx.lineTo(isSkillActive ? 54 : 24, isSkillActive ? -44 : -38); ctx.stroke();
      } else {
        ctx.fillStyle = "#1e2330";
        ctx.fillRect(-5 - stride * 0.8, -15, 8, 15); ctx.fillRect(2 + stride * 0.8, -15, 8, 15);
        ctx.fillStyle = isSkillActive ? "#1e1b4b" : "#12151f";
        ctx.fillRect(-12, -46, 24, 30);
        ctx.strokeStyle = isSkillActive ? "#fbbf24" : "#ef4444";
        ctx.lineWidth = isSkillActive ? 2.4 : 1.6;
        ctx.strokeRect(-9, -42, 18, 22);
        ctx.fillStyle = "#fbd3b0"; ctx.beginPath(); ctx.arc(0, -54, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(-16, -59); ctx.lineTo(16, -62); ctx.stroke();
        // 쌍소검 궤적 강화
        ctx.strokeStyle = isSkillActive ? (skillColor || "#67e8f9") : "#e0f2fe";
        ctx.lineWidth = isSkillActive ? 4.5 : 3;
        ctx.beginPath();
        ctx.moveTo(6, -33); ctx.lineTo(isSkillActive ? 42 : 28, -43);
        ctx.moveTo(6, -24); ctx.lineTo(isSkillActive ? 40 : 27, -16);
        ctx.stroke();
      }
      ctx.restore();
    }


    // =========================================================================
    // [내장 스프라이트 시트: 강찬 & 새령 프레임 슬라이싱 및 애니메이션 재생]
    // 별도 PNG 파일 없이 단일 HTML 안에 내장되어 바로 실행됩니다.
    // =========================================================================
