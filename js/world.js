/* =========================================================================
 * 착귀갑사-연  js/world.js
 * 스탯 계산·도/막 진행·구역(enterZone) 생성
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (20개) ---
   calcPlayerStats, updateHud, townLabel, getTownListForDo, EXTRA_STAGE_DO, EXTRA_STAGE_INDEX
   EXTRA_STAGE_AFTER, doHasExtraStage, MIDBOSS_STAGE_DO, MIDBOSS_STAGE_INDEX, doHasMidBossCave, isMidBossStage
   isExtraStage, doStageOrder, doStageTotal, stageActNo, stageTierNo, doStageClusters
   getBelongingTownIdx, enterZone
   ------------------------------------ */
    function calcPlayerStats() {
      const isKc = state.activeChar === "kangchan";
      const hpPass = getSkillLevel(isKc ? "kc_p2" : "sr_p7");
      const spdPass = getSkillLevel(isKc ? "kc_p6" : "sr_p2");
      const atkPass = getSkillLevel(isKc ? "kc_p1" : "sr_p1");

      // [v37] 장착 장비(무기·방어구·악세) 능력치를 합산해 실제 스탯에 반영
      const gear = gearEquipBonus(state.activeChar);
      // [v58.2] 최대 체력은 어떤 경우에도 '유한한 양수'로 고정한다 —
      //   장비·패시브·저장본 어디서 NaN/0/음수가 섞여 들어와도 HP가 NaN%가 되지 않는다.
      const rawMax = 130 + (progress.armorLv - 1) * 35 + hpPass * 25 + (gear.maxHp || 0);
      state.maxHp = (typeof rawMax === "number" && isFinite(rawMax) && rawMax >= 1) ? Math.round(rawMax) : 130;
      // [v58.2] 현재 체력도 같은 방식으로 되살린다 — NaN이 한 번 들어오면 회복·피해가 모두 NaN으로 번지므로
      //   여기(모든 HUD 갱신이 거치는 길목)에서 조용히 최대치로 복구한다.
      if (typeof state.hp !== "number" || !isFinite(state.hp)) state.hp = state.maxHp;
      if (state.hp > state.maxHp) state.hp = state.maxHp;
      if (state.hp < 1) state.hp = (state.maxHp >= 1 ? 1 : state.maxHp);

      // [v36] 걷기 기본 이동을 0.82배로 — 달리기(RUN_MULT)와 함께 속도 차이를 만든다
      const moveSpeed = (isKc ? 265 : 295) * PLAYER_WALK_SCALE * (1 + spdPass * (isKc ? 0.05 : 0.06)) * (1 + (gear.moveSpeed || 0) / 100);
      // 장비 공격력은 1당 피해 +0.6%로 환산 (표시는 인벤토리의 '공격력 +N')
      const dmgMult = (1 + (progress.weaponLv - 1) * 0.22) * (1 + atkPass * 0.08) * (1 + (gear.atk || 0) * 0.006);
      return {
        moveSpeed, dmgMult,
        atk: gear.atk || 0, def: gear.def || 0,
        critChance: gear.critRate || 0, critDmg: gear.critDmg || 0,
        spRegen: gear.spRegen || 0, atkSpeed: gear.atkSpeed || 0, dmgRed: gear.dmgRed || 0,
        // [v58.2] maxHp·hp 를 반환값에 넣는다 — 예전엔 이 값이 없어서
        //   `Math.min(calcPlayerStats().maxHp, ...)` 가 NaN이 되고 HP가 NaN%로 깨졌다.
        maxHp: state.maxHp, hp: state.hp
      };
    }

    function updateHud() {
      calcPlayerStats();
      // [v59.2] 최상단 듀얼 HUD — 지금 조작 중인 캐릭터 쪽만 선명하게, 재화는 HUD 아래 띠에
      hudSetActive(state.activeChar);
      DHR.cur.yeop = progress.yeop | 0;
      DHR.cur.silver = progress.silver | 0;
      DHR.cur.gold = progress.gold | 0;
      DHR.dirty = true;

      // [v48] 특수 버튼은 없앴다 — ↓+공격=다리걸기, ↑↑+공격=반격, 아도겐=이기어검술

      // [v38] 디아블로식 구슬 HP·기력
      updateOrbHud();

      // [v37] 보유 경험치 · 인벤토리 개수
      state.exp = progress.exp;
      const expEl = document.getElementById("c-exp");   // [v56] 카드에서 뺐다 — 있으면 갱신
      if (expEl) expEl.textContent = progress.exp;
      document.getElementById("inv-count").textContent = progress.gearItems.length;

      // [v48] 우측 스킬 1·2 = 콤보 묶음 버튼 (이름·소모·다음 차례를 여기서 맞춘다)
      yigiBtnSig = "";
      skBtnSig = "";
      updateSkillButtons();

      // 현재 도(道) 퀘스트 상태 표시
      const d = JOSEON_DOS[state.doIndex];
      const qd = questDefFor(state.doIndex);   // [v54] 지금 서 있는 마을(필드면 그 마을)의 의뢰
      const qs = getDoQuestState(state.doIndex);
      const qEl = document.getElementById("hud-quest-info");
      const qTxt = document.getElementById("quest-text") || qEl;
      const hudGiver = getTownNpcNames(state.doIndex, currentTownIdx()).quest;
      // [v44] 의뢰 카드 왼쪽 얼굴 — 진행 중엔 의뢰인, 완료 후엔 그 도 대보스
      setPortraitThumb(document.getElementById("quest-thumb"),
        qs.status === "completed"
          ? DO_BOSS_PORTRAIT[state.doIndex]
          : giverPortrait(state.doIndex, currentTownIdx(), hudGiver));
      if (qs.status === "available") {
        qTxt.textContent = `의뢰 가능: [${hudGiver}] ${qd.title}`;
      } else if (qs.status === "active") {
        const done = qs.kills >= qd.goal;
        qTxt.textContent = done
          ? `의뢰 달성! [${hudGiver}]에게 보고 (${qs.kills}/${qd.goal})`
          : `의뢰 중: ${qd.title} (${qs.kills}/${qd.goal})`;
      } else {
        qTxt.textContent = `의뢰 완료 · 목표: ${d.peakMountain} ${doStageTotal(state.doIndex)}막 대보스`;
      }
      // [v48.1] 접힌 퀘스트 칸의 한 줄 요약 — 같은 상태를 짧게 줄인다
      const sumEl = document.getElementById("quest-sum");
      if (sumEl) {
        const shortSum = qs.status === "available"
          ? `의뢰 가능 · ${hudGiver}`
          : qs.status === "active"
            ? `의뢰 중 ${Math.min(qs.kills, qd.goal)}/${qd.goal}`
            : "의뢰 완료";
        if (sumEl.__short !== shortSum) { sumEl.__short = shortSum; sumEl.textContent = shortSum; }
      }
    }

    // =========================================================================
    // [구역 진입 — '처음 가는 구역'일 때만 시나리오 대화 1회 재생]
    // =========================================================================
    function townLabel(v) {          // [v62.2] '무릉마을 마을' 처럼 두 번 붙지 않게
      const s = String(v == null ? "" : v).trim();
      return /마을$/.test(s) ? s : (s + " 마을");
    }
    function getTownListForDo(d) {
      return [
        { townIdx: 0, name: d.townName, firstStage: 0, note: "제1거점 · 초입 마을" },
        { townIdx: 1, name: townLabel(d.villages[3]), firstStage: 3, note: "제2거점 · 중턱 마을" },
        { townIdx: 2, name: townLabel(d.villages[6]), firstStage: 6, note: "제3거점 · 명산 아래 마을" }
      ];
    }
    // ═══════════════════════════════════════════════════════════════════════
    // [v62.2] 🏔️ 전라도(1도)만 3막 다음에 4막 '산 정상(124916)' 필드를 하나 더 둔다.
    //   기존 0~9 번은 그대로 두고 새 필드에 10번을 준다 — sealedZones·clearedStages
    //   키(`0_3` …)·퀘스트 진행 키·세이브의 stageIndex 가 하나도 바뀌지 않는다.
    //   사용자: "필드맵 3막담에하나더만들고 산꼭대기내가준이미지있지?" · "이거 전라도만"
    // ═══════════════════════════════════════════════════════════════════════
    const EXTRA_STAGE_DO = 0;          // 전라도만
    const EXTRA_STAGE_INDEX = 10;      // 새 4막의 내부 번호 (기존 0~9 보존)
    const EXTRA_STAGE_AFTER = 2;       // 3막(전라도 1마을 봉인지) 다음
    function doHasExtraStage(doIdx) { return (doIdx | 0) === EXTRA_STAGE_DO; }
    // ═══════════════════════════════════════════════════════════════════════
    // [v63.1] 👹 전라도 1막 계단 위 '숨은 포탈' → 중간보스 동굴(산적 소굴)
    //   새 필드 11번은 정상 막 순서(doStageOrder)에 넣지 않는다 — 1막에서만 포탈로
    //   들어가고, 동굴 안 복귀 포탈로 1막에 돌아온다. 세이브 키는 `0_stage_11`.
    //   사용자(2026-12-14): "하나만 열 거야. 외곽에." · 2·3막은 건드리지 않는다.
    // ═══════════════════════════════════════════════════════════════════════
    const MIDBOSS_STAGE_DO = 0;        // 전라도만
    const MIDBOSS_STAGE_INDEX = 11;    // 새 내부 번호 (0~10 보존)
    function doHasMidBossCave(doIdx) { return (doIdx | 0) === MIDBOSS_STAGE_DO; }
    function isMidBossStage(stageIdx) { return (stageIdx | 0) === MIDBOSS_STAGE_INDEX; }
    function isExtraStage(stageIdx) { return (stageIdx | 0) === EXTRA_STAGE_INDEX; }
    function doStageOrder(doIdx) {
      if (!doHasExtraStage(doIdx)) return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
      return [0, 1, 2, EXTRA_STAGE_INDEX, 3, 4, 5, 6, 7, 8, 9];
    }
    function doStageTotal(doIdx) { return doHasExtraStage(doIdx) ? 11 : 10; }
    // 화면에 쓰는 '몇 막' — 전라도는 새 필드 뒤의 막 번호가 하나씩 밀린다
    function stageActNo(doIdx, stageIdx) {
      const ord = doStageOrder(doIdx);
      const i = ord.indexOf(stageIdx | 0);
      return (i < 0 ? (stageIdx | 0) : i) + 1;
    }
    // 난이도·레벨 번호 — 기존 막의 밸런스는 그대로, 새 4막은 3막과 4막 사이(4)
    function stageTierNo(doIdx, stageIdx) {
      // [v63.1] 산적 소굴은 1막 난이도 그대로 (Lv.2) — 1막에서 바로 들어가는 중간보스방
      if (doHasMidBossCave(doIdx) && isMidBossStage(stageIdx)) return 2;
      if (doHasExtraStage(doIdx) && isExtraStage(stageIdx)) return 4;
      return (doIdx | 0) * 10 + (stageIdx | 0) + 1;
    }
    // 그 도의 필드 묶음 — 전라도만 1마을에 4막이 하나 더 붙는다
    function doStageClusters(doIdx) {
      const extra = doHasExtraStage(doIdx) ? [EXTRA_STAGE_INDEX] : [];
      return [
        { town: 0, stages: [0, 1, 2].concat(extra) },
        { town: 1, stages: [3, 4, 5] },
        { town: 2, stages: [6, 7, 8, 9] }
      ];
    }
    function getBelongingTownIdx(stageIdx, doIdx) {
      const dIdx = (doIdx == null)
        ? ((typeof state !== "undefined" && state) ? (state.doIndex | 0) : 0) : (doIdx | 0);
      if (doHasExtraStage(dIdx) && isExtraStage(stageIdx)) return 0;   // 4막은 1마을 필드
      if (stageIdx <= 2) return 0;
      if (stageIdx <= 5) return 1;
      return 2;
    }

    function enterZone(doIdx, zoneType, stageIdx = 0) {
      const prevPlace = state.lastPlaceName;
      state.doIndex = doIdx;
      state.zoneType = zoneType;
      state.stageIndex = stageIdx;
      // [v63.6] 🎬 막 전환 암전 — 새 구역 배경(마을 통 파노라마 / 그 막 필드 파노라마)이 준비될
      //   때까지 화면을 덮고 있다가 걷어 올린다. 지연 로드한 그림이 늦게 도착해도
      //   폴백 바닥·야외 하늘이 "팝" 하고 비치지 않는다(2.6초 타임아웃 폴백 포함).
      zoneFadeTo(zoneType === "town" ? "pano" : fieldPanoKeyFor(stageIdx));
      // [v38] 구역을 옮기면 이전 구역의 봉인석·구출 이벤트를 지운다 (미니맵 점이 남지 않게)
      state.sealNode = null;
      state.rescueEvent = null;
      const d = JOSEON_DOS[doIdx];

      const zoneKey = `${doIdx}_${zoneType}_${stageIdx}`;
      const isFirstVisit = !progress.visitedZones[zoneKey];
      progress.visitedZones[zoneKey] = true;

      const townInfos = getTownListForDo(d);
      const tInfo = townInfos[zoneType === "town" ? (stageIdx % 3) : getBelongingTownIdx(stageIdx)];
      const isMidCave = zoneType === "stage" && isMidBossStage(stageIdx) && doHasMidBossCave(doIdx);
      const currentPlaceName = isMidCave
        ? `${d.name} · 산적 소굴 (중간보스)`
        : zoneType === "town"
          ? `${d.name} ${tInfo.name}`
          : `${d.name} ${d.villages[stageIdx]} 산길 (${stageActNo(doIdx, stageIdx)}막)`;

      enemies = [];
      drops = [];
      projectiles = [];
      enemyShots = [];
      effects = [];
      props = [];
      npcs = [];
      portals = [];
      // [v59.0] 이 구역에서 실제로 만날 몹 시트만 미리 굽는다(메모리 절약) — 첫 조우 끊김 방지
      const warmKinds = (isMidBossStage(stageIdx) && doHasMidBossCave(doIdx)) ? ["bandit_boss"]
        : isOutskirtStage(stageIdx) ? BANDIT_KINDS.slice()
        : GHOST_KINDS.filter((k) => (GHOST_INFO[k].weight || 0) > 0 && (k !== "dokkaebi" || doIdx >= DOKKAEBI_MIN_DO));
      warmKinds.push(BOSS_SPRITE_BY_DO[doIdx % BOSS_SPRITE_BY_DO.length] || "geoshin");
      if (doIdx >= GUMIHO_MIN_DO) warmKinds.push("gumiho");
      charBakeWarm(warmKinds);

      player.x = 320;
      // [v61.0] 마을은 내려간 돌길 띠(428~562) 안, 필드는 넓은 띠(260~560) 한가운데
      player.y = (zoneType === "town") ? 522 : 430;
      player.z = 0;
      player.vz = 0;
      player.isCharging = false;   // [v25] 구역 이동 시 모으기 초기화
      player.chargeTime = 0;

      if (isMidCave) {
      // ═════════════════════════════════════════════════════════════════════
      // [v63.7] 👹 산적 소굴 — 1막 계단 위 숨은 포탈로만 들어오는 중간보스방.
      //   · 1024×576 한 화면 고정 방 (zoneW 1024 → 카메라 X 고정) · 제단·계단·양옆 횃불이 한눈에
      //   · 걷는 곳은 아래 돌바닥 마당(x 220~860 · y 340~515)뿐
      //   · 두목 산적 1명이 계단 위에서 작게 대기 → 암전·대화 뒤 걸어 내려온다(원근으로 커짐)
      //   · 입구 왼쪽 복귀 포탈 → 전라도 1막 계단 위
      // ═════════════════════════════════════════════════════════════════════
      document.getElementById("hud-do-name").textContent = `${d.name} · 중간보스 · Lv.${stageTierNo(doIdx, stageIdx)}`;
      document.getElementById("hud-village-name").innerHTML = `<strong>산적 소굴</strong> <span class="town-pill">중간보스</span>`;
      state.bannerText = `★ [${d.name} 중간보스] 산적 소굴 — 두목 산적을 처치하시오!`;
      state.bannerTimer = 3.4;
      state.bannerPortrait = null;
      props = [];
      npcs = [];
      state.respawnTimer = 0;
      state.stageKills = 0;
      state.pathShape = 3;
      state.sealNode = null;
      state.rescueEvent = null;
      state.sealRevealed = false;

      // 복귀 포탈 — 동굴 왼쪽 돌바닥 입구. 다시 1막 계단 위로 올려 보낸다
      //   [v63.7] 1024×576 한 화면 방 기준 좌표 — 왼쪽 개울 바로 오른쪽 돌바닥(x 300, y 405)
      portals.push({
        x: 300, y: 405, color: "#f472b6",
        label: `◀ [${d.villages[0]} 산길] 계단 위로 돌아가기`,
        action: () => { enterZone(doIdx, "stage", 0); fieldSpawnAt(2478, 62); }
      });
      // [v63.7] 주인공 시작 — 마당 왼쪽 앞(개울·폭포 오른쪽 돌바닥)
      player.x = 372;
      player.y = 450;

      // 두목 산적 — 1막 난이도에 맞춘 중간보스(체력 520 · 회오리 베기)
      //   [v63.7] 제단 앞 계단 상단(x 505, y 248)에 작게 대기하다가, 암전·대화가 끝난 뒤
      //   계단을 걸어 내려와 마당(x 548, y 348)에 선다 (introDescent — update.js 가 진행)
      const midBoss = spawnEnemy("bandit_boss", 505, 248, "두목 산적");
      if (midBoss) {
        midBoss.isMidBoss = true;
        midBoss.hp = 520;
        midBoss.maxHp = 520;
        midBoss.speed = 104;
        midBoss.facing = -1;
        midBoss.attackCooldown = 1.6;
        // spawnEnemy 는 필드 규칙으로 발을 마당까지 끌어내린다 — 계단 위 대기 자리로 되돌린다
        midBoss.x = 505;
        midBoss.y = 248;
        midBoss.z = 0;
        midBoss.vz = 0;
        midBoss.isMoving = false;
        midBoss.introDescent = {
          phase: "wait", t: 0, dur: 1.25,
          fromX: 505, fromY: 248, toX: 548, toY: 348
        };
        // 대사는 계단을 다 내려와 마당에 설 때 띄운다 (연출 시작 전에 날아가지 않게)
        midBoss.speechText = "";
        midBoss.speechTimer = 0;
      }
      portals.forEach((pt) => { pt.y = clampWalkY(pt.x, pt.y); });
      player.y = clampWalkY(player.x, player.y);

      state.cameraX = Math.max(0, Math.min(zoneW() - canvas.width, player.x - canvas.width * 0.42));
      state.cameraY = fixedCameraY();
      state.lastPlaceName = currentPlaceName;
      refreshZoneCustom();
      buildZoneDecor();
      if (typeof BGM !== "undefined" && BGM) BGM.enterZone();
      updateHud();
      saveGame();
      if (isFirstVisit) {
        startDialogue([
          { speaker: "새령", cls: "saeryeong", text: "여기… 계단 위에 이런 동굴이 숨어 있었어? 제단에 향이 아직 타고 있는데?" },
          { speaker: "강찬", cls: "", text: "산적들이 이 동굴을 근거지로 삼았구나. 저 제단 앞의 덩치… 두목이로군. 길을 비켜라!" }
        ], `${currentPlaceName} · 최초 진입`);
      }
      return;
      }

      if (zoneType === "town") {
        // [v32] 상단 박스는 두 줄만 — 길게 늘어놓지 않는다
        document.getElementById("hud-do-name").textContent = `${d.name} · 안전 마을`;
        document.getElementById("hud-village-name").innerHTML = `<strong>${tInfo.name}</strong>`;
        state.bannerText = `[${d.name}] ${tInfo.name}` + (isFirstVisit ? " — 새로운 마을 도착!" : " — 재방문");
        state.bannerTimer = 2.4;
        // [v44] 마을 도착 배너 — 그 마을 의뢰인(촌장) 얼굴
        state.bannerPortrait = giverPortrait(doIdx, tInfo.townIdx, getTownNpcNames(doIdx, tInfo.townIdx).quest);

        // [v59.1] 🧹 마을 비우기 — 바닥(광장 돌길)과 뒤쪽 벽(원경)만 남긴다.
        //   집·한옥·가게·담장·장승·항아리·나무 같은 기본 배치물은 하나도 세우지 않는다.
        //   (건물 8채 y=470/610 · 길목 프롭 4점 y=596/600 을 전부 걷어 냈다)
        //   → 빈 광장 위에는 기능 NPC와 포탈만 남는다. 꾸미기는 🛠️ 맵 에디터로 직접.
        props = [];

        // 마을 안에는 오직 NPC만 배치! (전투 없음)
        // [v22] 계절별 도트 주민 시트의 행(0 관리자 · 1 포졸 · 2 주모 · 3·4·5 계절 주민 · 6 아이)
        // [v23] 마을 30곳마다 의뢰인·대장장이·의녀·사부·포졸·주모·아이 이름이 전부 다르다 (겹침 없음)
        const townNames = getTownNpcNames(doIdx, tInfo.townIdx);
        const sKey = getCurrentSeason().key;
        const medicRow = (sKey === "summer" || sKey === "autumn") ? 4 : 3;
        const masterRow = (sKey === "summer" || sKey === "autumn") ? 3 : 4;
        // [v31] 되돌린 v29 건물의 문간 바로 앞에 NPC를 세운다
        //   (무구점=대장장이 · 의원=의녀 · 양반 기와집(무공 도장)=사부 · 포도청=의뢰인)
        // [v44] 마을 8명 — 도·마을마다 다른 얼굴(62종 아틀라스)을 배정한다
        const townPic = townPortraits(doIdx, tInfo.townIdx);
        // [v60.0] 🏘️ 새 파노라마의 건물 앞에 한 사람씩 — 왼쪽 사립문·돌다리에서 오른쪽 성문까지
        //   x = 파노라마 원본 x × 1.2695(마을 폭 2600) · y는 걷는 띠(260~560)에서 앞뒤로 나눠 세운다
        const PW = TOWN_W / 2048;
        const px2 = (srcX) => Math.round(srcX * PW);
        npcs = [
          // [v61.1] 🧑‍🌾 주민 8명을 각자 직업에 맞는 '건물 문 앞 마당'으로 올린다.
          //   걷는 띠 위끝이 360 으로 열려 발이 마당(원본 y 460~505 = 세계 301~358)에 닿는다.
          //   y 330~352 = 문 앞 마당. x 는 파노라마 원본 x × 1.2695.
          //   · 소연(의녀)  — 아궁이·옹기 약탕 부엌(원본 480) 문 앞
          //   · 월향(주모)  — 다과상 놓인 주막(원본 610) 문 앞
          //   · 돌개(아이)  — 초가(원본 720) 앞마당
          //   · 철산(대장장이) — 대장간 화덕(원본 890) 작업대 앞
          //   · 백운(사부)  — 무공 도장 정문(원본 1240) 돌계단 앞
          //   · 억쇠·만석    — 포도청 정문(원본 1505 / 1640) 좌우로 172px 떨어뜨려
          //   · 말복(포졸)  — 성문(원본 1770) 보초 자리 (오른쪽 포탈 1888 과 150px 띄움)
          { id: "ambient", vRow: 2, folk: "folk_jumo", folkH: 196, name: townNames.jumo, role: "주막 살림", x: px2(610), y: 346, facing: 1, portrait: townPic.jumo },            // 주막 문 앞
          { id: "medic", folk: "folk_medic", folkH: 198, name: townNames.medic, role: "탕약 구매 & 체력 완치", x: px2(480), y: 344, color: "#34d399", vRow: medicRow, facing: 1, portrait: townPic.medic },  // 약방 문 앞
          { id: "ambient", vRow: 6, folk: "folk_kid", folkH: 118, name: townNames.kid, role: "마을 아이", x: px2(720), y: 352, facing: 1, portrait: townPic.kid },            // 초가 앞마당
          { id: "smith", folk: "folk_smith", folkH: 224, name: townNames.smith, role: "장비 강화 (무기·도포)", x: px2(890), y: 348, color: "#f97316", vRow: 5, facing: 1, portrait: townPic.smith },       // 대장간 화덕 앞
          { id: "ambient", vRow: 1, folk: "folk_guard2", folkH: 248, name: townNames.guard2, role: "마을 순찰", x: px2(1505), y: 338, facing: -1, portrait: townPic.guard2 },   // 포도청 정문 왼쪽
          { id: "master", folk: "folk_master", folkH: 202, name: townNames.master, role: "공격·패시브 스킬 수련", x: px2(1240), y: 336, color: "#818cf8", vRow: masterRow, facing: 1, portrait: townPic.master },  // 무공 도장 정문
          { id: "quest", folk: "folk_quest", folkH: 196, name: townNames.quest, role: `의뢰: ${d.questTitle}`, x: px2(1640), y: 338, color: "#fbbf24", vRow: 0, facing: -1, portrait: townPic.quest },     // 포도청 정문 오른쪽
          { id: "ambient", vRow: 1, folk: "folk_guard1", folkH: 206, name: townNames.guard1, role: "마을 순찰", x: px2(1770), y: 350, facing: -1, portrait: townPic.guard1 }     // 성문 보초
        ];

        const firstFieldIdx = tInfo.firstStage;
        const fieldCount = tInfo.townIdx === 2 ? 4 : 3;
        portals = [
          {
            x: px2(1888), y: 506,          // [v61.0] 오른쪽 성문 아치 앞 돌길
            label: `▶ [${tInfo.name} 바깥] 1번 필드 (${d.villages[firstFieldIdx]} 산길)로 출발`,
            action: () => enterZone(doIdx, "stage", firstFieldIdx)
          }
        ];
        if (tInfo.townIdx > 0) {
          const prevLastStage = tInfo.townIdx === 1
            ? (doHasExtraStage(doIdx) ? EXTRA_STAGE_INDEX : 2) : 5;   // [v62.2] 전라도는 4막으로 돌아간다
          portals.push({
            x: px2(96), y: 506,           // [v61.0] 왼쪽 사립문 앞 돌길
            label: (doHasExtraStage(doIdx) && prevLastStage === EXTRA_STAGE_INDEX)
              ? `◀ 이전 필드 (${d.villages[prevLastStage]} 산길)로 돌아가기`   // [v62.2] 4막은 봉인지가 아니다
              : `◀ 이전 필드 (${d.villages[prevLastStage]} 봉인지)로 돌아가기`,
            action: () => enterZone(doIdx, "stage", prevLastStage)
          });
        }
      } else {
        const vName = d.villages[stageIdx];
        const vNote = d.villageNotes[stageIdx];
        const isBossStage = stageIdx === 9;
        const fieldTag = (stageIdx === 2 || stageIdx === 5 || stageIdx === 9) ? "봉인 필드" : "야외 필드";
        // [v32] 두 줄 압축 — 도/단계/난이도는 작은 줄, 위치는 큰 줄
        document.getElementById("hud-do-name").textContent = `${d.name} ${stageActNo(doIdx, stageIdx)}/${doStageTotal(doIdx)} · Lv.${stageTierNo(doIdx, stageIdx)}`;
        document.getElementById("hud-village-name").innerHTML = `<strong>${vName} 산길</strong>${isBossStage ? ' <span class="town-pill">보스</span>' : ""}`;
        state.bannerText = isBossStage
          ? `★ [${d.name} ${stageActNo(doIdx, stageIdx)}막 명산 보스] ${vName} (${d.peakMountain})`
          : `[${d.name} ${stageActNo(doIdx, stageIdx)}막] ${vName} — ${vNote}`;
        state.bannerTimer = 2.4;
        // [v44] 보스 경고 배너에 그 도 대보스 얼굴
        state.bannerPortrait = isBossStage ? DO_BOSS_PORTRAIT[doIdx] : null;

        // [v52] 야외 필드 기본 프롭 전부 제거 — 코드로 그린 나무·바위·장승(분홍 나무·회색 돌)이
        //   더 이상 깔리지 않는다. 필드 장식은 에디터(🛠️ 맵 에디터)로 직접 깐 것만 보인다.
        props = [];

        // 사냥터 필드: 지정 구역 그림자 전령 + 가끔 쓰러진 주민 출현!
        npcs = [];
        if (getShadowMissionSpec(doIdx, stageIdx)) {
          // [v54] 구역 성격에 맞는 전령 8종 중 하나를 세운다
          npcs.push({ id: "messenger", name: "그림자 전령", role: "왕명 밀서 (탁귀 토벌)", x: fieldX(1120), y: 344,
            color: "#312e81", portrait: "shadow_crier", envoyIdx: envoyIdxFor(doIdx, stageIdx) });
        }
        // [v45] 쓰러진 주민 — 보물상자처럼 살펴보는 랜덤 인카운터(1~2명, 인물·초상화 제각각)
        addFallenVillagers(doIdx, stageIdx);
        addGhostEggNpc(doIdx, stageIdx);   // [v45] 한 곳뿐인 이스터에그
        addFieldEventNpcs(doIdx, stageIdx);   // [v46] 필드 이벤트 3종
        addFieldFolk(doIdx, stageIdx);        // [v51] 길에서 만나는 주민 2명

        state.respawnTimer = 0;
        // 맵마다 위·아래·S자로 굽이치는 길 형태 (0: 오르막, 1: 내리막, 2: S자 굽이, 3: 계곡)
        state.pathShape = (doIdx * 3 + stageIdx) % 4;
        const isSealStage = (stageIdx === 2 || stageIdx === 5 || stageIdx === 9);
        const sealKey = `${doIdx}_${stageIdx}`;
        const alreadySealed = !!progress.sealedZones[sealKey];
        state.stageKills = 0;
        state.sealRevealed = alreadySealed;
        // 마을마다 붙은 3~4개 필드 중 마지막 필드(3·6·10막)는 탁기 구조물 봉인, 이전 필드(1·2, 4·5, 7·8·9막)는 아씨·백성 구출 컷신 & 필수 퀘스트!
        state.sealNode = isSealStage ? {
          key: sealKey,
          x: isBossStage ? fieldX(2560) : fieldX(1760),
          y: 380,
          status: alreadySealed ? "sealed" : "unsealed",
          lockedByBoss: isBossStage,
          timer: alreadySealed ? 16 : 0,
          duration: 16,
          spawnAccum: 0
        } : null;

        const alreadyCleared = !!progress.clearedStages[sealKey];
        // [v45] 필드마다 다른 인물 — 1도 2번째 필드(1-2)만 고정 '아씨 구출' 의뢰
        const rInfo = rescuePersonaFor(doIdx, stageIdx);
        state.rescueEvent = !isSealStage ? {
          key: sealKey,
          x: fieldX(1760),
          y: 380,
          victim: rInfo.victim,
          npcName: rInfo.npcName,
          personaKey: rInfo.key,
          story: rInfo.story,
          fixed: (doIdx === FIXED_RESCUE_DO && stageIdx === FIXED_RESCUE_STAGE),
          status: alreadyCleared ? "rescued" : "trapped", // trapped -> fighting -> rescued
          mobIds: []
        } : null;
        if (state.rescueEvent && state.rescueEvent.status !== "rescued") {
          npcs.push({ id: "captive", isFixedQuest: state.rescueEvent.fixed, isRescueNpc: true,
            name: rInfo.npcName, role: state.rescueEvent.fixed ? "고정 의뢰 · 위기에 처한 아씨" : "위기에 처한 백성",
            x: fieldX(1760), y: 380, color: "#f472b6",
            portrait: RESCUE_PORTRAIT[rInfo.npcName] || rInfo.portrait || "anak",
            resIdx: (RESCUE_SPRITE[rInfo.key] != null ? RESCUE_SPRITE[rInfo.key] : 0),   // [v51] 인물별 주민 스프라이트
            resScale: (rInfo.key === "hakdong" ? 0.80 : (rInfo.key === "sonyeo" ? 0.88 : 1)) });
          if (state.rescueEvent.fixed) {
            state.bannerText = "★ 고정 의뢰 — 요괴에 둘러싸인 [아씨]를 구출하시오!";
            state.bannerPortrait = rInfo.portrait;
            state.bannerTimer = 4.0;
          }
        }
        // [v52] 여기까지 모인 사람 이벤트(구출·이스터에그·필드 이벤트·쓰러진 주민·길손)를 딱 1명으로 정리
        enforceSingleFieldNpc(doIdx, stageIdx);

        // [v23] 마을 외곽(1·4·7막)은 산적 4종만, 안쪽 필드(2·3·5·6·8·9·10막)는 악귀만!
        spawnEnemy(pickFieldKind(), fieldX(620), 392);
        spawnEnemy(pickFieldKind(), fieldX(760), 408);
        spawnEnemy(pickFieldKind(), fieldX(880), 380);
        spawnStageWave(6);
        // [v45] 구미호 — 봉인을 앞둔 산길(2·5·8막)에 한 마리씩 확정 출현. 첫 조우엔 초상화 배너
        if (!isOutskirtStage(stageIdx) && isGumihoStage(doIdx, stageIdx)) {
          const gumihoMob = spawnEnemy("gumiho", fieldX(1120), 392, "구미호");
          if (gumihoMob) {
            setEnemySpeech(gumihoMob, pickRandom(GUMIHO_LINES), 3.0);
            if (!progress.gumihoSeen) {
              progress.gumihoSeen = true;
              state.bannerText = "🦊 구미호 출현 — 부채 바람과 여우구슬을 조심하세요!";
              state.bannerPortrait = "gumho";
              state.bannerTimer = 3.8;
            }
          }
        }
        // [v46] 도깨비 — 2도부터 봉인을 앞둔 산길(3·6막)에 한 마리 확정 출현
        if (isDokkaebiStage(doIdx, stageIdx)) {
          const dkMob = spawnEnemy("dokkaebi", fieldX(1500), 408, "도깨비");
          if (dkMob) {
            setEnemySpeech(dkMob, pickRandom(DOKKAEBI_LINES), 3.0);
            if (!progress.dokkaebiSeen) {
              progress.dokkaebiSeen = true;
              state.bannerText = "👹 도깨비 출현 — 방망이 내려찍기를 조심하세요!";
              state.bannerPortrait = "dokkaebi";
              state.bannerTimer = 3.6;
            }
          }
        }
        if (isBossStage) {
          spawnEnemy("boss", fieldX(2480), 404, d.bossTitle);
        }

        const myTownIdx = getBelongingTownIdx(stageIdx);
        const myTown = townInfos[myTownIdx];
        portals.push({
          x: fieldX(160), y: 408,
          label: `◀ [${myTown.name}] 마을로 귀환`,
          action: () => enterZone(doIdx, "town", myTownIdx)
        });

        // [v63.1] 🚪 전라도 1막 — 나무다리 건너 돌계단 꼭대기의 숨은 포탈.
        //   사용자: "계단위로 계단이더있는데는못가더라고" · "하나만 열 거야. 외곽에."
        if (doIdx === 0 && stageIdx === 0) {
          portals.push({
            x: 2492, y: 52, color: "#c084fc", caveGate: true, labelBelow: true,
            label: "🚪 [산적 소굴] 숨은 동굴로 들어간다",
            action: () => enterZone(doIdx, "stage", MIDBOSS_STAGE_INDEX)
          });
        }

        if (stageIdx === 2) {
          // [v62.2] 전라도는 3막 봉인을 풀면 바로 마을이 아니라 4막 '산 정상'으로 오른다
          const extraNext = doHasExtraStage(doIdx);
          portals.push({
            x: fieldX(3020), y: [348, 431, 353, 426][state.pathShape],
            label: extraNext
              ? `▶ 다음 필드 [${d.villages[EXTRA_STAGE_INDEX]} 산길] 이동`
              : `▶ 다음 마을 [${townInfos[1].name}] 입성!`,
            requireSeal: true,
            action: () => (extraNext ? enterZone(doIdx, "stage", EXTRA_STAGE_INDEX)
              : enterZone(doIdx, "town", 1))
          });
        } else if (stageIdx === EXTRA_STAGE_INDEX) {
          // [v62.2] 전라도 4막 산 정상 → 2번째 마을 (구출 의뢰를 마치면 열린다)
          portals.push({
            x: fieldX(3020), y: [348, 431, 353, 426][state.pathShape],
            label: `▶ 다음 마을 [${townInfos[1].name}] 입성!`,
            requireSeal: true,
            action: () => enterZone(doIdx, "town", 1)
          });
        } else if (stageIdx === 5) {
          portals.push({
            x: fieldX(3020), y: [348, 431, 353, 426][state.pathShape],
            label: `▶ 다음 마을 [${townInfos[2].name}] 입성!`,
            requireSeal: true,
            action: () => enterZone(doIdx, "town", 2)
          });
        } else if (stageIdx < 9) {
          portals.push({
            x: fieldX(3020), y: [348, 431, 353, 426][state.pathShape],
            label: `▶ 다음 필드 [${d.villages[stageIdx + 1]} 산길] 이동`,
            requireSeal: true,
            action: () => enterZone(doIdx, "stage", stageIdx + 1)
          });
        } else {
          const nextDo = (doIdx + 1) % JOSEON_DOS.length;
          portals.push({
            x: fieldX(3020), y: [348, 431, 353, 426][state.pathShape],
            label: `▶ 다음 도 [${JOSEON_DOS[nextDo].name} · ${JOSEON_DOS[nextDo].townName}] 이동`,
            requireSeal: true,
            action: () => enterZone(nextDo, "town", 0)
          });
        }
      }

      // [v62.1] 🗺️ 이 구역 그림의 걷기 경계 밖(물·계곡·파인 곳)에 놓인 사람·포탈·목표물은
      //   안쪽 땅으로 당긴다 — 물 위에 서 있는 NPC·포탈이 남지 않는다.
      if (zoneType === "stage") {
        npcs.forEach((npc) => { npc.y = clampWalkY(npc.x, npc.y); });
        portals.forEach((pt) => { pt.y = clampWalkY(pt.x, pt.y); });
        if (state.sealNode) state.sealNode.y = clampWalkY(state.sealNode.x, state.sealNode.y);
        if (state.rescueEvent) state.rescueEvent.y = clampWalkY(state.rescueEvent.x, state.rescueEvent.y);
        player.y = clampWalkY(player.x, player.y);
      }

      state.cameraX = Math.max(0, Math.min(zoneW() - canvas.width, player.x - canvas.width * 0.42));
      state.cameraY = fixedCameraY();       // [v59.1] 📏 Y는 고정 — 지평선이 늘 화면 46%
      state.lastPlaceName = currentPlaceName;
      refreshZoneCustom();                     // [v39] 이 구역 커스텀 배치 불러오기
      buildZoneDecor();                        // [v55] 기본 필드 꾸미기(지평선·가장자리)
      if (typeof BGM !== "undefined" && BGM) BGM.enterZone();   // [v55] 구역별 BGM
      updateHud();
      saveGame();              // [v38] 스테이지·마을 이동 → 즉시 저장

      // '처음 가는 구역'일 때만 시나리오 대화를 띄우고, 이미 갔던 곳을 다시 오갈 때는 띄우지 않음!
      if (isFirstVisit) {
        const lines = buildFirstTimeScenario(doIdx, zoneType, stageIdx, prevPlace);
        // [v44] 10막 명산 대보스 — 진입 컷신 마지막에 보스 얼굴과 한마디
        if (zoneType === "stage" && stageIdx === 9 && lines) {
          lines.push({ speaker: d.bossTitle, cls: "boss", portrait: DO_BOSS_PORTRAIT[doIdx], text: BOSS_INTRO_LINES[doIdx] });
        }
        const routeLabel = prevPlace ? `${prevPlace} ➔ ${currentPlaceName} (최초 진입)` : `${currentPlaceName} · 서막`;
        if (doIdx === 4 && zoneType === "stage" && stageIdx === 9) {
          startPrologue(PROLOGUE_ACT2_LINES, "二幕 · 점령당한 궁과 이한의 등장", () => {
            startDialogue(lines, "점령당한 궁 · 이한의 본색");
          });
        } else {
          startDialogue(lines, routeLabel);
        }
      }
    }

    // [v22] 도트 스프라이트를 쓰는 산적 4종 (기존 thug 스폰은 이 중 하나로 치환)
    // [v63.0] 검·도끼·활·두목 4종으로 교체 — weight 는 외곽 산길 무리 비율(두목은 드물게)
