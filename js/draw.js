/* =========================================================================
 * 착귀갑사-연  js/draw.js
 * 한 프레임 렌더 순서(draw) — 배경→구조물→캐릭터→HUD
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (1개) ---
   draw
   ------------------------------------ */
    function draw() {
      if (!spriteWarmDone && state.mode !== "title") warmupEnemyTextures();
      // [v43] 이기어검술 검 각도 아틀라스 예열 — 첫 시전 순간에 굽느라 프레임이 끊기지 않게
      if (!YIGI_SWORD_ATLAS && YIGI_CACHE.sword && YIGI_CACHE.sword.ready) yigiSwordAtlas();
      ctx.save();
      // [v43] ⚡ 흔들림도 정수 픽셀 — 소수점 오프셋은 이후 모든 스프라이트를 서브픽셀 샘플링(느린 경로)으로 만든다
      if (state.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * state.shake * 2), Math.round((Math.random() - 0.5) * state.shake * 2));
      // [v63.10] 방향성 카메라 펀치 — 공격 방향으로 밀렸다가 탄성 복귀(무작위 흔들림과 별개, HUD 는 제자리)
      {
        const pux = Math.round(vfxPunchX()), puy = Math.round(vfxPunchY());
        if (pux || puy) ctx.translate(pux, puy);
      }
      drawWorldBackground();

      ctx.save();
      // [v25] 정수 픽셀 스냅 — 카메라가 소수점일 때 스프라이트가 1px씩 흔들리는 현상 제거
      ctx.translate(-Math.round(state.cameraX), -Math.round(state.cameraY));

      // [v39] 커스텀 맵 — 바닥 레이어(길·개울 타일)는 캐릭터·소품보다 먼저 깐다
      // [v52] 순서 보장: 기본 지형 장식 → 에디터 바닥(floor) → 포탈 → 캐릭터/건물/소품
      // [v52] 검수용 — 이번 프레임의 그리기 순서(바닥 → 포탈 → 소품 → 캐릭터)
      window.__v55DecorDraws = 0;             // [v55] 이번 프레임에 그린 꾸미기 에셋 수
      let v52Seq = 0;
      // [v59.0] 매 프레임 새 객체·클로저를 만들지 않고 같은 것을 비워 쓴다
      window.__v52DrawSeq = window.__v52DrawSeq || {};
      const _seq = window.__v52DrawSeq;
      _seq.floor = _seq.decorFloor = _seq.decorBelt = _seq.portal = _seq.props = 0;
      const v52Mark = (k) => { v52Seq += 1; _seq[k] = v52Seq; };
      if (zoneCustom.length) { drawCustomMapLayer("floor"); v52Mark("floor"); }
      // [v55] 꾸민 바닥(개울·연못)은 캐릭터보다 먼저 깐다
      if (!zoneHideDefaults && decorFloor.length) { drawDecorLayer("floor"); v52Mark("decorFloor"); }
      if (!zoneHideDefaults) { drawDecorBelt(); v52Mark("decorBelt"); }   // [v55] 지평선 띠(구운 한 장)
      drawWorldPortals(); v52Mark("portal");
      if (editorState.on) drawEditorOverlay();

      // [v30] 캐릭터 뒤 레이어 — 중심 오라·결계·봉인 광휘는 몸을 가리지 않는다
      //   [v59.0] ⚡ 매 프레임 filter() 로 새 배열을 만들지 않고 그대로 순회
      for (let ei = 0; ei < effects.length; ei++) {
        const ef = effects[ei];
        if (!ef.behind || !ef.fx) continue;
        const tR = Math.max(0, ef.life / ef.maxLife);
        const a0 = ctx.globalAlpha;
        drawSpriteFx(ef, 1 - tR, tR);
        ctx.globalAlpha = a0;
      }

      // [v42] 이기어검술 — 주문 외우는 동안 등 뒤로 감도는 기운
      if (yigi.cast > 0 && state.activeChar === "kangchan") drawYigiCastAura();

      // [v59.0] ⚡ y정렬 목록을 매 프레임 새로 만들지 않는다 — 풀에 담아 재사용(GC 끊김 제거)
      let rn = 0;
      const pushR = (yy, kind, ref) => {
        const o = RENDER_POOL[rn] || (RENDER_POOL[rn] = { y: 0, kind: 0, ref: null });
        o.y = yy; o.kind = kind; o.ref = ref; rn += 1;
      };
      const camL = state.cameraX, camR = state.cameraX + canvas.width;
      // [v40] 🧹 기본물 숨김 구역에서는 기본 프롭(건물·나무·바위·소품)을 그리지 않는다
      if (!zoneHideDefaults) {
        for (let i = 0; i < props.length; i++) {
          const p = props[i];
          if (p.x >= camL - 360 && p.x <= camR + 360) pushR(p.y, RK_PROP, p);
        }
        // [v55] 꾸민 기본 필드 — 지평선·가장자리 에셋 (Y정렬, 숨김 구역은 0)
        for (let i = 0; i < decorBack.length; i++) {
          const d = decorBack[i];
          if (!d.belt && d.x >= camL - 320 && d.x <= camR + 320) pushR(v39SortY(d) + v39Z(d), RK_DECOR, d);
        }
      }
      for (let i = 0; i < zoneCustom.length; i++) {
        const c = zoneCustom[i];
        if ((c.layer || "back") === "back" && c.x >= camL - 520 && c.x <= camR + 520) pushR(v39SortY(c) + v39Z(c), RK_CUSTOM, c);
      }
      if (state.sealNode) pushR(state.sealNode.y, RK_SEAL, state.sealNode);
      if (!editorState.on) {
        for (let i = 0; i < npcs.length; i++) {
          const n = npcs[i];
          if (!npcDrawsOnTop(n) && n.x >= camL - 260 && n.x <= camR + 260) pushR(n.y, RK_NPC, n);
        }
      }
      pushR(player.y, RK_PLAYER, null);
      // [v42] 벽조목 검 6자루 — 시전 중에는 몸 뒤, 사출 뒤에는 몸 앞쪽으로 y정렬
      for (let i = 0; i < yigi.swords.length; i++) {
        const sw = yigi.swords[i];
        pushR(sw.mode === "fly" ? ((sw.target && sw.target.y ? sw.target.y : player.y) + 4) : player.y - 3, RK_SWORD, sw);
      }
      if (!editorState.on) {
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (e.x >= camL - 180 && e.x <= camR + 180) pushR(e.y, RK_ENEMY, e);
        }
      }
      RENDER_ORDER.length = rn;
      for (let i = 0; i < rn; i++) RENDER_ORDER[i] = i;
      RENDER_ORDER.sort((a, b) => RENDER_POOL[a].y - RENDER_POOL[b].y);
      // [v40] 검수용 — 이번 프레임의 기본물 숨김/배치/NPC/포탈 상태
      if (typeof window !== "undefined") {
        window.__v40Frame = {
          hideDefaults: !!zoneHideDefaults, props: zoneHideDefaults ? 0 : props.length,
          custom: zoneCustom.length, npcs: npcs.length, portals: portals.length
        };
      }
      for (let i = 0; i < rn; i++) {
        const o = RENDER_POOL[RENDER_ORDER[i]];
        switch (o.kind) {
          case RK_PROP: drawProp(o.ref); break;
          case RK_DECOR: drawDecorItem(o.ref); break;
          case RK_CUSTOM: drawV39Prop(o.ref); break;
          case RK_SEAL: drawSealNode(o.ref); break;
          case RK_NPC: drawNpc(o.ref); break;
          case RK_PLAYER: drawPlayer(); break;
          case RK_SWORD: drawYigiSword(o.ref); break;
          case RK_ENEMY: drawEnemy(o.ref); break;
        }
      }
      v52Mark("props");
      // [v51] 구출민·길 잃은 아씨·사람 이벤트 NPC는 맨 앞 — 요괴 무리에 가려지지 않는다
      if (!editorState.on) {
        npcs.forEach((n) => {
          if (npcDrawsOnTop(n) && n.x >= state.cameraX - 260 && n.x <= state.cameraX + canvas.width + 260) drawNpc(n);
        });
      }
      // [v39] 전경 레이어 — 캐릭터 앞을 가리는 풀숲·나무
      if (zoneCustom.length) drawCustomMapLayer("front");
      if (!zoneHideDefaults && decorFront.length) drawDecorLayer("front");   // [v55] 앞풀숲
      drawV58Lights();                    // [v58] 초롱·화덕·석등·화톳불 불빛 (구운 스탬프 + lighter)
      drawV58LightMarkers();              // [v58] 에디터에서만 보이는 광원 표식
      drawEditorSelection();

      // [v63.10] 전투 타격감 연출 — 암전 대비 위에 검궤, 그 위에 참격선·스파크·충격파
      drawImpactDim();
      drawSlashArcs();
      drawImpactFx();

      // [v63.10.3] 💬 근접 상호작용 배지 — 가까이 가면 주인공 머리 위에 작은 [F] (PC 유도, DOM #interact-prompt 는 그대로)
      if (state.mode === "playing" && state.nearbyInteract && !editorState.on) {
        const heroDep = zoneDepth(player.y);
        const bx = Math.round(player.x);
        const by = Math.round(player.y - player.z - 238 * heroDep - 20);
        const pulse = 0.5 + 0.5 * Math.sin(state.animTime * 5.2);
        ctx.save();
        ctx.fillStyle = "rgba(9, 11, 18, 0.82)";
        ctx.strokeStyle = `rgba(253, 224, 71, ${(0.55 + pulse * 0.45).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(bx - 17, by - 12, 34, 24, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fef3c7";
        ctx.font = "900 15px 'Malgun Gothic', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("[F]", bx, by + 1);
        ctx.restore();
      }

      drawDrops();

      projectiles.forEach((p) => {
        if (p.kind === "crescent") { drawCrescentSlash(p); return; }
        if (p.kind === "sword_wave") { drawSwordWave(p); return; }
        if (p.kind === "hairpin") { drawHairpin(p); return; }
        ctx.strokeStyle = "#f472b6"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(p.x - 10, p.y - p.z); ctx.lineTo(p.x + 10, p.y - p.z); ctx.stroke();
      });

      drawEnemyShots();

      // [v23] 폐허 마을: 하늘에서 천천히 흩날리는 검은 재 + 보라 탁기 안개
      if (state.zoneType === "town" && !zoneHideDefaults) drawTownAsh();

      // 하이랜더 각성 빛기둥 (하늘 끝에서 캐릭터로 내리비추는 거대한 빛)
      if (state.lightPillar) {
        const lp = state.lightPillar;
        const ratio = Math.max(0, lp.timer / lp.maxTimer);
        const w = 68 + Math.sin(state.animTime * 20) * 8;
        ctx.save();
        ctx.globalAlpha = Math.min(0.92, ratio * 1.25);
        // [v25] 폭 1짜리 그라디언트를 캐시하고 scale로 늘린다 (매 프레임 생성 0)
        const beamGrad = cachedGrad("pillar_" + lp.color, () => {
          const g = ctx.createLinearGradient(-1, 0, 1, 0);
          g.addColorStop(0, "rgba(255,255,255,0)");
          g.addColorStop(0.28, lp.color);
          g.addColorStop(0.5, "#ffffff");
          g.addColorStop(0.72, lp.color);
          g.addColorStop(1, "rgba(255,255,255,0)");
          return g;
        });
        ctx.save();
        ctx.translate(lp.x, 0);
        ctx.scale(w, 1);
        ctx.fillStyle = beamGrad;
        ctx.fillRect(-1, 0, 2, lp.y + 12);
        ctx.restore();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(lp.x, lp.y, 85 * (1.2 - ratio * 0.5), 26 * (1.2 - ratio * 0.5), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      effects.forEach((ef) => {
        if (ef.behind && ef.fx) return;   // [v30] 뒤 레이어에서 이미 그렸다
        const tRatio = Math.max(0, ef.life / ef.maxLife);
        const prog = 1 - tRatio;
        const cy = ef.y - ef.z;
        ctx.save();
        ctx.globalAlpha = Math.min(1, tRatio * 1.25);

        if (ef.slash) {
          // 1) 타격 순간 흰색 섬광 플래시
          if (prog < 0.25) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
            ctx.beginPath(); ctx.arc(ef.x, cy, ef.radius * 0.48, 0, Math.PI * 2); ctx.fill();
          }
          // 2) 날카로운 반월 검기/참격 궤적!
          ctx.save();
          ctx.translate(ef.x, cy);
          ctx.scale(ef.facing || 1, 1);
          ctx.rotate(ef.angle || 0);
          ctx.strokeStyle = ef.color;
          ctx.lineWidth = ef.crit ? 6 : 4;
          ctx.beginPath();
          ctx.arc(-8, 0, ef.radius * (0.75 + prog * 0.45), -0.95, 0.95);
          ctx.stroke();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(-8, 0, ef.radius * (0.72 + prog * 0.45), -0.7, 0.7);
          ctx.stroke();
          ctx.restore();
        } else if (ef.fx) {
          // [v29] 5프레임 스킬 이펙트 스프라이트
          drawSpriteFx(ef, prog, tRatio);
        } else if (ef.shape) {
          // [v25] 스킬별 고유 문양
          drawSkillShapeFx(ef, prog, tRatio);
        } else {
          // 충격파 링 ([v29] 스프라이트 이펙트와 함께 뜰 때는 얇고 옅게)
          if (ef.ring === false) { /* [v32] 기본공격은 링 없이 시트 충격만 */ }
          else {
          const ringA = ctx.globalAlpha;
          if (ef.softRing) ctx.globalAlpha = ringA * 0.28;
          ctx.strokeStyle = ef.color; ctx.lineWidth = ef.softRing ? 2 : 3.5;
          ctx.beginPath(); ctx.arc(ef.x, cy, ef.radius * (1.25 - tRatio * 0.35), 0, Math.PI * 2); ctx.stroke();
          if (ef.softRing) ctx.globalAlpha = ringA;
          }
        }

        // 3) 사방으로 튀는 스파크 불꽃 선
        if (ef.sparks) {
          ctx.strokeStyle = ef.color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let s = 0; s < ef.sparks.length; s++) {
            const sp = ef.sparks[s];
            const dist = prog * sp.spd * 0.28;
            const sx1 = ef.x + Math.cos(sp.ang) * dist;
            const sy1 = cy + Math.sin(sp.ang) * dist;
            const sx2 = sx1 + Math.cos(sp.ang) * sp.len;
            const sy2 = sy1 + Math.sin(sp.ang) * sp.len;
            ctx.moveTo(sx1, sy1); ctx.lineTo(sx2, sy2);
          }
          ctx.stroke();
        }

        // 4) 굵은 데미지 숫자 + 기술명 팝업
        //   [v63.10.1] 다수 적 동시 피격이면 vfxPopupSlot 이 준 dx·dy 만큼 비켜 찍는다(주인공을 덮지 않게)
        const tdx = ef.dmgDx || 0, tdy = ef.dmgDy || 0;
        const floatY = cy - 16 - prog * 28 + tdy;
        if (ef.dmgText) {
          ctx.font = ef.crit ? "900 22px 'Malgun Gothic', sans-serif" : "bold 16px 'Malgun Gothic', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(0,0,0,0.78)";
          ctx.fillText(ef.dmgText, ef.x + tdx + 1.5, floatY + 1.5);
          ctx.fillStyle = ef.crit ? "#fde047" : "#ffffff";
          ctx.fillText(ef.dmgText, ef.x + tdx, floatY);
        }
        if (ef.text) {
          ctx.font = ef.big ? "900 21px 'Malgun Gothic', sans-serif" : "bold 12px 'Malgun Gothic', sans-serif";
          ctx.textAlign = "center";
          const ty = floatY + (ef.dmgText ? 16 : 0);
          if (ef.big) {
            ctx.lineWidth = 5;
            ctx.lineJoin = "round";
            ctx.strokeStyle = "rgba(8, 10, 20, 0.92)";
            ctx.strokeText(ef.text, ef.x + tdx, ty);
          } else {
            ctx.fillStyle = "rgba(0,0,0,0.72)";
            ctx.fillText(ef.text, ef.x + tdx + 1, ty + 1);
          }
          ctx.fillStyle = ef.color;
          ctx.fillText(ef.text, ef.x + tdx, ty);
        }
        ctx.restore();
      });

      ctx.restore();

      if (state.comboHits >= 2 && state.comboTimer > 0) {
        // [v63.1] 🖌️ 먹물 붓터치 콤보 — 붓 자국 위에 'OO HIT!' + 조선풍 수식어
        const pop = Math.min(1.22, 1 + Math.max(0, state.comboTimer - 1.95) * 0.8);
        const ccy = Math.max(252, ((typeof DHR !== "undefined" && DHR.bannerY) || 155) + 118);
        ctx.save();
        ctx.translate(872, ccy);
        ctx.scale(pop, pop);
        const ink = IMG_CACHE.ink;
        if (ink && ink.ready && ink.img) {
          const iw = 252, ih = Math.round(iw * ink.img.height / ink.img.width);
          ctx.save();
          ctx.rotate(-0.045);
          ctx.globalAlpha = Math.min(1, 0.35 + Math.min(1, state.comboTimer) * 0.65);
          ctx.drawImage(ink.img, -iw / 2, -ih / 2 - 4, iw, ih);
          ctx.restore();
        }
        ctx.textAlign = "center";
        ctx.font = "900 31px 'Malgun Gothic', sans-serif";
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillText(`${state.comboHits} HIT!`, 2, -2);
        ctx.fillStyle = state.comboHits >= 10 ? "#fecdd3" : "#fef3c7";
        ctx.fillText(`${state.comboHits} HIT!`, 0, -4);
        ctx.font = "700 16px 'Malgun Gothic', sans-serif";
        ctx.fillStyle = state.comboHits >= 10 ? "#fca5a5" : "#fbbf24";
        ctx.fillText(comboTauntWord(state.comboHits), 0, 24);
        ctx.restore();
      }
      // [v63.1] 👹 중간보스 체력바 — 두목 산적이 살아 있는 동안 화면 위쪽에 크게
      {
        const mb = enemies.find((e) => e.isMidBoss && e.hp > 0);
        if (mb && state.zoneType === "stage") {
          const bw2 = Math.min(520, canvas.width - 220), bh2 = 15;
          const bx = (canvas.width - bw2) / 2, by = 150;
          ctx.save();
          ctx.fillStyle = "rgba(9,7,14,0.80)";
          ctx.fillRect(bx - 5, by - 5, bw2 + 10, bh2 + 10);
          ctx.strokeStyle = "rgba(192,132,252,0.92)"; ctx.lineWidth = 2;
          ctx.strokeRect(bx - 5, by - 5, bw2 + 10, bh2 + 10);
          ctx.fillStyle = "rgba(58,18,74,0.92)"; ctx.fillRect(bx, by, bw2, bh2);
          const pr2 = Math.max(0, Math.min(1, mb.hp / mb.maxHp));
          ctx.fillStyle = "#c084fc"; ctx.fillRect(bx, by, bw2 * pr2, bh2);
          ctx.fillStyle = "#f5d0fe";
          ctx.font = "bold 14px 'Malgun Gothic', sans-serif"; ctx.textAlign = "center";
          ctx.fillText(`[중간보스] ${mb.name}`, canvas.width / 2, by - 9);
          ctx.font = "bold 11px 'Malgun Gothic', sans-serif"; ctx.textAlign = "right";
          ctx.fillText(`${Math.max(0, Math.ceil(mb.hp))} / ${Math.ceil(mb.maxHp)}`, bx + bw2, by + bh2 + 14);
          ctx.restore();
        }
      }
      if (state.bannerTimer > 0) {
        // [v59.2] 최상단 HUD 아래로 내려 그린다 (HUD 높이에 맞춰 자동)
        const by = (typeof DHR !== "undefined" && DHR.bannerY) ? DHR.bannerY : 92;
        ctx.save(); ctx.globalAlpha = Math.min(1, state.bannerTimer);
        ctx.fillStyle = "rgba(15, 17, 23, 0.86)"; ctx.fillRect(192, by, 640, 44);
        ctx.strokeStyle = "#fbbf24"; ctx.strokeRect(192, by, 640, 44);
        ctx.fillStyle = "#fef3c7"; ctx.font = "bold 15px 'Malgun Gothic', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(state.bannerText, 512, by + 27);
        // [v44] 배너 왼쪽 초상화 — 보스 경고·마을 도착·왕명 밀서
        if (state.bannerPortrait) drawPortraitBadge(126, by - 4, 52, state.bannerPortrait);
        ctx.restore();
      }
      // [보스 / 봉인석 위치 안내] 화면 밖에 있을 때 항상 방향표 표시!
      if (state.zoneType === "stage" && state.mode === "playing") {
        const activeBoss = enemies.find((e) => e.isBoss && !e.isMiniBoss && e.hp > 0);
        const guideTarget = activeBoss
          ? { x: activeBoss.x, y: activeBoss.y, text: "👑 보스", color: "#e879f9" }
          : (state.sealNode && state.sealNode.status === "unsealed"
              ? { x: state.sealNode.x, y: state.sealNode.y, text: "🔮 봉인석", color: "#c084fc" }
              : null);
        if (guideTarget) {
          const sx = guideTarget.x - Math.round(state.cameraX);
          if (sx < 40 || sx > canvas.width - 40) {
            const goRight = sx > canvas.width - 40;
            const bx = goRight ? canvas.width - 135 : 18;
            const by = 185;
            ctx.save();
            ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
            ctx.strokeStyle = guideTarget.color;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(bx, by, 118, 34, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#fef3c7"; ctx.font = "bold 13px 'Malgun Gothic', sans-serif"; ctx.textAlign = "center";
            ctx.fillText(goRight ? `${guideTarget.text} ➔` : `◀ ${guideTarget.text}`, bx + 59, by + 22);
            ctx.restore();
          }
        }
      }

      // [전멸 시 다음 가는 길 이정표] GO! GO! 방향 화살표 + 리젠 카운트 표시
      if (state.zoneType === "stage" && state.mode === "playing") {
        const aliveCnt = enemies.filter((e) => e.hp > 0).length;
        if (aliveCnt === 0) {
          // 목표 지점 결정: 미해결 구출/미봉인 구조물이 있으면 그쪽, 다 끝났으면 다음 포탈 쪽!
          let targetPt = portals.find((p) => p.requireSeal) || portals[portals.length - 1];
          let hintText = "다음 길";
          if (state.rescueEvent && state.rescueEvent.status !== "rescued") {
            targetPt = { x: state.rescueEvent.x, y: state.rescueEvent.y };
            hintText = "구출 지점";
          } else if (state.sealNode && state.sealNode.status !== "sealed") {
            targetPt = { x: state.sealNode.x, y: state.sealNode.y };
            hintText = "봉인석";
          }
          if (targetPt) {
            const blink = Math.sin(state.animTime * 8) > -0.25;
            if (blink) {
              const dy = targetPt.y - player.y;
              const arrow = dy < -95 ? "↗" : (dy > 95 ? "↘" : "➔");
              const boxY = dy < -95 ? 168 : (dy > 95 ? 430 : 280);
              ctx.save();
              ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
              ctx.strokeStyle = "#fbbf24";
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.roundRect(816, boxY, 176, 62, 14);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = "#fde047";
              ctx.font = "900 24px 'Malgun Gothic', sans-serif";
              ctx.textAlign = "center";
              ctx.fillText(`GO! GO! ${arrow}`, 904, boxY + 32);
              ctx.fillStyle = "#fef3c7";
              ctx.font = "bold 11px 'Malgun Gothic', sans-serif";
              const secLeft = Math.max(1, Math.ceil(10 - (state.respawnTimer || 0)));
              ctx.fillText(`${hintText} · 리젠 ${secLeft}초`, 904, boxY + 51);
              ctx.restore();
            }
          }
        }
      }
      drawWalkBoundsDebug();   // [v62.1] 검수용 띠 시각화 (기본은 꺼짐)
      ctx.restore();
      // [v63.6] 🎬 막 전환 암전 — 화면 맨 위 레이어(배경 지연 로드 대기)
      drawZoneFade();
    }

