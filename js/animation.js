/* =========================================================================
 * 착귀갑사-연  js/animation.js
 * 모션 키·스킬 연출 정의(SKILL_MOTION/FX)·부드러운 애니 선택
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (12개) ---
   motionStartTime, lastMotionSignature, lastRenderedFrameIdx, SKILL_MOTION, SKILL_FX, SKILL_SPRITE_FX
   CHARGE_BARRIER_FX, AWAKEN_FX, JUMP_APEX_BAND, jumpPhase, comboTauntWord, getSmoothAnimKey
   ------------------------------------ */
    let motionStartTime = 0;
    let lastMotionSignature = "";
    let lastRenderedFrameIdx = 0;

    // =========================================================================
    // [v25] 필살기별 고유 모션 — 스킬마다 아틀라스의 다른 행/프레임을 재생한다
    //   행0 걷기·대기 / 행1 고속 연격 / 행2 발차기·비녀(배후) / 행3 도약 내려찍기 / 행6 오의
    // =========================================================================
    const SKILL_MOTION = {
      // [v35] 스킬 모션도 fps를 1.4~1.5배 낮춰 한 동작이 또렷하게 보이도록 (묵직한 손맛)
      // [v58.5] 강찬 — 새 시트 9행: 1 대기 · 2 걷기 · 3 달리기 · 4 점프 · 5 점프 발차기
      //   6 공격1(발도 횡베기) · 7 공격2(내려치기) · 8 공격3(회전 하이킥) · 9 피격·기상
      kc_a1:  { row: 5, frames: [40, 41, 42],                fps: 10, fx: "headbutt" },   // [v63.10.2.1] 43 제외(작은 컷)
      kc_a6:  { row: 7, frames: [57, 58, 59],                 fps: 11, fx: "chainKick" },
      kc_a2:  { row: 7, frames: [56, 57, 58],                 fps: 9, fx: "legSweep" },
      kc_a4:  { row: 7, frames: [56, 57, 58, 59],             fps: 10, fx: "whirlKick" },
      kc_a3:  { row: 5, frames: [40, 41, 42],                 fps: 10, fx: "drawSlash" },
      kc_a5:  { row: 6, frames: [48, 49, 50, 51],             fps: 8, fx: "tigerRoar" },
      kc_a7:  { row: 3, frames: [24, 25, 26, 27],             fps: 10, fx: "mantleSlam" },
      kc_a8:  { row: 5, frames: [41, 42],                     fps: 10, fx: "beastCharge" },   // [v63.10.2.1] 43 제외
      kc_a9:  { row: 6, frames: [49, 50, 51],                 fps: 8, fx: "crossWave" },
      kc_a10: { row: 7, frames: [56, 58, 59],                 fps: 7, fx: "tigerDescend" },
      kc_charge: { row: 5, frames: [40],                      fps: 12, fx: "crescent" },   // [v63.10.2.1] 43 제외(차지 자세가 작은 컷으로 끝나던 원인)
      // [v58.9] 새 시트 — 2 공격1(교차 X베기) · 3 공격2(회오리) · 4 공격3(도약 덤블링 내려찍기) · 5 공격4(돌진 찔러베기)
      sr_a1:  { row: 2, frames: [16, 17, 18, 19, 20],     fps: 12, fx: "xFlash" },
      sr_a4:  { row: 3, frames: [24, 25, 26, 27, 28, 29], fps: 10, fx: "robeWhirl" },
      sr_a2:  { row: 5, frames: [40, 41, 42, 43],         fps: 9, fx: "pinFan" },
      sr_a5:  { row: 2, frames: [17, 18, 19, 20],         fps: 11, fx: "cloneFlurry" },
      sr_a3:  { row: 5, frames: [40, 41, 42],             fps: 10, fx: "shadowStab" },
      sr_a6:  { row: 3, frames: [25, 26, 27],             fps: 9, fx: "sealArray" },
      sr_a7:  { row: 4, frames: [33, 34, 35],             fps: 10, fx: "diveKill" },
      sr_a8:  { row: 2, frames: [19, 20, 21],             fps: 11, fx: "moonFang" },
      sr_a9:  { row: 3, frames: [26, 27, 28, 29],         fps: 10, fx: "kaleido" },
      sr_a10: { row: 4, frames: [32, 33, 34, 35, 36, 37], fps: 11, fx: "annihilation" },
      sr_charge: { row: 5, frames: [40, 41, 42],          fps: 12, fx: "backstabCharge" }
    };

    // 스킬마다 다른 이펙트 모양·색 (같은 행을 쓰는 스킬도 화면에서는 다르게 보인다)
    const SKILL_FX = {
      headbutt:     { shape: "burst",  color: "#fb923c", rings: 2, size: 1.00 },
      chainKick:    { shape: "burst",  color: "#ef4444", rings: 3, size: 0.90 },
      legSweep:     { shape: "sweep",  color: "#facc15", rings: 1, size: 1.15 },
      whirlKick:    { shape: "sweep",  color: "#38bdf8", rings: 2, size: 1.00 },
      drawSlash:    { shape: "arc",    color: "#f8fafc", rings: 1, size: 1.30 },
      tigerRoar:    { shape: "wave",   color: "#f59e0b", rings: 3, size: 1.10 },
      mantleSlam:   { shape: "slam",   color: "#a855f7", rings: 2, size: 1.00 },
      beastCharge:  { shape: "dash",   color: "#fbbf24", rings: 1, size: 1.20 },
      crossWave:    { shape: "cross",  color: "#f43f5e", rings: 2, size: 1.25 },
      tigerDescend: { shape: "wave",   color: "#fde047", rings: 4, size: 1.35 },
      crescent:     { shape: "arc",    color: "#fde047", rings: 1, size: 1.50 },
      xFlash:       { shape: "cross",  color: "#22d3ee", rings: 1, size: 1.05 },
      robeWhirl:    { shape: "sweep",  color: "#fbbf24", rings: 2, size: 1.00 },
      pinFan:       { shape: "fan",    color: "#f472b6", rings: 1, size: 1.10 },
      cloneFlurry:  { shape: "dash",   color: "#38bdf8", rings: 2, size: 1.00 },
      shadowStab:   { shape: "stab",   color: "#818cf8", rings: 1, size: 1.10 },
      sealArray:    { shape: "array",  color: "#e879f9", rings: 2, size: 1.15 },
      diveKill:     { shape: "dive",   color: "#f43f5e", rings: 2, size: 1.20 },
      moonFang:     { shape: "arc",    color: "#67e8f9", rings: 3, size: 1.10 },
      kaleido:      { shape: "array",  color: "#c084fc", rings: 3, size: 1.30 },
      annihilation: { shape: "cross",  color: "#f472b6", rings: 4, size: 1.40 },
      backstabCharge: { shape: "stab", color: "#c084fc", rings: 2, size: 1.30 }
    };

    // =========================================================================
    // [v29] 스킬별 5프레임 스프라이트 이펙트 매핑
    //   강찬: 검기 참격 / 투기 오라 / 지면 파쇄 / 수호 결계 / 뇌전 폭발
    //   새령: 조령 깃털 참격 / 새령 돌풍 / 신조 강림 / 우림 결계 / 군조 비상
    // =========================================================================
    // =========================================================================
    // [v30] 스킬 → 이펙트 배치
    //   at:"self"  = 캐릭터 중심 → 뒤 레이어·발밑(몸을 절대 가리지 않음)
    //   at:"front" = 전방 타격 지점(적 쪽)에 작게
    //   검기(발도·십자·반달·비연)는 코드 궤적(effects.slash)이 주인공이고 시트는 보조
    // =========================================================================
    const SKILL_SPRITE_FX = {
      // [v31] v30보다 한 단계 크게 — 폰 화면에서도 확실히 보이도록 (base 0.62 곱해짐)
      //   검기 계열은 시트 0행의 칸을 골라 쓴다: 0 대각 · 1 올려 · 2 반달 · 3 십자 · 4 쌍십자 · 5 잔광
      // ── 강찬
      kc_a1:  { key: "impact",      at: "front", scale: 0.82 },   // 철두박치기
      kc_a2:  { key: "impact",      at: "front", scale: 0.74 },   // 하단 다리걸기
      kc_a3:  { key: "slashArc",    at: "front", scale: 1.15, frame: 1 },   // 환도 발도
      kc_a4:  { key: "spiralBurst", at: "self",  scale: 1.02 },   // 선풍 회전차기
      kc_a5:  { key: "spiralBurst", at: "self",  scale: 1.12 },   // 호랑이 포효파
      kc_a6:  { key: "impact",      at: "front", scale: 0.68 },   // 병두 급소타
      kc_a7:  { key: "impact",      at: "front", scale: 0.94 },   // 강습찍기
      kc_a8:  { key: "spiralBurst", at: "self",  scale: 1.08 },   // 맹호 돌진
      kc_a9:  { key: "slashArc",    at: "front", scale: 1.35, frame: 3 },   // 십자 참격
      kc_a10: { key: "sacredSeal",  at: "self",  scale: 1.00 },   // 백호 산령강림
      kc_charge: { key: "slashArc", at: "front", scale: 1.05, frame: 5 },   // 반달 검기(발도 잔광)
      // ── 새령
      sr_a1:  { key: "slashArc",    at: "front", scale: 1.00, frame: 4 },   // 교차 섬광
      sr_a2:  { key: "impact",      at: "front", scale: 0.72 },   // 비녀 난사
      sr_a3:  { key: "impact",      at: "front", scale: 0.70 },   // 배후 습격
      sr_a4:  { key: "spiralBurst", at: "self",  scale: 1.02 },   // 선풍무
      sr_a5:  { key: "spiralBurst", at: "self",  scale: 1.06 },   // 분신 연무
      sr_a6:  { key: "sacredSeal",  at: "self",  scale: 0.86 },   // 봉인 결계진
      sr_a7:  { key: "slashArc",    at: "front", scale: 1.05, frame: 1 },   // 비연참
      sr_a8:  { key: "impact",      at: "front", scale: 0.74 },   // 월하 난무
      sr_a9:  { key: "sacredSeal",  at: "self",  scale: 0.96 },   // 만화경
      sr_a10: { key: "sacredSeal",  at: "self",  scale: 1.00 },   // 흑영멸살
      sr_charge: { key: "slashArc", at: "front", scale: 0.90, frame: 3 }    // 배후 기습
    };
    // 차지 자세에 감도는 신령 광휘 (양쪽 공통 — 캐릭터 뒤·발밑)
    const CHARGE_BARRIER_FX = { kangchan: "sacredSeal", saeryeong: "sacredSeal" };
    // 봉인 각성(빛기둥) — 캐릭터 뒤에서 솟는 신령 광휘
    const AWAKEN_FX = { kangchan: "sacredSeal", saeryeong: "sacredSeal" };

    // [v58.6] 공중 궤적 구간 — 정점 띠는 점프 최고 속도의 20%(≈0.14초)로 잡아
    //   한 프레임만 스쳐 지나가지 않고 체공 자세가 눈에 보이게 한다.
    const JUMP_APEX_BAND = Math.max(24, TUNING.jumpVel * 0.20);
    function jumpPhase() {
      const vz = typeof player !== "undefined" ? player.vz : 0;
      if (vz > JUMP_APEX_BAND) return "up";
      if (vz < -JUMP_APEX_BAND) return "down";
      return "apex";
    }

    // [v63.1] 🖌️ 콤보 수식어 — 조선풍 붓글씨 느낌의 한마디
    function comboTauntWord(n) {
      if (n >= 20) return "무신난가 · 無";
      if (n >= 12) return "파죽지세";
      if (n >= 8) return "신명나다";
      if (n >= 5) return "쾌도난마";
      return "일도양단";
    }
    function getSmoothAnimKey(charKey, z, isMoving, attackKind, skillId, isAttacking, isSkillActive, isDown = false, isHurt = false) {
      // [v34] 9행 — 피격·날아가 넘어짐·기상 (넉다운 중에는 무엇보다 우선)
      if (isDown) return "knockdown";
      if (isHurt) return "hurt";
      // [v63.1] 🌀 회피 — 전용 6컷 시트(kc_dodge/sr_dodge)를 재생한다
      if (player.dodgeTimer > 0) return "dodge";
      if (isSkillActive && skillId) {
        // [v25] 스킬 ID별 고유 모션 — 모든 필살기가 같은 'special' 행을 쓰지 않는다
        if (SKILL_MOTION[skillId]) return "sk_" + skillId;
        if (skillId.endsWith("a2") || skillId.endsWith("a4") || skillId.endsWith("a6") || skillId.endsWith("a8") || skillId.endsWith("a10")) {
          return "skill2";
        }
        return "skill1";
      }

      if (z > 0) {
        // [v58.6] 공중 — 땅에 웅크린 0번·착지 5번 컷을 공중에서 재생하지 않는다.
        //   p.vz 로 상승(도약→상승) / 정점(체공) / 하강 컷을 골라 실제 궤적과 맞춘다.
        if (attackKind === "kc_air_kick" && charKey === "kangchan") {
          // [v58.8] 사용자: "격투게임처럼. 발차기 순간이 착지전까지 가야대. 누른 순간부터 착지전까지"
          //   누른 첫 프레임부터 바닥에 닿기 직전까지 발차기 뻗은 자세(35) 한 컷으로 고정한다.
          //   도약 33·34 와 발 내리는 36 은 공중에 넣지 않는다(낮게 떠도 같은 자세).
          return "jumpKick_hold";
        }
        const ph = jumpPhase();
        if (isAttacking || isSkillActive) return "jumpAttack_" + ph;
        return "jump_" + ph;
      }
      // [v58.7] 착지 — 발차기로 내려왔으면 '앉는' 착지(37), 그 밖에는 짧게 땅을 짚는 컷
      if (charKey === "kangchan" && player.landTimer > 0) {
        if (player.landKick) return "jumpKick_land";
        if (!isAttacking && !isSkillActive) return "jump_land";
      }
      // [v58.8] 입력 첫 프레임(z 가 아직 0)에도 발차기 자세(35) — 착지 전까지 37 로 넘어가지 않는다
      if (charKey === "kangchan" && attackKind === "kc_air_kick" && player.kickAir) return "jumpKick_hold";

      if (isAttacking && attackKind) {
        // [v34] 강찬 기본 4연타 — 2행 베기 → 3행 올려베기 → 4행 회전 참격 → 8행 발차기
        if (attackKind === "kc1") return "attack1";
        if (attackKind === "kc2") return "attack2";
        if (attackKind === "kc3") return "attack3";
        if (attackKind === "kc4") return "kick";
        if (attackKind === "kc_headbutt") return "headbutt";
        if (attackKind === "kc_headbutt_kick") return "headbuttKick";
        if (attackKind === "kc_sweep") return "sweep";
        // [v58.7] 점프 발차기는 착지 뒤 남은 후딜 동안 앉은 자세로 회복한다
        if (attackKind === "kc_air_kick" && charKey === "kangchan") return "jumpKick_land";
        if (attackKind === "kc_air" || attackKind === "kc_air_kick") return "jumpAttack";
        if (attackKind === "sr1") return "attack1";
        if (attackKind === "sr2") return "attack2";
        if (attackKind === "sr3") return "attack3";
        if (attackKind === "sr4") return "pinThrow";
        if (attackKind === "sr_counter_stance") return "counterStance";
        if (attackKind === "kc_parry") return "idle";            // [v36] 반격 태세 — 검을 세운 정지 자세
        if (attackKind === "kc_counter") return "attack3";       // [v36] 반격 역습 베기
        if (attackKind === "kc_run" || attackKind === "sr_run") return "attack1";
        if (attackKind && attackKind.indexOf("cmd_") === 0) return "attack1";
        if (attackKind === "sr_backstab") return "backstab";
        return "attack1";
      }

      // [v58.5] 강찬은 달리기 전용 시트가 있다 — 달릴 때만 run
      if (isMoving && charKey === "kangchan" && player.isRunning) return "run";
      // [v58.9] 새령도 달리기 시트(MP4 8컷) — 걷기와 구분해 발놀림이 어긋나지 않게
      if (isMoving && charKey === "saeryeong" && player.isRunning) return "run";
      return isMoving ? "walk" : "idle";
    }

    // =========================================================================
    // [v59.0] ⚡ 프레임 베이크 — 캐릭터·몹·NPC 를 1.5배로 키우면서 렉도 줄이는 핵심.
    //   시트 칸은 대부분이 투명 여백이다(강찬 78%·새령 85%). 그대로 1.5배로 그리면
    //   (1) 화면에 칠하는 픽셀의 대부분이 빈 여백, (2) 매 프레임 확대 샘플링으로 그림이 뭉개진다.
    //   그래서 처음 쓸 때 '알파 경계 사각형'만 잘라 ×배율로 한 번 구워 두고, 이후에는 1:1 blit 만 한다.
    //   굽는 좌표는 기존 앵커(칸 아래 중앙 + offsetY)를 그대로 따라가므로 정렬은 1px도 바뀌지 않는다.
    //   캔버스를 못 쓰는 환경(하네스 등)에서는 boxes 가 비어 자동으로 원본 시트 경로로 돌아간다.
    // =========================================================================
