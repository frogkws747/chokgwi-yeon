/* =========================================================================
 * 착귀갑사-연  js/player.js
 * 커맨드 무공 판정·키/터치 입력·이동·교대·기본 콤보·차지
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (70개) ---
   COMMAND_ARTS, COMMAND_ORDER, COMMAND_LABEL, COMMAND_DESC, cmdLog, lastJoyToken
   lastTapDir, lastCommandArt, heldUp, heldDown, JOY_OCT, joyQuantize
   recordToken, clearCommandLog, matchDoubleRight, matchDownRight, matchUpTap, matchQuarterCircle
   matchDoubleUp, resolveLightCommand, resolveHeavyCommand, hitFrontArc, runCommandArt, startParry
   startSaeryeongCounter, tryParry, counterAttack, startRunAttack, updateRunState, spawnRunDust
   updateRunDust, keys, justPressed, joyVec, ATTACK_KEYS, DIR_KEYS, pcUiBlocked
   attackTapPending, DODGE_TIME, DODGE_SPEED, DODGE_IFRAME, DODGE_CD, DODGE_FRAMES
   startDodge, onAttackPress, onAttackRelease, PAD_RADIUS, padLayer, padRing
   padDot, padId, padBlocked, padShow, padTrack, padRelease
   bindBtn, interactBtn, spawnEffect, tagSwitch, forceTagToSaeryeong, canChainNow
   pressLightAttack, currentHeavyKind, pressHeavyOrSpecial, startCharge, cancelCharge, releaseCharge
   triggerChargeAttack, chargeAttackKangchan, chargeAttackSaeryeong
   ------------------------------------ */
    const COMMAND_ARTS = {
      kangchan: {
        dash:     { name: "산군 맹호 돌진", cost: 1, dmg: 46, radius: 150, color: "#fbbf24", motion: "kc_a8" },
        ki:       { name: "비검·검기 발산", cost: 1, dmg: 40, radius: 0,   color: "#fde047", motion: "kc_charge" },
        launch:   { name: "승룡 올려베기",   cost: 1, dmg: 42, radius: 120, color: "#bae6fd", motion: "kc_a3" },
        ultimate: { name: "십자 참격",       cost: 2, dmg: 96, radius: 195, color: "#f43f5e", motion: "kc_a9" },
        parry:    { name: "반격",            cost: 0, dmg: 0,  radius: 0,   color: "#fde047", motion: null },
        // [v48] 특수 버튼을 없애고 아도겐(↓↘→+공격) 커맨드로 옮긴 강찬 전용 무공
        yigi:     { name: "이기어검술", cost: 2, dmg: 0, radius: 0, color: "#7dd3fc", motion: null, special: "yigi", cd: 10 }
      },
      saeryeong: {
        dash:     { name: "영혼 쇄도",   cost: 1, dmg: 44, radius: 145, color: "#38bdf8", motion: "sr_a5" },
        ki:       { name: "비수 연사",   cost: 1, dmg: 26, radius: 0,   color: "#f472b6", motion: "sr_a2" },
        launch:   { name: "비연 차기",   cost: 1, dmg: 40, radius: 118, color: "#67e8f9", motion: "sr_a7" },
        ultimate: { name: "흑영 멸살",   cost: 2, dmg: 98, radius: 200, color: "#c084fc", motion: "sr_a10" },
        parry:    { name: "회피 반격",   cost: 0, dmg: 0,  radius: 0,   color: "#67e8f9", motion: null }
      }
    };
    const COMMAND_ORDER = ["dash", "ki", "launch", "ultimate", "parry", "yigi"];
    const COMMAND_LABEL = {
      dash: "→→ + 공격", ki: "↓→ + 공격", launch: "↑ + 공격",
      ultimate: "→→ + 스킬", parry: "↑↑ + 공격",
      yigi: "↓↘→ (↓↙←) + 공격"
    };
    const COMMAND_DESC = {
      dash: "앞으로 낮게 파고들며 길을 열고 지나가는 돌진기",
      ki: "발밑에서 앞으로 베어 내는 원거리 검기(비수) — 조이스틱을 ↓에서 →로 쓸어올려도 인식",
      launch: "위로 솟구치며 올려 베어 적을 띄우는 대공기 (↑를 살짝 탭한 뒤 공격)",
      ultimate: "두 칸을 쏟아붓는 강력한 돌진 오의 — 전방을 통째로 쓸어버린다",
      parry: "강찬은 정면 반격 태세(0.52초), 새령은 회피 반격 자세 — 공격을 받아치면 역습이 터진다",
      yigi: "아도겐 커맨드 — 등 뒤로 벽조목 검 6자루를 소환해 7초 동안 적을 스스로 추적·관통한다 (강찬 전용 · 기력 2칸 · 재사용 10초)"
    };

    let cmdLog = [];
    let lastJoyToken = null;
    let lastTapDir = 0, lastTapAt = -9;
    let lastCommandArt = null, lastCommandAt = -9;

    // 상·하는 ±50° 넓게 인식 — 살짝 비스듬히 밀어도 안 씹히게
    function heldUp() {
      if (keys["ArrowUp"]) return true;   // [v63.10.3] 방향키 전용 — W 는 스킬2 로 돌아갔다
      const d = Math.hypot(joyVec.x, joyVec.y);
      if (d < JOY_DEADZONE) return false;
      const deg = (Math.atan2(joyVec.y, joyVec.x) * 180) / Math.PI;
      return deg <= -40 && deg >= -140;
    }
    function heldDown() {
      if (keys["ArrowDown"]) return true;   // [v63.10.3] 방향키 전용 — S 는 이동에서 뺐다
      const d = Math.hypot(joyVec.x, joyVec.y);
      if (d < JOY_DEADZONE) return false;
      const deg = (Math.atan2(joyVec.y, joyVec.x) * 180) / Math.PI;
      return deg >= 40 && deg <= 140;
    }
    // 8방 양자화 (y는 아래가 +)
    const JOY_OCT = [
      { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }, { x: -1, y: 1 },
      { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 }
    ];
    function joyQuantize(x, y) {
      if (Math.hypot(x, y) < JOY_DEADZONE) return null;   // 중립
      const deg = (Math.atan2(y, x) * 180) / Math.PI;
      let i = Math.round(deg / 45) % 8;
      if (i < 0) i += 8;
      return JOY_OCT[i];
    }
    function recordToken(tok) {
      if (!tok) return;
      const t = state.animTime;
      const last = cmdLog[cmdLog.length - 1];
      if (last && last.x === tok.x && last.y === tok.y && t - last.t < 0.05) return;
      cmdLog.push({ x: tok.x, y: tok.y, t });
      if (cmdLog.length > 8) cmdLog.shift();
      // 달리기 — 같은 가로 방향을 0.35초 안에 두 번(→→) 치면 그 방향으로 달린다
      if (tok.x !== 0 && tok.y === 0) {
        if (lastTapDir === tok.x && t - lastTapAt <= RUN_TAP_WINDOW) { player.runDir = tok.x; player.runJoy = false; }
        lastTapDir = tok.x; lastTapAt = t;
      }
    }
    function clearCommandLog() { cmdLog.length = 0; }

    // → → (같은 방향 두 번) — 두 단계 모두 순수한 가로 방향이어야 한다
    function matchDoubleRight() {
      const n = cmdLog.length, now = state.animTime;
      if (n < 2) return false;
      const b = cmdLog[n - 1], a = cmdLog[n - 2];
      return b.x === 1 && b.y === 0 && a.x === 1 && a.y === 0
        && now - b.t <= CMD_WINDOW && b.t - a.t <= CMD_WINDOW;
    }
    // ↓ → : 마지막은 앞(→), 그 직전 1~3칸 안에 아래(↓ 또는 ↘) — 스윕(↓→↘→→) 대응
    function matchDownRight() {
      const n = cmdLog.length, now = state.animTime;
      if (n < 2) return false;
      const last = cmdLog[n - 1];
      // 마지막은 완전한 앞(→)이어야 한다 — 대각선(↘)을 계속 밀고 있는 상태에서
      // 공격을 눌러 기력을 엉뚱하게 쓰는 일을 막는다
      if (last.x !== 1 || last.y !== 0) return false;
      if (now - last.t > CMD_WINDOW) return false;
      for (let k = n - 2; k >= 0 && k >= n - 3; k--) {
        const cand = cmdLog[k];
        if (last.t - cand.t > CMD_WINDOW) break;
        if (cand.y === 1) return true;
      }
      return false;
    }
    // ↑ : 마지막 기록이 위 방향
    function matchUpTap() {
      const n = cmdLog.length;
      if (!n) return false;
      const last = cmdLog[n - 1];
      return last.y === -1 && state.animTime - last.t <= CMD_WINDOW;
    }
    // [v48] ↓↘→ (왼쪽을 보면 ↓↙←) — 아도겐 4분원. 마지막이 앞 방향이고 그 앞에 대각선·아래가 있어야 한다
    function matchQuarterCircle() {
      const n = cmdLog.length, now = state.animTime;
      if (n < 2) return false;
      const f = (player && player.facing >= 0) ? 1 : -1;
      const last = cmdLog[n - 1];
      if (last.x !== f || last.y !== 0) return false;
      if (now - last.t > CMD_WINDOW) return false;
      let sawDiag = false;
      for (let k = n - 2; k >= 0 && k >= n - 3; k--) {
        const c = cmdLog[k];
        if (last.t - c.t > CMD_WINDOW * 1.7) break;
        if (c.x === f && c.y === 1) sawDiag = true;
        else if (sawDiag && c.x === 0 && c.y === 1) return true;
      }
      return false;
    }
    // ↑ 를 두 번 톡톡 친 뒤 공격 = 반격 (특수 버튼을 없앤 대신)
    function matchDoubleUp() {
      const n = cmdLog.length, now = state.animTime;
      if (n < 2) return false;
      const b = cmdLog[n - 1], a = cmdLog[n - 2];
      return b.x === 0 && b.y === -1 && a.x === 0 && a.y === -1
        && now - b.t <= CMD_WINDOW && b.t - a.t <= CMD_WINDOW;
    }

    function resolveLightCommand() {
      if (matchDownRight()) return "ki";          // ↓→ 를 →→ 보다 먼저 (스윕 우선)
      if (matchDoubleRight()) return "dash";
      if (matchUpTap() && !heldUp()) return "launch";   // ↑를 계속 누른 채면 이동 중 실수 방지
      return null;
    }
    function resolveHeavyCommand() {
      if (matchDoubleRight()) return "ultimate";
      if (matchUpTap()) return "parry";
      return null;
    }

    // 전방 부채꼴 피해 — 커맨드 무공·반격 역습 공용
    function hitFrontArc(dir, radius, dmg, knock, kd) {
      enemies.forEach((e) => {
        if (e.hp <= 0) return;
        const dx = e.x - player.x;
        if (dx * dir < -60) return;
        if (Math.abs(dx) > radius || Math.abs(e.y - player.y) > 95) return;
        damageEnemy(e, dmg, knock, kd, true);
        spawnEffect(e.x, e.y, 38, "#fde047", 26, "", {
          slash: true, facing: dir, sparks: 4, crit: true, dmgText: `-${Math.round(dmg)}`
        });
      });
    }

    function runCommandArt(cmd) {
      const table = COMMAND_ARTS[state.activeChar];
      const art = table && table[cmd];
      if (!art) return false;
      if (state.mode !== "playing") return false;
      if (player.hurtTimer > 0 || player.knockdownTimer > 0) return false;
      player.cmdCd = player.cmdCd || {};
      if (player.cmdCd[cmd] > 0) return false;
      if (state.spGauge < art.cost) {
        spawnEffect(player.x, player.y, 45, "#94a3b8", 22, `기력 ${art.cost}칸 필요!`);
        return false;
      }
      state.spGauge = Math.max(0, state.spGauge - art.cost);
      player.cmdCd[cmd] = CMD_ART_CD;
      player.hitApplied = true; player.comboStep = 0; player.comboWindow = 0;
      player.counterStanceTimer = 0; player.isRunning = false; player.runDir = 0;
      cancelCharge();
      lastMotionSignature = "";
      lastCommandArt = art.name; lastCommandAt = state.animTime;
      const { dmgMult } = calcPlayerStats();
      const dmg = Math.round(art.dmg * dmgMult);
      const dir = player.facing;
      player.skillId = art.motion; player.skillActiveTimer = s36(0.5); player.skillColor = art.color;
      player.skillAuraScale = 1.12;
      SFX.sample(CMD_SFX[cmd] || "slash_impact", { vol: 0.8 });            // [v52] 돌진·검기·올려베기·오의
      if (cmd === "ultimate") SFX.sample("sword_impact", { vol: 0.7, delay: 0.12 });
      state.shake = Math.max(state.shake || 0, 7);

      if (cmd === "dash") {
        player.attackKind = "cmd_dash";
        player.attackMaxTimer = s36(0.42); player.attackTimer = player.attackMaxTimer;
        player.dashVx = dir * 640; player.dashTime = s36(0.26);
        player.invulnTimer = Math.max(player.invulnTimer, 0.25);
        spawnEffect(player.x + dir * 42, player.y, 34, art.color, art.radius, "", { ring: true });
        spawnSpriteFx("slashArc", { frame: 1, at: "front", x: player.x + dir * 56, y: player.y, z: 30, scale: 1.15, life: 0.28, facing: dir });
        hitFrontArc(dir, art.radius, dmg, dir * 320, false);
      } else if (cmd === "ki") {
        player.attackKind = state.activeChar === "kangchan" ? "kc_charge" : "sr4";
        player.attackMaxTimer = s36(0.42); player.attackTimer = player.attackMaxTimer;
        if (state.activeChar === "kangchan") {
          projectiles.push({
            x: player.x + dir * 62, y: player.y, z: 34,
            vx: dir * 720, dmg, life: 0.7, maxLife: 0.7,
            kind: "crescent", pierce: true, hit: [], size: 168, color: art.color, facing: dir
          });
        } else {
          for (let i = -1; i <= 1; i++) {
            projectiles.push({
              x: player.x + dir * 26, y: player.y + i * 16, z: 34,
              vx: dir * 680, vy: i * 40, dmg, life: 0.6, color: art.color
            });
          }
        }
        spawnSpriteFx("slashArc", { frame: 2, at: "front", x: player.x + dir * 48, y: player.y, z: 30, scale: 1.0, life: 0.24, facing: dir });
      } else if (cmd === "launch") {
        player.attackKind = "cmd_launch";
        player.attackMaxTimer = s36(0.44); player.attackTimer = player.attackMaxTimer;
        player.vz = Math.max(player.vz, 470);
        spawnSpriteFx("slashArc", { frame: 1, at: "front", x: player.x + dir * 42, y: player.y, z: 30, scale: 1.2, life: 0.3, facing: dir });
        spawnEffect(player.x + dir * 30, player.y, 42, art.color, art.radius, "", { slash: true, facing: dir, sparks: 6 });
        hitFrontArc(dir, art.radius, dmg, dir * 200, true);
      } else if (cmd === "ultimate") {
        player.attackKind = "cmd_ultimate";
        player.attackMaxTimer = s36(0.56); player.attackTimer = player.attackMaxTimer;
        player.dashVx = dir * 380; player.dashTime = s36(0.3);
        player.invulnTimer = Math.max(player.invulnTimer, s36(0.5));
        state.hitstop = Math.max(state.hitstop || 0, 0.09);
        state.shake = Math.max(state.shake || 0, 15);
        spawnSpriteFx(state.activeChar === "kangchan" ? "slashArc" : "sacredSeal", {
          frame: 3, at: "front", x: player.x + dir * 58, y: player.y, z: 34, scale: 1.5, life: 0.34, facing: dir
        });
        spawnEffect(player.x + dir * 46, player.y, 40, art.color, art.radius, "", {
          slash: true, facing: dir, sparks: 10, crit: true, life: 0.4
        });
        hitFrontArc(dir, art.radius, dmg, dir * 380, true);
      }
      // [v36] 무공 이름은 이펙트를 모두 뿌린 뒤 맨 위에 크게 띄운다 (이펙트에 묻히지 않게)
      spawnEffect(player.x, player.y, cmd === "ultimate" ? 172 : 150, art.color, 8,
        cmd === "ultimate" ? `★ ${art.name}!` : art.name, { ring: false, big: true, life: 0.8 });
      updateHud();
      return true;
    }

    // ── 강찬 반격기 ────────────────────────────────────────────────────────
    function startParry() {
      if (state.mode !== "playing") return false;
      if (state.activeChar !== "kangchan") return startSaeryeongCounter();
      if (player.hurtTimer > 0 || player.knockdownTimer > 0 || player.z > 0) return false;
      if (player.parryTimer > 0 || player.parryCd > 0) return false;
      player.parryTimer = PARRY_WINDOW;
      player.parryCd = PARRY_WINDOW + 0.35;
      player.parryFlashTimer = 0;
      player.attackKind = "kc_parry";
      player.attackMaxTimer = PARRY_WINDOW; player.attackTimer = PARRY_WINDOW;
      player.skillId = null; player.skillActiveTimer = 0;
      player.hitApplied = true; player.comboStep = 0; player.comboWindow = 0;
      player.isRunning = false; player.runDir = 0;
      cancelCharge();
      lastMotionSignature = "";
      SFX.sample("whoosh", { vol: 0.55 });   // [v52] 검을 세우는 휘두름
      spawnSpriteFx("sacredSeal", { at: "self", x: player.x, y: player.y, z: 0, scale: 0.66, life: 0.4 });
      spawnEffect(player.x, player.y, 118, "#67e8f9", 8, "반격 태세!", { ring: false, life: 0.55 });
      return true;
    }
    function startSaeryeongCounter() {
      if (state.activeChar !== "saeryeong") return false;
      if (player.hurtTimer > 0 || player.knockdownTimer > 0) return false;
      lastMotionSignature = "";
      player.attackKind = "sr_counter_stance";
      player.attackMaxTimer = s36(0.44); player.attackTimer = s36(0.44);
      player.counterStanceTimer = s36(0.55);
      player.skillId = null; player.skillActiveTimer = 0;
      player.isRunning = false; player.runDir = 0;
      SFX.sample("whoosh", { vol: 0.5 });   // [v52] 새령 회피 반격 태세
      spawnEffect(player.x, player.y, 118, "#67e8f9", 8, "회피 반격!", { ring: false, life: 0.55 });
      return true;
    }
    // 반격 태세 중 적의 공격 판정이 정면에서 닿으면 피해 0 + 역습
    function tryParry(srcX) {
      if (player.parryTimer <= 0) return false;
      const dx = (srcX === undefined || srcX === null) ? player.facing * 100 : srcX - player.x;
      if (dx * player.facing < -30) return false;      // 등 뒤에서 온 공격은 받아치지 못한다
      counterAttack();
      return true;
    }
    function counterAttack() {
      const dir = player.facing;
      player.parryTimer = 0;
      player.parryFlashTimer = 0.38;
      player.invulnTimer = Math.max(player.invulnTimer, PARRY_INVULN);
      player.attackKind = "kc_counter";
      player.attackMaxTimer = s36(0.44); player.attackTimer = player.attackMaxTimer;
      player.hitApplied = true; player.comboStep = 0; player.comboWindow = 0;
      player.isRunning = false; player.runDir = 0;
      lastMotionSignature = "";
      const { dmgMult } = calcPlayerStats();
      const dmg = Math.round(86 * dmgMult);
      state.hitstop = Math.max(state.hitstop || 0, 0.12);
      state.shake = Math.max(state.shake || 0, 16);
      SFX.sample("sword_impact", { vol: 0.92 });   // [v52] 반격 성공 — 쇠붙이 충돌
      SFX.playThud(110, 0.18, 0.2);
      spawnEffect(player.x + dir * 48, player.y, 42, "#fde047", 110, "", {
        slash: true, facing: dir, sparks: 12, crit: true, life: 0.45
      });
      spawnSpriteFx("slashArc", { frame: 3, at: "front", x: player.x + dir * 60, y: player.y, z: 34, scale: 1.55, life: 0.32, facing: dir });
      spawnSpriteFx("impact", { at: "front", x: player.x + dir * 52, y: player.y, z: 20, scale: 1.0, life: 0.28, facing: dir });
      hitFrontArc(dir, PARRY_RADIUS, dmg, dir * 420, true);
      // [v36] '반격!' 은 머리 위에 크게 — 이펙트를 모두 뿌린 뒤라 화면에서 가장 위에 뜬다
      spawnEffect(player.x, player.y, 170, "#fde047", 8, "반격!", { ring: false, big: true, life: 0.95, crit: true });
      spawnEffect(player.x, player.y, 138, "#67e8f9", 8, "패링 성공", { ring: false, life: 0.8 });
      state.spGauge = Math.min(5, state.spGauge + 1);   // 반격 성공 보상: 기력 1칸
      updateHud();
    }

    // ── 달리기 ─────────────────────────────────────────────────────────────
    function startRunAttack() {
      player.isRunning = false; player.runDir = 0;
      player.hitApplied = false; player.comboStep = 0; player.comboWindow = 0;
      player.counterStanceTimer = 0;
      lastMotionSignature = "";
      if (state.activeChar === "kangchan") {
        player.attackKind = "kc_run";
        player.attackMaxTimer = s36(0.40); player.attackTimer = player.attackMaxTimer;
        player.dashVx = player.facing * 330; player.dashTime = s36(0.2);
        SFX.playSlash(300, 0.1);
      } else {
        player.attackKind = "sr_run";
        player.attackMaxTimer = s36(0.34); player.attackTimer = player.attackMaxTimer;
        player.dashVx = player.facing * 300; player.dashTime = s36(0.18);
        SFX.playSlash(560, 0.08);
      }
    }
    function updateRunState(mx) {
      const horiz = Math.abs(mx) > 0.25 ? Math.sign(mx) : 0;
      if (!horiz) { player.isRunning = false; player.runDir = 0; return; }
      // 조이스틱을 바깥 끝(82%)까지 밀고 있으면 그 방향으로 달리기, 살짝(77% 미만)으로 줄이면 걷기
      const d = Math.hypot(joyVec.x, joyVec.y);
      if (d >= JOY_RUN_PUSH && Math.abs(joyVec.x) >= 0.55) { player.runDir = Math.sign(joyVec.x); player.runJoy = true; }
      else if (player.runJoy && d < JOY_RUN_PUSH - 0.05) { player.runJoy = false; player.runDir = 0; }
      if (player.runDir !== 0 && horiz !== player.runDir) { player.isRunning = false; player.runDir = 0; player.runJoy = false; return; }
      player.isRunning = player.runDir !== 0 && horiz === player.runDir;
    }
    function spawnRunDust(dt) {
      player.dustAcc = (player.dustAcc || 0) + dt;
      while (player.dustAcc > 0.095) {
        player.dustAcc -= 0.095;   // [v55] 느려진 보폭에 맞춰 흙먼지도 한 박자 뜸하게
        const spread = Math.random();
        player.dust.push({
          x: player.x - player.facing * (10 + spread * 10) + (Math.random() - 0.5) * 12,
          y: player.y - 2 + (Math.random() - 0.5) * 8,
          vx: -player.facing * (55 + Math.random() * 80),
          r: 5 + Math.random() * 5,
          lift: 10 + Math.random() * 16,
          life: 0.4 + Math.random() * 0.16, maxLife: 0.56
        });
      }
      if (player.dust.length > 30) player.dust.splice(0, player.dust.length - 30);
    }
    function updateRunDust(dt) {
      for (let i = player.dust.length - 1; i >= 0; i--) {
        const d = player.dust[i];
        d.x += d.vx * dt; d.life -= dt; d.r += dt * 13;
        if (d.lift) { d.y -= d.lift * dt; d.lift *= Math.pow(0.35, dt); }
        if (d.life <= 0) player.dust.splice(i, 1);
      }
    }

    window.__v36 = {
      cmdLog: () => cmdLog.slice(),
      lastArt: () => lastCommandArt,
      parry: () => player.parryTimer,
      parryFlash: () => player.parryFlashTimer,
      running: () => player.isRunning,
      art: (cmd) => COMMAND_ARTS[state.activeChar][cmd]
    };

    // =========================================================================
    // [입력 & 전투 로직]
    // =========================================================================
    const keys = {};
    let justPressed = {};
    const joyVec = { x: 0, y: 0, active: false, touchId: null };
    // [v63.10.3] PC 공격은 Space 하나 — 누르고 있으면 모으기(차지), 짧게 누르면 4연타 (KeyJ·KeyZ 제거)
    const ATTACK_KEYS = ["Space"];
    // [v63.10.3] 이동은 방향키 전용 — WASD 는 이동에서 완전히 뺐다(W=스킬2). 조이스틱과 같은 8방 토큰으로 기록한다
    const DIR_KEYS = {
      ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }
    };
    // [v35] 공격 버튼을 놓는 순간의 처리 — 모션 중이라 기 모으기가 막혔어도 입력을 버리지 않는다
    let attackTapPending = false;
    // ═══════════════════════════════════════════════════════════════════════
    // [v63.1] 🌀 회피 — 바라보는 방향으로 고속 이동, 그동안 무적.
    //   쿨 1.5초. 넘어짐·피격·시전·공중에서는 못 쓴다. 버튼(오른쪽 아래) 또는 [v63.10.3] E.
    // [v63.2] 0.30 → 0.36초: 6컷(출발·돌진·베며 돌진·그림자 대시·착지·마무리)이
    //   18fps 로 0.05초씩 스쳐 '순간이동'처럼 보이던 것을 16.7fps 로 고르게 편다.
    //   무적은 대시가 끝난 뒤까지 남도록 0.38초(> DODGE_TIME).
    // ═══════════════════════════════════════════════════════════════════════
    const DODGE_TIME = 0.36;
    const DODGE_SPEED = 760;
    const DODGE_IFRAME = 0.38;
    const DODGE_CD = 1.5;
    const DODGE_FRAMES = 6;   // [v63.2] 회피 시트는 3×2 6컷
    function startDodge() {
      if (state.mode !== "playing") return false;
      if (player.dodgeTimer > 0 || player.dodgeCd > 0) return false;
      if (player.z > 0 || player.hurtTimer > 0 || player.knockdownTimer > 0 || player.castTimer > 0) return false;
      player.dodgeTimer = DODGE_TIME;
      player.dodgeCd = DODGE_CD;
      player.dodgeVx = (player.facing || 1) * DODGE_SPEED;
      // [v63.2] 회피 모션 시계를 여기서 0 으로 — 안 하면 지난 모션(공격·점프)의 경과 시간을
      //   그대로 물려받아 첫 프레임부터 마지막 컷(착지)에 붙어 있었다.
      motionStartTime = state.animTime;
      player.dodgeGhostAt = 0;
      player.invulnTimer = Math.max(player.invulnTimer, DODGE_IFRAME);
      player.isCharging = false; player.chargeTime = 0;
      player.attackTimer = 0; player.attackKind = null; player.hitApplied = false;
      player.isRunning = false; player.runDir = 0;
      player.bufferLight = 0; player.bufferHeavy = 0; player.bufferHeavyKind = null;
      if (typeof SFX !== "undefined" && SFX.playSlash) SFX.playSlash(560, 0.09);
      spawnEffect(player.x, player.y, 8, "#93c5fd", 30, "", { life: 0.2, sparks: 4, ring: false });
      return true;
    }
    function onAttackPress() { if (player.castTimer > 0) return;   // [v42] 주문 외우는 동안 공격 입력 잠금
      attackTapPending = true; startCharge(); }
    function onAttackRelease() {
      if (!attackTapPending) { releaseCharge(); return; }   // 실제 누름 없는 해제(취소·블러)
      attackTapPending = false;
      if (player.isCharging) releaseCharge();               // 모은 기 해제 → 차지 또는 짧은 베기
      else pressLightAttack();                              // 모으기가 막힌 상황 → 다음 타를 버퍼에 담는다
    }

    // [v63.10.3] PC 입력 가드 — 모달·프롤로그·타이틀이 떠 있으면 공격·상호작용 입력을 게임으로 넘기지 않는다
    //   대화창(#cutscene)은 state.mode === "dialogue" 로 이미 걸러지므로 여기 넣지 않는다
    //   (컷신 클래스가 남아 있을 때 Space 공격이 영영 막히는 것을 막는다)
    function pcUiBlocked() {
      if (typeof editorState !== "undefined" && editorState.on) return true;   // DEV 맵 에디터 중에는 공격·상호작용을 막는다
      if (document.body && document.body.classList && document.body.classList.contains("tuning")) return true;   // DEV 튜닝 패널
      return !!document.querySelector(".full-modal.open, #pf-film.on, #reset-confirm.open, #start-modal.active, #prologue-overlay.on");
    }
    window.addEventListener("keydown", (e) => {
      // [v63.10.3] Ctrl(점프)은 preventDefault 하지 않는다 — 브라우저 필수 단축키(Ctrl+R·Ctrl+W·Ctrl+T·Ctrl+Shift+R)를 막지 않는다
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(e.code)) e.preventDefault();
      const wasDown = !!keys[e.code];
      if (!wasDown) justPressed[e.code] = true;
      keys[e.code] = true;
      if (!wasDown && DIR_KEYS[e.code]) recordToken(DIR_KEYS[e.code]);   // [v36] 커맨드 히스토리
      // [v63.10.3] Space = 공격 — 'playing' 이고 모달·컷신이 없을 때만 모으기/연타로 보낸다
      if (!wasDown && ATTACK_KEYS.indexOf(e.code) >= 0) {
        if (state.mode === "playing" && !pcUiBlocked()) onAttackPress();
        else attackTapPending = false;
      }
      if (state.mode === "dialogue" && (e.code === "Space" || e.code === "Enter")) {
        showNextDialogueLine();
        // 대화가 방금 닫혔으면 이 키 입력을 소모한다 — 다음 프레임에 같은 Enter 가 상호작용으로 다시 먹지 않게
        justPressed[e.code] = false;
      } else if (state.mode === "playing" && (e.code === "KeyF" || e.code === "Enter" || e.code === "NumpadEnter")) {
        // 상호작용 키 — 버튼(#interact-prompt 등)이 포커스를 쥐고 있어도 Enter 가 엉뚱한 것을 누르지 않게 기본 동작만 막는다
        if (state.nearbyInteract && !pcUiBlocked()) e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => {
      keys[e.code] = false;
      if (ATTACK_KEYS.indexOf(e.code) >= 0) onAttackRelease();
    });
    window.addEventListener("blur", () => { attackTapPending = false; player.bufferLight = 0; player.bufferHeavy = 0; player.bufferHeavyKind = null; player.isRunning = false; player.runDir = 0; clearCommandLog(); cancelCharge(); });

    // =========================================================================
    // [v48] 플로팅 터치 패드 — 왼쪽 필드를 짚은 자리가 그대로 이동 중심이 된다
    //   · 손을 떼면 즉시 정지, 짚은 곳에만 은은한 링이 잠깐 떴다 사라진다
    //   · [v36] 8방 양자화 커맨드(→→ · ↓→ · ↑ 등)는 같은 기록 경로를 그대로 쓴다
    // =========================================================================
    const PAD_RADIUS = 54;            // 중심에서 이만큼 밀면 최대(달리기) — 기존 조이스틱과 같은 감도
    const padLayer = document.getElementById("pad-layer");
    const padRing = document.getElementById("fp-ring");
    const padDot = document.getElementById("fp-dot");
    let padId = null, padOX = 0, padOY = 0;

    function padBlocked(cx, cy) {
      if (typeof editorState !== "undefined" && editorState.on) return true;   // [v58] 에디터 중엔 플레이 패드 금지
      if (state.mode !== "playing") return true;
      if (document.querySelector(".full-modal.open, #pf-film.on, #cutscene.active, #reset-confirm.open, #start-modal.active, #prologue-overlay.on")) return true;
      const wrap = document.getElementById("game-wrap");
      if (!wrap) return true;
      const wr = wrap.getBoundingClientRect();
      // 왼쪽 55% 안에서만 — 오른쪽 버튼·메뉴 자리는 비켜 둔다
      if (cx < wr.left - 2 || cx > wr.left + wr.width * 0.55) return true;
      // [v59.3] #hud-pair 는 inset:0 으로 화면 전체를 덮는 바깥 묶음이라
      //   가드에 넣으면 화면 어디를 짚어도 막힌다 → 실제 패널 상자 두 개만 비켜 둔다
      const list = ["#hudp-kc", "#hudp-sr", ".left-hud", "#menu-toggle", "#menu-panel", ".action-cluster", "#interact-prompt"];
      for (let i = 0; i < list.length; i++) {
        const el = document.querySelector(list[i]);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        if (cx >= r.left - 4 && cx <= r.right + 4 && cy >= r.top - 4 && cy <= r.bottom + 4) return true;
      }
      return false;
    }

    function padShow(cx, cy) {
      padOX = cx; padOY = cy;
      padLayer.style.left = cx + "px";
      padLayer.style.top = cy + "px";
      padLayer.classList.remove("off");
      padDot.style.transform = "translate(0,0)";
      padRing.style.transform = "scale(0.86)";
      requestAnimationFrame(() => { if (padRing.style) padRing.style.transform = "scale(1)"; });
    }
    function padTrack(cx, cy) {
      let dx = cx - padOX, dy = cy - padOY;
      const d = Math.hypot(dx, dy);
      if (d > PAD_RADIUS) { dx = (dx / d) * PAD_RADIUS; dy = (dy / d) * PAD_RADIUS; }
      joyVec.x = d > 6 ? dx / PAD_RADIUS : 0;
      joyVec.y = d > 6 ? dy / PAD_RADIUS : 0;
      padDot.style.transform = `translate(${dx}px, ${dy}px)`;
      const tok = joyQuantize(joyVec.x, joyVec.y);
      if (tok !== lastJoyToken) {
        lastJoyToken = tok;
        if (tok) recordToken(tok);
      }
    }
    function padRelease() {
      padId = null;
      joyVec.active = false; joyVec.touchId = null;
      joyVec.x = 0; joyVec.y = 0;
      lastJoyToken = null;
      if (padLayer.classList) padLayer.classList.add("off");
    }

    document.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (padId !== null) return;
      if (padBlocked(e.clientX, e.clientY)) return;
      padId = e.pointerId;
      joyVec.active = true; joyVec.touchId = e.pointerId;
      joyVec.x = 0; joyVec.y = 0;
      lastJoyToken = null;
      padShow(e.clientX, e.clientY);
    }, { passive: true });
    document.addEventListener("pointermove", (e) => {
      if (padId === null || e.pointerId !== padId) return;
      if (e.cancelable && e.preventDefault) { /* touch-action:none 이라 기본 동작 없음 */ }
      padTrack(e.clientX, e.clientY);
    }, { passive: true });
    document.addEventListener("pointerup", (e) => { if (padId !== null && e.pointerId === padId) padRelease(); });
    document.addEventListener("pointercancel", (e) => { if (padId !== null && e.pointerId === padId) padRelease(); });
    window.addEventListener("blur", () => { if (padId !== null) padRelease(); });
    function bindBtn(id, fn) {
      const b = document.getElementById(id);
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.classList.add("pressed"); fn(); });
      const rel = () => b.classList.remove("pressed");
      b.addEventListener("pointerup", rel); b.addEventListener("pointercancel", rel); b.addEventListener("pointerleave", rel);
    }
    // [v25] 공격 버튼: 누르고 있으면 차지, 짧게 누르면 기존 4연타 — pointerup/cancel 누락 없이 처리
    (function bindAttackBtn() {
      const b = document.getElementById("btn-atk");
      const press = (e) => {
        e.preventDefault();
        b.classList.add("pressed");
        // [v48] 특수 버튼을 없앤 대신 — ↓를 유지한 채 공격=다리걸기, ↑↑+공격=반격
        if (state.mode === "playing" && player.z <= 0 && player.hurtTimer <= 0 && player.knockdownTimer <= 0) {
          if (matchDoubleUp()) { pressHeavyOrSpecial(); return; }
          if (heldDown() && !heldUp()) {
            pressHeavyOrSpecial(state.activeChar === "kangchan" ? "sweep" : undefined);
            return;
          }
        }
        onAttackPress();
      };
      const rel = () => { b.classList.remove("pressed"); onAttackRelease(); };
      b.addEventListener("pointerdown", press);
      b.addEventListener("pointerup", rel);
      b.addEventListener("pointercancel", rel);
      b.addEventListener("pointerleave", rel);
      b.addEventListener("contextmenu", (e) => e.preventDefault());
    })();
    bindBtn("btn-jmp", () => { if (player.z === 0 && player.hurtTimer <= 0 && player.knockdownTimer <= 0) { player.vz = TUNING.jumpVel; SFX.playSlash(310, 0.08); } });
    bindBtn("btn-dodge", () => { startDodge(); });   // [v63.1] 🌀 회피 버튼
    // [v48] 스킬 버튼 2칸 — 각 칸은 사용자가 정한 콤보 묶음을 순서대로 순환한다
    bindBtn("btn-skill1", () => castComboSlot(0));
    bindBtn("btn-skill2", () => castComboSlot(1));

    const interactBtn = document.getElementById("interact-prompt");
    interactBtn.onclick = () => {
      if (state.nearbyInteract && state.nearbyInteract.action) state.nearbyInteract.action();
    };

    function spawnEffect(x, y, z, color, radius = 24, text = "", opts = {}) {
      if (effects.length > 42) effects.shift();
      // [v63.10.1] 다수 적 동시 피격 — 짧은 창 안에서는 데미지 숫자를 상한까지만, 나머지는 계단식 오프셋
      //   (숫자·기술명이 주인공 몸통을 덮지 않게. 연출 자체는 그대로 찍는다)
      let dmgText = opts.dmgText || "";
      let dmgDx = 0, dmgDy = 0;
      let labelText = text || "";
      if (dmgText || labelText) {
        const slot = (typeof vfxPopupSlot === "function") ? vfxPopupSlot(labelText, !!dmgText) : { dx: 0, dy: 0, text: labelText };
        if (!slot) { dmgText = ""; labelText = ""; }         // 창 안 상한을 넘었다 — 글자만 생략(연출은 그대로)
        else { dmgDx = slot.dx; dmgDy = slot.dy; labelText = slot.text; }
      }
      const angle = opts.angle !== undefined ? opts.angle : (Math.random() - 0.5) * 1.1;
      const sparks = opts.sparks ? Array.from({ length: opts.sparks }, () => ({
        ang: Math.random() * Math.PI * 2,
        spd: 110 + Math.random() * 190,
        len: 8 + Math.random() * 12
      })) : null;
      effects.push({
        x, y, z, color, radius,
        alpha: 1,
        life: opts.life || 0.30,
        maxLife: opts.life || 0.30,
        text: labelText,
        slash: !!opts.slash,
        facing: opts.facing || 1,
        angle,
        sparks,
        dmgText: dmgText,
        dmgDx: dmgDx,
        dmgDy: dmgDy,
        crit: !!opts.crit,
        big: !!opts.big,                  // [v36] 큰 플로팅 텍스트 (반격! 등)
        ring: opts.ring !== false,        // [v32] 기본공격은 시트 충격만 쓰고 코드 링은 끈다
        softRing: !!opts.softRing
      });
    }

    // [v59.2] 가운데 얼굴 카드(백호 창)는 없앴다 — 대기 중인 캐릭터는 반대쪽 최상단 HUD 가 보여 준다.

    function tagSwitch() {
      if (player.hurtTimer > 0 || player.knockdownTimer > 0) return;
      cancelCharge();   // [v25] 교대 시 모으기 초기화
      state.activeChar = state.activeChar === "kangchan" ? "saeryeong" : "kangchan";
      player.comboStep = 0; player.attackTimer = 0.08; player.attackMaxTimer = 0.08; player.hitApplied = false;
      player.invulnTimer = Math.max(player.invulnTimer, 0.25);
      SFX.playSkill();
      spawnEffect(player.x, player.y, 35, "#38bdf8", 38, state.activeChar === "kangchan" ? "강찬 교대!" : "새령 교대!");
      updateHud();
    }

    // [v45] 이벤트용 강제 교대 — 다치고 쓰러진 상태여도 새령으로 바꾼다(연출이 막히지 않게)
    function forceTagToSaeryeong() {
      cancelCharge();
      if (state.activeChar !== "saeryeong") {
        state.activeChar = "saeryeong";
        player.comboStep = 0; player.attackTimer = 0.08; player.attackMaxTimer = 0.08; player.hitApplied = false;
        player.invulnTimer = Math.max(player.invulnTimer, 0.4);
        SFX.playSkill();
        spawnEffect(player.x, player.y, 38, "#f472b6", 42, "새령 강제 교대!");
      }
      updateHud();
      if (typeof window !== "undefined") window.__v45ForceTag = { char: state.activeChar };
      return state.activeChar === "saeryeong";
    }

    // [v35] 지금 다음 타를 이어 칠 수 있는가 (모션 55%가 지나 타격이 끝난 뒤)
    function canChainNow() {
      if (player.attackTimer <= 0) return true;
      if (player.attackMaxTimer <= 0) return true;
      return (1 - player.attackTimer / player.attackMaxTimer) >= ATTACK_CANCEL_PROGRESS;
    }

    function pressLightAttack() {
      if (state.mode !== "playing") return;
      if (player.hurtTimer > 0 || player.knockdownTimer > 0) return;
      // [v36] 방향 커맨드가 완성돼 있으면 장착 스킬과 별개인 커맨드 무공이 먼저 나간다
      if (player.z <= 0) {
        // [v48] 아도겐(↓↘→+공격) — 강찬은 이기어검술, 새령은 기존 검기로
        if (state.activeChar === "kangchan" && matchQuarterCircle()) {
          clearCommandLog();
          castYiGiSword();
          return;
        }
        const cmd = resolveLightCommand();
        if (cmd) {
          const fired = runCommandArt(cmd);
          clearCommandLog();
          if (fired) return;
        }
      }
      // [v35] 모션이 아직 한창이면 지금 치지 않고 버퍼에 담아, 후딜 끝에 이어 친다
      if (!canChainNow()) { player.bufferLight = COMBO_BUFFER; return; }
      // [v34] 공중 기본공격 = 6행 공중 베기 (점프 중 공격 버튼)
      if (player.z > 0) {
        lastMotionSignature = "";
        player.attackKind = state.activeChar === "kangchan" ? "kc_air" : "sr_air";
        player.attackMaxTimer = state.activeChar === "kangchan" ? s36(0.48) : s36(0.38);
        player.attackTimer = player.attackMaxTimer;
        player.hitApplied = false; player.comboStep = 0; player.comboWindow = 0;
        vfxLunge(8);                                            // [v63.10.1] 공중 약타 — 앞으로 8px
        SFX.sample(state.activeChar === "kangchan" ? "slash_impact" : "sword_small", { vol: 0.66 });
        return;
      }
      // [v36] 달리기 중 공격 = 앞으로 파고드는 대시 공격
      if (player.isRunning) { startRunAttack(); return; }
      player.comboStep = player.comboWindow > 0 ? (player.comboStep % 4) + 1 : 1;
      player.comboWindow = COMBO_HOLD; player.hitApplied = false; player.counterStanceTimer = 0;

      if (state.activeChar === "kangchan") {
        // [v35] 4연타 모션 길이 1.5배 — 베기 0.34 · 올려베기 0.35 · 회전 참격 0.35 · 발차기 0.48
        lastMotionSignature = ""; player.attackKind = "kc" + player.comboStep;
        player.attackMaxTimer = player.comboStep === 4 ? s36(0.48) : (player.comboStep === 1 ? s36(0.34) : s36(0.35));
        player.attackTimer = player.attackMaxTimer;
        // [v63.10.1] 순간 전진 스텝 — 1·2타 12px · 3타 14px · 막타(4타) 22px. 벽·물·절벽·박스를 넘지 않는다
        vfxLunge(player.comboStep === 4 ? 22 : (player.comboStep === 3 ? 14 : 12));
        // [v52] 1·2타 = 쇠붙이 검격 / 3타(회전 참격) = 묵직한 충격 / 4타(발차기 마무리) = 육중한 타격
        SFX.sample(player.comboStep === 4 ? "heavy" : (player.comboStep === 3 ? "slash_impact" : "slash_metal"), { vol: 0.7 });
      } else {
        // [v35] 새령 3연타 0.17 → 0.27, 마무리 0.28 → 0.42
        lastMotionSignature = ""; player.attackKind = "sr" + player.comboStep;
        player.attackMaxTimer = player.comboStep === 4 ? s36(0.42) : s36(0.27);
        player.attackTimer = player.attackMaxTimer;
        // [v63.10.1] 순간 전진 스텝 — 1·2타 12px · 3타 14px · 막타(4타) 22px (새령도 같은 규칙)
        vfxLunge(player.comboStep === 4 ? 22 : (player.comboStep === 3 ? 14 : 12));
        SFX.sample("sword_small", { vol: 0.6 });   // [v52] 새령 쌍소검
        if (player.comboStep === 4) {
          const { dmgMult } = calcPlayerStats();
          projectiles.push({ x: player.x + player.facing * 24, y: player.y, z: 34, vx: player.facing * 560, dmg: 18 * dmgMult, life: 0.55 });
        }
      }
    }

    // [v35] 지금 특수 버튼이 가리키는 동작 — 다리걸기(↓) / 점프 발차기(공중) / 박치기 돌진
    function currentHeavyKind() {
      // [v36] ↑+특수 = 강찬 반격 태세 / 새령 회피 반격
      if (state.activeChar !== "kangchan") return heldUp() ? "sr_counter" : "sr";
      if (player.z > 0) return "air_kick";
      if (heldUp()) return "parry";
      return heldDown() ? "sweep" : "headbutt";
    }

    function pressHeavyOrSpecial(forcedKind) {
      if (state.mode !== "playing") return;
      if (player.hurtTimer > 0 || player.knockdownTimer > 0) return;
      // [v36] →→+특수(오의) · ↑+특수(반격) 커맨드
      if (player.z <= 0) {
        const hcmd = forcedKind || resolveHeavyCommand();
        if (hcmd === "parry" || hcmd === "sr_counter") {
          if ((hcmd === "parry" && startParry()) || (hcmd === "sr_counter" && startSaeryeongCounter())) {
            clearCommandLog();
            return;
          }
        } else if (hcmd === "ultimate") {
          const fired = runCommandArt("ultimate");
          clearCommandLog();
          if (fired) return;
        }
      }
      // [v35] 모션 중 특수 입력도 버리지 않고, 누른 순간의 동작을 기억해 후딜에 이어 쓴다
      if (!canChainNow()) {
        player.bufferHeavy = COMBO_BUFFER;
        player.bufferHeavyKind = forcedKind || currentHeavyKind();
        return;
      }
      let heavyKind = (forcedKind === "air_kick" && player.z <= 0) ? currentHeavyKind() : (forcedKind || currentHeavyKind());
      if (heavyKind === "parry") { if (startParry()) return; heavyKind = "headbutt"; }
      if (heavyKind === "sr_counter") { if (startSaeryeongCounter()) return; heavyKind = "sr"; }
      player.hitApplied = false; player.comboStep = 0;

      if (state.activeChar === "kangchan") {
        if (heavyKind === "air_kick") {
          // [v34] 공중 특수 = 8행 점프 발차기 — 내려차며 착지 (선딜·후딜을 늘려 묵직하게)
          lastMotionSignature = ""; player.attackKind = "kc_air_kick"; player.kickAir = true;
          player.attackMaxTimer = s36(0.52); player.attackTimer = s36(0.52);
          // [v58.7] 예전엔 곧바로 -520 으로 꽂혀 발차기 자세(35)가 한순간도 안 보였다.
          //   살짝 떠오르는 vz 를 주고, 체공 동안 중력을 55% 만 써서 발찬 자세를 길게 보여 준다.
          player.vz = 90;
          SFX.sample("heavy", { vol: 0.7 });   // [v52] 점프 발차기
          spawnEffect(player.x, player.y, player.z + 20, "#fde047", 26, "점프 발차기!", { ring: false });
          return;
        }
        // [v34] ↓(조이스틱 아래) + 특수 = 7행 하단 다리걸기
        if (heavyKind === "sweep") {
          lastMotionSignature = ""; player.attackKind = "kc_sweep";
          player.attackMaxTimer = s36(0.52); player.attackTimer = s36(0.52);
          player.dashVx = player.facing * 130; player.dashTime = s36(0.26);
          SFX.sample("heavy", { vol: 0.8 });   // [v52] 다리걸기 — 묵직한 타격
        } else {
          // [v34] 특수 = 5행 박치기 돌진 → 8행 발차기 (기세는 그대로, 시작과 끝에 무게를 준다)
          lastMotionSignature = ""; player.attackKind = "kc_headbutt_kick";
          player.attackMaxTimer = s36(0.62); player.attackTimer = s36(0.62);
          player.dashVx = player.facing * 300; player.dashTime = s36(0.32);
          player.x += player.facing * 14;
          SFX.sample("heavy", { vol: 0.82 });   // [v52] 박치기 돌진
        }
      } else {
        const target = enemies.find((e) => e.knockdownTimer <= 0 && e.attackTelegraph > 0 && Math.hypot(e.x - player.x, (e.y - player.y) * 1.5) < 190);
        if (target) {
          const behindDir = target.facing;
          player.x = target.x + behindDir * 42; player.y = target.y; player.facing = -behindDir;
          player.invulnTimer = 0.55; lastMotionSignature = ""; player.attackKind = "sr_backstab"; player.attackTimer = s36(0.42); player.attackMaxTimer = s36(0.42);
          target.attackTelegraph = 0; target.stunTimer = 0.75;
          const { dmgMult } = calcPlayerStats();
          damageEnemy(target, 38 * dmgMult, player.facing * 160, false, true);
          SFX.playSkill();
          spawnEffect(target.x, target.y, 36, "#22d3ee", 44, "배후 역습!");
        } else {
          startSaeryeongCounter();
        }
      }
    }


    // =========================================================================
    // [v25] 공격 모으기(차지) — 누르고 있으면 기를 모아 캐릭터별 필살 차지 공격
    // =========================================================================
    function startCharge() {
      if (state.mode !== "playing") return;
      if (mapModal.classList.contains("open")) return;
      if (document.getElementById("skill-modal").classList.contains("open")) return;
      if (document.getElementById("shop-modal").classList.contains("open")) return;
      if (player.hurtTimer > 0 || player.knockdownTimer > 0) return;
      if (player.attackTimer > 0.14) return;
      if (player.isCharging) return;
      player.isCharging = true;
      player.chargeTime = 0;
      // [v30] 기를 모으는 동안 발밑에 감도는 신령 광휘 (몸은 가리지 않음)
      const bKey = CHARGE_BARRIER_FX[state.activeChar];
      if (bKey) spawnSpriteFx(bKey, { at: "self", x: player.x, y: player.y, z: 0, scale: 0.52, life: 0.42 });
    }

    function cancelCharge() {
      player.isCharging = false;
      player.chargeTime = 0;
    }

    function releaseCharge() {
      if (!player.isCharging) return;
      const held = player.chargeTime;
      player.isCharging = false;
      player.chargeTime = 0;
      if (state.mode !== "playing") return;
      if (held >= CHARGE_THRESHOLD) triggerChargeAttack();
      else pressLightAttack();
    }

    function triggerChargeAttack() {
      if (player.hurtTimer > 0) return;
      player.comboStep = 0; player.comboWindow = 0;
      player.hitApplied = true; player.counterStanceTimer = 0;
      if (state.activeChar === "kangchan") chargeAttackKangchan();
      else chargeAttackSaeryeong();
    }

    // 강찬 — 금빛/청백색 반달 검기를 전방으로 발사 (관통, 약 500px = 게임상 10m)
    function chargeAttackKangchan() {
      const { dmgMult } = calcPlayerStats();
      const dir = player.facing;
      player.x = Math.min(zoneW() - 70, Math.max(70, player.x + dir * 22));
      player.attackKind = "kc_charge";
      player.attackMaxTimer = s36(0.46); player.attackTimer = s36(0.46);
      player.skillId = "kc_charge"; player.skillActiveTimer = s36(0.52); player.skillColor = "#fde047";
      lastMotionSignature = "";
      projectiles.push({
        x: player.x + dir * 66, y: player.y, z: 34,
        vx: dir * CHARGE_CRESCENT_VX,
        dmg: 18 * 2.4 * dmgMult,
        life: CHARGE_CRESCENT_LIFE, maxLife: CHARGE_CRESCENT_LIFE,
        kind: "crescent", pierce: true, hit: [],
        size: 176, color: "#fde047", facing: dir
      });
      spawnEffect(player.x + dir * 42, player.y, 40, "#fde047", 78, "반달 검기!", { slash: true, facing: dir, angle: 0, sparks: 5 });
      spawnEffect(player.x + dir * 24, player.y, 18, "#f59e0b", 44, "");
      // [v31] 발도 섬광 — 손끝에서 잔광이 흩날리고, 날아가는 반달 검기는 발사체가 시트로 그린다
      spawnSpriteFx("slashArc", { frame: 5, at: "front", x: player.x + dir * 44, y: player.y, z: 18, scale: 0.82, life: 0.22, facing: dir });
      SFX.playSkill();
      state.shake = Math.max(state.shake || 0, 8);
    }

    // 새령 — 반경 10m(500px) 안에서 가장 가까운(보스 우선) 적의 등 뒤로 순간이동해 배후 기습
    function chargeAttackSaeryeong() {
      const { dmgMult } = calcPlayerStats();
      const dir = player.facing;
      let target = null, bestScore = Infinity;
      enemies.forEach((e) => {
        if (e.hp <= 0) return;
        const d = Math.hypot(e.x - player.x, (e.y - player.y) * 1.3);
        if (d > CHARGE_RADIUS) return;               // 반경 밖은 노리지 않는다
        const score = d - (e.isBoss ? 220 : 0);      // 보스가 있으면 보스 우선
        if (score < bestScore) { bestScore = score; target = e; }
      });

      if (target) {
        const fromX = player.x, fromY = player.y;
        // 출발 지점에 보라 잔상
        for (let i = 0; i < 3; i++) {
          if (player.afterimages.length < 4) player.afterimages.push({
            x: fromX - dir * i * 10, y: fromY, z: player.z, facing: dir,
            char: state.activeChar, frameIdx: 14, color: "#a855f7", alpha: 0.7 - i * 0.16
          });
        }
        spawnEffect(fromX, fromY, 40, "#a855f7", 58, "그림자 이탈");
        // 적의 등 뒤로 순간이동 (적이 보는 반대편에 서서 적을 바라본다)
        player.x = Math.max(70, Math.min(zoneW() - 70, target.x - target.facing * 46));
        player.y = target.y;
        player.facing = target.facing;
        player.invulnTimer = Math.max(player.invulnTimer, 0.4);   // 무적 0.4초
        player.attackKind = "sr_charge";
        player.attackMaxTimer = s36(0.5); player.attackTimer = s36(0.5);
        player.skillId = "sr_charge"; player.skillActiveTimer = s36(0.55); player.skillColor = "#c084fc";
        lastMotionSignature = "";
        target.stunTimer = Math.max(target.stunTimer || 0, 0.6);  // 0.6초 스턴
        const hitDmg = 18 * 2.6 * dmgMult;
        damageEnemy(target, hitDmg, player.facing * 210, false, true);
        spawnEffect(target.x, target.y, 46, "#c084fc", 54, "배후 기습!", { slash: true, facing: player.facing, angle: 0.75, sparks: 8, crit: true, dmgText: `-${Math.round(hitDmg)}` });
        spawnEffect(target.x, target.y, 46, "#22d3ee", 50, "", { slash: true, facing: player.facing, angle: -0.75, sparks: 6, crit: true });
        // [v31] 배후 기습 — 적 몸통에 십자 참격을 크게 새긴다
        spawnSpriteFx("slashArc", { frame: 3, at: "front", x: target.x - player.facing * 14, y: target.y, z: 44, scale: 1.28, life: 0.34, facing: player.facing });
        SFX.playSkill();
        state.hitstop = 0.06;
        state.shake = Math.max(state.shake || 0, 9);
      } else {
        // 반경 안에 적이 없으면 전방 160px 돌진 베기
        player.x = Math.min(zoneW() - 70, Math.max(70, player.x + dir * 160));
        player.attackKind = "sr_charge_dash";
        player.attackMaxTimer = s36(0.44); player.attackTimer = s36(0.44);
        player.skillId = "sr_charge"; player.skillActiveTimer = s36(0.46); player.skillColor = "#a855f7";
        lastMotionSignature = "";
        spawnEffect(player.x, player.y, 34, "#a855f7", 62, "그림자 돌진", { slash: true, facing: dir, angle: 0.2 });
        spawnSpriteFx("slashArc", { frame: 1, at: "front", x: player.x + dir * 62, y: player.y, z: 34, scale: 0.82, life: 0.3, facing: dir });
        enemies.forEach((e) => {
          if (e.hp > 0 && Math.abs(e.x - (player.x - dir * 80)) <= 110 && Math.abs(e.y - player.y) <= 55) {
            damageEnemy(e, 18 * 1.4 * dmgMult, dir * 180, false, true);
            spawnEffect(e.x, e.y, 36, "#c084fc", 40, "", { slash: true, facing: dir, sparks: 5, crit: true });
          }
        });
        SFX.playSlash(520, 0.08);
        state.shake = Math.max(state.shake || 0, 6);
      }
    }

