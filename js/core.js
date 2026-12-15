/* =========================================================================
 * 착귀갑사-연  js/core.js
 * 캔버스/2D 문맥·전역 상태(state·player)·전투 속도 상수
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (71개) ---
   CHAR_S, HERO_MUL, HERO_S, HERO_ANIM_SCALE, ATK_ANIMS, heroAnimScale
   HERO_SHEETS, HERO_FRAME_SCALE, heroFrameScale, heroScaleOf, DEPTH_Q, depthQuant
   CHAR_SPRITE_TUNE, CHAR_TUNE_IDLE, charTuneRow, charTuneScale, charTuneFoot, charTuneFlip
   warmDepthQ, HIT_S, FX_S, canvas, ctx, state
   player, enemies, drops, projectiles, enemyShots, effects
   props, npcs, portals, CHARGE_THRESHOLD, CHARGE_RADIUS, CHARGE_CRESCENT_VX
   CHARGE_CRESCENT_LIFE, SPEED_SCALE_V36, s36, ATTACK_CANCEL_PROGRESS, COMBO_BUFFER, COMBO_HOLD
   PLAYER_HIT_PROGRESS, ENEMY_TELE_MELEE, ENEMY_TELE_RANGED, ENEMY_SPECIAL_WINDUP, ENEMY_CD_ATTACK, HITSTOP_LIGHT
   HITSTOP_HEAVY, HITSTOP_MAX, HITSTOP_GUARD, MOVE_STOP_TIME, MOVE_STOP_SNAP
   ATK_WARP_WINDUP, ATK_WARP_SWING, attackTimingProgress
   PLAYER_WALK_SCALE, ENEMY_MOVE_SCALE, RUN_MULT, RUN_ANIM_MUL, RUN_TAP_WINDOW
   JOY_RUN_PUSH, JOY_DEADZONE, CMD_WINDOW, CMD_ART_CD, PARRY_WINDOW, PARRY_INVULN
   PARRY_RADIUS, GRAD_CACHE, cachedGrad
   ------------------------------------ */
    const CHAR_S = 1.5;
    // [v60.0] 주인공(강찬·새령)만 두 단계 더 — 사용자 요청 1.35~1.40배(가운데 1.375).
    //   몬스터·NPC는 v59 그대로(1.5배). 임꺽정 벨트스크롤처럼 주인공이 화면을 채운다.
    const HERO_MUL = 1.375;
    const HERO_S = CHAR_S * HERO_MUL;        // 2.0625배
    // [v61.2] 🏃 시트·동작별 보정 배율 — v61.1 은 알파 바운딩박스의 '총 키'만 맞췄다.
    //   그랬더니 달리기 컷은 몸을 숙인 만큼 총 키가 짧게 나와, 키를 맞추려고 1.03~1.05 로 키우는
    //   바람에 머리·어깨·상체가 서기보다 20~30% 크게 보였다("새령 달리기 덩치가 크다").
    //   실측(새령 시트): 서기 22번 머리(정수리~턱) 23px · 달리기 8~15번 머리 28~29px → 달리기 그림이 1.25배 크다.
    //                    강찬 시트: 서기 0번 머리 20px · 달리기 16~23번 머리 22px → 1.10배.
    //   → 총 키가 아니라 '머리 크기'를 서기에 맞춘다. 달리기 배율 = 서기 배율 ÷ (머리 비율).
    //     새령 1.050 → 0.900(머리 비율 1.17), 강찬 1.030 → 0.920(1.12).
    //   → 달리기는 몸을 숙인 자세라 화면 키가 서기의 86% 정도로 나오는 것이 정상이다(자세 차이).
    //   좌우·걷기 값은 v61.1 그대로 — 좌우 서기 키 차 0.0%, 걷기 오차 0.9% 로 이미 맞다.
    // [v62.0] 🗡️ 새령은 공격·스킬 컷도 서기 체격에 맞춰 살짝 줄인다 — 베기·회전 컷에서 몸이 커 보였다.
    //   달리기는 0.900 → 0.860 (한 번 더 낮춤), 공격·스킬·점프공격은 0.910.
    //   강찬은 공격 컷이 원래 서기와 같아 그대로 둔다(atk 1.000).
    const HERO_ANIM_SCALE = {
      // [v63.2] 회피 6컷 — 그림체 머리가 대기보다 커서 0.82 로 낮춘다(대기와 체격 일치)
      kc_dodge:    { idle: 0.840, walk: 0.840, run: 0.840, atk: 0.840, dodge: 0.840 },
      sr_dodge:    { idle: 0.840, walk: 0.840, run: 0.840, atk: 0.840, dodge: 0.840 },
      kangchan:    { idle: 1.000, walk: 1.019, run: 0.920, atk: 1.000 },
      kangchan_l:  { idle: 0.909, walk: 0.995, run: 0.920, atk: 1.000 },
      saeryeong:   { idle: 1.000, walk: 0.972, run: 0.860, atk: 0.910 },
      saeryeong_l: { idle: 1.000, walk: 0.972, run: 0.860, atk: 0.910 }
    };
    // 공격·스킬 동작 이름 — 이 프레임들은 atk 배율로 굽는다
    const ATK_ANIMS = ["attack1", "attack2", "attack3", "attack4", "skill1", "skill2",
      "pinThrow", "backstab", "counterStance", "jumpAttack", "jumpAttack_up", "jumpAttack_apex", "jumpAttack_down"];
    function heroAnimScale(sheetKey, animKey) {
      const row = HERO_ANIM_SCALE[sheetKey];
      if (!row) return 1;
      if (ATK_ANIMS.indexOf(animKey) >= 0) return (row.atk != null) ? row.atk : 1;   // [v62.0] 공격·스킬
      return (row[animKey] != null) ? row[animKey] : 1;
    }
    // [v61.2] 프레임 → 그 프레임을 쓰는 동작(서기/걷기/달리기) 배율. 한 번만 계산해 캐시한다.
    //   굽는 단계에서 프레임마다 이 배율로 구우므로, 그릴 때는 다시 늘리고 줄일 필요가 없다(이중 리샘플 0).
    const HERO_SHEETS = { kangchan: 1, kangchan_l: 1, kangchan_cast: 1, saeryeong: 1, saeryeong_l: 1,
      kc_dodge: 1, sr_dodge: 1 };   // [v63.1] 회피 시트도 주인공 몸집(HERO_S)으로 굽는다
    const HERO_FRAME_SCALE = new Map();      // 시트키 → { 프레임번호: 굽는배율 }
    function heroFrameScale(sheetKey, cfg, frameIdx) {
      if (!HERO_SHEETS[sheetKey] || !cfg) return HERO_S;
      let row = HERO_FRAME_SCALE.get(sheetKey);
      if (!row) {
        row = {};
        const anims = cfg.anims || {};
        // [v63.8] 🎛️ CHAR_SPRITE_TUNE — 동작별 손잡이(scale)를 **굽는 배율 안에 한 번만** 곱한다.
        //   그리기 단계에서 또 곱하면 이중 리샘플(v63.3 에서 없앤 뿌염)이 돌아온다.
        // 우선순위: 서기 → 걷기 → 달리기 (한 프레임이 여러 동작에 쓰이면 앞의 것)
        ["idle", "walk", "run"].forEach((a) => {
          const an = anims[a];
          if (!an) return;
          const s = HERO_S * heroAnimScale(sheetKey, a) * charTuneScale(sheetKey, tuneKeyOf(sheetKey, a));
          (an.indices || []).forEach((i) => { if (!(i in row)) row[i] = s; });
        });
        // [v62.0] 공격·스킬 프레임도 서기 체격에 맞춘 배율로 굽는다
        const atkS = HERO_S * ((HERO_ANIM_SCALE[sheetKey] && HERO_ANIM_SCALE[sheetKey].atk != null)
          ? HERO_ANIM_SCALE[sheetKey].atk : 1);
        ATK_ANIMS.forEach((a) => {
          const an = anims[a];
          if (!an) return;
          const s = atkS * charTuneScale(sheetKey, tuneKeyOf(sheetKey, a));
          (an.indices || []).forEach((i) => { if (!(i in row)) row[i] = s; });
        });
        // [v63.2] 회피 컷(0~5)은 회피 배율로 굽는다 — idle 목록에 없는 1~5번 컷도 같은 배율
        const dn = anims.dodge;
        if (dn) {
          const ds = HERO_S * ((HERO_ANIM_SCALE[sheetKey] && HERO_ANIM_SCALE[sheetKey].dodge != null)
            ? HERO_ANIM_SCALE[sheetKey].dodge : 1) * charTuneScale(sheetKey, tuneKeyOf(sheetKey, "dodge"));
          (dn.indices || []).forEach((i) => { if (!(i in row)) row[i] = ds; });
        }
        Object.keys(anims).forEach((a) => {
          const s = HERO_S * charTuneScale(sheetKey, tuneKeyOf(sheetKey, a));
          (anims[a].indices || []).forEach((i) => { if (!(i in row)) row[i] = s; });
        });
        HERO_FRAME_SCALE.set(sheetKey, row);
      }
      return row[frameIdx] || HERO_S;
    }
    function heroScaleOf(sheetKey, cfg, dq) {
      const fn = function (i) { return heroFrameScale(sheetKey, cfg, i); };
      fn.dq = (typeof dq === "number" && dq > 0) ? dq : 1;     // [v63.3] 이 벌을 구운 원근 눈금
      return fn;
    }
    // ═══════════════════════════════════════════════════════════════════════
    // [v63.8] 🎛️ 캐릭터 스프라이트 튜닝표 — 시트 × 동작별 { scale, footY, flipX }
    //   지금까지 배율은 HERO_ANIM_SCALE(동작별) · HERO_FRAME_SCALE(프레임별 굽기) ·
    //   enemySpriteScale(적) 세 곳에 흩어져 있었다. v63.8 부터 이 표가 **추가 손잡이 하나**이고,
    //   기존 배율에 곱해져 굽는 값 안에서 한 번만 반영된다(따라서 이중 스케일이 생기지 않는다).
    //   · scale : 기존 배율에 곱하는 값 (1 = 손대지 않음, 0.5~2.0 권장)
    //   · footY : 발바닥 기준선을 위(-)/아래(+)로 미는 화면 픽셀 — 그리기 단계에서만 적용
    //   · flipX : 그 시트·동작을 좌우 뒤집어 그린다 (facing 과 XOR)
    //   DEV 모드의 🎛️ 튜닝 패널이 이 표를 고치고 JSON 으로 복사한다.
    //   ※ 빈 표가 기본값이다 — 여기에 값을 넣으면 그 시트·동작만큼 그림이 바뀐다.
    // ═══════════════════════════════════════════════════════════════════════
    const CHAR_SPRITE_TUNE = {
      // 예) kangchan: { run: { scale: 1.02, footY: -1, flipX: false },   // 달리기만 살짝 키우고 1px 올림
      //                 "*":   { scale: 1.00, footY: 0,  flipX: false } }  // 그 시트 기본값
    };
    const CHAR_TUNE_IDLE = { scale: 1, footY: 0, flipX: false };
    // 시트키 + 동작키 → 그 줄(없으면 시트 기본값 "*", 그것도 없으면 null)
    function charTuneRow(key, animKey) {
      const row = CHAR_SPRITE_TUNE[key];
      if (!row) return null;
      return (animKey && row[animKey]) || row["*"] || null;
    }
    // [v63.8] 시전 시트(kangchan_cast)는 4컷이 idle·castSeal·skill1·skill2 에 겹쳐 있어
    //   동작별로 나누면 한 칸이 먼저 잡은 줄을 따라간다. 이 시트만 시트 전체 값("*")으로 튜닝한다.
    function tuneKeyOf(sheetKey, animKey) {
      return (sheetKey === "kangchan_cast") ? "*" : animKey;
    }
    function charTuneScale(key, animKey) {
      const r = charTuneRow(key, animKey);
      const v = r && r.scale;
      return (typeof v === "number" && isFinite(v) && v > 0.05) ? v : 1;
    }
    function charTuneFoot(key, animKey) {
      const r = charTuneRow(key, animKey);
      const v = r && r.footY;
      return (typeof v === "number" && isFinite(v)) ? v : 0;
    }
    function charTuneFlip(key, animKey) {
      const r = charTuneRow(key, animKey);
      return !!(r && r.flipX);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // [v63.3] 🔎 원근을 '굽기 배율'에 넣는다 — 뿌옇게 보이던 진짜 원인 제거
    //   v62.1 에서 필드에도 Y축 원근(0.48~1.06)이 들어왔지만 굽기는 HERO_S 고정이었다.
    //   그래서 그릴 때마다 ctx.scale(원근) 으로 한 번 더 늘리고 줄였고, 바이리니어가 한 번 더
    //   먹으면서 v61.2 에서 되살려 둔(unsharp) 경계가 매 프레임 다시 번졌다
    //   → 사용자 "다시본론 케릭터가 뿌옇게변했어".
    //   이제 원근을 굽는 배율에 곱해 '최종 크기 그대로' 구운 뒤 1:1 로 찍는다(리샘플 0).
    //   원근은 1% 눈금으로 양자화한다 — 눈금 사이 크기 차이는 키 231px 에서 최대 2.3px 라
    //   걸어 다닐 때도 눈에 띄지 않고, 캐시가 무한히 늘지 않는다.
    const DEPTH_Q = 100;                       // 1/100 = 1% 눈금
    function depthQuant(d) {
      const v = (typeof d === "number" && isFinite(d) && d > 0) ? d : 1;
      const q = Math.round(v * DEPTH_Q) / DEPTH_Q;
      return q < 0.40 ? 0.40 : (q > 1.20 ? 1.20 : q);
    }
    // 예열 큐가 굽는 눈금 — 지금 서 있는 자리의 원근
    function warmDepthQ() {
      try {
        if (typeof state === "undefined" || !state || !state.zoneType) return 1;
        return depthQuant(zoneDepth(player.y));
      } catch (_) { return 1; }
    }
    // 몸집이 1.5배가 된 만큼 타격 사거리·접근 거리·판정 높이도 넓힌다
    //   (1.5배 전부 넓히면 난이도가 확 달라져서 1.35배로 절충)
    // [v60.0] 커진 몸집(1.375배)만큼 칼끝·주먹이 닿는 자리도 앞으로 — 1.35 → 1.75
    const HIT_S = 1.75;
    // 근접 참격·충격 이펙트도 같은 비율로 — 칼이 몸 밖에서 허공을 베지 않게
    // [v60.0] 참격·충격 이펙트도 커진 몸에 맞춰 1.3 → 1.7
    const FX_S = 1.7;

    const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d");

    const state = {
      mode: "title", // title | playing | dialogue
      doIndex: 0,
      zoneType: "town",
      stageIndex: 0,
      lastPlaceName: null,
      mapSelectedDo: 0,
      cameraX: 0,
      cameraY: 5,               // [v59.1] 지평선 46% 고정값(576 화면)으로 시작
      hitstop: 0,
      shake: 0,
      comboHits: 0,
      comboTimer: 0,
      hudDirty: false,
      lastSfxMs: 0,
      bannerTimer: 0,
      bannerText: "",
      bannerPortrait: null,     // [v44] 배너 왼쪽 초상화 키
      activeChar: "kangchan",
      hp: 150,
      maxHp: 150,
      spGauge: 2.0,
      animTime: 0,
      respawnTimer: 0,
      nearbyInteract: null,
      sealNode: null,
      lightPillar: null,
      respawnTimer: 0,
      pathShape: 0
    };

    const player = {
      x: 340, y: 400, z: 0, vz: 0,       // [v59.1] 압축 바닥 띠
      facing: 1, isMoving: false,
      comboStep: 0, comboWindow: 0,
      attackTimer: 0, attackMaxTimer: 0.286,   // [v36] 기본 모션도 30% 길게
      attackKind: null, hitApplied: false,
      counterStanceTimer: 0, invulnTimer: 0, hurtTimer: 0,
      skillActiveTimer: 0,
      skillId: null,
      skillColor: "#fbbf24",
      skillAuraScale: 1.0,
      castTimer: 0,           // [v42] 이기어검술 '주문 외우기' 시전 타이머
      landTimer: 0,           // [v58.6] 착지 자세를 보여 주는 남은 시간(초)
      landKick: false,        // [v58.7] 이 착지가 점프 발차기 착지인가(앉는 컷)
      kickAir: false,         // [v58.7] 점프 발차기를 공중에서 질렀는가
      isCharging: false,      // [v25] 공격 버튼을 누르고 있는 동안 기 모으기
      chargeTime: 0,          // [v25] 모은 시간(초)
      bufferLight: 0,         // [v35] 모션 중 눌린 공격을 담아 두는 입력 버퍼(초)
      bufferHeavy: 0,         // [v35] 모션 중 눌린 특수를 담아 두는 입력 버퍼(초)
      bufferHeavyKind: null,  // [v35] 버퍼에 담긴 특수의 종류(박치기/다리걸기/점프 발차기)
      hitstop: 0,             // [v35] 때리거나 맞을 때 몸·모션이 아주 짧게 멈추는 히트스톱(초)
      hitstopUntil: 0,        // [v63.9] 히트스톱 중복 적용 가드 — 이 시각(state.animTime) 전에는 다시 걸지 않는다
      moveVx: 0,              // [v63.9] 이동 속도(px/s) — 방향을 떼면 이 값이 짧게 줄며 감속한다
      moveVy: 0,
      moveStopRate: 0,        // [v63.9] 감속 마찰(px/s²) — 입력을 뗀 순간 속도 / MOVE_STOP_TIME
      knockdownTimer: 0,      // [v34] 강한 일격에 넘어져 9행 모션(피격→넘어짐→기상)을 재생
      knockdownCd: 0,         // [v34] 넉다운 연속 발생 방지 쿨타임
      knockVx: 0,             // [v34] 넘어질 때 밀려나는 속도
      dashTime: 0,            // [v34] 박치기 돌진·다리걸기 전진 시간
      dashVx: 0,              // [v34] 박치기 돌진·다리걸기 전진 속도
      parryTimer: 0,          // [v36] 강찬 반격 태세 남은 시간(초)
      parryFlashTimer: 0,     // [v36] 반격 성공 섬광 표시 시간(초)
      parryCd: 0,             // [v36] 반격 태세 재사용 대기
      cmdCd: {},              // [v36] 커맨드 무공별 재사용 대기(초)
      isRunning: false,       // [v36] 달리기 상태
      runDir: 0,              // [v36] 달리기 방향(-1/1) — →→ 또는 조이스틱 끝까지 밀기
      runJoy: false,          // [v36] 달리기가 '조이스틱 끝까지 밀기'로 걸렸는지
      dustAcc: 0,             // [v36] 달리기 흙먼지 생성 누적 시간
      dust: [],               // [v36] 달리기 흙먼지 파티클
      afterimages: [],
      // [v63.1] 🌀 회피 — 0.30초 대시 + 0.35초 무적, 쿨 1.5초
      dodgeTimer: 0,
      dodgeCd: 0,
      dodgeVx: 0
    };

    let enemies = [];
    let drops = [];
    let projectiles = [];
    let enemyShots = [];
    let effects = [];
    let props = [];
    let npcs = [];
    let portals = [];

    // =========================================================================
    // [v25] 공격 모으기(차지) — 0.38초 이상 모으면 캐릭터별 필살 차지 공격
    // =========================================================================
    const CHARGE_THRESHOLD = 0.38;          // 이 시간 이상 모으면 차지 공격 발동
    const CHARGE_RADIUS = 500;              // 새령 차지: 게임상 10m(500px) 이내 적 탐색
    const CHARGE_CRESCENT_VX = 760;         // 강찬 차지 반달 검기 속도
    const CHARGE_CRESCENT_LIFE = 0.66;      // 760 * 0.66 ≈ 501px = 게임상 10m

    // =========================================================================
    // [v36] 공속 30% 추가 감속 — 플레이어·적의 모션/쿨다운/선딜을 한 번 더 늦춘다
    // =========================================================================
    const SPEED_SCALE_V36 = 1.3;
    const s36 = (v) => v * SPEED_SCALE_V36;   // 초 단위 시간에 감속 배율을 곱하는 헬퍼

    // =========================================================================
    // [v35] 리버시티 걸즈식 묵직한 공속 — 모션 길이를 1.5배로 늘리고 입력은 버퍼로 이어 받는다
    // =========================================================================
    const ATTACK_CANCEL_PROGRESS = 0.55;   // 모션의 55%(타격이 끝난 뒤)부터 다음 타를 이어 칠 수 있다
    const COMBO_BUFFER = s36(0.34);        // [v36] 0.44초 — 모션 중 눌린 입력을 담아 두는 시간
    const COMBO_HOLD = s36(0.9);           // [v36] 1.17초 — 콤보 입력 유효 시간(연타 창)
    // 타별 '맞는 순간'의 모션 진행도 — 늘어난 모션에서도 손끝·발끝이 닿는 지점
    const PLAYER_HIT_PROGRESS = {
      kc1: 0.32, kc2: 0.36, kc3: 0.28, kc4: 0.40,
      kc_headbutt_kick: 0.20, kc_sweep: 0.30, kc_air: 0.34, kc_air_kick: 0.40,
      sr1: 0.28, sr2: 0.28, sr3: 0.26, sr4: 0.36, sr_air: 0.30,
      kc_charge: 0.30, sr_charge: 0.30,
      kc_run: 0.34, sr_run: 0.32,          // [v36] 달리기 대시 공격
      cmd_dash: 0.30, cmd_launch: 0.32, cmd_ultimate: 0.30
    };
    // 적 예비동작·후딜 — 모션을 보고 점프·다리걸기·박치기로 대응할 수 있게 1.45~1.5배 늦춘다
    // [v36] 한 번 더 30% 늦춤 — 근접 0.88초 · 원거리 1.04초 · 술식 1.63초
    const ENEMY_TELE_MELEE = s36(0.68);
    const ENEMY_TELE_RANGED = s36(0.80);
    const ENEMY_SPECIAL_WINDUP = s36(1.25);
    const ENEMY_CD_ATTACK = { boss: s36(1.65), ranged: s36(2.85), melee: s36(2.25) };
    // [v63.9] 적중 히트스톱 — 약타 45ms · 강타·발차기·박치기 60ms (기본 50ms 대)
    //   v35 는 35ms/65ms 였다. 다단히트·다수 적중이 겹쳐도 화면이 멈추지 않게
    //   한 번에 거는 길이에 상한(HITSTOP_MAX)을, 같은 대상에 다시 거는 간격에 가드(HITSTOP_GUARD)를 둔다.
    const HITSTOP_LIGHT = 0.045;
    const HITSTOP_HEAVY = 0.060;
    const HITSTOP_MAX = 0.075;        // 한 번에 걸리는 최대 길이(초)
    const HITSTOP_GUARD = 0.055;      // 같은 대상에 히트스톱이 다시 걸리기까지의 최소 간격(초)
    // [v63.9] 이동 감속 마찰 — 방향 입력을 뗀 뒤 약 0.09초 동안 남은 속도가 줄며 멈춘다
    //   뗀 순간의 속도에 맞춰 '일정한 감속도'(속도 / MOVE_STOP_TIME)를 쓰기 때문에,
    //   걷기든 달리기든 멈추는 시간은 같고 미끄러지는 거리는 걷기 4px · 달리기 5px 안쪽이다.
    //   (벽·계단·블록 박스에서는 감속 스텝도 걷기와 같은 보정을 탄다)
    const MOVE_STOP_TIME = 0.09;      // 감속이 끝나기까지의 시간(초)
    const MOVE_STOP_SNAP = 6;         // 이 속도(px/s) 아래로 내려오면 0 으로 끊는다
    // [v63.9] 공격 프레임 타이밍 대비 — 선딜은 묵직하게(느리게), 휘두름은 빠르게 통과
    const ATK_WARP_WINDUP = 1.45;     // 선딜 구간 곡선(>1 이면 앞쪽 프레임이 오래 머문다)
    const ATK_WARP_SWING = 0.85;      // 휘두름 구간 곡선(<1 이면 타격 뒤 프레임이 빨리 지나간다)

    // [v63.9] 공격 모션 진행도 q(0~1) → 화면 프레임 진행도.
    //   타격 시점 hitAt 은 두 곡선이 만나는 꼭짓점이라, 판정이 터지는 순간의 컷은 v63.8 과 똑같다.
    function attackTimingProgress(q, hitAt) {
      const a = Math.max(0.02, Math.min(0.98, Number(hitAt) || 0.30));
      const t = Math.max(0, Math.min(1, Number(q) || 0));
      if (t <= a) return a * Math.pow(t / a, ATK_WARP_WINDUP);
      return a + (1 - a) * Math.pow((t - a) / (1 - a), ATK_WARP_SWING);
    }

    // =========================================================================
    // [v36] 걷기·달리기 · 반격기 · 커맨드 무공 상수
    // =========================================================================
    const PLAYER_WALK_SCALE = 0.82;        // 기본 이동(걷기)을 0.82배로 — 묵직한 걸음
    const ENEMY_MOVE_SCALE = 0.82;         // 적 이동도 같은 비율로 무겁게
    const RUN_MULT = 1.18;                 // [v45] 달리기를 걷기의 1.18배로 — 종종걸음 대신 성큼성큼
    const RUN_ANIM_MUL = 0.74;             // [v55] 달리기 다리 프레임 배율 (1.02 → 0.74, 27% 감속)
    const RUN_TAP_WINDOW = 0.35;           // 같은 방향 두 번(→→)을 달리기로 인정하는 시간
    const JOY_RUN_PUSH = 0.82;             // 조이스틱을 82% 이상 밀면 달리기
    const JOY_DEADZONE = 0.30;             // 조이스틱 중심 데드존 → 중립
    const CMD_WINDOW = 0.45;               // 커맨드 각 단계 입력 간격 (모바일 스윕 여유)
    const CMD_ART_CD = 1.1;                // 커맨드 무공 재사용 대기(초)
    const PARRY_WINDOW = 0.52;             // 강찬 반격 태세 유지 시간(초)
    const PARRY_INVULN = 0.85;             // 반격 성공 뒤 무적 시간(초)
    const PARRY_RADIUS = 210;              // 반격 역습 베기 사거리(px)

    // [v25] 매 프레임 그라디언트 생성 제거 — 한 번 만들어 캐시하고 재사용한다
    const GRAD_CACHE = {};
    function cachedGrad(key, make) {
      let g = GRAD_CACHE[key];
      if (!g) { g = make(); GRAD_CACHE[key] = g; }
      return g;
    }

    // =========================================================================
    // [대화창 컨트롤]
    // =========================================================================
