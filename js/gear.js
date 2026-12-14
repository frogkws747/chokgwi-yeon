/* =========================================================================
 * 착귀갑사-연  js/gear.js
 * 장비 인벤토리·등급·강화·판매·장비 토스트
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (54개) ---
   GEAR_ICON_ATLAS_SIZE, GEAR_MAX_PLUS, GEAR_GRADES, GEAR_TIERS, GEAR_SLOT_INFO, GEAR_SLOT_ORDER
   GEAR_SLOT_LABEL, GEAR_STAT_LABEL, GEAR_PCT_STATS, GEAR_OPT_POOL, gearUid, gearToasts
   gearMsg, gearUi, gearGrade, gearRand, gearRound, gearBaseStats
   gearIconIndex, gearCreate, gearPctStats, gearItemStats, gearByUid, gearSlotKeyOf
   gearEquippedItem, gearEquipBonus, gearAddExp, gearAddItem, gearIsEquipped, gearSellValue
   GEAR_DROP, gearPickGrade, gearPickSlot, gearAward, gearEnhanceCost, GEAR_ENHANCE_RATE
   gearEnhanceRate, gearEnhance, gearEquip, gearUnequip, gearSell, gearBulkSell
   gearToastItem, gearToast, gearIconStyle, gearOpen, gearClose, gearStatText
   gearStatRows, gearPassiveRows, renderEquipRow, renderGearList, renderGearDetail, renderGear
   ------------------------------------ */
    const GEAR_ICON_ATLAS_SIZE = 10;   // 시트 10열 × 4행
    const GEAR_MAX_PLUS = 15;

    const GEAR_GRADES = [
      { key: "common",   name: "일반", color: "#cbd5e1", mult: 1.00, optMin: 0, optMax: 0 },
      { key: "uncommon", name: "고급", color: "#4ade80", mult: 1.22, optMin: 1, optMax: 1 },
      { key: "rare",     name: "희귀", color: "#60a5fa", mult: 1.50, optMin: 1, optMax: 2 },
      { key: "epic",     name: "영웅", color: "#c084fc", mult: 1.85, optMin: 2, optMax: 3 },
      { key: "legend",   name: "전설", color: "#fbbf24", mult: 2.30, optMin: 3, optMax: 3 },
      { key: "myth",     name: "신화", color: "#fb7185", mult: 2.90, optMin: 4, optMax: 4 }
    ];

    // 도(道) 순서는 게임 진행 순서 그대로 — 1도 전라도 … 10도 함경북도
    const GEAR_TIERS = [
      { doName: "전라도",   mat: "청죽", names: ["청죽 환도", "청죽 쌍검", "청죽 도포", "청죽 옥노리개"] },
      { doName: "경상도",   mat: "흑철", names: ["흑철 언월도", "흑철 쌍아", "흑철 주갑", "흑철 염주"] },
      { doName: "충청도",   mat: "백자", names: ["백자 세검", "백자 쌍월", "백자 유복", "백자 매화잠"] },
      { doName: "강원도",   mat: "설한", names: ["설한 대도", "설한 쌍인", "설한 백모도포", "설한 은비녀"] },
      { doName: "경기도",   mat: "금상", names: ["금상 용월도", "금상 봉익쌍검", "금상 곤룡포", "금상 용안지환"] },
      { doName: "황해도",   mat: "청람", names: ["청람 장검", "청람 연쌍", "청람 철포", "청람 청옥노리개"] },
      { doName: "평안남도", mat: "자하", names: ["자하 명검", "자하 쌍룡", "자하 흑의", "자하 홍매낭"] },
      { doName: "평안북도", mat: "현무", names: ["현무 중검", "현무 쌍월", "현무 중갑", "현무 흑옥가락지"] },
      { doName: "함경남도", mat: "백두", names: ["백두 신검", "백두 설쌍", "백두 백갑", "백두 백옥팔찌"] },
      { doName: "함경북도", mat: "천마", names: ["천마 파천검", "천마 유성쌍검", "천마 마갑", "천마 금련화관"] }
    ];

    const GEAR_SLOT_INFO = {
      weapon_kc: { label: "무기", who: "강찬 전용", row: 0, key: "weapon" },
      weapon_sr: { label: "무기", who: "새령 전용", row: 1, key: "weapon" },
      armor:     { label: "방어구", who: "공용", row: 2, key: "armor" },
      acc:       { label: "장신구", who: "공용", row: 3, key: "acc" }
    };
    const GEAR_SLOT_ORDER = ["weapon", "armor", "acc"];
    const GEAR_SLOT_LABEL = { weapon: "무기", armor: "방어구", acc: "장신구" };

    const GEAR_STAT_LABEL = {
      atk: "공격력", def: "방어력", maxHp: "최대 체력", critRate: "치명타 확률",
      critDmg: "치명타 피해", spRegen: "기력 회복", moveSpeed: "이동 속도",
      atkSpeed: "공격 속도", dmgRed: "피해 감소"
    };
    const GEAR_PCT_STATS = { critRate: 1, critDmg: 1, spRegen: 1, moveSpeed: 1, atkSpeed: 1, dmgRed: 1 };

    // 랜덤 옵션 풀 — 도(티어)가 높을수록 수치 범위가 커진다
    const GEAR_OPT_POOL = [
      { k: "atk",       r: (t) => [2 + Math.round(t * 0.6), 5 + Math.round(t * 1.4)] },
      { k: "critRate",  r: (t) => [1, 2 + Math.round(t * 0.45)] },
      { k: "critDmg",   r: (t) => [6, 14 + t] },
      { k: "def",       r: (t) => [2 + Math.round(t * 0.5), 5 + Math.round(t * 0.9)] },
      { k: "maxHp",     r: (t) => [8 + t * 2, 20 + t * 6] },
      { k: "spRegen",   r: (t) => [4, 9 + t] },
      { k: "moveSpeed", r: () => [2, 5] },
      { k: "atkSpeed",  r: () => [2, 5] },
      { k: "dmgRed",    r: () => [1, 3] }
    ];

    let gearUid = 0;
    const gearToasts = [];   // 화면에 떠 있는 토스트(최대 3개)
    let gearMsg = null;      // 인벤토리 안에서 보여 주는 마지막 결과 문구
    const gearUi = { char: "kangchan", filter: "all", sel: null };

    function gearGrade(i) { return GEAR_GRADES[Math.max(0, Math.min(GEAR_GRADES.length - 1, i | 0))]; }
    function gearRand(lo, hi) { return lo + Math.random() * Math.max(0, hi - lo); }
    function gearRound(v) { return Math.round(v * 10) / 10; }

    // 도(0~9)마다 정해진 기본 능력치 — 등급 배율을 곱해 최종 기본 수치가 된다
    function gearBaseStats(tier, slot) {
      const t = tier + 1;
      if (slot === "weapon_kc") return { atk: Math.round(14 + 8 * (t - 1)) };
      if (slot === "weapon_sr") return { atk: Math.round(12 + 7 * (t - 1)) };
      if (slot === "armor") return { def: Math.round(8 + 6 * (t - 1)), maxHp: Math.round(22 + 19 * (t - 1)) };
      return { atk: Math.round(3 + 2 * (t - 1)), critRate: gearRound(1 + 0.4 * (t - 1)) };
    }

    function gearIconIndex(item) {
      return GEAR_SLOT_INFO[item.slot].row * GEAR_ICON_ATLAS_SIZE + item.tier;
    }

    function gearCreate(tier, slot, gradeIdx) {
      const grade = gearGrade(gradeIdx);
      const t = tier + 1;
      const baseRaw = gearBaseStats(tier, slot);
      const base = {};
      for (const k in baseRaw) base[k] = gearPctStats(k) ? gearRound(baseRaw[k] * grade.mult) : Math.round(baseRaw[k] * grade.mult);
      const nOpts = grade.optMax <= 0 ? 0 : Math.floor(gearRand(grade.optMin, grade.optMax + 1));
      const pool = GEAR_OPT_POOL.slice();
      const opts = [];
      for (let i = 0; i < nOpts && pool.length; i++) {
        const pick = Math.floor(Math.random() * pool.length);
        const def = pool.splice(pick, 1)[0];
        const [lo, hi] = def.r(t);
        let v = gearRand(lo, hi) * (1 + (t - 1) * 0.06) * (1 + grade.mult * 0.10);
        v = GEAR_PCT_STATS[def.k] ? gearRound(Math.max(1, v)) : Math.max(1, Math.round(v));
        opts.push({ k: def.k, v });
      }
      return {
        uid: "gear" + (++gearUid),
        tier,
        slot,
        grade: gradeIdx,
        plus: 0,
        locked: false,
        name: GEAR_TIERS[tier].names[GEAR_SLOT_INFO[slot].row],
        base,
        opts
      };
    }
    function gearPctStats(k) { return !!GEAR_PCT_STATS[k]; }

    // 강화(+N)까지 반영한 실제 능력치 — 강화 1당 기본·옵션 모두 8%씩 오른다
    function gearItemStats(item) {
      const out = {};
      if (!item) return out;
      const m = 1 + 0.08 * (isFinite(item.plus) ? item.plus : 0);
      for (const k in item.base) out[k] = (out[k] || 0) + item.base[k] * m;
      for (const o of item.opts || []) out[o.k] = (out[o.k] || 0) + o.v * m;
      for (const k in out) out[k] = gearPctStats(k) ? gearRound(out[k]) : Math.round(out[k]);
      return out;
    }

    function gearByUid(uid) {
      return progress.gearItems.find((it) => it.uid === uid) || null;
    }
    function gearSlotKeyOf(slot) { return GEAR_SLOT_INFO[slot].key; }

    function gearEquippedItem(char, slotKey) {
      const uid = (progress.gearEquip[char] || {})[slotKey];
      return uid ? gearByUid(uid) : null;
    }

    function gearEquipBonus(char) {
      const out = {};
      GEAR_SLOT_ORDER.forEach((sk) => {
        const it = gearEquippedItem(char, sk);
        if (!it) return;
        const st = gearItemStats(it);
        for (const k in st) out[k] = (out[k] || 0) + st[k];
      });
      for (const k in out) out[k] = gearPctStats(k) ? gearRound(out[k]) : Math.round(out[k]);
      return out;
    }

    function gearAddExp(n) {
      progress.exp += Math.max(0, Math.round(n));
      state.exp = progress.exp;
      state.hudDirty = true;   // HUD의 EXP 표기를 다음 프레임에 갱신
    }

    function gearAddItem(item, quiet) {
      if (progress.gearItems.length >= 150) {
        // 가방이 가득 차면 가장 낮은 등급·미장착 장비를 자동 정리한다
        const junk = progress.gearItems
          .filter((it) => !it.locked && !gearIsEquipped(it))
          .sort((a, b) => (a.grade - b.grade) || (a.tier - b.tier))[0];
        if (junk) {
          progress.yeop += gearSellValue(junk);
          progress.gearItems = progress.gearItems.filter((it) => it !== junk);
        } else {
          gearToast(null, "가방이 가득 찼다", "장비를 정리해 주세요", "#f87171");
          return null;
        }
      }
      progress.gearItems.push(item);
      state.hudDirty = true;
      if (!quiet) gearToastItem(item);
      requestSave();          // [v38] 장비 획득 → 자동 저장
      return item;
    }

    function gearIsEquipped(item) {
      return GEAR_SLOT_ORDER.some((sk) => {
        const a = gearEquippedItem("kangchan", sk);
        const b = gearEquippedItem("saeryeong", sk);
        return (a && a.uid === item.uid) || (b && b.uid === item.uid);
      });
    }

    function gearSellValue(item) {
      return Math.round((10 + item.tier * 6) * (1 + item.grade * 0.9) * (1 + item.plus * 0.15));
    }

    // ── 획득 등급/부위 확률 ─────────────────────────────────────────────
    const GEAR_DROP = {
      normal: { chance: 0.10,  grades: [55, 27, 12, 5, 0.9, 0.1], exp: 8 },
      elite:  { chance: 0.34,  grades: [30, 30, 22, 13, 4, 1],     exp: 24 },
      boss:   { chance: 1.00,  grades: [0, 16, 30, 28, 19, 7],     exp: 80 },
      seal:   { chance: 1.00,  grades: [0, 22, 32, 24, 15, 7],     exp: 140 },
      quest:  { chance: 1.00,  grades: [8, 26, 30, 22, 10, 4],     exp: 180 }
    };

    function gearPickGrade(weights) {
      const total = weights.reduce((a, b) => a + b, 0);
      let r = Math.random() * total;
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i];
        if (r <= 0) return i;
      }
      return weights.length - 1;
    }

    function gearPickSlot() {
      const r = Math.random();
      if (r < 0.40) return state.activeChar === "kangchan" ? "weapon_kc" : "weapon_sr";
      if (r < 0.46) return state.activeChar === "kangchan" ? "weapon_sr" : "weapon_kc";
      if (r < 0.74) return "armor";
      return "acc";
    }

    // 적 처치·봉인·의뢰 보상으로 해당 도의 장비를 굴린다
    function gearAward(source) {
      const spec = GEAR_DROP[source] || GEAR_DROP.normal;
      gearAddExp(spec.exp);
      const tier = Math.max(0, Math.min(9, state.doIndex));
      if (source === "normal" && Math.random() > spec.chance + tier * 0.003) return null;
      const grade = gearPickGrade(spec.grades);
      const item = gearCreate(tier, gearPickSlot(), grade);
      gearAddItem(item);
      return item;
    }

    // ── 경험치 강화 (파괴 없음 · 실패해도 경험치만 소모) ──────────────────
    function gearEnhanceCost(plus) { return Math.round(30 + 22 * plus + 3 * plus * plus); }
    const GEAR_ENHANCE_RATE = [100, 100, 100, 100, 100, 92, 88, 84, 78, 72, 66, 58, 50, 42, 34];
    function gearEnhanceRate(plus) { return plus >= GEAR_MAX_PLUS ? 0 : GEAR_ENHANCE_RATE[plus]; }

    function gearEnhance(uid) {
      const item = gearByUid(uid);
      if (!item) return { ok: false, msg: "장비를 찾을 수 없습니다" };
      if (item.plus >= GEAR_MAX_PLUS) return { ok: false, msg: "이미 +15 최대 강화입니다", maxed: true };
      const cost = gearEnhanceCost(item.plus);
      if (progress.exp < cost) {
        gearToastItem(item, "경험치가 부족합니다", `필요 EXP ${cost} · 보유 ${progress.exp}`, "#f87171");
        return { ok: false, msg: "경험치 부족", need: cost };
      }
      const rate = gearEnhanceRate(item.plus);
      progress.exp -= cost;
      state.exp = progress.exp;
      const success = Math.random() * 100 < rate;
      if (success) {
        item.plus += 1;
        gearToastItem(item, `강화 성공! +${item.plus}`, "장비는 절대 부서지지 않습니다", "#4ade80");
        gearMsg = { text: `강화 성공! +${item.plus} (경험치 ${cost} 소모)`, color: "#4ade80" };
      } else {
        // 실패 — 장비는 그대로, 소모한 경험치만 사라진다
        gearToastItem(item, "강화 실패…", `경험치 ${cost}만 소모 · 장비는 그대로 +${item.plus}`, "#fbbf24");
        gearMsg = { text: `강화 실패… 경험치 ${cost}만 사라졌습니다. 장비는 +${item.plus} 그대로입니다.`, color: "#fbbf24" };
      }
      renderGear();
      updateHud();
      requestSave();          // [v38] 강화 → 자동 저장
      return { ok: true, success, plus: item.plus, cost, rate };
    }

    // ── 장착/해제/판매 ─────────────────────────────────────────────────
    function gearEquip(uid) {
      const item = gearByUid(uid);
      if (!item) return false;
      if (item.slot === "weapon_kc" && gearUi.char !== "kangchan") return false;
      if (item.slot === "weapon_sr" && gearUi.char !== "saeryeong") return false;
      // 다른 캐릭터가 입고 있던 장비는 벗긴다 (중복 장착 방지)
      const other = gearUi.char === "kangchan" ? "saeryeong" : "kangchan";
      GEAR_SLOT_ORDER.forEach((sk) => {
        if (progress.gearEquip[other][sk] === uid) progress.gearEquip[other][sk] = null;
      });
      const beforeMax = state.maxHp;
      progress.gearEquip[gearUi.char][gearSlotKeyOf(item.slot)] = uid;
      calcPlayerStats();
      // 최대 체력이 늘어난 만큼 현재 체력도 같이 올려 준다(장비를 입었는데 피가 줄어 보이지 않게)
      if (state.maxHp > beforeMax) state.hp = Math.min(state.maxHp, state.hp + (state.maxHp - beforeMax));
      gearToastItem(item, "장착 완료", GEAR_SLOT_LABEL[gearSlotKeyOf(item.slot)] + " 슬롯", GEAR_GRADES[item.grade].color);
      renderGear();
      updateHud();
      requestSave();          // [v38] 장착 → 자동 저장
      return true;
    }

    function gearUnequip(char, slotKey) {
      progress.gearEquip[char][slotKey] = null;
      calcPlayerStats();
      renderGear();
      updateHud();
      requestSave();          // [v38] 해제 → 자동 저장
    }

    function gearSell(uid) {
      const item = gearByUid(uid);
      if (!item) return false;
      if (item.locked) { gearToastItem(item, "잠금된 장비입니다", "🔒 잠금을 먼저 풀어 주세요", "#f87171"); return false; }
      if (gearIsEquipped(item)) { gearToastItem(item, "장착 중인 장비입니다", "먼저 해제해 주세요", "#f87171"); return false; }
      const yeop = gearSellValue(item);
      const exp = 4 + item.grade * 2;
      progress.yeop += yeop;
      gearAddExp(exp);
      progress.gearItems = progress.gearItems.filter((it) => it.uid !== uid);
      if (gearUi.sel === uid) gearUi.sel = null;
      gearToastItem(item, `판매 완료 · 엽전 +${yeop}`, `EXP +${exp}`, "#fbbf24");
      gearMsg = { text: `${item.name} 판매 완료 — 엽전 +${yeop} · EXP +${exp}`, color: "#fbbf24" };
      renderGear();
      updateHud();
      requestSave();          // [v38] 판매 → 자동 저장
      return true;
    }

    function gearBulkSell() {
      const junk = progress.gearItems.filter((it) => it.grade <= 1 && !it.locked && !gearIsEquipped(it));
      if (!junk.length) {
        gearToast(null, "일괄 판매할 장비가 없습니다", "일반·고급 등급만 정리합니다", "#94a3b8");
        return 0;
      }
      let yeop = 0, exp = 0;
      junk.forEach((it) => { yeop += gearSellValue(it); exp += 4 + it.grade * 2; });
      const ids = new Set(junk.map((it) => it.uid));
      progress.gearItems = progress.gearItems.filter((it) => !ids.has(it.uid));
      progress.yeop += yeop;
      gearAddExp(exp);
      if (gearUi.sel && ids.has(gearUi.sel)) gearUi.sel = null;
      gearToast(null, `일괄 판매 ${junk.length}개`, `엽전 +${yeop} · EXP +${exp}`, "#fbbf24");
      gearMsg = { text: `일괄 판매 ${junk.length}개 — 엽전 +${yeop} · EXP +${exp} (잠금·장착 장비는 보호)`, color: "#fbbf24" };
      renderGear();
      updateHud();
      requestSave();          // [v38] 일괄 판매 → 자동 저장
      return junk.length;
    }

    // ── 토스트 ─────────────────────────────────────────────────────────
    function gearToastItem(item, title, sub, color) {
      if (!item) return gearToast(null, title, sub, color);
      const g = GEAR_GRADES[item.grade];
      gearToast(gearIconIndex(item), `${item.name}${item.plus ? " +" + item.plus : ""}`,
        sub || `${g.name} · ${GEAR_SLOT_INFO[item.slot].label}`, color || g.color);
    }

    function gearToast(iconIdx, title, sub, color) {
      const wrap = document.getElementById("gear-toasts");
      if (!wrap) return;
      const el = document.createElement("div");
      el.className = "gear-toast";
      el.style.borderColor = color || "#fbbf24";
      el.innerHTML =
        (iconIdx == null ? "" : `<span class="gi" style="${gearIconStyle(iconIdx)}"></span>`) +
        `<span class="gt-text"><b style="color:${color || "#fbbf24"}">${title}</b><em>${sub || ""}</em></span>`;
      wrap.appendChild(el);
      gearToasts.push(el);
      while (gearToasts.length > 3) {
        const old = gearToasts.shift();
        if (old && old.remove) old.remove();
      }
      setTimeout(() => {
        el.classList.add("out");
        setTimeout(() => { if (el.remove) el.remove(); }, 320);
      }, 2400);
    }

    function gearIconStyle(idx) {
      const col = idx % GEAR_ICON_ATLAS_SIZE;
      const row = Math.floor(idx / GEAR_ICON_ATLAS_SIZE);
      const rows = 4;   // 시트 4행
      return `background-position:${((col / (GEAR_ICON_ATLAS_SIZE - 1)) * 100).toFixed(3)}% ${((row / (rows - 1)) * 100).toFixed(3)}%`;
    }

    // ── 인벤토리 UI ────────────────────────────────────────────────────
    function gearOpen() {
      gearUi.char = state.activeChar;
      document.getElementById("gear-modal").classList.add("open");
      renderGear();
    }
    function gearClose() { document.getElementById("gear-modal").classList.remove("open"); }

    function gearStatText(k, v) {
      return GEAR_PCT_STATS[k] ? `${v}%` : `${v}`;
    }

    function gearStatRows(stats, compare, opts) {
      const keys = Object.keys(stats);
      // 장착 장비에만 있는 능력치도 ▼로 보이게 합집합으로
      if (compare) Object.keys(compare).forEach((k) => { if (keys.indexOf(k) < 0) keys.push(k); });
      if (!keys.length) return `<div class="gd-empty">수치 없음</div>`;
      return keys.map((k) => {
        const v = stats[k] || 0;
        const diff = compare ? Math.round((v * 10) - ((compare[k] || 0) * 10)) / 10 : 0;
        const d = compare && diff ? `<em class="cmp ${diff > 0 ? "up" : "down"}">${diff > 0 ? "▲" : "▼"}${Math.abs(diff)}</em>` : "";
        return `<div class="gd-row"><span>${GEAR_STAT_LABEL[k] || k}</span><b>${gearStatText(k, v)}</b>${d}</div>`;
      }).join("");
    }

    function gearPassiveRows(item) {
      if (!item) return "";
      return (item.opts || []).map((o) =>
        `<div class="gd-row opt"><span>✦ ${GEAR_STAT_LABEL[o.k] || o.k}</span><b>+${gearStatText(o.k, o.v)}</b></div>`
      ).join("") || `<div class="gd-empty">랜덤 옵션 없음 (일반 등급)</div>`;
    }

    function renderEquipRow() {
      const el = document.getElementById("gear-equip-row");
      if (!el) return;
      el.innerHTML = GEAR_SLOT_ORDER.map((sk) => {
        const it = gearEquippedItem(gearUi.char, sk);
        if (!it) {
          return `<div class="eq-slot empty"><span class="eq-label">${GEAR_SLOT_LABEL[sk]}</span><span class="eq-none">미장착</span></div>`;
        }
        const g = GEAR_GRADES[it.grade];
        const st = gearItemStats(it);
        const main = sk === "weapon" ? `공격력 ${st.atk || 0}` : sk === "armor" ? `방어 ${st.def || 0} · 체력 ${st.maxHp || 0}` : `공격 ${st.atk || 0}`;
        return `<div class="eq-slot filled" data-act="select" data-uid="${it.uid}" style="border-color:${g.color}">
          <span class="gi" style="${gearIconStyle(gearIconIndex(it))}"></span>
          <div class="eq-meta"><span class="eq-label">${GEAR_SLOT_LABEL[sk]}${it.plus ? " +" + it.plus : ""}</span>
          <b style="color:${g.color}">${it.name}</b><em>${main}</em></div>
        </div>`;
      }).join("");
    }

    function renderGearList() {
      const el = document.getElementById("gear-list");
      if (!el) return;
      const f = gearUi.filter;
      let list = progress.gearItems.slice();
      if (f !== "all") list = list.filter((it) => GEAR_SLOT_INFO[it.slot].key === f);
      list.sort((a, b) => (b.grade - a.grade) || (b.tier - a.tier) || (b.plus - a.plus));
      if (!list.length) {
        el.innerHTML = `<div class="gear-list-empty">아직 장비가 없습니다.<br/>필드의 적·봉인석·의뢰에서 장비가 떨어집니다.</div>`;
        return;
      }
      el.innerHTML = list.map((it) => {
        const g = GEAR_GRADES[it.grade];
        const eq = gearIsEquipped(it);
        const sel = gearUi.sel === it.uid ? " sel" : "";
        const st = gearItemStats(it);
        const main = it.slot === "armor" ? `방어 ${st.def || 0}·체력 ${st.maxHp || 0}` : `공격 ${st.atk || 0}`;
        return `<div class="gear-card${sel}" data-act="select" data-uid="${it.uid}" style="border-color:${g.color};box-shadow:inset 3px 0 0 ${g.color}">
          <span class="gi" style="${gearIconStyle(gearIconIndex(it))}"></span>
          <div class="gc-main">
            <b style="color:${g.color}">${it.name}${it.plus ? " +" + it.plus : ""}</b>
            <em>${g.name} · ${GEAR_SLOT_INFO[it.slot].label} · ${GEAR_TIERS[it.tier].doName}</em>
            <span class="gc-stat">${main}</span>
          </div>
          <span class="gc-tags">${eq ? '<i class="tag-eq">장착</i>' : ""}${it.locked ? "🔒" : ""}</span>
        </div>`;
      }).join("");
    }

    function renderGearDetail() {
      const el = document.getElementById("gear-detail");
      if (!el) return;
      const item = gearUi.sel ? gearByUid(gearUi.sel) : null;
      if (!item) {
        const st0 = calcPlayerStats();
        const g0 = gearEquipBonus(gearUi.char);
        const who = gearUi.char === "kangchan" ? "강찬" : "새령";
        el.innerHTML = `<div class="gd-help">
          <b>장비를 선택하세요</b>
          <p>왼쪽 목록에서 장비를 누르면 아이콘·등급·강화·기본 능력치·랜덤 옵션과 <em>현재 장착 장비와의 증감(▲/▼)</em>이 여기에 표시됩니다.</p>
          <p>경험치를 모아 <b>강화(+15)</b>하세요. 강화는 <b>실패해도 장비가 깨지지 않고 경험치만 사라집니다.</b></p>
        </div>
        <div class="gd-sec"><h5>${who} 현재 능력치 (장비 반영)</h5>
          <div class="gd-row"><span>공격 배율</span><b>${st0.dmgMult.toFixed(2)}배</b></div>
          <div class="gd-row"><span>공격력 합계</span><b>${g0.atk || 0}</b></div>
          <div class="gd-row"><span>방어력</span><b>${g0.def || 0}</b></div>
          <div class="gd-row"><span>최대 체력</span><b>${state.maxHp}</b></div>
          <div class="gd-row"><span>치명타 확률 / 피해</span><b>${g0.critRate || 0}% / ${g0.critDmg || 0}%</b></div>
          <div class="gd-row"><span>이동 속도 보정</span><b>${g0.moveSpeed || 0}%</b></div>
        </div>
        ${gearMsg ? `<div class="gd-msg" style="color:${gearMsg.color}">${gearMsg.text}</div>` : ""}`;
        return;
      }
      const g = GEAR_GRADES[item.grade];
      const slotKey = gearSlotKeyOf(item.slot);
      const equipped = gearEquippedItem(gearUi.char, slotKey);
      const st = gearItemStats(item);
      const eqSt = equipped && equipped.uid !== item.uid ? gearItemStats(equipped) : null;
      const isEq = gearIsEquipped(item);
      const maxed = item.plus >= GEAR_MAX_PLUS;
      const cost = gearEnhanceCost(item.plus);
      const rate = gearEnhanceRate(item.plus);
      const nextStats = maxed ? null : (() => { const c = JSON.parse(JSON.stringify(item)); c.plus += 1; return gearItemStats(c); })();
      const gains = nextStats ? Object.keys(nextStats)
        .map((k) => ({ k, d: gearRound(nextStats[k] - (st[k] || 0)) }))
        .filter((x) => x.d) : [];
      const canEquip = (item.slot !== "weapon_kc" || gearUi.char === "kangchan") && (item.slot !== "weapon_sr" || gearUi.char === "saeryeong");
      el.innerHTML = `
        <div class="gd-head">
          <span class="gi big" style="${gearIconStyle(gearIconIndex(item))};filter:drop-shadow(0 0 6px ${g.color})"></span>
          <div class="gd-title">
            <div class="gd-name" style="color:${g.color}">${item.name}${item.plus ? ` <em>+${item.plus}</em>` : ""}</div>
            <div class="gd-tags"><span class="g-tag" style="background:${g.color}22;color:${g.color};border-color:${g.color}">${g.name}</span>
              <span class="g-tag">${GEAR_SLOT_INFO[item.slot].label} · ${GEAR_SLOT_INFO[item.slot].who}</span>
              <span class="g-tag">${GEAR_TIERS[item.tier].doName} ${item.tier + 1}도</span></div>
          </div>
        </div>
        ${gearMsg ? `<div class="gd-msg" style="color:${gearMsg.color}">${gearMsg.text}</div>` : ""}
        <div class="gd-sec"><h5>기본 능력치${item.plus ? ` <span class="plus-note">강화 +${item.plus} 반영</span>` : ""}</h5>
          ${gearStatRows(st, eqSt)}</div>
        <div class="gd-sec"><h5>랜덤 옵션 ${item.opts.length}개</h5>${gearPassiveRows(item)}</div>
        ${eqSt ? `<div class="gd-sec"><h5>장착 중 · ${equipped.name}${equipped.plus ? " +" + equipped.plus : ""} 비교</h5>
          <div class="gd-row muted"><span>${GEAR_GRADES[equipped.grade].name} · ${GEAR_TIERS[equipped.tier].doName}</span><b></b></div></div>` : ""}
        <div class="gd-enh">
          <div class="gd-enh-title">경험치 강화 <b>+${item.plus} / +${GEAR_MAX_PLUS}</b></div>
          ${maxed ? `<div class="gd-enh-max">최대 강화 완료 — 더 이상 올릴 수 없습니다</div>` : `
          <div class="gd-enh-grid">
            <span>필요 경험치</span><b class="${progress.exp < cost ? "lack" : ""}">${cost} <em>(보유 ${progress.exp})</em></b>
            <span>성공 확률</span><b>${rate}%</b>
            <span>성공 시 상승</span><b class="up">${gains.map((x) => `${GEAR_STAT_LABEL[x.k]} +${gearStatText(x.k, x.d)}`).join(" · ")}</b>
            <span>실패 시</span><b class="down">경험치 ${cost}만 소모 (장비 파괴 없음)</b>
          </div>
          <button class="gbtn enh" data-act="enhance" data-uid="${item.uid}" ${progress.exp < cost ? "disabled" : ""}>경험치로 강화하기</button>`}
        </div>
        <div class="gd-actions">
          <button class="gbtn ${isEq ? "ghost" : "primary"}" data-act="equip" data-uid="${item.uid}" ${!canEquip ? "disabled" : ""}>${isEq ? "장착 중" : "장착"}</button>
          <button class="gbtn ghost" data-act="lock" data-uid="${item.uid}">${item.locked ? "🔓 잠금 해제" : "🔒 잠금"}</button>
          <button class="gbtn danger" data-act="sell" data-uid="${item.uid}" ${isEq ? "disabled" : ""}>판매 ${gearSellValue(item)}</button>
        </div>`;
    }

    function renderGear() {
      const expEl = document.getElementById("gear-exp-num");
      if (expEl) expEl.textContent = progress.exp;
      const cnt = document.getElementById("inv-count");
      if (cnt) cnt.textContent = progress.gearItems.length;
      ["kangchan", "saeryeong"].forEach((c) => {
        const b = document.getElementById(`tab-gear-${c === "kangchan" ? "kc" : "sr"}`);
        if (b) b.classList.toggle("active", gearUi.char === c);
      });
      document.querySelectorAll("#gear-modal .gear-filters .chip[data-filter]").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-filter") === gearUi.filter);
      });
      renderEquipRow();
      renderGearList();
      renderGearDetail();
    }

    (function wireGear() {
      const modal = document.getElementById("gear-modal");
      if (!modal) return;
      document.getElementById("gear-toggle").onclick = () => gearOpen();
      document.getElementById("btn-close-gear").onclick = () => gearClose();
      document.getElementById("tab-gear-kc").onclick = () => { gearUi.char = "kangchan"; renderGear(); };
      document.getElementById("tab-gear-sr").onclick = () => { gearUi.char = "saeryeong"; renderGear(); };
      document.getElementById("gear-bulk-sell").onclick = () => gearBulkSell();
      if (modal.addEventListener) {
        modal.addEventListener("click", (ev) => {
          const t = ev.target && ev.target.closest ? ev.target.closest("[data-act]") : null;
          if (!t) {
            const f = ev.target && ev.target.closest ? ev.target.closest("[data-filter]") : null;
            if (f) { gearUi.filter = f.getAttribute("data-filter"); renderGear(); }
            return;
          }
          const act = t.getAttribute("data-act");
          const uid = t.getAttribute("data-uid");
          if (act === "select") { gearUi.sel = uid; gearMsg = null; renderGear(); }
          else if (act === "equip") gearEquip(uid);
          else if (act === "enhance") gearEnhance(uid);
          else if (act === "lock") { const it = gearByUid(uid); if (it) it.locked = !it.locked; renderGear(); }
          else if (act === "sell") gearSell(uid);
        });
      }
      // 필터 칩 — innerHTML로 갈아끼우지 않는 고정 칩이라 직접 연결
      document.querySelectorAll("#gear-modal .gear-filters .chip[data-filter]").forEach((b) => {
        b.onclick = () => { gearUi.filter = b.getAttribute("data-filter"); renderGear(); };
      });
    })();

    window.__gear = { create: gearCreate, stats: gearItemStats, equip: gearEquip, enhance: gearEnhance,
      award: gearAward, bonus: gearEquipBonus, items: () => progress.gearItems, ui: gearUi, bulkSell: gearBulkSell };

    // =========================================================================
    // [v38-1] 자동 저장 / 복원 (localStorage)
    //   저장 대상: 인벤토리·장착 장비·경험치·화폐·레벨/스탯·스킬 레벨·
    //             방문 지역·퀘스트·봉인석 진행도·소리 설정·현재 위치
    // =========================================================================
