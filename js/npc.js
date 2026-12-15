/* =========================================================================
 * 착귀갑사-연  js/npc.js
 * NPC 초상화 배정·마을 주민·필드 주민·구출·필드 이벤트·그림자 전령
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (90개) ---
   DO_CHIEF_PORTRAIT, DO_BOSS_PORTRAIT, BOSS_INTRO_LINES, SHADOW_BOSS_PORTRAIT, ELDER_POOL, GIVER_KEYWORDS
   giverPortrait, TOWN_FACE_POOLS, TOWN_FACE_ROT, townPortraits, fieldEnemyPortrait, RESCUE_PORTRAIT
   FALLEN_PORTRAIT, ENVOY_ATLAS_URI, ENVOY_FRAMES, envoyAtlasImg, envoyAtlasReady, envoyIdxFor
   drawNpcGroundShadow, drawGroundShadow, drawEnvoyNpc, RESIDENT_ATLAS_URI, RESIDENT_ATLAS_W, RESIDENT_ATLAS_H, RESIDENT_FRAMES
   residentAtlasImg, residentAtlasReady, residentMeasured, resMeasureFrames, FALLEN_ATLAS_URI, FALLEN_ATLAS_W
   FALLEN_ATLAS_H, FALLEN_FRAMES, fallenAtlasImg, fallenAtlasReady, fallenMeasured, fallenMeasureFrames
   RESCUE_SPRITE, FALLEN_SPRITE, FALLEN_SPRITE_POOL, fallenIdxFor, fallenFrameOf, drawFallenSprite
   residentFrameOf, drawResidentSprite, drawSpeechBubble, drawResidentPlate, FIELD_FOLK, fieldPersonRank
   enforceSingleFieldNpc, addFieldFolk, talkToFieldFolk, RESCUE_ORDER, RESCUE_PERSONAS, FIXED_RESCUE_DO
   FIXED_RESCUE_STAGE, rescuePersonaFor, rescuePersonaByKey, FALLEN_PERSONAS, GHOST_EGG, addGhostEggNpc
   handleLostLadyEgg, FIELD_EVENTS, FIELD_EVENT_KEYS, addFieldEventNpcs, spawnEventMob, pendingEventTalk
   queueEventTalk, tickEventTalk, handleFieldEvent, rescueRewardText, giveRescueReward, PORTRAIT_BY_NAME
   portraitKeyFor, npcPortraitById, PORTRAIT_URIS, portraitWrapEl, portraitImgEl, portraitCanvas
   pCtx, dialogueNpcEl, drawDialoguePortrait, showNextDialogueLine, handleQuestNpcInteract, AMBIENT_LINES
   talkToAmbient, fallenPersonasFor, addFallenVillagers, handleFallenRandom, SHADOW_MIDBOSS_SPRITE, handleMessengerInteract
   ------------------------------------ */
    const DO_CHIEF_PORTRAIT = ["chief_wongu", "chief_seungchon", "chief_baekseok", "chief_angaegol",
      "chief_daenamugol", "chief_gangnaru", "chief_hwangto", "chief_sanmak", "chief_beodeul", "chief_geomeunbawi"];
    // 10막 명산 대보스 — 보스 이름·산세에 맞는 몬스터 초상화
    const DO_BOSS_PORTRAIT = ["wonhonggwi", "dokkaebi", "eodoksini", "baekho", "heukjusulsa",
      "cheonyeogwisin", "dueoksini", "imugi", "yeokgwi", "jeoseungsa"];
    // 10막 보스 등장 한마디 (보스 초상화와 함께 컷신 마지막에 나온다)
    const BOSS_INTRO_LINES = [
      "크하하— 착귀갑사 나부랭이가 지리산의 원한을 감당할 수 있겠느냐.",
      "철갑에 둘러싸인 이 몸을 베려면 목이 아니라 혼을 노려라.",
      "이 산의 안개를 들이켠 자는 모두 내 백성이 된다… 너희도 예외는 아니다.",
      "흰 털 한 올 베어 보아라. 이 산의 주인이 누구인지 알게 될 것이다.",
      "궁의 어명인가, 네놈들의 의지인가. 어느 쪽이든 이 자리에서 끝난다.",
      "구월산 원혼들이 밤마다 너희 이름을 부른다. 이제 직접 만나 보아라.",
      "요괴의 제왕을 만나러 온 손님이라니, 예의를 갖춰 맞이해 주마.",
      "흑룡의 비늘 아래 숨은 것은 이 나라의 오래된 저주다.",
      "설산의 한기가 너희 뼈를 얼리기 전에 돌아가라.",
      "천지의 물빛이 검게 물들었다. 이제 마지막 남은 것도 나뿐이다."
    ];
    // 그림자 밀서 중간보스 — 실제 스프라이트가 이무기라 초상화도 이무기로 맞춘다
    const SHADOW_BOSS_PORTRAIT = "imugi";
    const ELDER_POOL = ["chonjang", "jeomsulga", "eobu", "seungnim", "halmeoni",
      "sangseon_naesi", "doseungji", "seonbi", "eoui", "ibang"];
    const GIVER_KEYWORDS = [
      ["노승", "seungnim"], ["뱃사공", "eobu"], ["사공", "eobu"], ["포수", "sanyangkkun"],
      ["산삼꾼", "sanyangkkun"], ["산지기", "namukkun"], ["안내인", "sanyangkkun"],
      ["서당", "seonbi"], ["향교", "yeonguijeong"], ["약방", "eoui"], ["공방", "gungnyeo"],
      ["옹기", "onggijangi"], ["객주", "bobusang"], ["행수", "ibang"], ["상단주", "bobusang"],
      ["염전", "ibang"], ["광산", "daejanggan_josu"], ["마당쇠", "mudang"], ["찰방", "doseungji"],
      ["군관", "prince"], ["별감", "howi_muisa"], ["수비장", "naegeumwijang"],
      ["관문장", "howimuisa"], ["수호노인", "sangseon_naesi"], ["초부", "namukkun"]
    ];
    function giverPortrait(doIdx, townIdx, name) {
      const n = name || "";
      if (townIdx === 0) return DO_CHIEF_PORTRAIT[doIdx];       // 거점 마을 = 그 도의 촌장 얼굴
      // 촌장·이장·좌수 — 같은 도 안에서도 다른 마을이면 다른 어른 얼굴
      if (n.indexOf("국경 촌장") >= 0) return "chief_geomeunbawi";
      if (n.indexOf("수호노인") >= 0) return "chief_sanmak";
      if (n.indexOf("촌장") >= 0 || n.indexOf("이장") >= 0) return DO_CHIEF_PORTRAIT[(doIdx + 3) % DO_CHIEF_PORTRAIT.length];
      if (n.indexOf("좌수") >= 0) return DO_CHIEF_PORTRAIT[(doIdx + 6) % DO_CHIEF_PORTRAIT.length];
      for (let i = 0; i < GIVER_KEYWORDS.length; i++) {
        if (n.indexOf(GIVER_KEYWORDS[i][0]) >= 0) return GIVER_KEYWORDS[i][1];
      }
      const slot = (typeof townSlot === "function") ? townSlot(doIdx, townIdx) : (doIdx * 3 + townIdx);
      return ELDER_POOL[(slot * 3 + doIdx) % ELDER_POOL.length];
    }
    // 마을 8명 — 30마을이 서로 다른 얼굴이 되도록 슬롯(t)·도 값으로 분산 배정한다.
    //   같은 마을 안에서 얼굴이 겹치면 그 풀의 다음 후보로 밀어 준다(마을 안 중복 0 우선).
    const TOWN_FACE_POOLS = {
      smith: ["daejangjangi", "daejanggan_josu", "baekjeong", "howi_muisa"],
      medic: ["uinyeo", "yakcho_sonyeo", "sanpa", "gungnyeo"],
      master: ["howimuisa", "seonbi", "naegeumwijang", "jeomsulga", "gwangdae", "ibang"],
      jumo: ["jumo", "anak", "sanpa", "gungnyeo"],
      guard1: ["pojal", "howi_muisa", "naegeumwijang", "howimuisa"],
      guard2: ["pojal", "howi_muisa", "naegeumwijang", "howimuisa"],
      kid: ["hakdong", "maeul_sonyeon"]
    };
    const TOWN_FACE_ROT = { smith: 0, medic: 1, master: 2, jumo: 3, guard1: 1, guard2: 3, kid: 0 };
    function townPortraits(doIdx, townIdx) {
      const names = getTownNpcNames(doIdx, townIdx);
      const t = (typeof townSlot === "function") ? townSlot(doIdx, townIdx) : (doIdx * 3 + townIdx);
      const seed = t + doIdx * 2;
      const out = { quest: giverPortrait(doIdx, townIdx, names.quest) };
      const taken = {};
      taken[out.quest] = 1;
      ["smith", "medic", "master", "jumo", "guard1", "guard2", "kid"].forEach((role) => {
        const pool = TOWN_FACE_POOLS[role];
        const base = (seed + TOWN_FACE_ROT[role]) % pool.length;
        let pick = pool[base];
        for (let n = 0; n < pool.length; n++) {
          const cand = pool[(base + n) % pool.length];
          if (!taken[cand]) { pick = cand; break; }
        }
        taken[pick] = (taken[pick] || 0) + 1;
        out[role] = pick;
      });
      return out;
    }
    // 필드 구역 썸네일 — 마을 외곽(1·4·7막)은 산적, 안쪽은 악귀(도마다 다른 얼굴)
    function fieldEnemyPortrait(doIdx, stageIdx) {
      if (stageIdx === 1 || stageIdx === 4 || stageIdx === 7) return "bandit";
      const GHOULS = ["gumho", "cheonyeogwisin", "eodoksini", "wonhonggwi", "dokkaebi", "yeokgwi", "dueoksini"];
      return GHOULS[(doIdx * 3 + stageIdx) % GHOULS.length];
    }
    const RESCUE_PORTRAIT = { "아씨": "gyusu", "규수": "gyusu", "어머니": "anak", "소녀": "yakcho_sonyeo",
      "공양주": "sanpa", "의녀": "uinyeo", "피난민": "jumak_ilkkun" };
    const FALLEN_PORTRAIT = ["bobusang", "jumak_ilkkun", "namukkun"];

    // =========================================================================
    // [v54] 그림자 전령 8종 — 사용자가 보낸 2행×4열 시트(흰 종이 배경)를 칸마다 누끼 떠
    //   한 장(WebP 0.11MB)에 모았다.
    //   · 흰 종이만 투명 처리 — 검은 외곽선과 발밑 연기는 그대로 살렸다
    //   · 8명 모두 '신발 바닥'을 기준선으로 삼아 몸 높이를 118px로 맞췄다 (강찬 116 · 주민 114)
    //   · 발끝 아래로 삐져나온 연기(pad)만 땅에 깔리고, 신발은 지면 y에 정확히 닿는다
    // =========================================================================
    const ENVOY_ATLAS_URI = "assets/npc/envoy_atlas.webp?v=63.9.1";
    const ENVOY_FRAMES = [
      { tag: "검을 든 전령", r: [2, 22, 140, 238], w: 70, h: 119, pad: 1, bx: 46, bw: 12, head: 0 },
      { tag: "삿갓·두루마리 전령", r: [144, 24, 94, 236], w: 47, h: 118, pad: 0, bx: 48, bw: 9, head: 0 },
      { tag: "두건 쌍단검 전령", r: [240, 22, 116, 238], w: 58, h: 119, pad: 1, bx: 48, bw: 9, head: 0 },
      { tag: "검을 든 여전령", r: [358, 22, 118, 238], w: 59, h: 119, pad: 1, bx: 50, bw: 8, head: 0 },
      { tag: "활을 든 전령", r: [478, 24, 160, 236], w: 80, h: 118, pad: 0, bx: 47, bw: 9, head: 0 },
      { tag: "창을 든 장갑 전령", r: [640, 2, 118, 258], w: 59, h: 129, pad: 4, bx: 64, bw: 42, head: 7 },
      { tag: "팔짱 낀 암살자", r: [760, 20, 132, 240], w: 66, h: 120, pad: 2, bx: 46, bw: 15, head: 0 },
      { tag: "가방·두루마리 전령", r: [894, 22, 114, 238], w: 57, h: 119, pad: 1, bx: 49, bw: 9, head: 0 }
    ];
    let envoyAtlasImg = null;
    let envoyAtlasReady = false;
    (function initEnvoyAtlas() {
      const img = new Image();
      img.__key = "envoy_atlas";
      img.onload = () => { envoyAtlasReady = true; };
      img.onerror = () => { envoyAtlasReady = false; };
      img.src = ENVOY_ATLAS_URI;
      envoyAtlasImg = img;
    })();
    // 구역 성격에 맞춰 8종을 돌려 쓴다 — 봉인지·보스 앞은 무장한 전령, 산길은 두루마리·삿갓 전령
    function envoyIdxFor(doIdx, stageIdx) {
      const sealStage = (stageIdx === 2 || stageIdx === 5 || stageIdx === 9);
      const pool = stageIdx === 9 ? [5, 6, 3, 0]
        : (sealStage ? [5, 2, 0, 3]
          : [1, 7, 4, 6, 0, 2]);
      return pool[Math.abs((doIdx | 0) * 3 + (stageIdx | 0)) % pool.length];
    }
    // [v54] NPC 공통 접지 그림자 — 그림자 '가운데'에 신발이 닿는다.
    //   (예전엔 그림자를 y+2에 그려 발밑 아래로 삐져나와, NPC가 그림자 위에 떠 보였다)
    function drawNpcGroundShadow(x, y, rx, ry, dy) {
      // [v63.8] 🕯️ 공통 바탕 그림자로 통일 — NPC·주민·플레이어·적이 같은 함수를 쓴다
      drawGroundShadow(x, y, rx, ry, 0, 0.42, dy);
    }
    // ═══════════════════════════════════════════════════════════════════════
    // [v63.8] 🕯️ 공통 타원 바닥 그림자 — 발바닥 중앙(x, y)에 깔리는 유일한 그림자.
    //   바깥으로 옅게 번지는 타원 + 중심의 진한 타원 두 겹이라 경계가 딱딱하지 않다.
    //   · rx, ry : 그림자 반지름(px) — 부르는 쪽이 캐릭터 크기×원근으로 정한다
    //   · z      : 점프 높이. 높을수록 작고 옅어진다(260px 에서 최소)
    //   · alpha  : 0.42 기본(예전 NPC 그림자와 같은 진하기)
    //   · dy     : y 보정(기본 -1 — 발끝 살짝 위)
    // ═══════════════════════════════════════════════════════════════════════
    function drawGroundShadow(x, y, rx, ry, z, alpha, dy) {
      const r0 = (typeof rx === "number" && isFinite(rx) && rx > 0) ? rx : 12;
      const h0 = (typeof ry === "number" && isFinite(ry) && ry > 0) ? ry : Math.max(3.5, r0 * 0.30);
      const zz = Math.max(0, Number(z) || 0);
      const k = Math.max(0, Math.min(1, zz / 260));          // 점프 높이 0 → 1
      const sc = 1 - 0.55 * k;                               // 크기 100% → 45%
      const a0 = (typeof alpha === "number" ? alpha : 0.42) * (1 - 0.55 * k);   // 진하기 100% → 45%
      const yy = y + ((dy == null) ? -1 : dy);
      ctx.fillStyle = "rgba(0,0,0," + (a0 * 0.40).toFixed(3) + ")";
      ctx.beginPath(); ctx.ellipse(x, yy, r0 * sc * 1.24, h0 * sc * 1.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0," + a0.toFixed(3) + ")";
      ctx.beginPath(); ctx.ellipse(x, yy, r0 * sc, h0 * sc, 0, 0, Math.PI * 2); ctx.fill();
    }
    // [v54] 그림자 전령 — 벡터 도형 대신 시트 스프라이트로 세운다
    function drawEnvoyNpc(npc) {
      const F = ENVOY_FRAMES[(npc.envoyIdx | 0) % ENVOY_FRAMES.length] || ENVOY_FRAMES[0];
      const rs = (npc.envoyScale || 1) * CHAR_S * zoneDepth(npc.y);   // [v59.0] 1.5배 · [v62.1] 원근
      const dw = Math.round(F.w * rs), dh = Math.round(F.h * rs), pad = Math.round(F.pad * rs);
      // 좌우 앵커는 '신발 한가운데' — 검·활이 옆으로 뻗어 그림자가 한쪽으로 치우치지 않는다
      const bx = Math.round((F.bx == null ? F.w / 2 : F.bx) * rs);
      drawNpcGroundShadow(npc.x, npc.y, Math.max(11, Math.min(18, (F.bw || 10) * 0.7 * rs)), 5, -1);
      if (envoyAtlasImg && envoyAtlasReady) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
        // 신발 바닥 = npc.y · 연기(pad)만 그 아래로 깔린다
        ctx.drawImage(envoyAtlasImg, F.r[0], F.r[1], F.r[2], F.r[3],
          Math.round(npc.x - bx), Math.round(npc.y + pad - dh), dw, dh);
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = "#1e1b2e";
        ctx.fillRect(npc.x - 11, npc.y - 52, 22, 52);
        ctx.beginPath(); ctx.arc(npc.x, npc.y - 62, 10, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // 이름판 — 머리 위 (창처럼 긴 소품은 head 보정으로 머리 기준)
      const hasPic = !!npc.portrait && !!portraitThumbAtlas();
      const plateW = hasPic ? 156 : 132;
      const plateY = Math.round(npc.y + pad - dh + (F.head || 0)) - 30;
      ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(npc.x - plateW / 2, plateY, plateW, 26, 9); ctx.fill(); }
      else ctx.fillRect(npc.x - plateW / 2, plateY, plateW, 22);
      if (hasPic) drawPortraitBadge(npc.x - plateW / 2 + 3, plateY + 3, 20, npc.portrait);
      ctx.fillStyle = "#fef08a";
      ctx.font = "bold 11px 'Malgun Gothic', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(npc.name, npc.x + (hasPic ? 13 : 0), plateY + 18);
    }
    // =========================================================================
    // [v51] 필드 주민·구출민 16종 — 누운 자세 4 · 앉은 자세 4 · 선 자세 8
    //   사용자가 보낸 4x4 시트(흰 종이 배경)에서 16명을 각각 누끼 떠 한 장(WebP)에 모았다.
    //   · 흰 저고리·소쿠리 하이라이트는 살리고 종이만 투명 처리
    //   · 자세와 무관하게 '몸이 땅에 닿는 점'(몸통 bbox 하단 중앙)을 앵커로 삼아 눕고 앉은 자가 뜨지 않는다
    //   · 16명 모두 같은 배율(0.34배) → 선 자 키가 마을 주민(114px)·강찬(116px)과 맞는다
    // =========================================================================
    const RESIDENT_ATLAS_URI = "assets/npc/resident_atlas.webp?v=63.9.1";
    const RESIDENT_ATLAS_W = 1024;
    const RESIDENT_ATLAS_H = 1422;
    const RESIDENT_FRAMES = [
      { r: [331, 980, 421, 212], w: 143, h: 72, ax: 83, pose: "down", tag: "쓰러진 상처 입은 남자" },
      { r: [429, 1209, 434, 203], w: 148, h: 69, ax: 74, pose: "down", tag: "쓰러진 아씨" },
      { r: [0, 1209, 425, 212], w: 145, h: 72, ax: 72, pose: "down", tag: "쓰러진 보부상" },
      { r: [0, 980, 327, 225], w: 111, h: 77, ax: 56, pose: "down", tag: "쓰러진 포졸" },
      { r: [529, 359, 290, 303], w: 99, h: 103, ax: 49, pose: "sit", tag: "앉아 술 마시는 나그네" },
      { r: [0, 690, 267, 286], w: 91, h: 97, ax: 45, pose: "sit", tag: "다리 다친 남자" },
      { r: [589, 690, 286, 251], w: 97, h: 85, ax: 49, pose: "sit", tag: "주저앉은 젊은 여인" },
      { r: [271, 690, 314, 268], w: 107, h: 91, ax: 53, pose: "sit", tag: "바구니 옆에 앉은 노인" },
      { r: [0, 359, 172, 327], w: 58, h: 111, ax: 29, pose: "stand", tag: "장옷 쓴 규수" },
      { r: [0, 0, 167, 355], w: 57, h: 121, ax: 28, pose: "stand", tag: "부채 든 선비" },
      { r: [707, 0, 173, 334], w: 59, h: 114, ax: 29, pose: "stand", tag: "소쿠리 든 아낙" },
      { r: [171, 0, 178, 349], w: 61, h: 119, ax: 30, pose: "stand", tag: "창 든 포졸" },
      { r: [353, 0, 159, 343], w: 54, h: 117, ax: 27, pose: "stand", tag: "봇짐 진 행상인" },
      { r: [176, 359, 164, 324], w: 56, h: 110, ax: 28, pose: "stand", tag: "팔 다친 지팡이 아저씨" },
      { r: [516, 0, 187, 337], w: 64, h: 115, ax: 32, pose: "stand", tag: "지게꾼" },
      { r: [344, 359, 181, 313], w: 62, h: 106, ax: 31, pose: "stand", tag: "지팡이 짚은 노인" }
    ];
    let residentAtlasImg = null;
    let residentAtlasReady = false;
    let residentMeasured = false;
    (function initResidentAtlas() {
      const img = new Image();
      img.onload = () => { residentAtlasReady = true; resMeasureFrames(); };
      img.onerror = () => { residentAtlasReady = false; };
      img.src = RESIDENT_ATLAS_URI;
      residentAtlasImg = img;
    })();

    // [v58.2] 프레임마다 '몸이 실제로 닿는 바닥'을 아틀라스 알파에서 직접 잰다.
    //   · padB = 그림 칸 아래쪽 투명 여백(px) → 이만큼 내려 그려야 몸이 땅에 딱 닿는다
    //   · cx   = 몸통 무게중심 x(px) → 접지 그림자를 몸 아래에 두기 위한 값
    //   칸 사각형이 조밀해도, 얇은 장식 한 올 때문에 몸이 떠 보이는 경우를 런타임에 걸러 낸다.
    function resMeasureFrames() {
      if (residentMeasured) return;
      if (!residentAtlasReady || !residentAtlasImg || typeof document === "undefined") return;
      residentMeasured = true;
      try {
        const iw = residentAtlasImg.naturalWidth || residentAtlasImg.width;
        const ih = residentAtlasImg.naturalHeight || residentAtlasImg.height;
        if (!iw || !ih) { residentMeasured = false; return; }
        const cv = document.createElement("canvas");
        cv.width = iw; cv.height = ih;
        const c = cv.getContext("2d", { willReadFrequently: true });
        if (!c) return;
        c.drawImage(residentAtlasImg, 0, 0);
        for (let i = 0; i < RESIDENT_FRAMES.length; i++) {
          const F = RESIDENT_FRAMES[i];
          const rx = F.r[0], ry = F.r[1], rw = F.r[2], rh = F.r[3];
          if (rx < 0 || ry < 0 || rx + rw > iw || ry + rh > ih) continue;
          const d = c.getImageData(rx, ry, rw, rh).data;
          const need = Math.max(3, Math.round(rw * 0.02));
          const rowN = (y) => {
            let n = 0;
            const base = y * rw * 4;
            for (let x = 0; x < rw; x++) if (d[base + x * 4 + 3] > 96) n++;
            return n;
          };
          let bottom = rh - 1, found = false;
          for (let y = rh - 1; y >= 0; y--) { if (rowN(y) >= need) { bottom = y; found = true; break; } }
          if (!found) bottom = rh - 1;
          // 몸 전체의 알파 무게중심 — 접지 그림자를 몸통 아래에 두기 위한 값
          //   (아래쪽만 재면 옆에 놓인 삿갓·보따리 쪽으로 그림자가 쏠린다)
          let sx = 0, nx = 0;
          for (let y = 0; y < rh; y++) {
            const base = y * rw * 4;
            for (let x = 0; x < rw; x++) {
              const a = d[base + x * 4 + 3];
              if (a > 96) { sx += x; nx++; }
            }
          }
          const k = F.w / rw;
          F.padB = Math.max(0, Math.round((rh - 1 - bottom) * k));       // 칸 아래 여백(표시 px)
          F.bodyCx = (nx ? sx / nx : rw / 2) * k;                        // 몸 밑동 중심(표시 px)
        }
      } catch (e) { /* 측정 실패 시 예전 그대로 그린다 */ }
    }

    // =========================================================================
    // [v62.0] 🥀 쓰러진 주민 20종 — 사용자가 보낸 4×5 시트(124869)를 격자 클리핑 없이
    //   연결 성분으로 한 명씩 떠서 한 장(WebP)에 모았다. 칼·활·삿갓·보따리까지 몸에 붙은 채 남는다.
    //   · 몸이 땅에 닿는 점(몸통 알파 하단)을 앵커로 삼아 눕힌 자가 뜨지 않는다 (padB·bodyCx 는 런타임 측정)
    //   · 그리는 크기는 누운 몸 길이가 선 자 키(217px)와 비슷해지게 잡았다
    // =========================================================================
    const FALLEN_ATLAS_URI = "assets/npc/fallen_atlas.webp?v=63.9.1";
    const FALLEN_ATLAS_W = 1570;
    const FALLEN_ATLAS_H = 648;
    const FALLEN_FRAMES = [
      { r: [4, 4, 299, 113], w: 154, h: 58, ax: 69.2, padB: 0.8, bodyCx: 67.2, pose: "down", tag: "쓰러진 주민 00" },
      { r: [318, 4, 271, 109], w: 140, h: 56, ax: 51.2, padB: 0.8, bodyCx: 49.2, pose: "down", tag: "쓰러진 주민 01" },
      { r: [632, 4, 283, 150], w: 146, h: 78, ax: 112.3, padB: 0.8, bodyCx: 110.2, pose: "down", tag: "쓰러진 주민 02" },
      { r: [946, 4, 290, 114], w: 150, h: 59, ax: 72.8, padB: 0.8, bodyCx: 70.8, pose: "down", tag: "쓰러진 주민 03" },
      { r: [1260, 4, 270, 112], w: 140, h: 58, ax: 100.4, padB: 0.8, bodyCx: 98.3, pose: "down", tag: "쓰러진 주민 04" },
      { r: [4, 166, 294, 154], w: 152, h: 80, ax: 58.7, padB: 0.8, bodyCx: 56.7, pose: "down", tag: "쓰러진 주민 05" },
      { r: [318, 166, 294, 112], w: 152, h: 58, ax: 39.7, padB: 0.8, bodyCx: 37.6, pose: "down", tag: "쓰러진 주민 06" },
      { r: [632, 166, 299, 114], w: 154, h: 59, ax: 112.1, padB: 0.8, bodyCx: 110.0, pose: "down", tag: "쓰러진 주민 07" },
      { r: [946, 166, 290, 131], w: 150, h: 68, ax: 84.8, padB: 0.8, bodyCx: 82.8, pose: "down", tag: "쓰러진 주민 08" },
      { r: [1260, 166, 286, 118], w: 148, h: 61, ax: 123.0, padB: 0.8, bodyCx: 120.9, pose: "down", tag: "쓰러진 주민 09" },
      { r: [4, 328, 294, 131], w: 152, h: 68, ax: 98.0, padB: 0.8, bodyCx: 96.0, pose: "down", tag: "쓰러진 주민 10" },
      { r: [318, 328, 252, 107], w: 130, h: 55, ax: 27.7, padB: 0.8, bodyCx: 25.6, pose: "down", tag: "쓰러진 주민 11" },
      { r: [632, 328, 302, 126], w: 156, h: 65, ax: 62.4, padB: 0.8, bodyCx: 60.3, pose: "down", tag: "쓰러진 주민 12" },
      { r: [946, 328, 304, 130], w: 157, h: 67, ax: 90.5, padB: 0.8, bodyCx: 88.4, pose: "down", tag: "쓰러진 주민 13" },
      { r: [1260, 328, 290, 148], w: 150, h: 76, ax: 82.8, padB: 0.8, bodyCx: 80.7, pose: "down", tag: "쓰러진 주민 14" },
      { r: [4, 490, 306, 149], w: 158, h: 77, ax: 78.1, padB: 0.8, bodyCx: 76.0, pose: "down", tag: "쓰러진 주민 15" },
      { r: [318, 490, 283, 106], w: 146, h: 55, ax: 75.1, padB: 0.8, bodyCx: 73.1, pose: "down", tag: "쓰러진 주민 16" },
      { r: [632, 490, 291, 143], w: 150, h: 74, ax: 44.9, padB: 0.8, bodyCx: 42.9, pose: "down", tag: "쓰러진 주민 17" },
      { r: [946, 490, 246, 126], w: 127, h: 65, ax: 43.0, padB: 0.8, bodyCx: 40.9, pose: "down", tag: "쓰러진 주민 18" },
      { r: [1260, 490, 298, 126], w: 154, h: 65, ax: 75.2, padB: 0.8, bodyCx: 73.2, pose: "down", tag: "쓰러진 주민 19" }
    ];
    let fallenAtlasImg = null;
    let fallenAtlasReady = false;
    let fallenMeasured = false;
    (function initFallenAtlas() {
      const img = new Image();
      img.onload = () => { fallenAtlasReady = true; fallenMeasureFrames(); };
      img.onerror = () => { fallenAtlasReady = false; };
      img.src = FALLEN_ATLAS_URI;
      fallenAtlasImg = img;
    })();
    // 칸마다 '몸이 실제로 닿는 바닥'과 몸통 무게중심을 알파에서 직접 잰다 (주민 아틀라스와 같은 방법)
    function fallenMeasureFrames() {
      if (fallenMeasured) return;
      if (!fallenAtlasReady || !fallenAtlasImg || typeof document === "undefined") return;
      fallenMeasured = true;
      try {
        const iw = fallenAtlasImg.naturalWidth || fallenAtlasImg.width;
        const ih = fallenAtlasImg.naturalHeight || fallenAtlasImg.height;
        if (!iw || !ih) { fallenMeasured = false; return; }
        const cv = document.createElement("canvas");
        cv.width = iw; cv.height = ih;
        const c = cv.getContext("2d", { willReadFrequently: true });
        if (!c) return;
        c.drawImage(fallenAtlasImg, 0, 0);
        for (let i = 0; i < FALLEN_FRAMES.length; i++) {
          const F = FALLEN_FRAMES[i];
          const rx = F.r[0], ry = F.r[1], rw = F.r[2], rh = F.r[3];
          if (rx < 0 || ry < 0 || rx + rw > iw || ry + rh > ih) continue;
          const d = c.getImageData(rx, ry, rw, rh).data;
          const need = Math.max(3, Math.round(rw * 0.02));
          let bottom = rh - 1, found = false;
          for (let y = rh - 1; y >= 0; y--) {
            let n = 0;
            const base = y * rw * 4;
            for (let x = 0; x < rw; x++) if (d[base + x * 4 + 3] > 96) n++;
            if (n >= need) { bottom = y; found = true; break; }
          }
          if (!found) bottom = rh - 1;
          let sx = 0, nx = 0;
          for (let y = 0; y < rh; y++) {
            const base = y * rw * 4;
            for (let x = 0; x < rw; x++) if (d[base + x * 4 + 3] > 96) { sx += x; nx++; }
          }
          const k = F.w / rw;
          F.padB = Math.max(0, Math.round((rh - 1 - bottom) * k));
          F.bodyCx = (nx ? sx / nx : rw / 2) * k;
        }
      } catch (e) { /* 측정 실패 시 표 값을 그대로 쓴다 */ }
    }

    // 인물 → 스프라이트 배정 (성별·직업·자세 기준)
    //   · 구출민: 둘러싸여 위급한 자 → 앉은/누운 자세, 직업이 뚜렷한 자 → 그 직업의 선 자세
    //   · 쓰러진 주민: 누운 자세 위주, 다리 다친 자는 앉은 자세
    const RESCUE_SPRITE = {
      assi: 6,          // 아씨(젊은 여인) — 주저앉아 애원
      eomeoni: 10,      // 피난길 어머니 — 소쿠리 든 아낙
      sonyeo: 1,        // 약초꾼 소녀 — 쓰러진 여인
      gongyangju: 8,    // 산사 공양주 — 장옷 쓴 여인
      uinyeo: 10,       // 의녀 견습 — 소쿠리(약 바구니) 든 아낙
      bobusang: 12,     // 보부상 — 봇짐 진 행상인
      namukkun: 13,     // 나무꾼 — 팔 다친 지팡이 아저씨
      sagong: 5,        // 뱃사공 — 다리 다친 남자
      jumak: 14,        // 주막 일꾼 — 지게꾼
      mudang: 8,        // 무당 — 장옷 쓴 여인
      onggijangi: 2,    // 옹기장이 — 봇짐 풀어진 채 쓰러진 장인
      hakdong: 0        // 서당 학동 — 쓰러진 사내
    };
    const FALLEN_SPRITE = {
      f_hain: 0, f_bobusang: 2, f_namukkun: 5, f_sonyeo: 1,
      f_sagong: 0, f_onggi: 2, f_yeot: 0, f_hakdong: 0, f_pojal: 3
    };
    // [v62.0] 🥀 인물별로 어울리는 '누운 몸' 후보 — 필드마다 다른 컷이 나오게 돌려 쓴다 (20종 전부 사용)
    const FALLEN_SPRITE_POOL = {
      f_hain: [0, 10, 17],            // 남자 하인 · 도포 차림
      f_bobusang: [14, 9],            // 보따리 · 사냥꾼 차림
      f_namukkun: [19, 7],            // 삿갓 쓴 일꾼 · 머리띠 일꾼
      f_sonyeo: [18, 16, 8, 11, 1, 6, 3],   // 아낙 · 소녀
      f_sagong: [15, 10],             // 뱃사공 · 노인
      f_onggi: [7, 19],
      f_yeot: [4, 15],
      f_hakdong: [7, 0],
      f_pojal: [5, 2, 12, 13]         // 갑옷 입은 관군
    };
    function fallenIdxFor(key, doIdx, stageIdx) {
      const pool = FALLEN_SPRITE_POOL[key] || [0];
      const n = pool.length;
      const h = ((doIdx | 0) * 7 + (stageIdx | 0) * 3 + ((key || "").length)) % n;
      return pool[(h + n) % n];
    }
    function fallenFrameOf(npc) {
      const i = (npc && npc.fallenIdx != null) ? npc.fallenIdx : 0;
      const n = FALLEN_FRAMES.length;
      return FALLEN_FRAMES[((i % n) + n) % n];
    }
    // 쓰러진 주민 그리기 — 주민 아틀라스와 같은 규칙(몸 닿는 점·몸통 중심·그림자 두 겹)
    function drawFallenSprite(npc) {
      const F = fallenFrameOf(npc);
      const rs = ((npc && npc.resScale) || 1) * CHAR_S * zoneDepth(npc.y);   // [v62.1] 원근
      const dw = F.w * rs, dh = F.h * rs;
      if (!fallenMeasured) fallenMeasureFrames();
      const padB = (F.padB || 0) * rs;
      const sink = 3;                                     // 땅에 살짝 눌러 눕힌다
      const drawBottom = npc.y + padB - sink;
      const bodyCx = (F.bodyCx != null ? F.bodyCx : F.ax) * rs;
      const footX = npc.x - F.ax * rs + bodyCx;
      drawNpcGroundShadow(footX, drawBottom + 1, dw * 0.30, 4.6, 0);
      drawNpcGroundShadow(footX, drawBottom + 1, Math.max(10, dw * 0.15), 3.0, 0);
      if (fallenAtlasImg && fallenAtlasReady) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
        ctx.drawImage(fallenAtlasImg, F.r[0], F.r[1], F.r[2], F.r[3],
          Math.round(npc.x - F.ax * rs), Math.round(drawBottom - dh), Math.round(dw), Math.round(dh));
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = "#475569";
        ctx.beginPath(); ctx.ellipse(npc.x, npc.y - 6, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      return F;
    }
    function residentFrameOf(npc) {
      const i = (npc && npc.resIdx != null) ? npc.resIdx : 0;
      return RESIDENT_FRAMES[i] || RESIDENT_FRAMES[0];
    }
    function drawResidentSprite(npc, noBob) {
      const F = residentFrameOf(npc);
      const t = state.animTime;
      const rs = ((npc && npc.resScale) || 1) * CHAR_S * zoneDepth(npc.y);   // [v59.0] 1.5배 · [v62.1] 원근
      const dw = F.w * rs, dh = F.h * rs;
      const down = F.pose === "down";
      // [v58.2] 알파 실측값 — 칸 아래 투명 여백만큼 더 내려 그리고, 접지점은 몸 밑동에 맞춘다
      if (!residentMeasured) resMeasureFrames();
      const padB = (F.padB || 0) * rs;
      const sink = down ? 3 : (F.pose === "sit" ? 1 : 0);            // [v58.2] 땅에 살짝 눌러 앉힌다
      const drawBottom = npc.y + padB - sink;
      const bodyCx = (F.bodyCx != null ? F.bodyCx : F.ax) * rs;      // 몸 밑동 중심(왼쪽 끝 기준)
      const footX = npc.x - F.ax * rs + bodyCx;
      // [v58.2] 그림자 — 몸이 실제로 닿는 자리(몸 밑동) 바로 아래에 두 겹으로.
      //   넓고 옅은 타원 + 가운데 진한 타원 → 누워 있는 몸이 땅에 붙은 것처럼 읽힌다.
      if (down) {
        drawNpcGroundShadow(footX, drawBottom + 1, dw * 0.30, 4.6, 0);
        drawNpcGroundShadow(footX, drawBottom + 1, Math.max(10, dw * 0.15), 3.0, 0);
      } else if (F.pose === "sit") {
        drawNpcGroundShadow(footX, drawBottom + 1, dw * 0.30, 4.6, 0);
        drawNpcGroundShadow(footX, drawBottom + 1, Math.max(8, dw * 0.13), 2.8, 0);
      } else {
        drawNpcGroundShadow(npc.x, npc.y, 19 * rs, 5.5, -1);
      }
      // [v54] 서 있는 자의 숨쉬기(bob)는 신발이 땅에서 떨어져 보여 없앴다
      const bob = 0;
      if (residentAtlasImg && residentAtlasReady) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
        ctx.drawImage(residentAtlasImg, F.r[0], F.r[1], F.r[2], F.r[3],
          Math.round(npc.x - F.ax * rs), Math.round(drawBottom - dh), Math.round(dw), Math.round(dh));
        ctx.restore();
      } else {
        // 아틀라스가 아직 안 떴을 때의 임시 실루엣
        ctx.save();
        ctx.fillStyle = npc.color || "#94a3b8";
        ctx.fillRect(npc.x - 11, npc.y - 40, 22, 40);
        ctx.fillStyle = "#fbd3b0";
        ctx.beginPath(); ctx.arc(npc.x, npc.y - 50, 9, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      return F;
    }
    function drawSpeechBubble(cx, topY, text, bg, fg) {
      const w = Math.max(74, text.length * 10 + 16), h = 18;
      ctx.fillStyle = bg;
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx - w / 2, topY, w, h, 6); ctx.fill(); }
      else ctx.fillRect(cx - w / 2, topY, w, h);
      ctx.fillStyle = fg;
      ctx.font = "bold 10px 'Malgun Gothic', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(text, cx, topY + 13);
    }
    function drawResidentPlate(npc, F, extraLift) {
      const hasPic = !!npc.portrait && !!portraitThumbAtlas();
      const plateW = hasPic ? 156 : 132;
      const plateY = npc.y - F.h * ((npc && npc.resScale) || 1) * CHAR_S - 26 - (extraLift || 0);   // [v59.0]
      const plateX = npc.x - plateW / 2;
      ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(plateX, plateY, plateW, 26, 9); ctx.fill(); }
      else ctx.fillRect(plateX, plateY, plateW, 22);
      if (hasPic) drawPortraitBadge(plateX + 3, plateY + 3, 20, npc.portrait);
      ctx.fillStyle = "#fef08a";
      ctx.font = "bold 11px 'Malgun Gothic', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(npc.name, npc.x + (hasPic ? 13 : 0), plateY + 18);
    }

    // =========================================================================
    // [v51] 필드 길손 — 안쪽 산길에서 만나는 서 있는·앉은 주민
    //   스프라이트 16종 중 구출민·쓰러진 주민이 쓰지 않는 얼굴을 필드마다 두 명씩 세운다.
    //   보상·퀘스트 없이 한두 마디만 건네는 배경 인물(플레이를 막지 않는다).
    // =========================================================================
    const FIELD_FOLK = [
      { resIdx: 9, name: "길 잃은 선비", role: "사방을 두리번거린다", portrait: "seonbi",
        lines: ["선비가 부채를 접으며 한숨을 쉰다. \"고을로 가는 길이 어찌 이리 바뀌었는고... 나리, 이 앞 산길은 아직 무사하오?\""] },
      { resIdx: 11, name: "관군 포졸", role: "길목을 지킨다", portrait: "pojal",
        lines: ["포졸이 창을 고쳐 쥔다. \"관아에서 길목을 막으라 하였소. 요괴 아니라 사람도 이 길로는 못 지나가오... 나리들은 갑사 행차로구려.\""] },
      { resIdx: 15, name: "피난 나온 노인", role: "지팡이를 짚고 숨을 고른다", portrait: null,
        lines: ["노인이 지팡이를 짚고 허리를 편다. \"고향을 등지고 여기까지 왔는데, 이 나이에 어디로 가야 한단 말인가...\""] },
      { resIdx: 14, name: "지게꾼", role: "지게를 벗어 놓고 쉬는 중", portrait: "jumak_ilkkun",
        lines: ["지게꾼이 어깨를 주무른다. \"짐은 여기 두고 도망쳤소. 목숨이 먼저지, 뭐. 나리, 앞쪽은 조심하시오.\""] },
      { resIdx: 12, name: "봇짐 장수", role: "봇짐을 고쳐 맨다", portrait: "bobusang",
        lines: ["장수가 봇짐끈을 조인다. \"장에 내다 팔 물건인데, 요즘은 저잣거리에 사람이 없어 팔 곳도 없구려.\""] },
      { resIdx: 4, name: "술병 든 나그네", role: "술병을 기울이고 있다", portrait: null,
        lines: ["나그네가 술병을 흔들어 보인다. \"한 모금 하겠소? 취해 있으면 요괴도 나를 안 알아본다더군.\""] },
      { resIdx: 7, name: "바구니 진 노인", role: "바구니를 옆에 두고 앉아 있다", portrait: null,
        lines: ["노인이 바구니 안을 들여다본다. \"캐 온 나물이 시들었구나. 요즘 산은 흙빛부터 달라졌어...\""] },
      { resIdx: 10, name: "물 긷는 아낙", role: "소쿠리를 끼고 서 있다", portrait: "jumo",
        lines: ["아낙이 소쿠리를 고쳐 낀다. \"물 한 동이 길러 오는 것도 이제 큰일이오. 우물가에 괴한 것이 앉아 있었다는구려.\""] },
      { resIdx: 8, name: "장옷 쓴 규수", role: "장옷으로 얼굴을 가리고 있다", portrait: "gyusu",
        lines: ["규수가 장옷 너머로 조용히 말한다. \"저를 찾는 이가 오거든, 이 길로 지나갔다고 전해 주시옵소서.\""] },
      { resIdx: 13, name: "팔 다친 머슴", role: "팔을 매단 채 서 있다", portrait: "namukkun",
        lines: ["머슴이 매단 팔을 어루만진다. \"마님 댁까지 짐을 날라야 하는데, 이 팔로는 도저히... 나리, 앞이 자주 막히오.\""] },
      { resIdx: 5, name: "다리 다친 일꾼", role: "다리를 붙들고 앉아 있다", portrait: "namukkun",
        lines: ["일꾼이 다리를 주무른다. \"돌에 걸려 넘어졌는데 뼈가 울리오. 약초 한 줌만 구해 주시면 좋겠구려.\""] }
    ];
    // =========================================================================
    // [v52] 한 필드에 사람 이벤트는 딱 1명
    //   사용자: "한 필드에 이벤트 NPC가 2개 이상 없게 해줘"
    //   · 구출민(아씨)·청혼 이스터에그가 있으면 그것만 남긴다 (이야기가 우선)
    //   · 그 밖에는 필드 이벤트 / 쓰러진 주민 / 길손 중 필드마다 하나만 — 도·막으로 정해진
    //     순서로 골라서 100개 필드에 골고루 흩어진다 (같은 필드에 2명 이상은 절대 없음)
    //   · 그림자 전령처럼 메인 퀘스트로 반드시 있어야 하는 NPC는 이 정리에서 제외
    // =========================================================================
    function fieldPersonRank(n) {
      if (!n) return 0;
      if (n.id === "captive") return 4;
      if (n.id === "egg_assi") return 4;
      if (n.eventKey) return 3;
      if (n.id === "fallen") return 2;
      if (n.id === "fieldfolk") return 1;
      return 0;      // messenger·마을 NPC 등 필수 인물
    }
    function enforceSingleFieldNpc(doIdx, stageIdx) {
      if (!npcs || !npcs.length) return null;
      const persons = npcs.filter((n) => fieldPersonRank(n) > 0);
      if (persons.length <= 1) return persons[0] || null;
      // 우선순위 — 고정 아씨(1-2) > 청혼 이스터에그 > 필드 이벤트(여우·국밥·씨름) > 구출민
      let keep = persons.find((n) => n.id === "captive" && n.isFixedQuest)
        || persons.find((n) => n.id === "egg_assi")
        || persons.find((n) => n.eventKey)
        || persons.find((n) => n.id === "captive")
        || null;
      if (!keep) {
        // 구출·이벤트가 없는 필드(봉인 마당 등)는 쓰러진 주민 / 길손 중 하나만 — 도·막으로 갈라 100개 필드에 고루 퍼진다
        const seed = Math.abs((doIdx | 0) * 17 + (stageIdx | 0) * 7 + 3);
        const groups = [
          persons.filter((n) => n.id === "fallen"),
          persons.filter((n) => n.id === "fieldfolk")
        ];
        const g = groups[seed % 2].length ? groups[seed % 2] : groups[(seed + 1) % 2];
        keep = g.length ? g[seed % g.length] : null;
      }
      if (!keep) keep = persons[0];
      npcs = npcs.filter((n) => fieldPersonRank(n) <= 0 || n === keep);
      // 구출민을 정리했다면 구출 이벤트도 함께 접는다 — 없어진 사람을 가리키는 목표·잠금이 남지 않게
      if (keep && keep.id !== "captive" && state.rescueEvent && state.rescueEvent.status !== "rescued") {
        state.rescueEvent = null;
      }
      if (typeof window !== "undefined") window.__v52LastFieldPerson = { keep: keep.id, kind: keep.eventKey || keep.id, left: persons.length - 1 };
      return keep;
    }

    function addFieldFolk(doIdx, stageIdx) {
      // [v55] 산속·깊은 산길(원경 B, 3막~)에는 '서 있는' 일반 주민을 세우지 않는다.
      //   사용자: "산에는 서 있는 npc는 없어야 하고"
      //   → 쓰러진 부상자·구출민·이벤트 NPC 는 그대로 (한 필드 최대 1명 규칙 유지)
      if (isMountainField(stageIdx)) return;
      const seed = doIdx * 7 + stageIdx * 3;
      // 자리 — 포탈(160·3020)·구출민(1760)·중간보스(1120)·보스(2480)·적 첫 스폰과 겹치지 않게
      const spots = [[470, 400], [1300, 392], [2020, 370], [2380, 350]];   // [v59.1] 압축 띠
      const n = FIELD_FOLK.length;
      const pick0 = (seed * 3) % n;
      const pick1 = (seed * 3 + 4 + (seed % 4)) % n;
      for (let i = 0; i < 2; i++) {
        const f = FIELD_FOLK[i === 0 ? pick0 : pick1];
        const spot = spots[(seed + i * 2) % spots.length];
        if (npcs.some((n) => Math.abs(n.x - spot[0]) < 130 && Math.abs(n.y - spot[1]) < 130)) {
          // 자리가 겹치면 다음 자리로
          const alt = spots[(seed + i * 2 + 1) % spots.length];
          npcs.push({ id: "fieldfolk", folk: f, name: f.name, role: f.role, resIdx: f.resIdx,
            x: alt[0], y: alt[1], color: "#cbd5e1", portrait: f.portrait || null });
        } else {
          npcs.push({ id: "fieldfolk", folk: f, name: f.name, role: f.role, resIdx: f.resIdx,
            x: spot[0], y: spot[1], color: "#cbd5e1", portrait: f.portrait || null });
        }
      }
    }
    function talkToFieldFolk(npc) {
      if (!npc || !npc.folk) return;
      const f = npc.folk;
      SFX.playCoin();
      startDialogue(f.lines.map((text) => ({ speaker: f.name, portrait: f.portrait || null, cls: "npc", text })),
        npc.role || "길에서 만난 주민");
    }
    if (typeof window !== "undefined") {
      // [v51] 하네스·검수용 — 16종 프레임표·배정표·필드 길손
      window.__v51 = {
        RESIDENT_FRAMES: RESIDENT_FRAMES, RESCUE_SPRITE: RESCUE_SPRITE, FALLEN_SPRITE: FALLEN_SPRITE,
        FIELD_FOLK: FIELD_FOLK, addFieldFolk: addFieldFolk, talkToFieldFolk: talkToFieldFolk,
        residentFrameOf: residentFrameOf,
        enterZone: (d, z, s) => enterZone(d, z, s),
        state: state, player: player, progress: progress,
        draw: () => draw(0),
        atlasReady: () => residentAtlasReady,
        atlasSize: () => [RESIDENT_ATLAS_W, RESIDENT_ATLAS_H],
        atlasImgSize: () => (residentAtlasImg ? [residentAtlasImg.naturalWidth || residentAtlasImg.width, residentAtlasImg.naturalHeight || residentAtlasImg.height] : [0, 0]),
        getSpeaker: () => speakerNameEl.textContent,
        endDialogue: () => {
          dialogueQueue.length = 0;
          if (state.mode === "dialogue") state.mode = "playing";
          if (cutsceneEl && cutsceneEl.classList) cutsceneEl.classList.remove("active");
          if (dialogueLineEl) dialogueLineEl.textContent = "";
        },
        getLineText: () => dialogueLineEl.textContent,
        getNpcs: () => npcs,
        getDialogue: () => dialogueQueue.map((l) => ({ speaker: l.speaker, text: l.text, portrait: l.portrait || null })),
        getDialogueCurrent: () => document.getElementById("dialogue-line").textContent,
        endDialogue: () => {
          dialogueQueue.length = 0;
          if (state.mode === "dialogue") state.mode = "playing";
          if (cutsceneEl && cutsceneEl.classList) cutsceneEl.classList.remove("active");
          if (dialogueLineEl) dialogueLineEl.textContent = "";
        }
      };
    }

    // =========================================================================
    // [v45] 필드 구출민 · 쓰러진 주민 인물 풀
    //   도·필드마다 다른 인물이 나오도록 인물표를 돌려 쓴다. 초상화는 62종 아틀라스.
    // =========================================================================
    const RESCUE_ORDER = [0, 1, 3, 4, 6, 7, 8];
    const RESCUE_PERSONAS = [
      { key: "assi", npcName: "아씨", victim: "산삼 캐러 나온 아씨", portrait: "gyusu",
        story: "어머님 병환에 쓸 산삼을 캐러 나왔다가, 하인 돌쇠가 저를 감싸다 크게 다쳤사옵니다. 요괴들이 내려가는 길목을 막고 있어요.",
        plea: "나리! 이놈들부터 막아주시옵소서! 돌쇠가 저 때문에 피를 흘리고 있사옵니다!",
        saved: "살았사옵니다...! 돌쇠도 저도 이제 살았어요. 이 은혜를 어찌 갚아야 할지 모르겠사옵니다.",
        reward: { yeop: 120, jade: 1, silver: 1 },
        clue: "안쪽 산길 돌탑에 탁기가 스미면 산짐승이 미쳐 날뛴다 하옵니다. 부디 조심하시옵소서." },
      { key: "eomeoni", npcName: "어머니", victim: "피난길 어머니", portrait: "anak",
        story: "남편이 어린 딸 약을 구해 오겠다며 뒤처졌는데, 괴이한 놈들이 저희 앞을 막아섰사옵니다.",
        plea: "살려주시오! 이놈들부터 막아주시오! 제 딸이 아직 저 안쪽에 있사옵니다!",
        saved: "딸이 무사하다니... 정말 고맙사옵니다. 이 탕약 한 첩이라도 받아주시옵소서.",
        reward: { yeop: 70, potion: 1 },
        clue: "탁기가 번진 밤엔 개가 울지 않는다 하옵니다. 개가 조용해지면 이미 가까이 온 것이옵니다." },
      { key: "sonyeo", npcName: "약초꾼 소녀", victim: "약초 캐던 소녀", portrait: "yakcho_sonyeo",
        story: "아픈 할아버지 약초를 캐고 내려가던 길인데, 시커먼 그림자들이 자꾸 제 이름을 부르며 에워쌌어요.",
        plea: "살려주세요! 이놈들부터 막아주세요! 제가 캔 약초를 노리고 있는 거예요!",
        saved: "와, 살았어요! 할아버지 약초도 지켰어요! 이거... 제가 캔 산약초예요, 받아 주세요.",
        reward: { yeop: 60, jade: 1 },
        clue: "요괴가 지나간 자리엔 약초도 시들어요. 흙빛이 거무튀튀해지면 그 길은 피하는 게 좋아요." },
      { key: "gongyangju", npcName: "공양주", victim: "산사 공양주 보살", portrait: "sanpa",
        story: "절 뒤편에서 불길한 연기가 솟아 피난하던 길에, 흉측한 요괴 무리에게 포위되고 말았사옵니다.",
        plea: "부디 이놈들부터 막아주시옵소서! 절에 남은 동무들이 아직 문을 붙들고 있사옵니다!",
        saved: "부처님 은덕이옵니다... 이 절간의 나무아미타불 염주를 드리오니 액운을 막으시옵소서.",
        reward: { yeop: 80, jade: 1, potion: 1 },
        clue: "산사 불전 뒤편 땅에서 탁기가 새어 나온다 하옵니다. 땅이 파랗게 물든 곳을 살피시옵소서." },
      { key: "uinyeo", npcName: "의녀", victim: "부상 입은 의녀 견습", portrait: "uinyeo",
        story: "다친 고을 백성들을 치료하러 가던 중, 약통을 노린 탁귀들에게 둘러싸이고 말았어요.",
        plea: "살려주세요! 이놈들부터 막아주세요! 약통을 빼앗기면 마을 사람들이 못 버텨요!",
        saved: "고맙습니다... 이 약초와 침구를 챙겨 가세요. 다친 이가 있거든 써 주세요.",
        reward: { yeop: 65, potion: 2 },
        clue: "탁기에 물든 상처는 칼로 베인 자리보다 더 빨리 곪아요. 무리해서 혼자 다독이지 마세요." },
      { key: "bobusang", npcName: "보부상", victim: "짐 잃은 보부상", portrait: "bobusang",
        story: "장에 팔 봇짐을 지고 가던 길에 괴이한 놈들이 무리를 지어 달려들었소.",
        plea: "여보시오! 이놈들부터 막아주시오! 봇짐엔 아이들 먹을 곡식이 들어 있소!",
        saved: "살았소! 하마터면 한 철 장사가 통째로 날아갈 뻔했지. 노잣돈이오, 사양 말고 받으시오.",
        reward: { yeop: 110, silver: 1 },
        clue: "탁기가 번지면 장꾼들이 먼저 뜸해지오. 저잣거리에 사람이 줄면 그 고을은 끝난 거나 다름없소." },
      { key: "namukkun", npcName: "나무꾼", victim: "벌목하던 나무꾼", portrait: "namukkun",
        story: "산에서 나무를 하다 어둑해지자, 나무 사이에서 누가 자꾸 이름을 부르더니 놈들이 달려들었소.",
        plea: "이봐! 이놈들부터 좀 막아주게! 허리와 다리가 다쳐서 도망을 못 가겠네!",
        saved: "휴우... 살았네. 이 목도리와 장작 패는 도끼 자루, 쓸 만할 거여. 사례는 이걸로 하지.",
        reward: { yeop: 90 },
        clue: "밤 산에서 누가 이름을 부르면 대답하지 말게. 대답한 사람은 산에서 못 내려온다네." },
      { key: "sagong", npcName: "뱃사공", victim: "나루터 사공", portrait: "eobu",
        story: "나루에 배를 대두고 잠깐 조는데, 물안개 속에서 놈들이 배를 뒤집으려 달려들었소.",
        plea: "이놈들부터 막아주시오! 배가 뒤집히면 강 건너 백성들이 발이 묶이오!",
        saved: "고맙소! 배는 무사하오. 이 은화와 말린 물고기, 받아 주시오. 강을 건널 일이 있으면 나를 찾으시오.",
        reward: { yeop: 95, silver: 1 },
        clue: "물안개 낀 나루엔 탁기가 물으면 물빛이 검게 변하오. 그런 날은 배를 띄우지 마시오." },
      { key: "jumak", npcName: "주막 일꾼", victim: "주막 심부름꾼", portrait: "jumak_ilkkun",
        story: "주모님이 시킨 술과 국그릇을 나르다가, 골목에서 놈들에게 붙잡혀 국그릇을 다 쏟았어요.",
        plea: "살려주세요! 이놈들부터 막아주세요! 주모님한테 혼나기 전에 저라도 살아야죠!",
        saved: "으아, 살았다! 이거 주모님이 주시는 노잣돈이에요. 국 한 그릇은 다음에 꼭 대접할게요!",
        reward: { yeop: 75, potion: 1 },
        clue: "주막에 밤마다 같은 손님이 와서 술을 시키는데 얼굴이 안 보인다 하더군요. 이상하지 않아요?" },
      { key: "mudang", npcName: "무당", victim: "굿하러 가던 무당", portrait: "mudang",
        story: "마을 굿을 하러 가던 길에, 탁기가 저를 알아보고 먼저 덤벼들었사옵니다. 신줏단지까지 빼앗길 뻔했어요.",
        plea: "이놈들부터 막아주시오! 신줏단지를 빼앗기면 온 마을이 액운에 걸리옵니다!",
        saved: "신명이 도우셨구려. 이 부적 한 장을 드리오니, 탁기 앞에서 꼭 지니고 다니시옵소서.",
        reward: { yeop: 100, jade: 1 },
        clue: "탁기는 쇠보다 무명천을 두려워한다 하옵니다. 무명 부적을 지니면 홀림을 덜 타옵니다." },
      { key: "onggijangi", npcName: "옹기장이", victim: "옹기 배달 길의 장이", portrait: "onggijangi",
        story: "마을에 옹기를 배달하다 수레가 넘어져, 놈들에게 짐을 다 빼앗길 뻔했소.",
        plea: "이놈들부터 막아주시오! 이 옹기는 마을 식수 항아리라 못 잃소!",
        saved: "살았소! 항아리는 하나도 안 깨졌구려. 이 엽전과 작은 옹기 하나, 사양 말고 받으시오.",
        reward: { yeop: 85, jade: 1 },
        clue: "탁기 든 물은 항아리에 부으면 한나절 만에 곰팡이 피오. 물은 반드시 끓여 쓰시오." },
      { key: "hakdong", npcName: "서당 학동", victim: "서당 다니던 학동", portrait: "hakdong",
        story: "글방에서 집으로 가던 길에, 누가 뒤에서 자꾸 서당 훈장님 이름을 부르길래 돌아봤더니 괴물이었어요.",
        plea: "살려주세요! 이놈들부터 막아주세요! 저 아직 천자문 절반밖에 못 외웠어요!",
        saved: "살았다! 고맙습니다! 훈장님이 주는 붓과 벼루, 어른께 드릴게요. 저 은혜는 나중에 갚을게요!",
        reward: { yeop: 50, potion: 1 },
        clue: "훈장님 말씀에, 괴물은 이름을 불러 사람을 홀린다 하셨어요. 이름을 부르면 절대 대답 마세요." }
    ];
    // [v45] 1-2(1도 2번째 필드) 고정 의뢰 — 요괴에 둘러싸인 아씨 구출
    const FIXED_RESCUE_DO = 0;
    const FIXED_RESCUE_STAGE = 1;
    function rescuePersonaFor(doIdx, stageIdx) {
      if (doIdx === FIXED_RESCUE_DO && stageIdx === FIXED_RESCUE_STAGE) return RESCUE_PERSONAS[0];
      const pos = RESCUE_ORDER.indexOf(stageIdx);
      const idx = 1 + ((doIdx * 7 + (pos < 0 ? 0 : pos)) % (RESCUE_PERSONAS.length - 1));
      return RESCUE_PERSONAS[idx];
    }
    function rescuePersonaByKey(key) {
      for (let i = 0; i < RESCUE_PERSONAS.length; i++) if (RESCUE_PERSONAS[i].key === key) return RESCUE_PERSONAS[i];
      return null;
    }

    // [v45] 쓰러진 주민(랜덤 인카운터) 인물 풀 — 생존 사례 / 탁기 감염 두 갈래
    const FALLEN_PERSONAS = [
      { key: "f_hain", npcName: "쓰러진 하인", portrait: "jumak_ilkkun",
        saved: "커헉... 살려주셔서 고맙습니다! 이 노비, 마님 댁까지 반드시 이 은혜를 전하겠습니다.",
        infected: "크윽... 이미 늦었... 내 몸은 이미... 저 안쪽에서...",
        reward: { yeop: 45, potion: 1 } },
      { key: "f_bobusang", npcName: "쓰러진 보부상", portrait: "bobusang",
        saved: "고맙소! 봇짐이 아직 멀쩡하구려. 이 노잣돈, 사양 말고 받으시오.",
        infected: "커헉... 봇짐은... 갖고 가시오... 난 이미... 쿨럭...",
        reward: { yeop: 60, silver: 1 } },
      { key: "f_namukkun", npcName: "쓰러진 초부", portrait: "namukkun",
        saved: "살았네! 이 등짐의 약초와 장작, 필요한 만큼 가져가게. 고맙네!",
        infected: "으윽... 산이... 산이 나를 부르고 있어... 도망가게...",
        reward: { yeop: 40, jade: 1 } },
      { key: "f_sonyeo", npcName: "쓰러진 약초꾼 소녀", portrait: "yakcho_sonyeo",
        saved: "으... 살았어요! 이 약초 바구니, 언니 오빠들이 쓰세요. 고맙습니다!",
        infected: "아파... 너무 아파요... 저 좀... 저 좀 봐 주세요...",
        reward: { yeop: 35, potion: 2 } },
      { key: "f_sagong", npcName: "쓰러진 사공", portrait: "eobu",
        saved: "큰일 날 뻔했소! 이 은화, 나루 지나갈 때 값으로 여기시오.",
        infected: "물이... 물이 무서워... 배에 타면 안 돼...",
        reward: { yeop: 55, silver: 1 } },
      { key: "f_onggi", npcName: "쓰러진 옹기장이", portrait: "onggijangi",
        saved: "살았소! 이 옹기 하나 가져가시오. 물 담아 두면 탁기가 덜 끼오.",
        infected: "항아리가... 다 깨졌어... 내 손으로... 다...",
        reward: { yeop: 45, jade: 1 } },
      { key: "f_yeot", npcName: "쓰러진 엿장수", portrait: "yeotjangsu",
        saved: "아이고 살았다! 이 엿 한 덩이랑 동전 몇 닢, 받아 주시오. 단 거 먹고 힘내시오!",
        infected: "엿... 엿은 못 드려요... 손이... 손이 멈추질 않아서...",
        reward: { yeop: 30, potion: 1 } },
      { key: "f_hakdong", npcName: "쓰러진 학동", portrait: "hakdong",
        saved: "훌쩍... 살려주셔서 고맙습니다! 이거 훈장님이 주신 벼루예요. 받아 주세요!",
        infected: "훈장님... 제 이름을... 부르지 마세요... 제가... 아닌 것 같아요...",
        reward: { yeop: 25, potion: 1 } }
    ];
    // [v51] 쓰러진 포졸 — 시트 1행 4번째 그림(관군 차림)을 살리기 위한 인물
    FALLEN_PERSONAS.push({
      key: "f_pojal", npcName: "쓰러진 포졸", portrait: "pojal",
      saved: "크윽... 살았소! 순찰 나왔다가 놈들에게 창을 빼앗길 뻔했구려. 이 관아 보수, 나리께 드리겠소.",
      infected: "창이... 창이 손에 안 잡혀... 내 몸이 관아 쪽으로... 끌려가고 있소...",
      reward: { yeop: 55, silver: 1 }
    });
    // [v45] 이스터에그 — 길 잃은 아씨가 처녀귀신으로 변해 청혼하는 단 한 곳
    //   경상도(2도) 5막 봉인 필드, 길 한가운데. 한 번 발동하면 저장되어 다시 나오지 않는다.
    const GHOST_EGG = { doIdx: 1, stageIdx: 5, x: 1000, y: 394 };
    function addGhostEggNpc(doIdx, stageIdx) {
      if (doIdx !== GHOST_EGG.doIdx || stageIdx !== GHOST_EGG.stageIdx) return;
      if (progress.ghostEggDone) return;
      npcs.push({ id: "egg_assi", name: "길 잃은 아씨", role: "홀로 앉아 있다", x: GHOST_EGG.x, y: GHOST_EGG.y,
        color: "#f9a8d4", portrait: "gyusu", egg: true, resIdx: 6 });   // [v51] 주저앉은 젊은 여인
    }
    // 처녀귀신 청혼 이벤트 — 고정 구출(1-2)에서는 절대 발동하지 않는다
    function handleLostLadyEgg(npc, force) {
      if (!npc || npc.id !== "egg_assi") return "refused";
      if (npc.isRescueNpc || npc.isFixedQuest) return "refused";
      if (progress.ghostEggDone) return "done";
      progress.ghostEggDone = true;
      requestSave();     // 한 번 겪으면 저장 — 다시 나오지 않는다
      npcs = npcs.filter((n) => n.id !== "egg_assi");
      state.bannerText = "👻 길 잃은 아씨가 처녀귀신으로 변했습니다!";
      state.bannerTimer = 3.0;
      spawnEffect(npc.x, npc.y, 56, "#e0f2fe", 78, "혼백이 뒤틀린다!", { sparks: 14, life: 0.6 });
      state.shake = Math.max(state.shake || 0, 9);
      const ghost = spawnEnemy("cheonyeo", npc.x, npc.y, "살자 조르는 처녀귀신");
      if (ghost) {
        ghost.isEventGhost = true;
        // 이 개체만 HP 5배 — 일반 처녀귀신·다른 몹은 절대 건드리지 않는다
        ghost.hp = ghost.maxHp = Math.round(ghost.maxHp * 5);
        ghost.facing = player.x < npc.x ? -1 : 1;
        setEnemySpeech(ghost, "갑사 나으리, 나랑 살자...", 3.2);
      }
      forceTagToSaeryeong();   // 조작 캐릭터를 새령으로 (이미 새령이면 유지)
      startDialogue([
        { speaker: "아씨", portrait: "gyusu", cls: "npc", text: "살려주셔서 고맙사옵니다... 그런데 갑사 나으리, 이 몸과 함께 살아주시겠사옵니까?" },
        { speaker: "아씨", portrait: "cheonyeogwisin", cls: "npc", text: "갑사 나으리, 나랑 살자..." },
        { speaker: "새령", cls: "saeryeong", text: "너어는 죽어서도 명존쎄 마렵지??" },
        { speaker: "강찬", cls: "", text: "명존쎄는 무얼 뜻하는 말이오???" },
        { speaker: "새령", cls: "saeryeong", text: "명이 존나 쎄하다구요, 몰라도 되는 걸... (궁시렁)" }
      ], "처녀귀신의 청혼 · 강제 교대");
      return "ghost";
    }

    // =========================================================================
    // [v46] 필드 이벤트 3종 — 각기 다른 도의 산길 한 곳씩, 한 번만 발동
    //   1-2 고정 아씨 의뢰 · 2-5 처녀귀신 청혼 이스터에그와 겹치지 않는 자리에만 둔다.
    //   완료 여부는 세이브(hanyang-combo.save.v38)에 기록되어 다시 나오지 않는다.
    // =========================================================================
    const FIELD_EVENTS = {
      fox: {
        id: "event_fox", doIdx: 3, stageIdx: 3, x: 2300, y: 362,      // 4도 강원도 4막
        name: "홀리는 여인", role: "홀린 듯 웃고 있다", portrait: "gumho",
        spriteKind: "gumiho", color: "#c4b5fd",
        doneFlag: "foxEggDone", clearFlag: "foxEggCleared"
      },
      gukbap: {
        id: "event_gukbap", doIdx: 0, stageIdx: 6, x: 700, y: 344,    // 1도 전라도 7막 고갯길
        name: "길가 주모", role: "국밥을 권한다", portrait: "jumo",
        spriteKind: null, resIdx: 10, color: "#fbbf24",
        doneFlag: "gukbapEggDone", clearFlag: "gukbapEggCleared"
      },
      ssireum: {
        id: "event_ssireum", doIdx: 1, stageIdx: 3, x: 1600, y: 436,  // 2도 경상도 4막
        name: "씨름 도깨비", role: "힘겨루기를 청한다", portrait: "dokkaebi",
        spriteKind: "dokkaebi", color: "#f97316",
        doneFlag: "ssireumEggDone", clearFlag: "ssireumEggCleared"
      }
    };
    const FIELD_EVENT_KEYS = ["fox", "gukbap", "ssireum"];

    function addFieldEventNpcs(doIdx, stageIdx) {
      FIELD_EVENT_KEYS.forEach((k) => {
        const E = FIELD_EVENTS[k];
        if (!E || E.doIdx !== doIdx || E.stageIdx !== stageIdx) return;
        if (progress[E.doneFlag]) return;
        npcs.push({ id: E.id, eventKey: k, name: E.name, role: E.role, x: E.x, y: E.y,
          color: E.color, portrait: E.portrait, spriteKind: E.spriteKind || null,
          resIdx: (E.resIdx != null ? E.resIdx : undefined) });
      });
    }
    function spawnEventMob(kind, x, y, name, hpMul) {
      const mob = spawnEnemy(kind, x, y, name);
      if (!mob) return null;
      const mul = hpMul || 1;
      if (mul !== 1 && mob.maxHp) mob.hp = mob.maxHp = Math.round(mob.maxHp * mul);
      mob.facing = player.x < x ? -1 : 1;
      return mob;
    }

    // 이벤트 마무리 대사 — 처치 직후 봉인석·의뢰 컷신이 먼저 떠도 순서를 지켜 한 번만 띄운다
    let pendingEventTalk = null;
    function queueEventTalk(lines, label, delay) {
      if (!lines || !lines.length) return;
      pendingEventTalk = { lines: lines, label: label || "필드 이벤트", delay: (delay == null ? 0.55 : delay) };
    }
    function tickEventTalk(dt) {
      if (!pendingEventTalk) return false;
      pendingEventTalk.delay -= dt;
      if (pendingEventTalk.delay > 0) return false;
      const t = pendingEventTalk;
      pendingEventTalk = null;
      if (state.mode === "playing") {
        startDialogue(t.lines, t.label);
        return true;
      }
      return false;
    }

    function handleFieldEvent(npc) {
      if (!npc || !npc.eventKey) return "refused";
      const E = FIELD_EVENTS[npc.eventKey];
      if (!E) return "refused";
      if (npc.isRescueNpc || npc.isFixedQuest) return "refused";
      if (progress[E.doneFlag]) return "done";
      progress[E.doneFlag] = true;
      requestSave();                                   // 한 번 겪으면 저장 — 다시 나오지 않는다
      npcs = npcs.filter((n) => n.id !== E.id);

      if (npc.eventKey === "fox") {
        // 1) 구미호 꼬리 구경 사건 — 홀리는 여인에게 말을 걸면 정체가 드러난다
        state.bannerText = "🦊 홀리는 여인의 정체가 드러났습니다!";
        state.bannerPortrait = "gumho";
        state.bannerTimer = 3.0;
        spawnEffect(npc.x, npc.y, 56, "#c4b5fd", 84, "구미호!", { sparks: 14, life: 0.6 });
        state.shake = Math.max(state.shake || 0, 8);
        const fox = spawnEventMob("gumiho", npc.x, npc.y, "구미호", 2.4);
        if (fox) {
          fox.isFoxEgg = true;
          setEnemySpeech(fox, "어머, 들켜 버렸네요. 그럼 꼬리 아홉 개를 직접 세어 보시겠어요?", 3.4);
        }
        startDialogue([
          { speaker: "홀리는 여인", portrait: "gumho", cls: "npc", text: "나으리, 제 꼬리가 몇 개인지 세어 보실래요?" },
          { speaker: "강찬", cls: "", text: "하나, 둘... 아홉이나 되오? 이리 많은 꼬리는 처음 보오" },
          { speaker: "새령", cls: "saeryeong", text: "지금 꼬리 구경할 때예요?!" }
        ], "구미호 꼬리 구경 · 강원도 산길");
        return "fox";
      }

      if (npc.eventKey === "gukbap") {
        // 2) 고갯길 수상한 국밥 — 공짜 국밥은 함정, 원혼귀 무리가 덮친다
        state.bannerText = "🍲 국밥 솥에서 피비린내가 — 원혼귀가 들끓습니다!";
        state.bannerPortrait = "jumo";
        state.bannerTimer = 3.0;
        spawnEffect(npc.x, npc.y, 46, "#ef4444", 76, "이건 국밥이 아니야!", { sparks: 12, life: 0.55 });
        for (let i = 0; i < 3; i++) {
          const mob = spawnEventMob("mangja", npc.x + (i - 1) * 96, npc.y + (i % 2) * 46, "원혼귀", 1.45);
          if (mob) { mob.isGukbapTrap = true; setEnemySpeech(mob, pickRandom(["국물... 마셔...", "한 그릇 더...", "뜨끈한데... 왜 이리 추워..."]), 2.6); }
        }
        startDialogue([
          { speaker: "길가 주모", portrait: "jumo", cls: "npc", text: "나으리들, 공짜로 뜨끈한 국밥 한 그릇 드시고 가세요~" },
          { speaker: "강찬", cls: "", text: "잠깐, 주모... 국물이 왜 피빛이오?" },
          { speaker: "새령", cls: "saeryeong", text: "이건 국밥이 아니라 원혼이 끓는 솥이야! 다들 물러나!" }
        ], "고갯길 수상한 국밥 · 함정");
        return "gukbap";
      }

      if (npc.eventKey === "ssireum") {
        // 3) 씨름 걸어오는 허당 도깨비 — 이기면 숨겨둔 보물을 털어 놓는다
        state.bannerText = "👹 도깨비의 힘겨루기 — 이기면 숨겨둔 보물을 준답니다!";
        state.bannerPortrait = "dokkaebi";
        state.bannerTimer = 3.0;
        state.shake = Math.max(state.shake || 0, 6);
        const dk = spawnEventMob("dokkaebi", npc.x, npc.y, "씨름 도깨비", 2.2);
        if (dk) { dk.isSsireum = true; setEnemySpeech(dk, "나랑 힘겨루기 한 판 이기면 숨겨둔 보물 준다!", 3.4); }
        startDialogue([
          { speaker: "도깨비", portrait: "dokkaebi", cls: "npc", text: "나랑 힘겨루기 한 판 이기면 숨겨둔 보물 준다!" },
          { speaker: "강찬", cls: "", text: "좋다, 방망이 들고 덤비는 놈을 이 몸이 못 이기겠소!" },
          { speaker: "새령", cls: "saeryeong", text: "조심해요! 저 방망이, 아홉 개 꼬리보다 무거워 보이는데!" }
        ], "씨름 걸어오는 허당 도깨비");
        return "ssireum";
      }
      return "none";
    }

    function rescueRewardText(r) {
      const bits = [];
      if (!r) return "감사의 인사";
      if (r.yeop) bits.push(`엽전 +${r.yeop}`);
      if (r.jade) bits.push(`옥반지 +${r.jade}`);
      if (r.silver) bits.push(`은화 +${r.silver}`);
      if (r.potion) bits.push(`탕약 +${r.potion}`);
      return bits.length ? bits.join(" · ") : "감사의 인사";
    }
    function giveRescueReward(r) {
      if (!r) return;
      progress.yeop += r.yeop || 0;
      progress.jade += r.jade || 0;
      progress.silver += r.silver || 0;
      progress.potions += r.potion || 0;
      updateHud();
    }
    // 이름으로 바로 찾는 화자 — 도형 초상화를 쓰던 NPC·몬스터를 아틀라스 얼굴로 바꾼다
    const PORTRAIT_BY_NAME = {
      "그림자 전령": "shadow_crier", "이한": "heukjusulsa",
      "전하": "king", "전하(어명)": "king", "왕": "king", "세자": "prince",
      "아씨": "gyusu", "규수": "gyusu", "어머니": "anak", "소녀": "yakcho_sonyeo",
      "공양주": "sanpa", "의녀": "uinyeo", "피난민": "jumak_ilkkun",
      "쓰러진 하인": "jumak_ilkkun", "쓰러진 보부상": "bobusang", "쓰러진 초부": "namukkun",
      "쓰러진 주민": "bobusang", "포위한 요괴": "eodoksini", "악귀 무리": "eodoksini",
      "산신 호랑이": "baekho", "무당": "mudang", "노승": "seungnim", "구미호": "gumho",
      // [v46] 도깨비 · 필드 이벤트 화자
      "도깨비": "dokkaebi", "씨름 도깨비": "dokkaebi",
      "홀리는 여인": "gumho", "길가 주모": "jumo"
    };
    function portraitKeyFor(speaker) {
      if (!speaker) return null;
      if (PORTRAIT_BY_NAME[speaker]) return PORTRAIT_BY_NAME[speaker];
      for (let i = 0; i < npcs.length; i++) {
        if (npcs[i] && npcs[i].name === speaker && npcs[i].portrait) return npcs[i].portrait;
      }
      return null;
    }
    function npcPortraitById(id) {
      for (let i = 0; i < npcs.length; i++) {
        if (npcs[i] && npcs[i].id === id) return npcs[i].portrait || null;
      }
      return null;
    }
    // 검수용 노출 — 하네스·브라우저 테스트가 배정표를 직접 확인한다
    if (typeof window !== "undefined") {
      window.__v44 = {
        keys: PORTRAIT_KEYS, index: PORTRAIT_INDEX,
        doChief: DO_CHIEF_PORTRAIT, doBoss: DO_BOSS_PORTRAIT, bossIntro: BOSS_INTRO_LINES,
        shadowBoss: SHADOW_BOSS_PORTRAIT,
        townPortraitsRaw: townPortraits, giverPortrait: giverPortrait,
        fieldEnemyPortrait: fieldEnemyPortrait, portraitKeyFor: portraitKeyFor,
        npcPortraitById: npcPortraitById, portraitIdx: portraitIdx,
        ready: () => portraitAtlasReady
      };
    }
    initPortraitAtlas();

    const PORTRAIT_URIS = {
      kangchan: "assets/portraits/kangchan.jpg?v=63.9.1",
      saeryeong: "assets/portraits/saeryeong.jpg?v=63.9.1"
    };
    const portraitWrapEl = document.getElementById("dialogue-portrait-wrap");
    const portraitImgEl = document.getElementById("dialogue-portrait-img");
    const portraitCanvas = document.getElementById("dialogue-portrait");
    const pCtx = portraitCanvas ? portraitCanvas.getContext("2d") : null;

    // [v44] 62종 초상화 아틀라스 — 화자 이름·직업으로 얼굴을 찾아 슬롯에 건다
    const dialogueNpcEl = document.getElementById("dialogue-portrait-npc");

    function drawDialoguePortrait(speaker, cls, explicitKey) {
      const isKc = speaker === "강찬";
      const isSr = speaker === "새령" || cls === "saeryeong";
      const atlasKey = explicitKey || portraitKeyFor(speaker, cls);
      // 검수용 — 이번 대사에 어떤 얼굴이 걸렸는지
      if (typeof window !== "undefined") {
        window.__v44Dlg = { speaker: speaker, cls: cls || "", key: isKc ? "kangchan" : (isSr ? "saeryeong" : atlasKey) };
      }
      if (portraitWrapEl) portraitWrapEl.className = "dialogue-portrait-wrap " + (cls || "");
      if (portraitImgEl) portraitImgEl.style.display = "none";
      if (portraitCanvas) portraitCanvas.style.display = "none";
      if (dialogueNpcEl) dialogueNpcEl.style.display = "none";
      if (isKc || isSr) {
        const key = isKc ? "kangchan" : "saeryeong";
        if (portraitImgEl) {
          portraitImgEl.src = PORTRAIT_URIS[key];
          portraitImgEl.style.display = "block";
          return;
        }
      }
      const atlasIdx = portraitIdx(atlasKey);
      if (atlasIdx >= 0 && dialogueNpcEl) {
        dialogueNpcEl.style.display = "block";
        dialogueNpcEl.style.backgroundPosition = portraitPos(atlasIdx);
        return;
      }
      // 아틀라스에 없는 화자 — 예전 도형 초상화를 그대로 쓴다
      if (!pCtx) return;
      pCtx.clearRect(0, 0, 84, 84);
      if (portraitCanvas) portraitCanvas.style.display = "block";
// NPC / 이한 / 그림자 전령 심플 초상화
      pCtx.fillStyle = speaker === "이한" ? "#7e22ce" : (speaker === "그림자 전령" ? "#312e81" : "#10b981");
      pCtx.beginPath(); pCtx.arc(42, 46, 26, 0, Math.PI * 2); pCtx.fill();
      pCtx.fillStyle = "#fde68a";
      pCtx.beginPath(); pCtx.arc(42, 39, 13, 0, Math.PI * 2); pCtx.fill();
      if (speaker === "그림자 전령" || speaker === "이한") {
        pCtx.fillStyle = "#090d16";
        pCtx.beginPath(); pCtx.moveTo(16, 34); pCtx.lineTo(42, 14); pCtx.lineTo(68, 34); pCtx.closePath(); pCtx.fill();
        pCtx.fillStyle = speaker === "이한" ? "#f43f5e" : "#a855f7";
        pCtx.fillRect(35, 38, 4, 3); pCtx.fillRect(45, 38, 4, 3);
      } else {
        pCtx.fillStyle = "#111827";
        pCtx.fillRect(20, 26, 44, 4);
        pCtx.fillRect(31, 14, 22, 13);
        pCtx.fillStyle = "#1f2937";
        pCtx.fillRect(36, 38, 3, 3); pCtx.fillRect(45, 38, 3, 3);
      }
    }

    function showNextDialogueLine() {
      if (dialogueQueue.length === 0) {
        cutsceneEl.classList.remove("active");
        state.mode = "playing";
        return;
      }
      const item = dialogueQueue.shift();
      speakerNameEl.textContent = item.speaker;
      speakerNameEl.className = "speaker " + (item.cls || "");
      dialogueLineEl.textContent = item.text;
      drawDialoguePortrait(item.speaker, item.cls || "", item.portrait || null);
    }

    cutsceneEl.addEventListener("pointerdown", (e) => {
      if (e.target.id === "btn-skip-talk") return;
      // [v32] 모달·메뉴판 위 터치는 스크롤/버튼이 우선 — preventDefault 금지
      if (e.target.closest && e.target.closest(".full-modal, .menu-panel, .scroll-grid")) return;
      e.preventDefault();
      if (state.mode === "dialogue") showNextDialogueLine();
    });
    document.getElementById("btn-skip-talk").onclick = () => {
      dialogueQueue = [];
      cutsceneEl.classList.remove("active");
      state.mode = "playing";
    };

    // =========================================================================
    // [퀘스트 NPC 상호작용 처리]
    // =========================================================================
    function handleQuestNpcInteract(doIdx) {
      const d = JOSEON_DOS[doIdx];
      const qd = questDefFor(doIdx);          // [v54] 이 마을 의뢰인이 내는 의뢰
      const qState = getDoQuestState(doIdx);
      const giverName = getTownNpcNames(doIdx, currentTownIdx()).quest;

      if (qState.status === "available") {
        qState.status = "active";
        SFX.playCoin();
        updateHud();
        startDialogue([
          { speaker: giverName, cls: "npc", text: `[${qd.title}] — ${qd.desc} (목표 ${qd.goal}건 수습)` },
          { speaker: "새령", cls: "saeryeong", text: "어르신, 걱정 마십시오. 조정의 명을 받들어 반드시 이 고을의 근심을 뿌리 뽑고 돌아오겠습니다. (작게) ...자, 우린 뒤에서 진짜 악귀만 쏙 골라 치자고!" },
          { speaker: "강찬", cls: "", text: "염려 마시오. 착호갑사가 나가 원인을 정리하고 증표를 가져오겠소." }
        ], `${d.name} · 착호갑사 위장 의뢰 수락`);
      } else if (qState.status === "active") {
        if (qState.kills >= qd.goal) {
          qState.status = "completed";
          progress.yeop += qd.reward.yeop;
          progress.jade += qd.reward.jade;
          progress.silver += qd.reward.silver;
          progress.gold += qd.reward.gold;
          SFX.playSkill();
          updateHud();
          saveGame();          // [v38] 의뢰 완료 → 즉시 저장
          startDialogue([
            { speaker: "강찬", cls: "", text: `소동을 일으킨 맹수는 모두 잡았소. 관아에서 확인해 준 [${qd.proofItem || "호랑이 발톱"}]을 보시오. 이제 안심해도 되오.` },
            { speaker: giverName, cls: "npc", text: `오오! 과연 사나운 호랑이 소행이었구려! 착호갑사 나리들 덕분에 마을이 살았소. 약소하지만 사례를 받으시오! (${qd.reward.label})` },
            { speaker: "새령", cls: "saeryeong", text: "백성을 지키는 것이 저희의 본분입니다. 부디 평안히 지내십시오. (...휴, 진지한 척하느라 어깨 뻐근해! 나리, 우리 얼른 다음 동네 가자~)" }
          ], `${d.name} · 위장 증표 납품 완료!`);
        } else {
          startDialogue([
            { speaker: giverName, cls: "npc", text: `아직 밤마다 짐승 소동이 가라앉지 않았소. (${qState.kills}/${qd.goal}) 착호갑사 나리들, 부디 마저 수습해 주시오!` }
          ], `${d.name} · 의뢰 진행 중`);
        }
      } else {
        startDialogue([
          { speaker: giverName, cls: "npc", text: "나리들이 잡아준 호랑이 덕분에 마을이 평온해졌소! 남은 길도 부디 조심하시오." }
        ], `${d.name} · 의뢰 완료`);
      }
    }

    // [v44] 포졸·주모·아이 — 역할별 한마디 (초상화는 npc.portrait)
    const AMBIENT_LINES = {
      guard: ["이 골목은 내가 지킨다. 수상한 자가 보이면 곧 관아에 고하겠네.",
        "밤새 짐승 울음이 잦아들었소. 나리들 덕분이지.",
        "요즘은 밤에 다니지 마시게. 탁한 기운이 골목마다 낮게 깔려 있네."],
      jumo: ["어서 오시게. 뜨끈한 국밥 한 그릇에 막걸리까지 준비돼 있네.",
        "세상이 흉흉해 손님이 뚝 끊겼어. 그래도 나리들 오니 든든하군.",
        "산길에서 돌아오면 꼭 여기 들르게. 따뜻한 국물이 약이야."],
      kid: ["나리들 멋있다! 나도 커서 착호갑사 할 거야!",
        "아저씨, 그 칼 진짜로 요괴 베는 거예요? 헉—",
        "언니, 그 비녀 예뻐요! 저도 저런 거 꽂고 다닐래요."]
    };
    function talkToAmbient(npc) {
      const role = npc.role || "";
      const lines = role.indexOf("주막") >= 0 ? AMBIENT_LINES.jumo
        : (role.indexOf("아이") >= 0 ? AMBIENT_LINES.kid : AMBIENT_LINES.guard);
      const pick = lines[(npc.name || "").length % lines.length];
      SFX.playCoin();
      startDialogue([{ speaker: npc.name, cls: "npc", text: pick }], npc.role || "마을 주민");
    }

    // [v45] 쓰러진 주민 배치 — 도·필드마다 다른 인물, 가끔 두 명
    function fallenPersonasFor(doIdx, stageIdx, count) {
      const out = [];
      const start = (doIdx * 5 + stageIdx * 3) % FALLEN_PERSONAS.length;
      for (let i = 0; i < count; i++) out.push(FALLEN_PERSONAS[(start + i * 3) % FALLEN_PERSONAS.length]);
      return out;
    }
    function addFallenVillagers(doIdx, stageIdx) {
      const seed = doIdx * 10 + stageIdx;
      const count = (seed % 3 === 0) ? 2 : 1;
      // [v51] 적이 처음 서는 자리(620·760·880)와 겹치지 않게 왼쪽 아래·오른쪽으로 비켜 둔다
      const spots = [[560, 432], [1340, 436], [1520, 384], [2140, 404]];   // [v59.1] 압축 띠
      const people = fallenPersonasFor(doIdx, stageIdx, count);
      for (let i = 0; i < count; i++) {
        const spot = spots[(seed + i * 2) % spots.length];
        npcs.push({ id: "fallen", name: people[i].npcName || "쓰러진 주민", role: "상태 살피기",
          x: spot[0], y: spot[1], color: "#64748b",
          portrait: people[i].portrait || FALLEN_PORTRAIT[i % 3], fallen: people[i],
          fallenIdx: fallenIdxFor(people[i].key, doIdx, stageIdx),   // [v62.0] 실사풍 쓰러진 주민 20종
          resScale: (people[i].key === "f_hakdong" ? 0.80 : (people[i].key === "f_sonyeo" ? 0.88 : 1)) });
      }
    }

    // [v45] 쓰러진 주민 상호작용 — 한 번 살펴보면 '생존 사례' 또는 '탁기 감염'로 갈린다.
    //   force 는 검수용("save" | "trap"). 실제 플레이에선 50:50.
    function handleFallenRandom(npc, force) {
      // 고정 구출 NPC·구출 이벤트 대상은 절대 이 랜덤 인카운터로 처리하지 않는다
      if (!npc || npc.id !== "fallen" || npc.isRescueNpc || npc.isFixedQuest) return "skip";
      const p = (npc && npc.fallen) || FALLEN_PERSONAS[0];
      const fKey = `fallen_${state.doIndex}_${state.stageIndex}_${Math.round(npc.x)}_${p.key}`;
      if (progress.fallenSeen[fKey]) {
        startDialogue([{ speaker: "강찬", cls: "", text: "이미 살핀 자리요. 아직 숨이 붙은 이가 있는지 더 둘러보아야 하겠소." }], "쓰러진 주민");
        return "seen";
      }
      progress.fallenSeen[fKey] = true;
      // 살펴본 자리는 사라진다
      npcs = npcs.filter((n) => !(n.id === "fallen" && Math.round(n.x) === Math.round(npc.x) && Math.round(n.y) === Math.round(npc.y)));
      const outcome = force || (Math.random() < 0.5 ? "save" : "trap");

      if (outcome === "save") {
        const r = p.reward || {};
        giveRescueReward(r);
        // 필드 보물상자처럼 장비·경험치도 함께 나온다
        let gear = gearAward(Math.random() < 0.18 ? "elite" : "normal");
        if (!gear && Math.random() < 0.12) gear = gearAward("normal");
        SFX.playCoin();
        updateHud();
        requestSave();
        const bits = rescueRewardText(r);
        spawnEffect(npc.x, npc.y, 58, "#fde047", 26, gear ? `${bits} · ${gear.name}` : bits);
        startDialogue([
          { speaker: p.npcName, portrait: p.portrait, cls: "npc", text: `${p.saved} (${bits}${gear ? ` · ${gear.name} 획득` : ""})` },
          { speaker: "강찬", cls: "", text: "숨이 붙어 다행이오. 이 약과 돈을 챙겨 어서 안전한 마을로 가시오." },
          { speaker: "새령", cls: "saeryeong", text: "겨우 살았네. ...나리, 이런 사람이 한둘이 아닐 텐데, 산길을 다 뒤져 봐야겠어." }
        ], `쓰러진 ${p.npcName} · 사례`);
        return "save";
      }

      // 탁기 감염 — 말을 거는 순간 원혼귀로 돌변해 덤벼든다
      state.bannerText = "⚠ 탁기 감염! 쓰러진 주민이 원혼귀로 돌변했습니다!";
      state.bannerTimer = 2.8;
      spawnEffect(npc.x, npc.y, 52, "#a855f7", 72, "탁기 감염!", { sparks: 12, life: 0.6 });
      state.shake = Math.max(state.shake || 0, 10);
      const mob = spawnEnemy("mangja", npc.x, npc.y, "원혼귀");
      if (mob) {
        mob.isFallenTrap = true;
        mob.hp = mob.maxHp = Math.round(mob.maxHp * 1.45);
        mob.facing = player.x < npc.x ? -1 : 1;
        setEnemySpeech(mob, "크윽... 이미 늦었... 내 몸은 이미...", 2.8);
      }
      startDialogue([
        { speaker: p.npcName, portrait: p.portrait, cls: "npc", text: p.infected },
        { speaker: "강찬", cls: "", text: "물러나 있으시오... 이미 혼이 탁기에 잠식됐소. 편히 보내주는 것 말고는 길이 없구려." },
        { speaker: "새령", cls: "saeryeong", text: "……보내주자. 이 사람 이름만이라도 기억해 두고." }
      ], "탁기 감염 · 원혼귀");
      return "trap";
    }

    const SHADOW_MIDBOSS_SPRITE = "imugi";   // [v30] 이무기 = 밀서 중간보스 전용

    function handleMessengerInteract(doIdx, stageIdx) {
      const key = `${doIdx}_${stageIdx}`;
      const spec = getShadowMissionSpec(doIdx, stageIdx);
      if (!spec) return;
      const ms = getShadowQuestState(key);

      if (ms.status === "available") {
        ms.status = "active";
        SFX.playSkill();
        const d = JOSEON_DOS[doIdx];
        const diffScale = 1 + (stageTierNo(doIdx, stageIdx) - 1) * 0.14;   // [v62.2]
        // [v30] 왕명 밀서 중간보스는 준보스급 이무기 고정
        enemies.push({
          id: Math.random(),
          kind: "boss",
          name: spec.bossName,
          x: Math.min(2650, Math.max(player.x + 360, 1750)),
          y: 700,
          z: 0, vz: 0,
          facing: -1,
          hp: Math.round(280 * diffScale),
          maxHp: Math.round(280 * diffScale),
          speed: 145,
          vx: 0,
          knockdownTimer: 0, hurtTimer: 0, stunTimer: 0,
          attackTelegraph: 0, attackCooldown: 1.15,
          isBoss: true,
          isMiniBoss: true,
          shadowKey: key,
          spriteKind: SHADOW_MIDBOSS_SPRITE,   // [v30] 왕명 밀서 중간보스 = 준보스급 이무기
          isImugiElite: true,
          ghostTint: true,
          speechText: "크크크... 네놈들 눈에는 내가 호랑이로 보이느냐!",
          speechTimer: 2.5
        });
        state.bannerText = `⚠ 왕명 밀서 발동! 중간보스 [${spec.bossName}] 출현!`;
        state.bannerTimer = 2.8;
        state.bannerPortrait = SHADOW_BOSS_PORTRAIT;   // [v44] 밀서 중간보스 얼굴
        startDialogue([
          { speaker: "그림자 전령", cls: "npc", text: `[${spec.title}] — ${spec.desc}` },
          { speaker: "전하(어명)", cls: "royal", portrait: "king", text: "…짐의 밀서를 받들라. 이 고을의 탁기는 짐의 백성을 삼키고 있으니, 착귀갑사는 은밀히 그 원흉을 베어 오라. (봉인된 어명)" },
          { speaker: "새령", cls: "saeryeong", text: `알겠어! 동네 사람들 눈엔 안 띄게 [${spec.bossName}]만 쏙 베고 올게.` },
          { speaker: "강찬", cls: "", text: "저 앞쪽에 탁기가 일렁인다. 놈이 나타났군!" }
        ], `${d.name} ${stageActNo(doIdx, stageIdx)}막 · 왕명 밀서`);   // [v62.2]
      } else if (ms.status === "active") {
        startDialogue([
          { speaker: "그림자 전령", cls: "npc", text: `단장님, 아직 [${spec.bossName}]의 탁기가 남아 있사옵니다. 구역 안쪽을 수색해 비밀리에 토벌해 주시옵소서.` }
        ], "왕명 밀서 진행 중");
      } else if (ms.status === "ready") {
        ms.status = "completed";
        progress.yeop += spec.reward.yeop;
        progress.jade += spec.reward.jade;
        progress.silver += spec.reward.silver;
        SFX.playSkill();
        updateHud();
        startDialogue([
          { speaker: "그림자 전령", cls: "npc", text: `단장님, [${spec.bossName}] 토벌을 확인했사옵니다! 관아 기록엔 호랑이 퇴치로 남기겠사옵니다. 전하께서 내리신 밀명 보상을 받으시옵소서. (${spec.reward.label})` },
          { speaker: "새령", cls: "saeryeong", text: "나이스~ 제대로 해치웠네! 그림자 전령들이 구역마다 숨어 있을 테니 보이는 족족 말 걸어서 보상 챙기자고!" },
          { speaker: "강찬", cls: "", text: "...나이스? 는 무슨 뜻이오?" },
          { speaker: "새령", cls: "saeryeong", text: "어... 아, 그건! 예전 도적단 시절 쓰던 암호야! 별 뜻 없으니 신경 쓰지 마!" },
          { speaker: "강찬", cls: "", text: "......???" }
        ], "왕명 밀서 완료!");
      } else {
        startDialogue([
          { speaker: "그림자 전령", cls: "npc", text: "단장님, 이 구역의 탁기 원흉은 이미 정화되었사옵니다. 다음 고을에서도 그림자 속에서 모시겠사옵니다." }
        ], "밀서 임무 완료");
      }
    }

    // =========================================================================
    // [v37] 장비 40종 · 인벤토리 · 6등급 랜덤옵션 · 경험치 강화(파괴 없음)
    //   · 1도(전라도)~10도(함경북도)까지 도마다 검(강찬)·쌍검(새령)·방어구·악세 4종
    //   · 등급: 일반 → 고급 → 희귀 → 영웅 → 전설 → 신화 (등급마다 랜덤 옵션 0~4개)
    //   · 강화: 경험치를 먹여 +1~+15. 실패해도 장비는 절대 깨지지 않고 경험치만 사라진다
    // =========================================================================
