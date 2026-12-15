/* =========================================================================
 * 착귀갑사-연  js/combat.js
 * 타격 판정·피격·적 원거리 공격·적 특수기
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (9개) ---
   damageEnemy, triggerSealPassivesOnHit, resolvePlayerAttackHits, updateCrescentProjectile, hurtPlayerFromEnemy, fireEnemyArrow
   fireFoxOrb, executeEnemySpecial, applyHitstop
   ------------------------------------ */
    // [v63.9] 적중 히트스톱 — 상한(HITSTOP_MAX) + 대상별 재적용 가드(HITSTOP_GUARD).
    //   다단히트·다수 적 동시 적중이 겹쳐도 '더한 값'으로 누적되지 않고(항상 max),
    //   상한을 넘지 않으며, 같은 대상에 연달아 걸리는 것도 가드 간격만큼 막는다.
    function applyHitstop(target, dur, force = false) {
      if (!target) return 0;
      const want = Math.min(HITSTOP_MAX, Math.max(0, Number(dur) || 0));
      if (!(want > 0)) return target.hitstop || 0;
      const now = state.animTime || 0;
      if (!force && target.hitstopUntil && now < target.hitstopUntil) return target.hitstop || 0;
      target.hitstop = Math.min(HITSTOP_MAX, Math.max(target.hitstop || 0, want));
      target.hitstopUntil = now + HITSTOP_GUARD;
      return target.hitstop;
    }
    function damageEnemy(enemy, amount, knockVx, knockdown, isCritical = false, opts = null) {
      // [v63.7] 👹 계단 하강 연출 중인 두목은 맞지 않는다 — 연출이 중간에 끊기지 않게
      if (enemy.introDescent && enemy.introDescent.phase !== "done") return;
      // [v37] 장비 치명타 — 확률에 걸리면 피해가 (150% + 치명타 피해%)로 터진다
      const gst = calcPlayerStats();
      if (!isCritical && gst.critChance > 0 && Math.random() * 100 < gst.critChance) {
        amount *= 1.5 + (gst.critDmg || 0) / 100;
        isCritical = true;
      }
      enemy.hp -= amount;
      // [v35] 히트스톱 — 약타 45ms, 강타·발차기·박치기 60ms 동안 피격자의 몸과 모션이 멈춘다 ([v63.9] 상한·가드)
      const heavyHit = !!(knockdown || isCritical || amount >= 24);
      applyHitstop(enemy, heavyHit ? HITSTOP_HEAVY : HITSTOP_LIGHT);
      enemy.hurtTimer = heavyHit ? 0.28 : 0.18;
      enemy.hurtMax = enemy.hurtTimer;
      // [v63.10] 막타·강스킬은 넉백이 한 번 더 뚜렷하게 (v63.9 값 × 1.35)
      enemy.vx = knockVx * ((heavyHit && knockVx) ? VFX_KNOCK_HEAVY : 1);
      // [v63.10] 적중의 묵직함 — 피격 플래시 · 적 경련 · 방향성 카메라 펀치 · 참격선 · 스파크
      //   (막타·강스킬은 발밑 충격파 링 · 흙먼지 · 짧은 암전 대비까지)
      vfxHit(enemy, heavyHit);

      if (enemy.hp <= 0) {
        setEnemySpeech(enemy, pickRandom(MOB_GROANS.death), 1.4);
      } else if (knockdown) {
        enemy.knockdownTimer = 0.95;
        enemy.vz = 240;
        setEnemySpeech(enemy, enemy.isBoss ? pickRandom(MOB_GROANS.bossHurt) : pickRandom(MOB_GROANS.knockdown), 1.6);
      } else if (isCritical || amount >= enemy.maxHp * 0.32) {
        setEnemySpeech(enemy, enemy.isBoss ? pickRandom(MOB_GROANS.bossHurt) : pickRandom(MOB_GROANS.critical), 1.5);
      }

      // [v37] '기력 회복' 옵션은 적중 시 기력 충전량을 늘린다
      const spGainMult = (1 + getSkillLevel(state.activeChar === "kangchan" ? "kc_p3" : "sr_p6") * 0.13) * (1 + (gst.spRegen || 0) / 100);
      const spMul = (opts && typeof opts.spGain === "number") ? opts.spGain : 1;   // [v42] 다단히트 무공용 배율
      state.spGauge = Math.min(5.0, state.spGauge + 0.22 * spGainMult * spMul);
      state.comboHits = (state.comboHits || 0) + 1;
      state.comboTimer = 2.2;
      state.hudDirty = true;
    }

    function triggerSealPassivesOnHit(hitX, dmgMult) {
      const owned = progress.sealPassives || [];
      if (owned.length === 0) return;
      const aliveTargets = enemies.filter((e) => e.hp > 0);
      if (aliveTargets.length === 0) return;
      const target = aliveTargets[0];

      if (owned.includes("sp_sword_wave") && Math.random() < 0.30) {
        projectiles.push({
          x: player.x + player.facing * 26,
          y: player.y,
          vx: player.facing * 620,
          dmg: Math.round(28 * dmgMult),
          life: 0.72,
          color: "#38bdf8",
          kind: "sword_wave"
        });
        spawnEffect(player.x + player.facing * 35, player.y, 28, "#38bdf8", 36, "검기 발산!");
        // [v31] 검기가 실제로 칼에서 뻗어 나가는 모습
        spawnSpriteFx("slashArc", { frame: 1, at: "front", x: player.x + player.facing * 56, y: player.y, z: 30, scale: 0.82, life: 0.26, facing: player.facing });
      }
      if (owned.includes("sp_thunder") && Math.random() < 0.24) {
        damageEnemy(target, Math.round(36 * dmgMult), 0, false, true);
        spawnEffect(target.x, target.y, 44, "#fde047", 110, "⚡ 천둥 벼락!");
        SFX.playSkill();
      }
      if (owned.includes("sp_hairpin") && Math.random() < 0.26) {
        projectiles.push({
          x: player.x + player.facing * 20,
          y: player.y - 12,
          vx: player.facing * 720,
          dmg: Math.round(24 * dmgMult),
          life: 0.65,
          color: "#fbbf24",
          kind: "hairpin"
        });
        spawnEffect(player.x + player.facing * 20, player.y, 22, "#fbbf24", 40, "금비녀!");
      }
      if (owned.includes("sp_flame") && Math.random() < 0.25) {
        enemies.forEach((e) => {
          if (e.hp > 0 && Math.hypot(e.x - hitX, e.y - player.y) <= 135) {
            damageEnemy(e, Math.round(26 * dmgMult), player.facing * 120, false, true);
          }
        });
        spawnEffect(hitX, player.y, 68, "#f97316", 65, "🔥 화염 폭발!");
      }
      if (owned.includes("sp_roar") && Math.random() < 0.20) {
        enemies.forEach((e) => {
          if (e.hp > 0 && Math.hypot(e.x - player.x, e.y - player.y) <= 170) {
            e.stunTimer = Math.max(e.stunTimer || 0, 1.1);
            damageEnemy(e, Math.round(18 * dmgMult), (e.x >= player.x ? 1 : -1) * 260, false, false);
          }
        });
        spawnEffect(player.x, player.y, 88, "#fef08a", 45, "🐯 호랑이 포효!");
      }
      if (owned.includes("sp_drain") && Math.random() < 0.22) {
        const curSt = calcPlayerStats();
        // [v58.2] maxHp 가 없거나 깨졌으면 장비 보정 없이도 최대치로 복구한다 (NaN 전파 차단)
        const cap = (curSt && isFinite(curSt.maxHp) && curSt.maxHp > 0) ? curSt.maxHp : state.maxHp;
        const cur = isFinite(state.hp) ? state.hp : cap;
        state.hp = Math.min(cap, cur + 4);
        state.spGauge = Math.min(5.0, state.spGauge + 0.25);
        updateHud();
        spawnEffect(player.x, player.y, 34, "#4ade80", 70, "💚 정화 +4");
      }
    }

    function resolvePlayerAttackHits() {
      if (player.hitApplied || !player.attackKind) return;
      if (["sr_counter_stance", "sr_backstab"].includes(player.attackKind)) {
        if (player.attackKind === "sr_backstab") player.hitApplied = true;
        return;
      }
      const progress = player.attackMaxTimer > 0 ? 1 - (player.attackTimer / player.attackMaxTimer) : 1;
      // [v35] 타별로 손끝·발끝이 닿는 모션 지점이 다르다 (늘어난 모션에서도 타격 시점이 어긋나지 않게)
      const hitAt = PLAYER_HIT_PROGRESS[player.attackKind] || 0.30;
      if (progress < hitAt) return;

      const { dmgMult } = calcPlayerStats();
      // [v34] 동작마다 사거리·판정 높이가 다르다 (박치기 돌진·다리걸기·공중 베기·점프 발차기)
      const kind = player.attackKind;
      // [v59.0] 몸집이 1.5배가 된 만큼 사거리·판정 높이도 넓힌다 (허공을 베지 않게)
      const reachX = (kind === "kc_headbutt_kick" ? 104
        : kind === "kc_run" || kind === "sr_run" ? 98
        : kind === "kc_sweep" ? 122
        : kind === "kc_air" ? 96
        : kind === "kc_air_kick" ? 92 : 80) * HIT_S;
      const yTol = ((kind === "kc_air" || kind === "kc_air_kick") ? 62 : 45) * HIT_S;
      const zTol = ((kind === "kc_air" || kind === "kc_air_kick") ? 140 : 85) * HIT_S;
      const hitCenterX = player.x + player.facing * (reachX * 0.55);
      let hitAny = false;

      let playedHitSfx = false;
      let strongHit = false;
      const nowMs = performance.now();
      const canPlaySfx = (nowMs - (state.lastSfxMs || 0)) > 45;
      enemies.forEach((e) => {
        if (e.hp <= 0) return;
        if (Math.abs(e.x - hitCenterX) <= reachX * 0.72 && Math.abs(e.y - player.y) <= yTol && Math.abs(e.z - player.z) <= zTol) {
          hitAny = true;
          let dmg = 18 * dmgMult, knock = player.facing * 110, kd = false, crit = false, label = "";
          if (player.attackKind === "kc1") { label = "선비검!"; if (!playedHitSfx && canPlaySfx) { SFX.playThud(150, 0.08, 0.16); playedHitSfx = true; } }
          else if (player.attackKind === "kc2") { dmg = 20 * dmgMult; knock = player.facing * 130; label = "올려베기!"; if (!playedHitSfx && canPlaySfx) { SFX.playThud(130, 0.1, 0.2); playedHitSfx = true; } }
          else if (player.attackKind === "kc3") { dmg = 24 * dmgMult; knock = player.facing * 140; crit = true; label = "회전 참격!"; if (!playedHitSfx && canPlaySfx) { SFX.playSlash(760, 0.08); playedHitSfx = true; } }
          else if (player.attackKind === "kc4") { dmg = (e.knockdownTimer > 0 ? 44 : 30) * dmgMult; knock = player.facing * 290; kd = true; crit = true; label = "발차기 마무리!"; if (!playedHitSfx && canPlaySfx) { SFX.playThud(95, 0.16, 0.28); playedHitSfx = true; } }
          else if (player.attackKind === "kc_headbutt_kick") { dmg = 36 * dmgMult; knock = player.facing * 390; kd = true; crit = true; label = "박치기 → 발차기!"; if (!playedHitSfx && canPlaySfx) { SFX.playThud(100, 0.16, 0.28); playedHitSfx = true; } }
          else if (player.attackKind === "kc_sweep") { dmg = 26 * dmgMult; knock = player.facing * 250; kd = true; crit = true; label = "다리걸기!"; if (!playedHitSfx && canPlaySfx) { SFX.playThud(120, 0.14, 0.24); playedHitSfx = true; } }
          else if (player.attackKind === "kc_air") { dmg = 24 * dmgMult; knock = player.facing * 195; label = "공중 베기!"; if (!playedHitSfx && canPlaySfx) { SFX.playSlash(560, 0.08); playedHitSfx = true; } }
          else if (player.attackKind === "kc_air_kick") { dmg = 30 * dmgMult; knock = player.facing * 300; kd = true; crit = true; label = "점프 발차기!"; if (!playedHitSfx && canPlaySfx) { SFX.playThud(90, 0.16, 0.28); playedHitSfx = true; } }
          else if (player.attackKind === "sr_air") { dmg = 16 * dmgMult; knock = player.facing * 120; label = "공중 쌍검!"; if (!playedHitSfx && canPlaySfx) { SFX.playSlash(700, 0.07); playedHitSfx = true; } }
          else if (player.attackKind === "kc_run") { dmg = 27 * dmgMult; knock = player.facing * 235; crit = true; label = "달려들기!"; if (!playedHitSfx && canPlaySfx) { SFX.playThud(130, 0.12, 0.24); playedHitSfx = true; } }
          else if (player.attackKind === "sr_run") { dmg = 21 * dmgMult; knock = player.facing * 195; crit = true; label = "달려들기!"; if (!playedHitSfx && canPlaySfx) { SFX.playSlash(780, 0.08); playedHitSfx = true; } }
          else if (player.attackKind === "sr1" || player.attackKind === "sr2") { dmg = 14 * dmgMult; label = "쌍소검!"; if (!playedHitSfx && canPlaySfx) { SFX.playSlash(700, 0.06); playedHitSfx = true; } }
          else if (player.attackKind === "sr3") { dmg = 21 * dmgMult; knock = player.facing * 155; crit = true; label = "회전 쌍참!"; if (!playedHitSfx && canPlaySfx) { SFX.playSlash(820, 0.08); playedHitSfx = true; } }
          else if (player.attackKind === "sr4") { dmg = 26 * dmgMult; knock = player.facing * 185; crit = true; label = "금비녀 연계!"; if (!playedHitSfx && canPlaySfx) { SFX.playSlash(920, 0.08); playedHitSfx = true; } }

          e.attackTelegraph = 0;
          damageEnemy(e, dmg, knock, kd, crit);
          const fxCol = state.activeChar === "kangchan" ? (crit ? "#fde047" : "#fb923c") : (crit ? "#f472b6" : "#38bdf8");
          // [v32] 캐릭터 곁에 뜨는 시트 참격/코드 참격 오버레이는 전부 제거.
          //   기본공격·박치기·발차기는 캐릭터 자체 모션만 재생하고,
          //   실제로 맞은 적 몸통 위치에만 짧고 찰진 충격점(impact)을 찍는다.
          spawnEffect(e.x, e.y, 38, fxCol, 14, label, {
            facing: player.facing,
            ring: false,
            sparks: crit ? 4 : 2,
            dmgText: `-${Math.round(dmg)}`,
            crit
          });
          const isFinisher = kd || player.attackKind === "kc4" || player.attackKind === "sr4" || player.attackKind === "kc_headbutt_kick";
          spawnSpriteFx("impact", {
            at: "front",
            x: e.x,
            // 시트는 발밑 기준으로 그려지므로, 몸통 한가운데(가슴 높이)에 터지도록 위로 올린다
            y: e.y - (isFinisher ? 14 : 24),
            z: 0,
            scale: isFinisher ? 1.05 : 0.7,
            life: isFinisher ? 0.26 : 0.2,
            facing: player.facing,
            shadow: false,
            seq: [0, 1]
          });
          if (kd || player.attackKind === "kc4" || player.attackKind === "kc_headbutt_kick") strongHit = true;
        }
      });
      if (playedHitSfx) state.lastSfxMs = nowMs;
      if (strongHit) state.shake = Math.max(state.shake || 0, 6);
      if (hitAny) {
        player.hitApplied = true;
        // [v35] 때린 쪽도 같은 시간만큼 얼어붙어 손맛이 묵직해진다 (맞은 쪽은 damageEnemy에서)
        applyHitstop(player, strongHit ? HITSTOP_HEAVY : HITSTOP_LIGHT);
        triggerSealPassivesOnHit(hitCenterX, dmgMult);
      }
    }

    // =========================================================================
    // [전투 보조: 피격 · 화살 · 산적 특수기]
    // =========================================================================
    // [v25] 강찬 차지 반달 검기 — 관통형이라 이미 벤 적은 Set으로 걸러 다시 맞지 않는다
    function updateCrescentProjectile(p, dt) {
      p.x += p.vx * dt;
      p.life -= dt;
      p.travel = (p.travel || 0) + Math.abs(p.vx) * dt;
      const hitR = p.hitR || 44;
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        if (p.hit.indexOf(e) >= 0) continue;
        if (Math.abs(e.x - p.x) < hitR && Math.abs(e.y - p.y) < 64) {
          p.hit.push(e);
          damageEnemy(e, p.dmg, p.facing * 300, false, true);
          spawnEffect(e.x, e.y, 44, "#fde047", 62, "반달 참격!", { slash: true, facing: p.facing, sparks: 8, crit: true, dmgText: `-${Math.round(p.dmg)}` });
          state.shake = Math.max(state.shake || 0, 6);
        }
      }
      return p.life <= 0 || p.x < -120 || p.x > TUNING.worldW + 120;
    }

    function hurtPlayerFromEnemy(baseDmg, srcX) {
      if (player.invulnTimer > 0 || player.knockdownTimer > 0) return;
      // [v36] 강찬 반격 태세 — 정면에서 온 공격은 피해 0으로 받아치고 역습이 터진다
      if (tryParry(srcX)) return;
      // [v37] 장비 방어력(피해 감소율) + '피해 감소' 옵션을 합산 (최대 60% 경감)
      const gst = calcPlayerStats();
      const gearRed = Math.min(0.6, (gst.def || 0) / ((gst.def || 0) + 380) + (gst.dmgRed || 0) / 100);
      const defMult = Math.max(0.5, 1 - getSkillLevel("kc_p5") * 0.04) * (1 - gearRed);
      const dmg = Math.max(1, Math.round(baseDmg * defMult));
      state.hp = Math.max(1, state.hp - dmg);
      cancelCharge();   // [v25] 맞으면 모으던 기가 풀린다
      player.bufferLight = 0; player.bufferHeavy = 0; player.bufferHeavyKind = null;   // [v35] 맞으면 담아 둔 입력도 날아간다
      applyHitstop(player, baseDmg >= 14 ? HITSTOP_HEAVY : HITSTOP_LIGHT);   // [v35] 피격 히트스톱 ([v63.9] 상한·가드)
      // [v52] 피격 소리 — 지금 조작 중인 캐릭터의 목소리
      SFX.sample(state.activeChar === "kangchan" ? "hurt_kangchan" : "hurt_saeryeong", { vol: 0.7, gap: 220 });
      SFX.playThud(90, 0.12, 0.16);
      player.isRunning = false; player.runDir = 0;   // [v36] 맞으면 달리기가 풀린다
      spawnEffect(player.x, player.y, 34, "#ef4444", 30, `-${dmg}`);
      if (baseDmg >= 14 && player.z === 0 && player.knockdownCd <= 0) {
        // [v34] 9행 — 피격 → 날아가 넘어짐 → 기상 모션 (1초)
        player.attackTimer = 0; player.attackKind = null; player.skillActiveTimer = 0;
        player.hurtTimer = 0;
        player.knockdownTimer = 1.0;
        player.knockdownCd = 3.5;
        player.knockVx = -player.facing * 210;
        player.vz = Math.max(player.vz, 240);
        lastMotionSignature = "";
        spawnEffect(player.x, player.y, 52, "#fca5a5", 24, "넉다운!", { ring: false });
        SFX.playThud(80, 0.18, 0.3);
      } else {
        player.hurtTimer = 0.25;
      }
      updateHud();
    }

    function fireEnemyArrow(e, dx, dy, spread = 0) {
      const spd = 400;
      const ang = Math.atan2(dy, dx) + spread;
      enemyShots.push({
        x: e.x + Math.cos(ang) * 26,
        y: e.y - 6 + Math.sin(ang) * 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        dmg: 7,
        life: 1.7,
        ang
      });
      SFX.playSlash(300, 0.05);
    }

    // [v45] 구미호의 여우구슬 — 화살 대신 푸른 구슬이 부채꼴로 날아온다
    function fireFoxOrb(e, dx, dy, spread = 0) {
      const spd = 300;
      const ang = Math.atan2(dy, dx) + spread;
      enemyShots.push({
        x: e.x + Math.cos(ang) * 34,
        y: e.y - 40 + Math.sin(ang) * 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        dmg: 8,
        life: 1.6,
        ang,
        orb: true
      });
      SFX.playSkill();
    }

    function executeEnemySpecial(e) {
      // [v36] 적 술식 피해는 '술을 부린 적 위치'를 함께 넘겨 반격 판정에 쓴다
      const hurtPlayerFromEnemySrc = (dmg) => hurtPlayerFromEnemy(dmg, e.x);
      const dx = player.x - e.x, dy = player.y - e.y;
      const dist = Math.hypot(dx, dy * 1.35);
      // [v30] 적 술식이 터지는 지점에 검푸른 탁기 파동 (캐릭터 몸이 아니라 맞는 쪽)
      const facing = e.facing || (dx >= 0 ? 1 : -1);
      spawnSpriteFx("darkQi", {
        at: "front", x: e.x + facing * 54, y: e.y, z: 22,
        scale: e.kind === "imugi" ? 1.05 : 0.72, facing, life: 0.42
      });
      if (e.kind === "bandit_bow") {
        // 탁기 3연발 부채꼴 사격
        [-0.24, 0, 0.24].forEach((sp) => fireEnemyArrow(e, dx, player.y - 30 - e.y, sp));
        spawnEffect(e.x, e.y, 52, "#60a5fa", 70, "탁기 3연발!");
        state.shake = Math.max(state.shake || 0, 4);
      } else if (e.kind === "bandit_axe") {
        // [v63.0] 도끼 내려찍기 — 전방 넓은 지면 충격파
        spawnEffect(e.x, e.y, 30, "#3b82f6", 150, "쾅—!");
        state.shake = Math.max(state.shake || 0, 12);
        SFX.playThud(70, 0.22, 0.3);
        if (dist < 180) hurtPlayerFromEnemySrc(13);
      } else if (e.kind === "bandit_sword") {
        // 난도질 돌진
        const dir = Math.sign(dx || 1);
        e.x += dir * Math.min(150, Math.abs(dx));
        e.facing = dir;
        spawnEffect(e.x, e.y, 60, "#38bdf8", 80, "돌진 난도질!");
        state.shake = Math.max(state.shake || 0, 7);
        if (Math.hypot(player.x - e.x, player.y - e.y) < 105) hurtPlayerFromEnemySrc(11);
      } else if (e.kind === "imugi") {
        // 3컷 돌진 → 4컷 탁기 브레스: 전방 부채꼴을 훑는다
        const dir = Math.sign(dx || 1);
        e.facing = dir;
        e.x += dir * Math.min(120, Math.abs(dx) - 90 > 0 ? 120 : 40);
        spawnEffect(e.x, e.y, 58, "#22d3ee", 90, "이무기 돌진!", { sparks: 6, life: 0.34 });
        const cone = Math.abs(player.x - e.x) < 300 && Math.abs(player.y - e.y) < 80 && Math.sign(player.x - e.x) === dir;
        if (cone) {
          spawnEffect(e.x + dir * 110, e.y - 30, 46, "#67e8f9", 120, "탁기 브레스!", { life: 0.5, sparks: 10 });
          hurtPlayerFromEnemySrc(15);
        }
        state.shake = Math.max(state.shake || 0, 8);
      } else if (e.kind === "cheonyeo") {
        // 비명(원귀 소용돌이): 주변을 휘감아 밀어내고 기절시킨다
        spawnEffect(e.x, e.y, 40, "#7dd3fc", 210, "원귀의 비명!", { life: 0.55, sparks: 12 });
        state.shake = Math.max(state.shake || 0, 9);
        if (dist < 230) {
          hurtPlayerFromEnemySrc(11);
          const dir = Math.sign(dx || 1);
          player.x = Math.max(70, Math.min(zoneW() - 70, player.x + dir * 48));
        }
      } else if (e.kind === "mangja") {
        // 탁기 방출 → 연속 할퀴기 두 번
        const dir = Math.sign(dx || 1);
        e.facing = dir;
        spawnEffect(e.x, e.y, 44, "#38bdf8", 110, "탁기 방출!", { sparks: 8, life: 0.36 });
        if (Math.abs(player.x - e.x) < 150 && Math.abs(player.y - e.y) < 60) hurtPlayerFromEnemySrc(7);
        e.x += dir * 46;
        spawnEffect(e.x + dir * 34, e.y - 26, 34, "#0ea5e9", 96, "연속 할퀴기!", { slash: true, facing: dir, life: 0.3 });
        if (Math.abs(player.x - e.x) < 120 && Math.abs(player.y - e.y) < 56) hurtPlayerFromEnemySrc(8);
        state.shake = Math.max(state.shake || 0, 6);
      } else if (e.kind === "geoshin") {
        // 대지 강타 → 탁기 폭발 (넓은 충격파)
        spawnEffect(e.x, e.y, 26, "#0ea5e9", 250, "대지 강타!", { life: 0.6, sparks: 14 });
        spawnEffect(e.x, e.y - 10, 60, "#22d3ee", 180, "탁기 폭발!", { life: 0.5 });
        state.shake = Math.max(state.shake || 0, 15);
        SFX.playThud(60, 0.24, 0.4);
        if (dist < 250) hurtPlayerFromEnemySrc(16);
      } else if (e.kind === "gumiho") {
        // 여우구슬 3연발 — 살짝 홀리는 듯한 부채꼴 구슬 세 발
        const dir = Math.sign(dx || 1);
        e.facing = dir;
        [-0.2, 0, 0.2].forEach((sp) => fireFoxOrb(e, dx, player.y - 30 - e.y, sp));
        spawnEffect(e.x + dir * 46, e.y - 36, 54, "#c4b5fd", 96, pickRandom(GUMIHO_TAUNT), { sparks: 10, life: 0.42 });
        setEnemySpeech(e, pickRandom(GUMIHO_TAUNT), 1.5);
        state.shake = Math.max(state.shake || 0, 6);
      } else if (e.kind === "dokkaebi") {
        // [v46] 방망이 내려찍기 — 전방 넓은 지면 충격파
        // [v63.0] 특수 시트가 '불붙은 방망이'로 바뀌어 불티·충격파를 두 겹으로 터뜨린다
        const dir = Math.sign(dx || 1);
        e.facing = dir;
        spawnSpriteFx("impact", { at: "front", x: e.x + dir * 74, y: e.y, z: 10, scale: 0.92, facing: dir, life: 0.34 });
        spawnSpriteFx("impact", { at: "front", x: e.x + dir * 46, y: e.y, z: 34, scale: 0.66, facing: dir, life: 0.26 });
        spawnEffect(e.x + dir * 74, e.y, 16, "#f59e0b", 168, "불방망이 내려찍기!", { life: 0.42, sparks: 12 });
        spawnEffect(e.x + dir * 52, e.y - 34, 30, "#fb923c", 120, "", { life: 0.3, sparks: 8 });
        state.shake = Math.max(state.shake || 0, 13);
        SFX.playThud(64, 0.22, 0.3);
        if (Math.abs(player.x - (e.x + dir * 74)) < 160 && Math.abs(player.y - e.y) < 66) hurtPlayerFromEnemySrc(15);
      } else if (e.kind === "bandit_boss") {
        // [v63.0] 두목의 회오리 베기 — 큰 자루도끼로 한 바퀴 휩쓸고 밀어낸다
        const dir = Math.sign(dx || 1);
        e.facing = dir;
        spawnSpriteFx("slashArc", { at: "front", x: e.x + dir * 40, y: e.y, z: 26, scale: 1.15, facing: dir, life: 0.34 });
        spawnEffect(e.x + dir * 30, e.y, 44, "#f97316", 190, "회오리 베기!", { sparks: 10, life: 0.4 });
        state.shake = Math.max(state.shake || 0, 10);
        SFX.playSlash(240, 0.16);
        if (dist < 190) {
          hurtPlayerFromEnemySrc(13);
          player.x = Math.max(70, Math.min(TUNING.worldW - 70, player.x + dir * 34));
        }
      } else {
        // 회오리 베기
        spawnEffect(e.x, e.y, 46, "#2563eb", 130, "회오리 베기!");
        state.shake = Math.max(state.shake || 0, 6);
        if (dist < 145) hurtPlayerFromEnemySrc(10);
      }
      e.x = Math.max(60, Math.min(TUNING.worldW - 60, e.x));
    }

    // =========================================================================
    // [업데이트 루프]
    // =========================================================================
