/* =========================================================================
 * 착귀갑사-연  js/skills.js
 * 무공 발동·스킬 연출·콤보 슬롯·커맨드 무공 이기어검
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (62개) ---
   cutinTimeout, triggerSkillCutin, spawnSkillVisuals, FX_KEY_ALIAS, fxResolve, spawnSpriteFx
   spawnSkillFx, drawSpriteFx, drawSkillShapeFx, castActiveSkill, castEquippedSkill, COMBO_MAX
   COMBO_SPECIALS, COMBO_IDX, SK_ICON_POS, SK_ICON_OF, skIconOf, skIconVars
   skIconHtml, skActMapCache, skActOf, comboActions, comboSlots, castComboSlot
   slotsReady, skBtnSig, updateSkillButtons, SK_REFILL, skRefillT, skMaskSt
   skFlash, dgMaskSt, dodgeBtnTick, skBtnTick, renderComboEditor, YIGI
   yigi, YIGI_SPRITES, YIGI_CACHE, YIGI_SWORD_SRC, YIGI_SWORD_ASPECT, YIGI_SWORD_LEN
   yigiEnemyPoint, yigiAlive, yigiNearEnemies, yigiPickTarget, castYiGiSword, yigiUpdateCast
   yigiLaunch, yigiUpdateFlight, yigiDissipate, updateYigiSwords, YIGI_SWORD_ANGLE_STEPS, YIGI_SWORD_PAD
   YIGI_SWORD_ATLAS, yigiSwordAtlas, drawSwordSprite, drawYigiSword, drawYigiCastAura, drawKangchanCastSprite
   yigiBtnSig, updateYigiButton
   ------------------------------------ */
    let cutinTimeout = null;
    function triggerSkillCutin() {
      // 필살기 배너 미표시 (화면 가림 방지)
    }

    function spawnSkillVisuals(skill, hitX) {
      const isKc = state.activeChar === "kangchan";
      const dir = player.facing;
      // [v52] 무공마다 실제 효과음 — 박치기/발차기=묵직, 발도=검격, 회전=바람,
      //       호랑이=포효, 강습=낙뢰, 폭발=화염, 결계=빙결, 쌍검=쇠붙이
      SFX.sample(SKILL_SFX[skill.id] || "slash_impact", { vol: 0.82 });

      // 잔상 궤적 생성
      for (let i = 0; i < 3; i++) {
        if (player.afterimages.length < 3) player.afterimages.push({
          x: player.x - dir * i * 18,
          y: player.y,
          z: player.z,
          facing: dir,
          char: state.activeChar,
          frameIdx: lastRenderedFrameIdx,
          color: skill.color,
          alpha: 0.75 - i * 0.13
        });
      }

      if (skill.id === "kc_a1" || skill.id === "kc_a6") {
        // 박치기/급소타: 전진 돌진 + 충격파 링 + 파편
        player.x = Math.min(zoneW() - 80, Math.max(80, player.x + dir * 48));
        spawnEffect(player.x + dir * 24, player.y, 44, "#fb923c", skill.radius * 0.7, "철두박치기!");
        for (let k = 0; k < 8; k++) {
          const ang = (Math.PI * 2 * k) / 8;
          effects.push({
            x: player.x + dir * 24 + Math.cos(ang) * 28,
            y: player.y + Math.sin(ang) * 14,
            z: 36, color: "#fbbf24", radius: 10, alpha: 1, life: 0.25, maxLife: 0.25, text: ""
          });
        }
      } else if (skill.id === "kc_a2" || skill.id === "kc_a4") {
        // 다리걸기 / 회전차기: 지면 회전 궤적
        spawnEffect(player.x + dir * 20, player.y, 14, "#facc15", skill.radius, skill.name);
        effects.push({
          x: player.x + dir * 20, y: player.y, z: 6, color: "#fef08a", radius: skill.radius * 1.15, alpha: 1, life: 0.32, maxLife: 0.32, text: ""
        });
      } else if (skill.id === "kc_a3" || skill.id === "kc_a8") {
        // 환도 발도 / 산군 맹호 돌진: 긴 검기·돌진 궤적
        player.x = Math.min(zoneW() - 80, Math.max(80, player.x + dir * 82));
        spawnEffect(player.x, player.y, 34, "#f8fafc", skill.radius, skill.name);
        projectiles.push({ x: player.x + dir * 20, y: player.y, z: 34, vx: dir * 680, dmg: 0, life: 0.28, visualOnly: true, color: "#fde047" });
      } else if (skill.id === "kc_a5" || skill.id === "kc_a7" || skill.id === "kc_a9" || skill.id === "kc_a10") {
        // 호랑이 포효파 / 강습찍기 / 십자 참격 / 백호 산령강림: 다중 충격파
        if (skill.id === "kc_a7" || skill.id === "kc_a10") player.vz = 360;
        spawnEffect(hitX, player.y, 28, skill.color, skill.radius, `★ ${skill.name}!`);
        spawnEffect(hitX, player.y, 28, "#ffffff", skill.radius * 0.65, "");
      } else if (skill.id === "sr_a2" || skill.id === "sr_a6") {
        // 금비녀 부채꼴 난사 / 비녀 결계진: 5발 부채꼴 투척
        for (let i = -2; i <= 2; i++) {
          projectiles.push({
            x: player.x + dir * 24,
            y: player.y + i * 18,
            z: 36,
            vx: dir * 640,
            vy: i * 55,
            dmg: 14,
            life: 0.45,
            visualOnly: false,
            color: "#f472b6"
          });
        }
        spawnEffect(player.x + dir * 20, player.y, 36, "#f472b6", 65, skill.name);
      } else if (skill.id === "sr_a3" || skill.id === "sr_a7" || skill.id === "sr_a9" || skill.id === "sr_a10") {
        // 그림자 배후 습격 / 비연참 / 만화경 / 흑영멸살: 순간이동 & 섬광
        const targetEnemy = enemies.find((e) => e.hp > 0);
        if (targetEnemy) {
          player.x = Math.min(zoneW() - 70, Math.max(70, targetEnemy.x - targetEnemy.facing * 44));
          player.y = targetEnemy.y;
          player.facing = targetEnemy.facing;
        } else {
          player.x = Math.min(zoneW() - 80, Math.max(80, player.x + dir * 75));
        }
        spawnEffect(player.x, player.y, 38, skill.color, skill.radius, `✦ ${skill.name}!`);
        spawnEffect(player.x, player.y, 38, "#e0f2fe", skill.radius * 0.55, "");
      } else {
        // 쌍소검 교차 섬광 / 흑도포 선풍무 / 잔상 분신 / 월하 쌍검 난무
        player.x = Math.min(zoneW() - 80, Math.max(80, player.x + dir * 46));
        spawnEffect(player.x + dir * 24, player.y, 34, skill.color, skill.radius, skill.name);
      }

      // [v9] 새 스프라이트 이펙트가 주인공이 되도록 기존 충격파 링은 얇고 옅게
      if (SKILL_SPRITE_FX[skill.id]) {
        effects.forEach((e) => { if (!e.fx) e.softRing = true; });
      }
      // [v25] 스킬별 고유 이펙트 문양 — 같은 모션 행을 써도 화면에서는 다르게 보인다
      spawnSkillFx(skill);
    }

    // =========================================================================
    // [v30] 6프레임 이펙트 엔티티 — self(뒤 레이어) / front(타격 지점)
    // =========================================================================
    // [v31] v29에서 쓰던 이펙트 이름 → 현재 시트 키. 이름이 없어 조용히 사라지는 일을 막는다.
    const FX_KEY_ALIAS = {
      swordKi: "slashArc", featherSlash: "slashArc",
      kiAura: "spiralBurst", avianGale: "spiralBurst", spiritBird: "spiralBurst", flockSwarm: "spiralBurst",
      groundShatter: "impact", lightning: "impact",
      guardianBarrier: "sacredSeal", wingBarrier: "sacredSeal"
    };
    function fxResolve(key) {
      if (EFFECT_SPRITES[key]) return key;
      return FX_KEY_ALIAS[key] || null;
    }

    function spawnSpriteFx(key, opts) {
      const o = opts || {};
      const k = fxResolve(key);
      const cfg = k ? EFFECT_SPRITES[k] : null;
      const ent = k ? EFFECT_CACHE[k] : null;
      // 시트가 아직 안 떴거나 이름이 없으면 — 코드 참격이라도 반드시 보이게 한다
      if (!cfg || !ent || !ent.ready) {
        spawnEffect(
          o.x !== undefined ? o.x : player.x,
          o.y !== undefined ? o.y : player.y,
          o.z !== undefined ? o.z : 30,
          "#bae6fd", o.radius || 64, "",
          { slash: true, facing: o.facing !== undefined ? o.facing : player.facing, sparks: 5, crit: true, life: o.life || 0.28 }
        );
        return null;
      }
      const at = o.at || cfg.layer || "front";
      const behind = at === "self";
      const scale = (o.scale || 1) * (cfg.base || 0.7) * FX_S;      // [v59.0] 커진 몸집에 걸맞은 참격 크기
      const life = o.life || (behind ? 0.5 : 0.4);
      if (effects.length > 60) effects.shift();
      const fx = {
        x: o.x !== undefined ? o.x : player.x,
        y: o.y !== undefined ? o.y : player.y,
        z: o.z !== undefined ? o.z : 0,
        color: "#bae6fd", radius: o.radius || 110,
        alpha: 1, life, maxLife: life, text: "",
        fx: k, fxScale: scale, facing: o.facing !== undefined ? o.facing : player.facing,
        angle: 0, noSpark: true, behind,
        fxFrame: o.frame !== undefined ? o.frame : null,
        seq: o.seq || null,
        glow: cfg.glow, shadow: o.shadow !== undefined ? !!o.shadow : cfg.shadow,
        dir: behind ? 1 : (o.facing !== undefined ? o.facing : player.facing)
      };
      effects.push(fx);
      return fx;
    }

    // 스킬 발동 위치 — self는 캐릭터 발밑(중심), front는 전방 타격 지점
    function spawnSkillFx(skill) {
      const cfg = SKILL_SPRITE_FX[skill.id];
      if (!cfg) return;
      if (!EFFECT_SPRITES[cfg.key] || !EFFECT_CACHE[cfg.key]) return;
      if (cfg.at === "self") {
        spawnSpriteFx(cfg.key, { frame: cfg.frame, at: "self", x: player.x, y: player.y, z: 0, scale: cfg.scale, life: 0.52 });
      } else {
        // [v31] 앞 150px 안에 적이 있으면 그 몸통에, 없으면 허공 전방에 크게
        let hx = player.x + player.facing * Math.round(88 * HIT_S);
        let best = 150 * HIT_S;                                  // [v59.0] 사거리를 넓힌 만큼 이펙트도 앞으로
        enemies.forEach((e) => {
          if (e.hp <= 0) return;
          if ((e.x - player.x) * player.facing <= 0) return;
          const d = Math.abs(e.x - player.x);
          if (d <= best && Math.abs(e.y - player.y) <= 70 * HIT_S) { best = d; hx = e.x; }
        });
        hx -= player.facing * 20;   // 적 몸통을 통째로 덮지 않도록 조금 앞에
        spawnSpriteFx(cfg.key, { frame: cfg.frame, at: "front", x: hx, y: player.y, z: 26, scale: cfg.scale, life: 0.42 });
      }
    }

    // [v30] 이펙트 렌더 — 발밑 기준, 진행도에 따라 6프레임 전진 + 후반 페이드
    function drawSpriteFx(ef, prog, tRatio) {
      const cfg = EFFECT_SPRITES[ef.fx];
      const ent = EFFECT_CACHE[ef.fx];
      if (!cfg || !ent || !ent.ready || !ent.img) return;
      const frames = cfg.cols || 6;
      let fi;
      if (cfg.variants) {
        // [v31] 0행은 프레임 만화가 아니라 6가지 검기 모양 → 쓰기로 한 한 칸만 그린다
        fi = Math.max(0, Math.min(frames - 1, ef.fxFrame != null ? ef.fxFrame : 2));
      } else if (ef.seq || cfg.seq) {
        // [v32] impact는 0 충격 → 1 파문 → 3 큰 파문만 (땅이 갈라지는 2·5칸은 몸통 타격에 안 쓴다)
        const seq = ef.seq || cfg.seq;
        fi = seq[Math.max(0, Math.min(seq.length - 1, Math.floor(prog * seq.length)))];
      } else {
        fi = Math.max(0, Math.min(frames - 1, Math.floor(prog * (frames + 0.2))));
      }
      // 뒤 레이어(자기 중심) 이펙트는 몸을 뒤덮는 섬광 프레임을 건너뛴다
      if (ef.behind && cfg.back) fi = cfg.back[fi % cfg.back.length];
      const fade = prog < 0.6 ? 1 : Math.max(0, 1 - ((prog - 0.6) / 0.4) * 0.95);
      const pop = 0.9 + Math.min(1, prog * 2.6) * 0.16;
      const sc = (ef.fxScale || 1) * pop;
      const dw = cfg.frameW * sc;
      const dh = cfg.frameH * sc;
      const baseAlpha = ctx.globalAlpha;
      const alpha = baseAlpha * fade * (ef.behind ? 0.72 : 1);
      ctx.save();
      ctx.translate(ef.x, ef.y - ef.z);
      // 자기 중심 오라·결계는 발밑에 납작하게 깔아 몸을 가리지 않는다
      ctx.scale(ef.facing || 1, ef.behind ? 0.58 : 1);
      // 지면 이펙트는 발밑 타원 그림자
      if (ef.shadow) {
        ctx.save();
        ctx.globalAlpha = alpha * 0.32;
        ctx.fillStyle = "rgba(0,0,0,0.7)";
        ctx.beginPath(); ctx.ellipse(0, 2, dw * 0.26, dw * 0.075, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = alpha;
      ctx.drawImage(ent.img, fi * cfg.frameW, 0, cfg.frameW, cfg.frameH, -dw / 2, -dh, dw, dh);
      if (ef.glow) {
        // 밝은 낮·눈밭에서도 빛이 살도록 가산 발광 1패스
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = alpha * (cfg.variants ? 0.62 : 0.38);
        ctx.drawImage(ent.img, fi * cfg.frameW, 0, cfg.frameW, cfg.frameH, -dw / 2, -dh, dw, dh);
      }
      ctx.restore();
      ctx.globalAlpha = baseAlpha;
    }

    // [v25] 스킬 이펙트 문양 렌더 (원/파동/참격/십자/부채/찌르기/결계/급강하/돌진)
    function drawSkillShapeFx(ef, prog, tRatio) {
      const c = ef.color;
      const s = ef.size || 1;
      const rings = ef.rings || 1;
      const fade = Math.max(0, Math.min(1, tRatio));
      ctx.save();
      ctx.translate(ef.x, ef.y - ef.z);
      ctx.scale(ef.facing || 1, 1);
      ctx.lineCap = "round";
      const k = Math.min(1, prog * 1.6);

      if (ef.shape === "burst") {
        for (let r = 0; r < rings; r++) {
          const kk = Math.min(1, k + r * 0.22);
          ctx.globalAlpha = fade * (1 - kk) * 0.95;
          ctx.strokeStyle = c; ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.arc(0, 0, (16 + kk * 58) * s, 0, Math.PI * 2); ctx.stroke();
        }
      } else if (ef.shape === "wave") {
        for (let r = 0; r < rings; r++) {
          const kk = Math.min(1, k + r * 0.18);
          ctx.globalAlpha = fade * (1 - kk) * 0.85;
          ctx.strokeStyle = c; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.ellipse(0, 4, (26 + kk * 82) * s, (10 + kk * 26) * s, 0, 0, Math.PI * 2); ctx.stroke();
        }
      } else if (ef.shape === "sweep") {
        ctx.globalAlpha = fade * 0.9;
        for (let r = 0; r < rings; r++) {
          ctx.strokeStyle = c; ctx.lineWidth = 3 - r * 0.8;
          ctx.beginPath();
          ctx.ellipse(0, 6, (22 + k * 70) * s - r * 8, (8 + k * 16) * s, 0, 0.15, Math.PI - 0.15);
          ctx.stroke();
        }
      } else if (ef.shape === "arc") {
        for (let r = 0; r < rings; r++) {
          ctx.globalAlpha = fade * (0.9 - r * 0.2);
          ctx.strokeStyle = r % 2 ? "#ffffff" : c;
          ctx.lineWidth = 7 - r * 2;
          ctx.beginPath();
          ctx.arc(-6 - r * 6, 0, (42 + k * 52) * s, -1.15, 1.15);
          ctx.stroke();
        }
      } else if (ef.shape === "cross") {
        for (let r = 0; r < rings; r++) {
          ctx.globalAlpha = fade * (1 - r * 0.2) * 0.95;
          ctx.strokeStyle = r % 2 ? "#ffffff" : c;
          ctx.lineWidth = 5 - r;
          const L = (30 + k * 58) * s;
          ctx.beginPath();
          ctx.moveTo(-L, -L * 0.6); ctx.lineTo(L, L * 0.6);
          ctx.moveTo(-L, L * 0.6); ctx.lineTo(L, -L * 0.6);
          ctx.stroke();
        }
      } else if (ef.shape === "fan") {
        ctx.globalAlpha = fade * 0.95;
        ctx.strokeStyle = c; ctx.lineWidth = 2.6;
        for (let r = 0; r < 5; r++) {
          const a = -0.55 + r * 0.275;
          const L = (34 + k * 66) * s;
          ctx.beginPath();
          ctx.moveTo(10, -26 + r * 3);
          ctx.lineTo(10 + Math.cos(a) * L, -26 + r * 3 + Math.sin(a) * L * 0.45);
          ctx.stroke();
        }
      } else if (ef.shape === "stab") {
        for (let r = 0; r < rings; r++) {
          ctx.globalAlpha = fade * (0.95 - r * 0.28);
          ctx.strokeStyle = r ? "#ffffff" : c;
          ctx.lineWidth = 6 - r * 2;
          const L = (40 + k * 76) * s;
          ctx.beginPath(); ctx.moveTo(-L * 0.7, 6); ctx.lineTo(L, -14); ctx.stroke();
        }
      } else if (ef.shape === "array") {
        for (let r = 0; r < rings; r++) {
          const kk = Math.min(1, k + r * 0.2);
          ctx.globalAlpha = fade * (1 - kk) * 0.9;
          ctx.strokeStyle = c; ctx.lineWidth = 2.4;
          const R = (34 + kk * 62) * s;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (Math.PI * 2 * i) / 6 + prog * 1.2;
            const px = Math.cos(a) * R, py = Math.sin(a) * R * 0.5 + 4;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.stroke();
        }
      } else if (ef.shape === "dive") {
        ctx.globalAlpha = fade * 0.9;
        ctx.strokeStyle = c; ctx.lineWidth = 4;
        const L = (44 + k * 62) * s;
        ctx.beginPath(); ctx.moveTo(-L * 0.55, -L * 0.5); ctx.lineTo(L * 0.55, L * 0.5); ctx.stroke();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(-L * 0.5, -L * 0.46); ctx.lineTo(L * 0.5, L * 0.46); ctx.stroke();
      } else if (ef.shape === "slam") {
        ctx.globalAlpha = fade * 0.85;
        ctx.strokeStyle = c; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, -70 * (1 - k) - 20); ctx.lineTo(0, 4); ctx.stroke();
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(0, 6, (24 + k * 56) * s, (8 + k * 18) * s, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (ef.shape === "dash") {
        ctx.globalAlpha = fade * 0.9;
        for (let r = 0; r < 4; r++) {
          ctx.strokeStyle = r % 2 ? "#ffffff" : c;
          ctx.lineWidth = 3 - r * 0.5;
          const y = -20 + r * 12;
          const L = (30 + k * 70) * s - r * 6;
          ctx.beginPath(); ctx.moveTo(-L, y); ctx.lineTo(L * 0.4, y); ctx.stroke();
        }
      }
      ctx.restore();
    }

    // [v63.10.2] 무공 모션이 제 길이(indices/fps)를 다 재생했는지 — 연타 중 재시전 판단용
    function skillMotionDone(id) {
      try {
        const m = SKILL_MOTION[id];
        if (!m || !m.frames || !m.frames.length) return true;
        const dur = m.frames.length / (m.fps || 8);
        return (state.animTime - motionStartTime) >= dur;
      } catch (_) { return true; }
    }

    // [v48] 실제 발동은 castActiveSkill 하나로 모으고, 콤보 슬롯과 장착 슬롯이 함께 쓴다
    function castActiveSkill(skill) {
      if (player.hurtTimer > 0 || player.knockdownTimer > 0) return false;
      if (!skill) return false;
      const lv = Math.max(1, getSkillLevel(skill.id));

      if (state.spGauge < skill.cost) {
        spawnEffect(player.x, player.y, 45, "#94a3b8", 22, `기력 ${skill.cost}칸 필요!`);
        return false;
      }

      state.spGauge = Math.max(0, state.spGauge - skill.cost);
      updateHud();
      SFX.playSkill();

      const { dmgMult } = calcPlayerStats();
      const totalDmg = Math.round(skill.baseDmg * (1 + (lv - 1) * 0.25) * dmgMult);
      const hitX = player.x + player.facing * 60;

      // [v63.10.2] 🐯 같은 무공을 연타할 때 모션 시계를 매번 0 으로 되돌리면, 스프라이트가
      //   그 무공의 **첫 컷**에 붙어 버린다. 호랑이 포효파(kc_a5)의 첫 컷(48)은 땅에 낮게
      //   웅크려 베는 자세라 서기(체급 ≈208px)보다 짧게 그려지고 발도 바닥에서 몇 px 뜬다 —
      //   연타하는 동안 그 컷만 계속 보여 '캐릭터가 작아진' 것처럼 읽혔다.
      //   → 같은 무공이 아직 재생 중이면 시계를 이어 가고, 모션 길이를 다 채운 뒤의 시전에서만
      //     다시 첫 컷부터 휘두른다(연타하면 48→51 을 계속 이어서 휘두르는 모양이 된다).
      const sameSkillPlaying = (player.skillId === skill.id) && (player.skillActiveTimer > 0);
      const motionDone = sameSkillPlaying && skillMotionDone(skill.id);

      player.attackTimer = s36(0.5);
      player.attackMaxTimer = s36(0.5);
      player.skillActiveTimer = s36(0.8);
      if (!sameSkillPlaying || motionDone) lastMotionSignature = "";
      player.skillId = skill.id;
      player.skillColor = skill.color;
      player.skillAuraScale = 1.15 + skill.cost * 0.12;
      player.attackKind = state.activeChar === "kangchan" ? "kc4" : "sr3";
      player.invulnTimer = 0.55;

      triggerSkillCutin(state.activeChar, skill.name, lv, skill.cost);
      spawnSkillVisuals(skill, hitX);
      // [v63.10.2] 무공 발동 — 시트 검궤 오버레이는 만들지 않는다(VFX_ARC_SHEET_ON 참고).
      //   캐릭터 시트의 오의 컷에 이미 큰 검궤가 그려져 있어, 오버레이를 또 얹으면
      //   연타 시 3~4장이 겹쳐 캐릭터가 통째로 덮였다. 차지·검기(v63.10.3)는 그대로 남긴다.
      spawnSlashArc("skill");
      vfxMarkSwing();

      state.hitstop = 0.085;
      state.shake = 11;

      enemies.forEach((e) => {
        if (e.hp > 0 && Math.hypot(e.x - hitX, (e.y - player.y) * 1.3) <= skill.radius) {
          damageEnemy(e, totalDmg, player.facing * 270, true, true);
        }
      });
      return true;
    }

    function castEquippedSkill(slotIdx) {
      const eq = progress.equippedSkills[state.activeChar];
      const allAct = SKILL_DB[state.activeChar].active;
      return castActiveSkill(allAct.find((s) => s.id === eq[slotIdx]) || allAct[slotIdx]);
    }

    // =========================================================================
    // [v48] 스킬 콤보 슬롯 — 우측 [스킬 1]·[스킬 2] 버튼이 묶음 순서대로 순환 발동
    //   · 슬롯당 최대 3개, 박치기·다리걸기 같은 특수 동작도 한 칸으로 넣을 수 있다
    //   · 순서는 무공 창에서 바꾸고 localStorage 저장에 함께 남는다
    // =========================================================================
    const COMBO_MAX = 3;
    const COMBO_SPECIALS = {
      kangchan: [
        { id: "sp:headbutt", name: "박치기 돌진", cost: 0, color: "#fb923c", special: "headbutt" },
        { id: "sp:sweep", name: "하단 다리걸기", cost: 0, color: "#facc15", special: "sweep" }
      ],
      saeryeong: [
        { id: "sp:sr", name: "그림자 연격", cost: 0, color: "#f472b6", special: "sr" },
        { id: "sp:counter", name: "회피 반격", cost: 0, color: "#67e8f9", special: "sr_counter" }
      ]
    };
    const COMBO_IDX = { kangchan: [0, 0], saeryeong: [0, 0] };

    // =========================================================================
    // [v50] 원형 메달 아이콘 24종 — 시트 A(2×2) 4종 + 시트 B(5×4) 20종
    //   흰 배경만 테두리 flood-fill 로 지워 메달·보석·구름 장식을 그대로 살린
    //   144px WebP 아틀라스(6열×4행)를 CSS 한 장으로 내장했고, 여기서는 칸 좌표만 잡는다.
    //   · 버튼에는 그림만, 스킬 이름은 ⚔️ 무공 창에서만 보여 준다
    // =========================================================================
    const SK_ICON_POS = {
      kick: [0, 0], jump: [1, 0], tiger: [2, 0], dblade: [3, 0], swords: [4, 0], dragon: [5, 0],
      whirl: [0, 1], flame: [1, 1], ice: [2, 1], bolt: [3, 1], shade: [4, 1], fist: [5, 1],
      gourd: [0, 2], dagger: [1, 2], phoenix: [2, 2], bow: [3, 2], mandala: [4, 2], poison: [5, 2],
      taiji: [0, 3], mace: [1, 3], turtle: [2, 3], crane: [3, 3], lion: [4, 3], gale: [5, 3]
    };
    // 스킬 성격에 가장 맞는 메달 1:1 매핑 (같은 계열끼리만 재사용)
    const SK_ICON_OF = {
      // 강찬 무공 11종
      kc_a1: "fist",      // 철두박치기 연격 — 지면을 찍는 주먹(묵직한 충격)
      kc_a2: "gale",      // 하단 싹쓸이 다리걸기 — 낮게 쓸어가는 붉은 궤적
      kc_a3: "flame",     // 환도 발도 일섬 — 불꽃 환도
      kc_a4: "whirl",     // 선풍 회전참 — 청록 회오리
      kc_a5: "tiger",     // 호랑이 포효파 — 호랑이 얼굴
      kc_a6: "kick",      // 병두 급소타·연환각 — 보라 발차기
      kc_a7: "mace",      // 흑모 외투 강습찍기 — 철퇴처럼 내리찍기
      kc_a8: "lion",      // 산군 맹호 돌진 — 맹수 포효
      kc_a9: "phoenix",   // 착호갑사 십자 참격 — 불꽃 날개
      kc_a10: "dragon",   // 오의·백호 산령강림 — 신수 강림
      kc_a11: "swords",   // 이기어검술 — 공중 비검
      // 새령 무공 10종
      sr_a1: "dagger",    // 쌍소검 교차 섬광 — 쌍단검 닌자
      sr_a2: "bow",       // 금비녀 부채꼴 난사 — 부채꼴 사출
      sr_a3: "shade",     // 그림자 배후 습격 — 그림자 질주
      sr_a4: "whirl",     // 흑도포 선풍무 — 회오리
      sr_a5: "shade",     // 잔상 분신 연무 — 여러 그림자
      sr_a6: "gourd",     // 비녀 봉인 결계진 — 봉인 호리병
      sr_a7: "crane",     // 황실 암살 비연참 — 급강하하는 새
      sr_a8: "ice",       // 월하 쌍검 난무 — 달빛 서릿빛
      sr_a9: "bolt",      // 그림자 무사·만화경 — 보라 번개
      sr_a10: "mandala",  // 비오의·황실 흑영멸살 — 황실 금빛 만다라
      // 특수 동작 4종
      "sp:headbutt": "mace",
      "sp:sweep": "kick",
      "sp:sr": "poison",
      "sp:counter": "taiji",
      // 강찬 패시브
      kc_p1: "fist", kc_p2: "lion", kc_p3: "bolt", kc_p4: "kick", kc_p5: "turtle",
      kc_p6: "crane", kc_p7: "tiger", kc_p8: "dblade", kc_p9: "gourd", kc_p10: "dragon",
      // 새령 패시브
      sr_p1: "dagger", sr_p2: "shade", sr_p3: "poison", sr_p4: "bow", sr_p5: "mandala",
      sr_p6: "whirl", sr_p7: "turtle", sr_p8: "bolt", sr_p9: "gourd", sr_p10: "taiji",
      // 봉인 각성 패시브
      sp_sword_wave: "swords", sp_thunder: "bolt", sp_hairpin: "bow",
      sp_flame: "flame", sp_roar: "tiger", sp_drain: "taiji",
      // 커맨드 무공
      "cmd:kangchan:dash": "lion", "cmd:kangchan:ki": "flame", "cmd:kangchan:launch": "crane",
      "cmd:kangchan:ultimate": "phoenix", "cmd:kangchan:parry": "taiji", "cmd:kangchan:yigi": "swords",
      "cmd:saeryeong:dash": "shade", "cmd:saeryeong:ki": "bow", "cmd:saeryeong:launch": "kick",
      "cmd:saeryeong:ultimate": "mandala", "cmd:saeryeong:parry": "taiji"
    };
    function skIconOf(id) { return SK_ICON_OF[id] || "dblade"; }
    function skIconVars(key) {
      const p = SK_ICON_POS[key] || SK_ICON_POS.dblade;
      return `--ix:${p[0]};--iy:${p[1]}`;
    }
    function skIconHtml(id, cls) {
      return `<i class="sk-ico ${cls || ""}" style="${skIconVars(skIconOf(id))}" aria-hidden="true"></i>`;
    }
    let skActMapCache = {};
    function skActOf(char, id) {
      let m = skActMapCache[char];
      if (!m) { m = {}; comboActions(char).forEach((a) => { m[a.id] = a; }); skActMapCache[char] = m; }
      return m[id] || null;
    }

    function comboActions(char) {
      const c = char === "saeryeong" ? "saeryeong" : "kangchan";
      const list = SKILL_DB[c].active
        .filter((sk) => !sk.special)          // 이기어검술은 아도겐 커맨드 전용 — 콤보에서 뺀다
        .map((sk) => ({ id: sk.id, name: sk.name, cost: sk.cost, color: sk.color, skill: sk }));
      return list.concat(COMBO_SPECIALS[c]);
    }

    function comboSlots(char) {
      const c = char === "saeryeong" ? "saeryeong" : "kangchan";
      if (!progress.skillSlots || typeof progress.skillSlots !== "object") progress.skillSlots = {};
      let arr = progress.skillSlots[c];
      if (!Array.isArray(arr) || arr.length !== 2) {
        arr = (c === "kangchan")
          ? [["kc_a1", "kc_a5"], ["sp:headbutt", "sp:sweep"]]
          : [["sr_a1", "sr_a3"], ["sp:sr", "sp:counter"]];
        progress.skillSlots[c] = arr;
      }
      for (let i = 0; i < 2; i++) {
        if (!Array.isArray(arr[i])) arr[i] = [];
        arr[i] = arr[i].filter((id) => typeof id === "string").slice(0, COMBO_MAX);
      }
      return arr;
    }

    // 슬롯 하나 발동 — 지금 차례 스킬이 기력 부족이면 다음 차례로 넘어가 발동 가능한 것을 찾는다
    function castComboSlot(slot) {
      if (state.mode !== "playing") return false;
      if (!slotsReady()) return false;
      const char = state.activeChar === "saeryeong" ? "saeryeong" : "kangchan";
      // →→ 를 갖춘 채 스킬 = 오의 (특수 버튼을 없앤 대신 같은 커맨드를 여기로 옮겼다)
      if (player.z <= 0 && matchDoubleRight()) {
        const fired = runCommandArt("ultimate");
        clearCommandLog();
        if (fired) return true;
      }
      const slots = comboSlots(char);
      const list = slots[slot] || [];
      if (!list.length) {
        spawnEffect(player.x, player.y, 52, "#94a3b8", 22, "콤보가 비어 있어요 — ⚔️ 무공에서 설정");
        return false;
      }
      const acts = comboActions(char);
      const start = (COMBO_IDX[char][slot] || 0) % list.length;
      for (let k = 0; k < list.length; k++) {
        const i = (start + k) % list.length;
        const act = acts.find((a) => a.id === list[i]);
        if (!act) continue;
        let fired = false;
        if (act.skill) {
          if (state.spGauge < act.skill.cost) continue;
          fired = castActiveSkill(act.skill);
        } else {
          if (state.spGauge < (act.cost || 0)) continue;
          pressHeavyOrSpecial(act.special);
          fired = true;
        }
        if (fired) {
          COMBO_IDX[char][slot] = (i + 1) % list.length;
          skRefillT[slot] = SK_REFILL;      // [v50] 버튼이 어둠에서 차오르는 연출
          skMaskSt[slot].rem = 1;
          updateSkillButtons();
          return true;
        }
      }
      spawnEffect(player.x, player.y, 45, "#94a3b8", 22, "기력이 부족해요");
      return false;
    }
    function slotsReady() {
      return !(player.hurtTimer > 0 || player.knockdownTimer > 0 || player.castTimer > 0);
    }

    // 우측 두 버튼의 이름·소모·다음 차례를 갱신
    let skBtnSig = "";
    function updateSkillButtons() {
      if (typeof document === "undefined") return;
      const char = state.activeChar === "saeryeong" ? "saeryeong" : "kangchan";
      const acts = comboActions(char);
      const slots = comboSlots(char);
      let sig = char;
      for (let n = 0; n < 2; n++) {
        const list = slots[n] || [];
        const idx = list.length ? (COMBO_IDX[char][n] || 0) % list.length : 0;
        const cur = list.length ? acts.find((a) => a.id === list[idx]) : null;
        const nxt = list.length > 1 ? acts.find((a) => a.id === list[(idx + 1) % list.length]) : null;
        sig += "|" + (cur ? cur.id : "-") + ":" + (nxt ? nxt.id : "-") + ":" + (cur && cur.cost > 0 && state.spGauge < cur.cost ? "x" : "o");
      }
      if (sig === skBtnSig) return;
      skBtnSig = sig;
      for (let n = 0; n < 2; n++) {
        const btn = document.getElementById("btn-skill" + (n + 1));
        const icoEl = document.getElementById("sk" + (n + 1) + "-ico");
        const nameEl = document.getElementById("sk" + (n + 1) + "-name");
        const costEl = document.getElementById("sk" + (n + 1) + "-cost");
        if (!btn) continue;
        const list = slots[n] || [];
        const idx = list.length ? (COMBO_IDX[char][n] || 0) % list.length : 0;
        const cur = list.length ? acts.find((a) => a.id === list[idx]) : null;
        const nxt = list.length > 1 ? acts.find((a) => a.id === list[(idx + 1) % list.length]) : null;
        // [v50] 화면에는 그림만 — 대기 중인 다음 스킬의 메달로 즉시 바뀐다
        if (icoEl) icoEl.setAttribute("style", skIconVars(skIconOf(cur ? cur.id : "")));
        // 이름·소모 글자는 표시하지 않고(숨김) 읽어주기용으로만 남긴다
        if (nameEl) nameEl.textContent = cur ? cur.name : "";
        if (costEl) costEl.textContent = cur ? (cur.cost > 0 ? `${cur.cost}칸` : "특수") : "";
        btn.setAttribute("aria-label", (cur ? cur.name : "빈 슬롯") + (nxt ? ` 다음 ${nxt.name}` : ""));
        if (btn.classList) {
          btn.classList.toggle("empty", !cur);
          btn.classList.toggle("short", !!(cur && cur.cost > 0 && state.spGauge < cur.cost));
        }
      }
    }

    // [v50] 우측 스킬 버튼 쿨다운·기력 차오름 — 두 버튼만 매 프레임 갱신
    //   준비도 = min(기력 충전 비율, 발동 직후 재장전 비율). 덜 찼으면 어두운 막이
    //   남은 만큼 위쪽에 남고, 다 차는 순간 막이 사라지며 한 번 반짝인다.
    const SK_REFILL = 0.42;
    const skRefillT = [0, 0];
    const skMaskSt = [{ rem: 1, h: 0 }, { rem: 1, h: 0 }];
    function skFlash(n) {
      const el = document.getElementById("sk" + (n + 1) + "-flash");
      if (!el || !el.classList) return;
      el.classList.remove("on");
      void el.offsetWidth;      // 애니메이션 재시작
      el.classList.add("on");
    }
    // [v63.1] 🌀 회피 버튼 쿨다운 — 남은 시간만큼 어두운 막이 위에서 걷힌다
    const dgMaskSt = { rem: 0 };
    function dodgeBtnTick() {
      if (typeof document === "undefined" || !document.getElementById) return;
      const rem = player.dodgeCd > 0 ? Math.min(1, player.dodgeCd / DODGE_CD) : 0;
      if (Math.abs(rem - dgMaskSt.rem) < 0.004) return;
      const wasOn = dgMaskSt.rem > 0.004;
      dgMaskSt.rem = rem;
      const wrap = document.getElementById("dg-cd");
      const dark = document.getElementById("dg-dark");
      const btn = document.getElementById("btn-dodge");
      if (!wrap || !dark) return;
      const on = rem > 0.004;
      if (wrap.classList) wrap.classList.toggle("on", on);
      if (on) dark.style.transform = "scaleY(" + rem.toFixed(3) + ")";
      if (btn && btn.classList) btn.classList.toggle("ready", !on);
      if (wasOn && !on && btn && btn.classList) {
        btn.classList.remove("ready");
        void btn.offsetWidth;
        btn.classList.add("ready");
      }
    }
    function skBtnTick(dt) {
      if (typeof document === "undefined" || !document.getElementById) return;
      for (let n = 0; n < 2; n++) if (skRefillT[n] > 0) skRefillT[n] = Math.max(0, skRefillT[n] - dt);
      const char = state.activeChar === "saeryeong" ? "saeryeong" : "kangchan";
      const rawAll = (progress.skillSlots && progress.skillSlots[char]) || [];
      for (let n = 0; n < 2; n++) {
        const st = skMaskSt[n];
        const list = Array.isArray(rawAll[n]) ? rawAll[n] : [];
        let rem = 1, short = false;
        if (list.length) {
          const idx = (COMBO_IDX[char][n] || 0) % list.length;
          const act = skActOf(char, list[idx]);
          if (act) {
            const cost = act.cost || 0;
            const eR = cost > 0 ? Math.min(1, state.spGauge / cost) : 1;
            short = cost > 0 && state.spGauge < cost;
            const lR = skRefillT[n] > 0 ? 1 - skRefillT[n] / SK_REFILL : 1;
            rem = Math.max(0, 1 - Math.min(eR, lR));
          }
        }
        if (Math.abs(rem - st.rem) < 0.0015) continue;     // 변화 없으면 DOM 무접촉
        const wasOn = st.rem > 0.004;
        st.rem = rem;
        const wrap = document.getElementById("sk" + (n + 1) + "-cd");
        const dark = document.getElementById("sk" + (n + 1) + "-dark");
        const edge = document.getElementById("sk" + (n + 1) + "-edge");
        const btn = document.getElementById("btn-skill" + (n + 1));
        if (btn && btn.classList) btn.classList.toggle("short", short);
        if (!wrap || !dark) continue;
        const on = rem > 0.004;
        if (wrap.classList) wrap.classList.toggle("on", on);
        if (on) {
          dark.style.transform = "scaleY(" + rem.toFixed(3) + ")";
          if (edge) {
            if (!st.h) st.h = wrap.clientHeight || 78;   // 마스크 레이어 높이 기준
            edge.style.transform = "translateY(" + (rem * st.h).toFixed(1) + "px)";   // 어두운 막의 아래 경계
          }
        }
        if (wasOn && !on) skFlash(n);
      }
    }

    // 무공 창 — 스킬 콤보 순서 편집기
    function renderComboEditor() {
      const host = document.getElementById("combo-editor");
      if (!host) return;
      const char = skillUiChar === "saeryeong" ? "saeryeong" : "kangchan";
      const acts = comboActions(char);
      const slots = comboSlots(char);
      const who = char === "kangchan" ? "강찬" : "새령";
      const slotHtml = [0, 1].map((n) => {
        const list = slots[n] || [];
        const rows = list.map((id, i) => {
          const a = acts.find((x) => x.id === id);
          return `<div class="ce-row">
            ${skIconHtml(id, "ce-ico")}
            <b>${i + 1}. ${a ? a.name : "?"}</b>
            <span class="ce-btns">
              <button type="button" data-act="up" data-slot="${n}" data-i="${i}" ${i === 0 ? "disabled" : ""}>▲</button>
              <button type="button" data-act="down" data-slot="${n}" data-i="${i}" ${i === list.length - 1 ? "disabled" : ""}>▼</button>
              <button type="button" class="del" data-act="del" data-slot="${n}" data-i="${i}">✕</button>
            </span>
          </div>`;
        }).join("") || `<div class="ce-empty">비어 있음 — 아래에서 추가</div>`;
        const adds = acts.filter((a) => list.indexOf(a.id) < 0).map((a) =>
          `<button type="button" class="ce-add-btn" data-act="add" data-slot="${n}" data-id="${a.id}" ${list.length >= COMBO_MAX ? "disabled" : ""}>+ ${skIconHtml(a.id, "ce-add-ico")}<span>${a.name}</span></button>`
        ).join("");
        return `<div class="ce-slot">
          <div class="ce-slot-head">스킬 ${n + 1} <span>${list.length}/${COMBO_MAX}</span></div>
          ${rows}
          <div class="ce-add">${adds || `<span class="ce-none">넣을 스킬 없음</span>`}</div>
        </div>`;
      }).join("");
      host.innerHTML = `<div class="ce-head">⚔️ ${who} 스킬 콤보 순서 — 우측 <b>[스킬 1]</b>·<b>[스킬 2]</b> 버튼이 이 순서대로 나갑니다
        <em>이기어검술은 ↓↘→+공격(아도겐) 커맨드 전용</em></div>
        <div class="ce-slots">${slotHtml}</div>`;
    }

    (function wireComboEditor() {
      const host = document.getElementById("combo-editor");
      if (!host) return;
      host.addEventListener("click", (e) => {
        const b = e.target && e.target.closest ? e.target.closest("button") : null;
        if (!b) return;
        e.preventDefault();
        e.stopPropagation();
        const act = b.getAttribute("data-act");
        const slot = parseInt(b.getAttribute("data-slot"), 10) || 0;
        const char = skillUiChar === "saeryeong" ? "saeryeong" : "kangchan";
        const slots = comboSlots(char);
        const list = slots[slot];
        const i = parseInt(b.getAttribute("data-i"), 10) || 0;
        if (act === "up" && i > 0) {
          const t = list[i - 1]; list[i - 1] = list[i]; list[i] = t;
        } else if (act === "down" && i < list.length - 1) {
          const t = list[i + 1]; list[i + 1] = list[i]; list[i] = t;
        } else if (act === "del") {
          list.splice(i, 1);
        } else if (act === "add") {
          const id = b.getAttribute("data-id");
          if (list.length < COMBO_MAX && list.indexOf(id) < 0) list.push(id);
        } else {
          return;
        }
        COMBO_IDX[char][slot] = 0;
        skBtnSig = "";
        requestSave();                  // [v48] 콤보 순서도 저장
        renderComboEditor();
        updateSkillButtons();
      });
    })();


    // =========================================================================
    // [v42] 강찬 신규 무공 — 이기어검술(以氣馭劍術)
    //   ① 주문 외우기(전용 6프레임 시트) → ② 등 뒤 부채꼴로 벽조목 검 6자루가
    //   0.10초 간격으로 하나씩 소환·부유 → ③ 시전 1초 뒤 살아 있는 적을 찾아
    //   사출 → ④ 7초 동안 매 프레임 목표의 최신 위치를 추적(턴 레이트 제한 호밍),
    //   통과 베기·재조준·호위 선회 → ⑤ 기운으로 흩어지며 소멸. 재사용 10초.
    // =========================================================================
    const YIGI = {
      id: "kc_a11", name: "이기어검술", cost: 2,
      cd: 10, castTime: 1.0, duration: 7.0,
      count: 6, summonStart: 0.16, summonGap: 0.10,
      turnRate: 5.4, cruise: 660, launchSpeed: 340, orbitSpeed: 300,
      closeRange: 240, closeSlow: 0.62, closeTurn: 1.8,
      hitW: 30, hitH: 40, hitCd: 0.40, enemyHitCd: 0.20,
      baseDmg: 13, searchRange: 620, retargetRange: 900,
      fadeTime: 0.35, color: "#7dd3fc"
    };
    const yigi = { cd: 0, cast: 0, fly: 0, launched: false, swords: [], now: 0, sfxAt: -9, fading: false };
    const YIGI_SPRITES = { sword: { src: "assets/sprites/yigi_sword.webp?v=63.9.1" } };
    const YIGI_CACHE = {};
    // [v58.6] 검 1자루(160×160) — 새 황금 용검을 가로로 눕혀 칼끝이 오른쪽(+x).
    //   알파 bbox (x, y)-(x+w, y+h) · 각도 0 이면 그대로 오른쪽을 향한다.
    const YIGI_SWORD_SRC = { x: 3, y: 69, w: 154, h: 22 };
    const YIGI_SWORD_ASPECT = 0.142857;      // h / w — 그릴 때 세로를 여기서 뽑는다
    const YIGI_SWORD_LEN = 130;        // 화면에 그리는 검 길이(px)
    // [분리] preloadSpriteSet 은 js/assets.js 에서 정의된다 — 호출도 그 파일 끝에서 한다.

    function yigiEnemyPoint(e) {
      return { x: e.x, y: e.y - (e.z || 0) - 46 };
    }
    function yigiAlive(e) {
      return !!e && e.hp > 0 && enemies.indexOf(e) >= 0;
    }
    // 주변(강찬 기준) 살아 있는 적 — 가까운 순
    function yigiNearEnemies(x, y, range) {
      const out = [];
      for (const e of enemies) {
        if (!yigiAlive(e)) continue;
        const p = yigiEnemyPoint(e);
        if (Math.hypot(p.x - x, p.y - y) <= range) out.push(e);
      }
      out.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
      return out;
    }
    // 검 위치에서 가장 가까운 살아 있는 적 (없으면 null → 호위 선회)
    function yigiPickTarget(x, y, range) {
      let best = null, bd = range;
      for (const e of enemies) {
        if (!yigiAlive(e)) continue;
        const p = yigiEnemyPoint(e);
        const d = Math.hypot(p.x - x, p.y - y);
        if (d <= bd) { bd = d; best = e; }
      }
      return best;
    }

    function castYiGiSword() {
      if (state.mode !== "playing") return;
      if (state.activeChar !== "kangchan") {
        spawnEffect(player.x, player.y, 52, "#94a3b8", 24, "강찬 전용 무공이옵니다");
        return;
      }
      if (player.hurtTimer > 0 || player.knockdownTimer > 0) return;
      if (yigi.cast > 0 || yigi.fly > 0) return;
      if (yigi.cd > 0) {
        spawnEffect(player.x, player.y, 52, "#94a3b8", 22, `재사용까지 ${yigi.cd.toFixed(1)}초`);
        return;
      }
      if (state.spGauge < YIGI.cost) {
        spawnEffect(player.x, player.y, 45, "#94a3b8", 22, `기력 ${YIGI.cost}칸 필요!`);
        return;
      }

      state.spGauge = Math.max(0, state.spGauge - YIGI.cost);
      yigi.cd = YIGI.cd;
      yigi.cast = YIGI.castTime;
      yigi.fly = 0;
      yigi.launched = false;
      yigi.fading = false;
      yigi.swords = [];
      const lv = Math.max(1, getSkillLevel(YIGI.id));
      for (let i = 0; i < YIGI.count; i++) {
        // 등 뒤 부채꼴 — 몸 뒤 중심에서 위로 부채꼴로 펼치고, 각 검은 바깥쪽을 향한다
        const R = (56 + (i % 2) * 4) * FX_S;      // [v59.0] 크게 키운 몸 뒤로 부채꼴도 넓게
        const phi = -Math.PI / 2 + (i - (YIGI.count - 1) / 2) * 0.40;
        const baseSy = player.y - 50 + Math.sin(phi) * R * 0.82;
        yigi.swords.push({
          idx: i,
          x: player.x - player.facing * (54 * FX_S) + Math.cos(phi) * R,   // [v59.0] 넓힌 부채꼴만큼 기준점도 뒤로
          sy: baseSy, baseSy,
          angle: phi,
          baseAngle: phi,
          speed: 0, pop: 0, shown: false,
          summonAt: YIGI.summonStart + i * YIGI.summonGap,
          target: null, hits: new Map(), trail: [], retargets: 0, freeFly: 0,
          fade: 0, alpha: 1, mode: "hover"
        });
      }
      // 시전 중에는 이동·공격 잠금 (주문에 집중)
      player.attackTimer = YIGI.castTime;
      player.attackMaxTimer = YIGI.castTime;
      player.attackKind = null;
      player.hitApplied = true;
      player.skillActiveTimer = YIGI.castTime;
      player.skillId = YIGI.id;
      player.skillColor = YIGI.color;
      player.skillAuraScale = 1.2;
      player.invulnTimer = Math.max(player.invulnTimer, 0.55);
      player.castTimer = YIGI.castTime;      // [v42] drawPlayer 가 이 값을 보고 전용 시트를 그린다
      yigiBtnSig = "";
      updateYigiButton();
      updateHud();
      SFX.sample("whoosh", { vol: 0.66 });   // [v52] 주문 → 검이 등 뒤로 소환
      spawnEffect(player.x, player.y, 126, YIGI.color, 74, "이기어검술!");
      if (typeof window !== "undefined") window.__v42Yigi = { cast: true, lv };
    }

    function yigiUpdateCast(dt) {
      yigi.cast = Math.max(0, yigi.cast - dt);
      const elapsed = YIGI.castTime - yigi.cast;
      for (const sw of yigi.swords) {
        if (!sw.shown && elapsed >= sw.summonAt) {
          sw.shown = true;
          sw.pop = 0.001;
          spawnEffect(sw.x, sw.baseSy, 0, "#93e6ff", 20, "", { sparks: 5, life: 0.24 });
          SFX.playSlash(700 + sw.idx * 45, 0.05);
        }
        if (sw.shown && sw.pop < 1) sw.pop = Math.min(1, sw.pop + dt * 5.5);
        // 공중 부유 + 미세 진동
        sw.sy = sw.baseSy + Math.sin(state.animTime * 5.4 + sw.idx * 1.1) * 3.4;
        sw.angle = sw.baseAngle + Math.sin(state.animTime * 3.2 + sw.idx * 0.8) * 0.10;
      }
      if (yigi.cast <= 0) yigiLaunch();
    }

    function yigiLaunch() {
      yigi.launched = true;
      yigi.fly = YIGI.duration;
      const near = yigiNearEnemies(player.x, player.y - 46, YIGI.searchRange);
      yigi.swords.forEach((sw, i) => {
        if (!sw.shown) { sw.shown = true; sw.pop = 1; }
        sw.pop = 1;
        sw.mode = "fly";
        sw.speed = YIGI.launchSpeed;
        sw.hits = new Map();
        sw.trail.length = 0;
        sw.retargets = 0;
        // 적이 여럿이면 골고루 분산, 적으면 집중, 없으면 바라보는 전방으로
        sw.target = near.length ? near[i % near.length] : null;
        sw.freeFly = sw.target ? 0 : 0.55;   // 적이 없으면 바라보는 전방으로 한 번 사출한 뒤 선회
        const tp = sw.target ? yigiEnemyPoint(sw.target) : { x: player.x + player.facing * 420, y: player.y - 72 };
        sw.angle = Math.atan2(tp.y - sw.sy, tp.x - sw.x);
      });
      player.castTimer = 0;
      state.shake = Math.max(state.shake || 0, 15);
      state.hitstop = Math.max(state.hitstop || 0, 0.1);
      SFX.sample("flame", { vol: 0.8 });   // [v52] 이기어검 폭발
      spawnEffect(player.x - player.facing * 20, player.y, 70, "#bae6fd", 96, "사출!");
    }

    function yigiUpdateFlight(dt) {
      yigi.fly = Math.max(0, yigi.fly - dt);
      const lv = Math.max(1, getSkillLevel(YIGI.id));
      const { dmgMult } = calcPlayerStats();
      const hitBase = YIGI.baseDmg * (1 + (lv - 1) * 0.25) * dmgMult;

      for (const sw of yigi.swords) {
        if (sw.fade > 0) continue;
        // ── 목표 검증: 죽었거나 사라졌으면 즉시 주변의 다른 적으로 재지정 ──
        if (!yigiAlive(sw.target)) {
          const prev = sw.target;
          sw.target = yigiPickTarget(sw.x, sw.sy, YIGI.retargetRange);
          if (sw.target && prev) sw.retargets += 1;
        }
        let tx, ty;
        if (sw.target) {
          const tp = yigiEnemyPoint(sw.target);   // 매 프레임 최신 위치
          tx = tp.x; ty = tp.y;
        } else if (sw.freeFly > 0) {
          // 사출 직후 — 현재 방향으로 곧게 뻗어 나간다
          sw.freeFly = Math.max(0, sw.freeFly - dt);
          tx = sw.x + Math.cos(sw.angle) * 240;
          ty = sw.sy + Math.sin(sw.angle) * 240;
        } else {
          // 주변에 적이 없으면 강찬 주변을 호위 선회
          const ang = state.animTime * 1.7 + sw.idx * (Math.PI * 2 / YIGI.count);
          tx = player.x + Math.cos(ang) * (74 + (sw.idx % 2) * 12);
          ty = player.y - 62 + Math.sin(ang) * (28 + (sw.idx % 3) * 7);
        }
        // ── 턴 레이트 제한 호밍 ── (목표에 가까울수록 감속·선회력 상승 → 놓치지 않고 감아 돈다)
        const distT = sw.target ? Math.hypot(tx - sw.x, ty - sw.sy) : 999;
        const closeK = sw.target ? Math.max(0, Math.min(1, (YIGI.closeRange - distT) / YIGI.closeRange)) : 0;
        const desired = Math.atan2(ty - sw.sy, tx - sw.x);
        let diff = desired - sw.angle;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const maxTurn = (sw.target ? YIGI.turnRate * (1 + YIGI.closeTurn * closeK) : YIGI.turnRate * 0.75) * dt;
        if (diff > maxTurn) diff = maxTurn; else if (diff < -maxTurn) diff = -maxTurn;
        sw.angle += diff;
        if (sw.angle > Math.PI) sw.angle -= Math.PI * 2; else if (sw.angle < -Math.PI) sw.angle += Math.PI * 2;
        const wantSpeed = sw.target ? YIGI.cruise * (1 - YIGI.closeSlow * closeK)
          : (sw.freeFly > 0 ? YIGI.cruise : YIGI.orbitSpeed);
        sw.speed += (wantSpeed - sw.speed) * Math.min(1, dt * 3.2);
        const vx = Math.cos(sw.angle) * sw.speed;
        const vy = Math.sin(sw.angle) * sw.speed;
        sw.x += vx * dt;
        sw.sy += vy * dt;
        // 화면 밖으로 완전히 벗어나지 않게 월드 경계에서만 막는다
        if (sw.x < 40) { sw.x = 40; sw.angle = Math.PI - sw.angle; }
        if (sw.x > TUNING.worldW - 40) { sw.x = TUNING.worldW - 40; sw.angle = Math.PI - sw.angle; }
        if (sw.sy < -220) sw.sy = -220;
        if (sw.sy > TUNING.worldH + 60) sw.sy = TUNING.worldH + 60;
        sw.trail.unshift({ x: sw.x, sy: sw.sy, a: sw.angle });
        if (sw.trail.length > 4) sw.trail.pop();

        // ── 명중: 한 자루는 적을 관통해 계속 날아간다 (적별 짧은 내부 쿨다운) ──
        for (const e of enemies) {
          if (!yigiAlive(e)) continue;
          const ep = yigiEnemyPoint(e);
          if (Math.abs(sw.x - ep.x) > YIGI.hitW || Math.abs(sw.sy - ep.y) > YIGI.hitH) continue;
          if (yigi.now - (sw.hits.get(e) || -99) < YIGI.hitCd) continue;
          if (yigi.now - (e.yigiHitAt || -99) < YIGI.enemyHitCd) continue;
          sw.hits.set(e, yigi.now);
          e.yigiHitAt = yigi.now;
          const dmg = Math.max(4, Math.round(hitBase * (0.9 + Math.random() * 0.2)));
          damageEnemy(e, dmg, Math.sign(e.x - sw.x) * 60, false, false, { spGain: 0.08 });
          spawnEffect(e.x, e.y, 34 + (e.z || 0), "#93e6ff", 22, "", { sparks: 4, life: 0.2 });
          state.shake = Math.max(state.shake || 0, 3);
          if (yigi.now - yigi.sfxAt > 0.09) { yigi.sfxAt = yigi.now; SFX.sample("slash_metal", { vol: 0.42, gap: 90 }); }   // [v52] 검 6자루 관통
        }
      }
      if (yigi.fly <= 0) yigiDissipate();
    }

    function yigiDissipate() {
      if (yigi.fading) return;
      yigi.fading = true;
      for (const sw of yigi.swords) {
        if (sw.fade > 0) continue;
        sw.fade = YIGI.fadeTime;
        sw.alpha = 1;
        spawnEffect(sw.x, sw.sy, 0, YIGI.color, 18, "", { sparks: 4, life: 0.28 });
      }
      SFX.playSlash(320, 0.12);
    }

    function updateYigiSwords(dt) {
      yigi.now += dt;
      if (yigi.cd > 0) yigi.cd = Math.max(0, yigi.cd - dt);
      if (yigi.cast > 0) {
        yigiUpdateCast(dt);
      } else if (yigi.fly > 0) {
        yigiUpdateFlight(dt);
      }
      // 소멸 페이드
      for (let i = yigi.swords.length - 1; i >= 0; i--) {
        const sw = yigi.swords[i];
        if (sw.fade > 0) {
          sw.fade = Math.max(0, sw.fade - dt);
          sw.alpha = sw.fade / YIGI.fadeTime;
          if (sw.fade <= 0) yigi.swords.splice(i, 1);
        }
      }
      if (player.castTimer > 0) player.castTimer = Math.max(0, player.castTimer - dt);
      updateYigiButton();
    }

    // [v43] ⚡ 이기어검술 검 — 매 프레임 rotate+drawImage(회전 샘플링)를 하던 것을
    //   각도 48단계로 미리 구워 둔 스프라이트 캐시에서 골라 blit 한다(축 정렬·스케일만).
    const YIGI_SWORD_ANGLE_STEPS = 48;
    const YIGI_SWORD_PAD = 160;              // 스프라이트 한 장 크기(검 130px + 회전 여유)
    let YIGI_SWORD_ATLAS = null;
    function yigiSwordAtlas() {
      if (YIGI_SWORD_ATLAS) return YIGI_SWORD_ATLAS;
      const entry = YIGI_CACHE.sword;
      if (!entry || !entry.ready || !entry.img) return null;
      const S = YIGI_SWORD_PAD;
      const list = [];
      for (let k = 0; k < YIGI_SWORD_ANGLE_STEPS; k++) {
        const c = document.createElement("canvas");
        c.width = S; c.height = S;
        const g2 = c.getContext("2d");
        if (!g2) return null;
        g2.translate(S / 2, S / 2);
        g2.rotate((k / YIGI_SWORD_ANGLE_STEPS) * Math.PI * 2);
        g2.imageSmoothingEnabled = true;
        g2.drawImage(entry.img, YIGI_SWORD_SRC.x, YIGI_SWORD_SRC.y, YIGI_SWORD_SRC.w, YIGI_SWORD_SRC.h,
          -YIGI_SWORD_LEN / 2, -YIGI_SWORD_LEN * YIGI_SWORD_ASPECT / 2, YIGI_SWORD_LEN, YIGI_SWORD_LEN * YIGI_SWORD_ASPECT);
        c.__key = "cvs_sword";   // 하네스/검수용 식별자
        // [v59.0] ⚡ 회전 셀도 알파 경계만 찍는다 — 160² 칸에서 실제 검은 1/4 도 안 된다
        try {
          const probe = document.createElement("canvas");
          if (typeof HTMLCanvasElement !== "undefined" && probe instanceof HTMLCanvasElement) {
            const d = g2.getImageData(0, 0, S, S).data;
            let x0 = S, y0 = S, x1 = -1, y1 = -1;
            for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
              if (d[(y * S + x) * 4 + 3] > 4) {
                if (x < x0) x0 = x; if (x > x1) x1 = x;
                if (y < y0) y0 = y; if (y > y1) y1 = y;
              }
            }
            if (x1 >= 0) c.__crop = { x: Math.max(0, x0 - 1), y: Math.max(0, y0 - 1), w: Math.min(S, x1 + 2) - Math.max(0, x0 - 1), h: Math.min(S, y1 + 2) - Math.max(0, y0 - 1) };
          }
        } catch (_) {}
        list.push(c);
      }
      YIGI_SWORD_ATLAS = list;
      return list;
    }

    function drawSwordSprite(x, sy, angle, scale, alpha) {
      const list = yigiSwordAtlas();
      ctx.save();
      ctx.translate(x, sy);
      ctx.globalAlpha = alpha;
      if (list) {
        let k = Math.round(((angle / (Math.PI * 2)) % 1) * YIGI_SWORD_ANGLE_STEPS);
        k = ((k % YIGI_SWORD_ANGLE_STEPS) + YIGI_SWORD_ANGLE_STEPS) % YIGI_SWORD_ANGLE_STEPS;
        const S = YIGI_SWORD_PAD * scale;
        const crop = list[k] && list[k].__crop;
        if (crop) {
          // [v59.0] 검 그림이 있는 사각형만 1:1 로 붙인다 (빈 칸 픽셀 제거)
          ctx.drawImage(list[k], crop.x, crop.y, crop.w, crop.h,
            -S / 2 + crop.x * scale, -S / 2 + crop.y * scale, crop.w * scale, crop.h * scale);
        } else {
          ctx.drawImage(list[k], -S / 2, -S / 2, S, S);
        }
        // 검수용 — 이번 프레임에 고른 각도 버킷(하네스가 회전을 확인한다)
        if (typeof window !== "undefined") window.__v43SwordSlot = { k, step: (Math.PI * 2) / YIGI_SWORD_ANGLE_STEPS };
      } else {
        const entry = YIGI_CACHE.sword;
        if (entry && entry.ready && entry.img) {
          ctx.rotate(angle);
          ctx.imageSmoothingEnabled = true;
          const w = YIGI_SWORD_LEN * scale, h = YIGI_SWORD_LEN * YIGI_SWORD_ASPECT * scale;
          ctx.drawImage(entry.img, YIGI_SWORD_SRC.x, YIGI_SWORD_SRC.y, YIGI_SWORD_SRC.w, YIGI_SWORD_SRC.h,
            -w / 2, -h / 2, w, h);
        } else {
          ctx.strokeStyle = "#93e6ff";
          ctx.lineWidth = 3 * scale;
          ctx.beginPath(); ctx.moveTo(-50 * scale, 0); ctx.lineTo(50 * scale, 0); ctx.stroke();
        }
      }
      ctx.restore();
    }

    function drawYigiSword(sw) {
      const alpha = sw.fade > 0 ? Math.max(0, sw.alpha) : 1;
      const scale = (0.4 + 0.6 * Math.min(1, sw.pop || 1)) * FX_S;      // [v59.0] 검도 몸집 비율로
      // 잔상 궤적 — 진행 방향으로 흐르는 빛
      for (let i = sw.trail.length - 1; i >= 1; i--) {
        const t = sw.trail[i];
        drawSwordSprite(t.x, t.sy, t.a, scale * (1 - i * 0.10), alpha * 0.22 * (1 - i / sw.trail.length));
      }
      drawSwordSprite(sw.x, sw.sy, sw.angle, scale, alpha);
      // 검끝 발광
      ctx.save();
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.arc(sw.x + Math.cos(sw.angle) * 46 * scale, sw.sy + Math.sin(sw.angle) * 46 * scale, 2.8 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 주문을 외우는 동안 등 뒤에 감도는 기운·부적 룬
    function drawYigiCastAura() {
      const t = YIGI.castTime - yigi.cast;
      const k = Math.min(1, t / 0.22);
      const fade = Math.min(1, yigi.cast / 0.22);
      const a0 = k * fade;
      const cx = player.x, cy = player.y - player.z - 54;
      const back = player.facing > 0 ? -1 : 1;
      ctx.save();
      ctx.translate(cx, cy);
      // 1) 등 뒤로 퍼지는 부채꼴 기운 3겹
      for (let r = 0; r < 3; r++) {
        ctx.globalAlpha = (0.42 - r * 0.1) * a0;
        ctx.strokeStyle = r % 2 ? "#e0f2fe" : "#38bdf8";
        ctx.lineWidth = 2.6 - r * 0.6;
        const rad = 42 + r * 15 + Math.sin(state.animTime * 5 + r) * 3;
        const mid = back > 0 ? 0 : Math.PI;
        ctx.beginPath();
        ctx.arc(back * 12, 6, rad, mid - 1.45, mid + 1.45);
        ctx.stroke();
      }
      // 2) 회전하는 부적 룬 6개
      for (let i = 0; i < 6; i++) {
        const ang = state.animTime * 1.7 + i * (Math.PI * 2 / 6);
        const px = Math.cos(ang) * 54, py = Math.sin(ang) * 21 + 4;
        ctx.globalAlpha = (0.34 + 0.26 * Math.sin(state.animTime * 6 + i)) * a0;
        ctx.fillStyle = "#bae6fd";
        ctx.fillRect(px - 2.5, py - 5.5, 5, 11);
      }
      // 3) 발밑 기운 링
      ctx.globalAlpha = 0.55 * a0;
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, player.z + 50, 30 + Math.sin(state.animTime * 4) * 4, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // [v58.5] 주문 4프레임 전용 시트 (강찬과 같은 몸 높이·같은 발끝 기준)
    function drawKangchanCastSprite(x, y, z, facing, elapsed) {
      const cfg = EMBEDDED_SPRITES.kangchan_cast;
      const entry = spriteCache.kangchan_cast;
      if (!cfg || !entry || !entry.ready || !entry.img) return false;
      const fi = Math.max(0, Math.min(3, Math.floor(elapsed * 4.2)));
      // [v63.8] 🎛️ 튜닝표(시전 시트는 전체 값 "*") — 발높이·좌우반전
      const cFoot = charTuneFoot("kangchan_cast", "*");
      const cFlip = charTuneFlip("kangchan_cast", "*");
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y - z + cFoot));
      ctx.scale(facing * (cFlip ? -1 : 1), 1);
      ctx.imageSmoothingEnabled = true;
      // [v59.0] 주문 시트도 1.5배 — 몸집이 커져도 발끝 기준선은 그대로
      const set = charFrameSet("kangchan_cast", cfg, entry, HERO_S, heroScaleOf("kangchan_cast", cfg));   // [v61.2] 프레임별 배율
      const bakedC = set.frames[fi];
      if (bakedC) {
        const bs = (typeof bakedC.__sc === "number") ? bakedC.__sc : HERO_S;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bakedC, Math.round(-cfg.drawW * bs / 2 + bakedC.__bx * bs),
          Math.round(-cfg.drawH * bs + cfg.offsetY * bs + bakedC.__by * bs), bakedC.width, bakedC.height);
      } else {
        const cbx = cfg.rects ? charFrameBoxes("kangchan_cast", cfg, entry)[fi] : null;
        if (cbx && cbx.sx != null) {
          const cpx = cfg.px || 1;
          ctx.drawImage(entry.img, cbx.sx * cpx, cbx.sy * cpx, cbx.w * cpx, cbx.h * cpx,
            -set.w / 2 + cbx.x * HERO_S, -set.h + cfg.offsetY * HERO_S + cbx.y * HERO_S,
            cbx.w * HERO_S, cbx.h * HERO_S);
        } else {
          ctx.drawImage(entry.img, fi * cfg.frameW, 0, cfg.frameW, cfg.frameH,
            -set.w / 2, -set.h + cfg.offsetY * HERO_S, set.w, set.h);
        }
      }
      ctx.restore();
      if (typeof window !== "undefined") window.__v42CastFrame = fi;
      return true;
    }

    // [v42] 검수용 노출 (하네스·브라우저 테스트가 상태를 직접 확인한다)
    if (typeof window !== "undefined") {
      window.__v42 = {
        castYiGiSword, updateYigiSwords, YIGI, getYigi: () => yigi, getYigiSwords: () => yigi.swords,
        YIGI_SPRITES, YIGI_CACHE, drawYigiSword, drawKangchanCastSprite, drawYigiCastAura,
        isCasting: () => yigi.cast > 0, cooldown: () => yigi.cd, flying: () => yigi.fly,
        buttonState: () => yigiBtnSig
      };
    }

    let yigiBtnSig = "";
    function updateYigiButton() {
      // [v48] 이기어검술은 아도겐(↓↘→+공격) 커맨드 전용 — 전용 버튼이 없어져 버튼 표시는 하지 않는다
      yigiBtnSig = "cmd";
    }

    // =========================================================================
    // [스킬창 & 상점 UI]
    // =========================================================================
