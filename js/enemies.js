/* =========================================================================
 * 착귀갑사-연  js/enemies.js
 * 요괴 정의(산적·귀신·구미호·도깨비)·스폰·드롭
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (26개) ---
   BANDIT_INFO, BANDIT_KINDS, pickBanditKind, GHOST_INFO, GHOST_KINDS, GHOST_BODY
   GHOST_FACE, BOSS_SPRITE_BY_DO, GUMIHO_MIN_DO, GUMIHO_STAGES, GUMIHO_WAVE_CHANCE, GUMIHO_LINES
   GUMIHO_TAUNT, isGumihoStage, DOKKAEBI_MIN_DO, DOKKAEBI_STAGES, DOKKAEBI_LINES, isDokkaebiStage
   OUTSKIRT_STAGES, isOutskirtStage, pickFieldKind, pickBossSprite, spawnEnemy, setEnemySpeech
   spawnStageWave, dropLootFromEnemy
   ------------------------------------ */
    const BANDIT_INFO = {
      bandit_sword: { name: "검 산적", hp: 88, speed: 138, weight: 3 },
      bandit_axe: { name: "도끼 산적", hp: 112, speed: 96, weight: 3 },
      bandit_bow: { name: "활 산적", hp: 62, speed: 98, weight: 2, ranged: true },
      // [v63.1] weight 0 — 잡몹 무리에 섞이지 않는다(중간보스 전용)
      bandit_boss: { name: "두목 산적", hp: 190, speed: 118, weight: 0 }
    };
    const BANDIT_KINDS = Object.keys(BANDIT_INFO);
    function pickBanditKind() {
      // [v63.1] 👹 두목 산적은 1막 계단 위 '산적 소굴' 중간보스로만 만난다 — 외곽 잡몹 제외
      const pool = BANDIT_KINDS.filter((k) => k !== "bandit_boss");
      const total = pool.reduce((a, k) => a + (BANDIT_INFO[k].weight || 1), 0);
      let r = Math.random() * total;
      for (const k of pool) { r -= (BANDIT_INFO[k].weight || 1); if (r <= 0) return k; }
      return pool[0];
    }

    // [v28] 악귀 4종 — 도트 시트로 교체. 무거운 거신일수록 느리고 단단하다.
    const GHOST_INFO = {
      mangja: { name: "망자", hp: 92, speed: 142, weight: 3 },
      cheonyeo: { name: "처녀귀신", hp: 76, speed: 152, weight: 3 },
      // [v30] 이무기는 세계관 최강급 — 일반 잡몹 스폰에서 완전히 빠지고 왕명 밀서 중간보스·보스 전용
      imugi: { name: "이무기", hp: 360, speed: 112, weight: 0 },
      geoshin: { name: "거신 악귀", hp: 156, speed: 96, weight: 2 },
      // [v45] 구미호 — 일반 무리에 섞이지 않고 아래 확률·확정 배치로만 나온다
      gumiho: { name: "구미호", hp: 208, speed: 128, weight: 0 },
      // [v46] 도깨비 — 2도(경상도)부터 안쪽 산길에 섞여 나오는 방망이 요괴(중반 이후 체급)
      dokkaebi: { name: "도깨비", hp: 232, speed: 118, weight: 1 }
    };
    const GHOST_KINDS = Object.keys(GHOST_INFO);
    const GHOST_BODY = { mangja: "#2b2b33", cheonyeo: "#dbe7ec", imugi: "#22454a", geoshin: "#1b1f28", gumiho: "#e8e4f2", dokkaebi: "#3b2417" };
    const GHOST_FACE = { mangja: "#cbd5e1", cheonyeo: "#dfeef2", imugi: "#a7f3d0", geoshin: "#67e8f9", gumiho: "#c4b5fd", dokkaebi: "#fca5a5" };
    // 산신 호랑이를 부르는 봉인 스테이지의 그림자 밀명 보스 → 악귀 시트 매핑
    const BOSS_SPRITE_BY_DO = ["mangja", "geoshin", "imugi", "geoshin", "mangja", "cheonyeo", "geoshin", "imugi", "mangja", "geoshin"];

    // [v45] 구미호 — 강원도(4번째 도)부터 산길 안쪽에 섞여 나오는 요괴.
    //   자유배치: 구출 이벤트가 있는 산길(2·5·8막)엔 확정 1마리, 그 밖의 안쪽 산길엔 낮은 확률로 섞인다.
    const GUMIHO_MIN_DO = 3;
    const GUMIHO_STAGES = [1, 4, 7];
    const GUMIHO_WAVE_CHANCE = 0.16;
    const GUMIHO_LINES = [
      "어머, 오랜만에 사람 냄새가 나네요. 이 산에서 길을 잃으셨나요?",
      "제 꼬리를 다 세기 전에 정신을 잃으실 텐데... 그래도 세어 보시겠어요?",
      "부채에 스치는 바람이 얼마나 시린지, 직접 느껴 보시겠어요?"
    ];
    const GUMIHO_TAUNT = ["여우구슬!", "이리 오세요, 나리.", "홀려 볼까요?"];
    function isGumihoStage(doIdx, stageIdx) {
      return doIdx >= GUMIHO_MIN_DO && GUMIHO_STAGES.indexOf(stageIdx) >= 0;
    }
    // [v46] 도깨비 — 2도(경상도)부터 안쪽 산길. 봉인을 앞둔 산길(3막·6막)엔 확정 1마리.
    const DOKKAEBI_MIN_DO = 1;
    const DOKKAEBI_STAGES = [2, 5];
    const DOKKAEBI_LINES = [
      "이 길은 내가 지키는 길이다! 방망이 맞고 싶지 않으면 돌아가라!",
      "도깨비 방망이 금 나와라 뚝딱! ...어라, 안 나오네?",
      "사람 냄새가 나는데? 오늘은 좀 쳐볼까!"
    ];
    function isDokkaebiStage(doIdx, stageIdx) {
      return doIdx >= DOKKAEBI_MIN_DO && DOKKAEBI_STAGES.indexOf(stageIdx) >= 0;
    }
    if (typeof window !== "undefined") {
      window.__v45 = { GUMIHO_MIN_DO: GUMIHO_MIN_DO, GUMIHO_STAGES: GUMIHO_STAGES,
        GUMIHO_WAVE_CHANCE: GUMIHO_WAVE_CHANCE, GUMIHO_LINES: GUMIHO_LINES, isGumihoStage: isGumihoStage,
        RESCUE_PERSONAS: RESCUE_PERSONAS, RESCUE_ORDER: RESCUE_ORDER, rescuePersonaFor: rescuePersonaFor,
        rescuePersonaByKey: rescuePersonaByKey, FALLEN_PERSONAS: FALLEN_PERSONAS,
        FALLEN_RANDOM: () => FALLEN_PERSONAS, handleFallenRandom: handleFallenRandom,
        addFallenVillagers: addFallenVillagers,
        FIXED_RESCUE: { doIdx: FIXED_RESCUE_DO, stageIdx: FIXED_RESCUE_STAGE },
        GHOST_EGG: GHOST_EGG, addGhostEggNpc: addGhostEggNpc, handleLostLadyEgg: handleLostLadyEgg,
        forceTagToSaeryeong: () => forceTagToSaeryeong(),
        getDialogue: () => dialogueQueue.map((l) => ({ speaker: l.speaker, text: l.text, portrait: l.portrait || null })),
        getDialogueCurrent: () => document.getElementById("dialogue-line").textContent };
    }

    // 마을을 나선 첫 필드(1·4·7막) = 마을 외곽 → 산적만 / 그 안쪽(2·3·5·6·8·9·10막) = 악귀만
    const OUTSKIRT_STAGES = [0, 3, 6];
    function isOutskirtStage(stageIdx) {
      return OUTSKIRT_STAGES.indexOf(stageIdx) >= 0;
    }
    function pickFieldKind() {
      if (isOutskirtStage(state.stageIndex)) return pickBanditKind();   // [v63.0] 두목은 드물게
      // [v45] 구미호가 홀린 산길 — 낮은 확률로 잡몹 무리에 끼어든다
      if (state.doIndex >= GUMIHO_MIN_DO && Math.random() < GUMIHO_WAVE_CHANCE) return "gumiho";
      // [v30] 일반 잡몹은 망자·처녀귀신·거신뿐 — 이무기(weight 0)는 절대 나오지 않는다
      // [v46] 도깨비는 2도(경상도)부터 — 그 전 도에서는 가중치 후보에서 뺀다
      const pool = GHOST_KINDS.filter((k) => (GHOST_INFO[k].weight || 0) > 0
        && (k !== "dokkaebi" || state.doIndex >= DOKKAEBI_MIN_DO));
      const total = pool.reduce((a, k) => a + (GHOST_INFO[k].weight || 1), 0);
      let r = Math.random() * total;
      for (const k of pool) {
        r -= (GHOST_INFO[k].weight || 1);
        if (r <= 0) return k;
      }
      return pool[0];
    }

    // [v28] 보스·중간보스도 악귀 도트로 — 도(道)마다 어울리는 악귀를 쓴다
    function pickBossSprite() {
      return BOSS_SPRITE_BY_DO[state.doIndex % BOSS_SPRITE_BY_DO.length] || "geoshin";
    }

    function spawnEnemy(kind, x, y, customName = null) {
      if (kind === "thug") kind = pickBanditKind();   // [v63.0]
      const ghost = GHOST_INFO[kind];
      const info = BANDIT_INFO[kind] || ghost;
      const isBoss = kind === "boss";
      const spriteKind = isBoss ? pickBossSprite() : null;
      const diffScale = 1 + (stageTierNo(state.doIndex, state.stageIndex) - 1) * 0.12;   // [v62.2]
      const baseHp = isBoss ? 420 : (info ? info.hp : 65);
      const baseSpeed = isBoss ? 132 : (info ? info.speed : 158);
      const mob = {
        id: Math.random(),
        kind,
        spriteKind,
        name: customName || (isBoss ? "명산 대보스" : (info ? info.name : "망자")),
        x, y: (state.zoneType === "stage" ? clampEnemyWalkY(x, y) : y), z: 0, vz: 0,
        facing: -1,
        isImugiElite: !isBoss && kind === "imugi",
        hp: Math.round((kind === "imugi" ? baseHp * 1.35 : baseHp) * diffScale),
        maxHp: Math.round(baseHp * diffScale),
        speed: baseSpeed,
        vx: 0,
        knockdownTimer: 0, hurtTimer: 0, stunTimer: 0,
        attackTelegraph: 0, attackCooldown: s36(1.3),
        isBoss,
        isGhost: !!ghost,
        isRanged: !!(info && info.ranged),
        animPhase: Math.random() * 10,
        specialCd: s36(4) + Math.random() * s36(3),
        specialTimer: 0,
        isMoving: false,
        speechText: "", speechTimer: 0
      };
      enemies.push(mob);
      return mob;
    }

    function setEnemySpeech(enemy, text, duration = 1.6) {
      enemy.speechText = text;
      enemy.speechTimer = duration;
    }

    function spawnStageWave(count) {
      for (let i = 0; i < count; i++) {
        const sx = fieldX(620) + Math.random() * Math.max(400, TUNING.worldW - fieldX(620) - 140);
        const sy = laneRandY(6);       // [v59.2] 바닥 띠(330~528) 안에서
        spawnEnemy(pickFieldKind(), sx, sy);
      }
    }

    // =========================================================================
    // [재화 드랍]
    // =========================================================================
    function dropLootFromEnemy(e) {
      const stageTier = stageTierNo(state.doIndex, state.stageIndex);   // [v62.2] 전라도 4막 = 4
      const yeopBonus = 1 + getSkillLevel("kc_p9") * 0.12;
      const rareBonus = 1 + getSkillLevel("sr_p9") * 0.10;

      // [v46] 구미호 꼬리 구경 — 꼬리 아홉 개를 확인한 값, 한 번만
      if (e.isFoxEgg && !progress.foxEggCleared) {
        progress.foxEggCleared = true;
        const foxJackpot = 240 + stageTier * 5;
        progress.yeop += foxJackpot;
        progress.jade += 3;
        progress.silver += 2;
        gearAward("elite");
        drops.push({ kind: "jade", amount: 3, x: e.x - 14, y: e.y - 6, vz: 320, z: 12, label: "꼬리 구경 보상 · 옥반지 +3" });
        state.bannerText = "★ 구미호 꼬리 구경 — 아홉 꼬리를 직접 세었습니다! (옥반지 +3)";
        state.bannerPortrait = "gumho";
        state.bannerTimer = 3.2;
        queueEventTalk([
          { speaker: "새령", cls: "saeryeong", text: "저, 저 꼬리... 정말 아홉 개였어?! 나으리 꼬리 세다가 혼이라도 뽑힐 뻔했잖아요!" },
          { speaker: "강찬", cls: "", text: "하마터면 꼬리 세는 데 정신이 팔려 혼까지 나갈 뻔했구려. 이 산길, 만만치 않소." }
        ], "구미호 꼬리 구경 · 처치", 0.6);
        requestSave();
        updateHud();
      }
      // [v46] 고갯길 수상한 국밥 — 원혼귀를 모두 정화하면 보약과 회복
      if (e.isGukbapTrap && !e.gukbapPaid) {
        e.gukbapPaid = true;
        const soupYeop = 55 + stageTier * 2;
        progress.yeop += soupYeop;
        drops.push({ kind: "yeop", amount: soupYeop, x: e.x - 10, y: e.y, vz: 250, z: 10, label: `원혼 정화 · 엽전 +${soupYeop}` });
        const leftTrap = enemies.filter((x) => x !== e && x.isGukbapTrap && x.hp > 0).length;
        if (!progress.gukbapEggCleared && leftTrap === 0) {
          progress.gukbapEggCleared = true;
          const heal = Math.round(state.maxHp * 0.35);
          state.hp = Math.min(state.maxHp, state.hp + heal);
          progress.potions += 2;
          progress.yeop += 120;
          gearAward("elite");
          drops.push({ kind: "potion", amount: 2, x: e.x + 12, y: e.y + 8, vz: 300, z: 12, label: "보약 +2" });
          state.bannerText = "★ 수상한 국밥 정리 — 보약 2첩과 엽전을 챙겼습니다!";
          state.bannerPortrait = "jumo";
          state.bannerTimer = 3.2;
          queueEventTalk([
            { speaker: "강찬", cls: "", text: "국물이 피빛이더니... 주모가 원혼을 끓여 내고 있었구려." },
            { speaker: "새령", cls: "saeryeong", text: "이런 밥집이 어딨어! 다음엔 공짜 국밥은 반드시 냄새부터 맡아요!" }
          ], "고갯길 수상한 국밥 · 정화", 0.6);
          requestSave();
          updateHud();
        }
      }
      // [v46] 씨름 걸어오는 허당 도깨비 — 이기면 보물을 털어 놓고 도망간다
      if (e.isSsireum && !progress.ssireumEggCleared) {
        progress.ssireumEggCleared = true;
        const dkJade = 2;
        progress.yeop += 200;
        progress.jade += dkJade;
        gearAward("elite");
        drops.push({ kind: "jade", amount: dkJade, x: e.x + 14, y: e.y - 4, vz: 320, z: 12, label: "도깨비 보물 · 옥반지 +2" });
        state.bannerText = "★ 도깨비 씨름 승리 — 숨겨둔 보물을 얻었습니다! (옥반지 +2)";
        state.bannerPortrait = "dokkaebi";
        state.bannerTimer = 3.2;
        queueEventTalk([
          { speaker: "도깨비", portrait: "dokkaebi", cls: "npc", text: "으악! 다음엔 안 진다!" },
          { speaker: "강찬", cls: "", text: "보물은 잘 받았소. 다음엔 방망이 말고 말로 겨루어 보시오." }
        ], "씨름 도깨비 · 퇴장", 0.6);
        requestSave();
        updateHud();
      }
      // [v45] 청혼 이벤트로 변한 처녀귀신 — 단독 HP 5배인 만큼 보상도 짭짤하다
      if (e.isEventGhost) {
        progress.ghostEggCleared = true;
        state.bannerText = "★ 이스터에그 — 처녀귀신의 청혼을 물리쳤습니다! (옥반지 +3)";
        state.bannerTimer = 3.0;
        const jackpot = 180 + stageTier * 6;
        progress.yeop += jackpot;
        progress.jade += 3;
        gearAward("elite");
        drops.push({ kind: "jade", amount: 3, x: e.x - 14, y: e.y - 6, vz: 320, z: 12, label: "청혼 보상 · 옥반지 +3" });
        updateHud();
      }
      // [v45] 탁기에 잠식됐던 원혼귀 — 일반 몹보다 후한 드랍(정화 보상)
      if (e.isFallenTrap) {
        const purify = 70 + stageTier * 2;
        progress.yeop += purify;
        progress.jade += 2;
        gearAward("elite");
        drops.push({ kind: "jade", amount: 2, x: e.x + 12, y: e.y + 8, vz: 300, z: 12, label: "원혼 정화 · 옥반지 +2" });
        updateHud();
      }
      const yeopAmt = Math.round((8 + stageTier * 3 + Math.random() * 10) * (e.isBoss ? 5 : 1) * yeopBonus);
      drops.push({ kind: "yeop", amount: yeopAmt, x: e.x - 12, y: e.y, vz: 220, z: 10, label: `엽전 +${yeopAmt}` });

      if (e.isBoss || Math.random() < (0.28 + stageTier * 0.005) * rareBonus) {
        const jadeAmt = e.isBoss ? 3 + Math.floor(stageTier / 10) : 1 + Math.floor(stageTier / 35);
        drops.push({ kind: "jade", amount: jadeAmt, x: e.x + 14, y: e.y + 8, vz: 260, z: 10, label: `옥반지 +${jadeAmt}` });
      }
      if (e.isBoss || (stageTier >= 3 && Math.random() < (0.14 + stageTier * 0.004) * rareBonus)) {
        const silverAmt = e.isBoss ? 2 + Math.floor(stageTier / 15) : 1;
        drops.push({ kind: "silver", amount: silverAmt, x: e.x, y: e.y - 10, vz: 290, z: 10, label: `은화 +${silverAmt}` });
      }
      if (e.isBoss || (stageTier >= 8 && Math.random() < 0.06 * rareBonus)) {
        const goldAmt = e.isBoss ? 1 + Math.floor(stageTier / 20) : 1;
        drops.push({ kind: "gold", amount: goldAmt, x: e.x + 8, y: e.y - 6, vz: 320, z: 10, label: `금화 +${goldAmt}` });
      }
      if (Math.random() < 0.14) {
        drops.push({ kind: "potion", amount: 1, x: e.x - 18, y: e.y + 12, vz: 210, z: 10, label: `회복 탕약 +1` });
      }
      // [v37] 경험치와 그 도(道)의 장비 — 보스/중간보스는 등급 확률이 높다
      const gearSource = e.isBoss ? "boss" : ((e.isImugiElite || e.isMiniBoss) ? "elite" : "normal");
      gearAward(gearSource);
      if (e.isBoss && Math.random() < 0.45) gearAward("boss");
    }

    // =========================================================================
    // [게이지 소모 특수기술 발동]
    // =========================================================================
