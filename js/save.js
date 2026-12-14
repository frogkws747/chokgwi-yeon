/* =========================================================================
 * 착귀갑사-연  js/save.js
 * 저장/이어하기/새 게임 (localStorage hanyang-combo.save.v38)
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (18개) ---
   SAVE_KEY, SAVE_VERSION, saveAccum, lastSaveAt, saveSuppressed, gameStarted
   pendingContinue, storageOk, saveGame, requestSave, clearSave, loadGame
   savedPlaceLabel, applySaveUi, openResetConfirm, closeResetConfirm, doResetGame, resetGame
   ------------------------------------ */
    const SAVE_KEY = "hanyang-combo.save.v38";
    const SAVE_VERSION = 38;
    let saveAccum = 0;
    let lastSaveAt = 0;
    let saveSuppressed = false;      // 새 게임 초기화 → 새로고침 중에는 저장하지 않는다
    let gameStarted = false;         // 시작 화면에서 한 번이라도 들어와야 저장한다
    let pendingContinue = null;      // 저장 지점이 있을 때 '이어서 하기' 정보

    function storageOk() {
      try { return typeof localStorage !== "undefined" && !!localStorage; } catch (e) { return false; }
    }

    function saveGame() {
      if (saveSuppressed || !gameStarted) return false;
      if (!storageOk()) return false;
      try {
        const data = {
          v: SAVE_VERSION,
          ts: Date.now(),
          sound: !!SFX.enabled,
          progress: {
            yeop: progress.yeop, jade: progress.jade, silver: progress.silver, gold: progress.gold,
            weaponLv: progress.weaponLv, armorLv: progress.armorLv, potions: progress.potions,
            skillLevels: progress.skillLevels, equippedSkills: progress.equippedSkills,
            skillSlots: progress.skillSlots,          // [v48] 콤보 순서도 함께 저장
            visitedZones: progress.visitedZones, sealedZones: progress.sealedZones,
            doQuests: progress.doQuests, shadowQuests: progress.shadowQuests,
            fallenSeen: progress.fallenSeen, clearedStages: progress.clearedStages,
            ghostEggDone: !!progress.ghostEggDone, ghostEggCleared: !!progress.ghostEggCleared,
            // [v46] 필드 이벤트 3종 진행도
            foxEggDone: !!progress.foxEggDone, foxEggCleared: !!progress.foxEggCleared,
            gukbapEggDone: !!progress.gukbapEggDone, gukbapEggCleared: !!progress.gukbapEggCleared,
            ssireumEggDone: !!progress.ssireumEggDone, ssireumEggCleared: !!progress.ssireumEggCleared,
            dokkaebiSeen: !!progress.dokkaebiSeen,
            sealPassives: progress.sealPassives,
            exp: progress.exp,
            gearItems: progress.gearItems,
            gearEquip: progress.gearEquip
          },
          state: {
            activeChar: state.activeChar,
            doIndex: state.doIndex,
            zoneType: state.zoneType,
            stageIndex: state.stageIndex,
            hp: (typeof state.hp === "number" && isFinite(state.hp)) ? state.hp : state.maxHp,
            maxHp: (typeof state.maxHp === "number" && isFinite(state.maxHp) && state.maxHp > 0) ? state.maxHp : 130,
            spGauge: state.spGauge
          }
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
        lastSaveAt = Date.now();
        return true;
      } catch (e) {
        return false;
      }
    }

    // 장비 획득·강화·장착·판매·구매 같은 '되돌릴 수 없는' 변화는 즉시 저장한다
    // (4KB 남짓 문자열 하나라 비용이 거의 없고, 앱을 바로 닫아도 남는다)
    function requestSave() {
      saveGame();
    }

    function clearSave() {
      if (!storageOk()) return false;
      try { localStorage.removeItem(SAVE_KEY); return true; } catch (e) { return false; }
    }

    function loadGame() {
      if (!storageOk()) return null;
      let raw = null, d = null;
      try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { return null; }
      if (!raw) return null;
      try { d = JSON.parse(raw); } catch (e) { return null; }
      if (!d || typeof d !== "object" || d.v !== SAVE_VERSION) return null;
      const pr = d.progress || {}, st = d.state || {};

      ["yeop", "jade", "silver", "gold", "weaponLv", "armorLv", "potions", "exp"].forEach((k) => {
        if (typeof pr[k] === "number" && isFinite(pr[k])) progress[k] = pr[k];
      });
      ["skillLevels", "equippedSkills", "visitedZones", "sealedZones", "doQuests",
        "shadowQuests", "fallenSeen", "clearedStages"].forEach((k) => {
        if (pr[k] && typeof pr[k] === "object" && !Array.isArray(pr[k])) progress[k] = pr[k];
      });
      // [v54] 예전 저장본의 도 단위 의뢰 진행도({ "0": {...} })는 그 도 1번 마을 의뢰로 옮긴다
      (function v54MigrateQuestKeys() {
        const q = progress.doQuests;
        if (!q || typeof q !== "object") return;
        Object.keys(q).forEach((k) => {
          if (/^\d+$/.test(k)) {
            const nk = `${k}_0`;
            if (!q[nk]) q[nk] = q[k];
            delete q[k];
          }
        });
      })();
      if (Array.isArray(pr.sealPassives)) progress.sealPassives = pr.sealPassives;
      // [v48] 콤보 슬롯 — 예전 저장본에는 없으므로 기본값을 쓴다
      if (pr.skillSlots && typeof pr.skillSlots === "object") {
        ["kangchan", "saeryeong"].forEach((c) => {
          const v = pr.skillSlots[c];
          if (Array.isArray(v) && v.length === 2) {
            const clean = v.map((lst) => Array.isArray(lst) ? lst.filter((x) => typeof x === "string").slice(0, 3) : []);
            progress.skillSlots[c] = clean;
          }
        });
      }
      // [v45] 처녀귀신 청혼 이스터에그 진행도 — 한 번 겪으면 다시 나오지 않는다
      progress.ghostEggDone = !!pr.ghostEggDone;
      progress.ghostEggCleared = !!pr.ghostEggCleared;
      // [v46] 필드 이벤트 3종 — 한 번 겪으면 다시 나오지 않는다
      progress.foxEggDone = !!pr.foxEggDone; progress.foxEggCleared = !!pr.foxEggCleared;
      progress.gukbapEggDone = !!pr.gukbapEggDone; progress.gukbapEggCleared = !!pr.gukbapEggCleared;
      progress.ssireumEggDone = !!pr.ssireumEggDone; progress.ssireumEggCleared = !!pr.ssireumEggCleared;
      progress.dokkaebiSeen = !!pr.dokkaebiSeen;
      // [v42] 이기어검술은 새 무공 — 예전 저장본에는 레벨이 없으므로 1단계로 채운다
      if (!progress.skillLevels || typeof progress.skillLevels !== "object") progress.skillLevels = {};
      if (typeof progress.skillLevels.kc_a11 !== "number") progress.skillLevels.kc_a11 = 1;
      if (Array.isArray(pr.gearItems)) {
        progress.gearItems = pr.gearItems.filter((it) => it && it.uid && it.slot && it.base);
        let mx = 0;
        progress.gearItems.forEach((it) => {
          const n = parseInt(String(it.uid).replace(/[^0-9]/g, ""), 10);
          if (isFinite(n) && n > mx) mx = n;
        });
        gearUid = Math.max(gearUid, mx);   // 새 장비 uid가 저장본과 겹치지 않게
      }
      if (pr.gearEquip && pr.gearEquip.kangchan && pr.gearEquip.saeryeong) {
        progress.gearEquip = pr.gearEquip;
        ["kangchan", "saeryeong"].forEach((c) => {
          GEAR_SLOT_ORDER.forEach((sl) => {
            const uid = progress.gearEquip[c] && progress.gearEquip[c][sl];
            if (uid && !gearByUid(uid)) progress.gearEquip[c][sl] = null;
          });
        });
      }
      if (st.activeChar === "kangchan" || st.activeChar === "saeryeong") state.activeChar = st.activeChar;
      if (typeof st.doIndex === "number") state.doIndex = Math.max(0, Math.min(JOSEON_DOS.length - 1, st.doIndex | 0));
      state.zoneType = st.zoneType === "stage" ? "stage" : "town";
      if (typeof st.stageIndex === "number") {
        // [v63.1] 전라도는 4막(10)·산적 소굴(11)도 저장 위치로 인정한다
        const maxSt = doHasExtraStage(state.doIndex) ? MIDBOSS_STAGE_INDEX : 9;
        state.stageIndex = Math.max(0, Math.min(maxSt, st.stageIndex | 0));
      }
      if (typeof st.spGauge === "number") state.spGauge = Math.max(0, Math.min(5, st.spGauge));
      // [v58.2] 저장본의 체력이 NaN/null/문자열로 오염돼 있어도(예전 NaN 버그 세이브) 정상 수치로 되살린다
      const stMaxNum = Number(st.maxHp), stHpNum = Number(st.hp);
      const hpWasBad = !(isFinite(stHpNum) && stHpNum > 0);   // [v58.2] 예전 NaN 버그로 hp:null 이 된 세이브
      if (isFinite(stMaxNum) && stMaxNum > 0) state.maxHp = Math.round(stMaxNum);
      if (!hpWasBad) state.hp = stHpNum;
      if (typeof d.sound === "boolean") {
        SFX.enabled = d.sound;
        const sb = document.getElementById("sound-toggle");
        if (sb) sb.textContent = d.sound ? "소리 ON" : "소리 OFF";
        if (typeof BGM !== "undefined" && BGM) BGM.setEnabled(!!d.sound);   // [v55]
      }
      calcPlayerStats();
      // [v58.2] 체력을 잃은 세이브는 '최대치'로 되살린다 (hp:null → 예전엔 130 고정이었다)
      if (hpWasBad) state.hp = state.maxHp;
      // [v58.2] 로드 마지막 단계에서도 한 번 더 조인다 — 어떤 경로로든 NaN이 남지 않게
      if (typeof state.maxHp !== "number" || !isFinite(state.maxHp) || state.maxHp < 1) state.maxHp = 130;
      if (typeof state.hp !== "number" || !isFinite(state.hp) || state.hp < 1) state.hp = state.maxHp;
      state.hp = Math.max(1, Math.min(state.maxHp, state.hp));
      return d;
    }

    function savedPlaceLabel(d) {
      const st = (d && d.state) || {};
      const dos = JOSEON_DOS[st.doIndex | 0] || JOSEON_DOS[0];
      if (st.zoneType === "stage") {
        const vName = (dos.villages && dos.villages[st.stageIndex | 0]) || "";
        return `${dos.name} ${stageActNo(st.doIndex | 0, st.stageIndex | 0)}막 ${vName}`;   // [v62.2]
      }
      return `${dos.name} ${dos.townName}`;
    }

    function applySaveUi(d) {
      pendingContinue = d;
      // [v52] 이어하기 버튼 — 저장 지점 이름을 그대로 버튼 아래에 보여 준다
      const cb = document.getElementById("btn-continue");
      if (cb && cb.classList) cb.classList.remove("hidden");
      const sub = document.getElementById("continue-sub");
      if (sub) sub.textContent = savedPlaceLabel(d);
      const hint = document.getElementById("start-save-hint");
      if (hint) {
        hint.style.display = "block";
        hint.textContent = `저장본: 엽전 ${progress.yeop} · EXP ${progress.exp} · 장비 ${progress.gearItems.length}개 · 소리 ${SFX.enabled ? "ON" : "OFF"} (자동 저장)`;
      }
    }

    // 미니앱에는 시스템 확인창이 없다(항상 '아니오') → 페이지 안 확인창으로 묻는다
    function openResetConfirm() {
      const el = document.getElementById("reset-confirm");
      if (!el) return false;
      el.classList.add("open");
      return true;
    }

    function closeResetConfirm() {
      const el = document.getElementById("reset-confirm");
      if (el) el.classList.remove("open");
    }

    function doResetGame() {
      saveSuppressed = true;   // beforeunload/pagehide 가 지운 저장본을 되살리지 못하게
      clearSave();
      pendingContinue = null;
      closeResetConfirm();
      try { location.reload(); } catch (e) {}
      return true;
    }

    function resetGame() { return openResetConfirm(); }

    // =========================================================================
    // [v38-2] 터치 스크롤 가드 — 모달/스크롤 영역 안에서는 절대 preventDefault 하지 않는다
    // =========================================================================
