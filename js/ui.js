/* =========================================================================
 * 착귀갑사-연  js/ui.js
 * 무공창·마을 상점·조선 10도 지도·메뉴 패널
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (13개) ---
   skillUiChar, skillUiType, getUpgradeCost, canAfford, payCost, renderSkillModal
   openNpcShop, mapModal, mapCanvas, mapCtx, renderStageList, renderMobCodex
   drawJoseonMap
   ------------------------------------ */
    let skillUiChar = "kangchan";
    let skillUiType = "active";

    function getUpgradeCost(nextLv) {
      if (nextLv === 1) return { yeop: 60, jade: 0, silver: 0, gold: 0, label: "엽전 60" };
      if (nextLv === 2) return { yeop: 140, jade: 1, silver: 0, gold: 0, label: "엽전 140 + 옥반지 1" };
      if (nextLv === 3) return { yeop: 260, jade: 2, silver: 1, gold: 0, label: "엽전 260 + 옥반지 2 + 은화 1" };
      if (nextLv === 4) return { yeop: 450, jade: 4, silver: 2, gold: 1, label: "엽전 450 + 옥반지 4 + 은화 2 + 금화 1" };
      return { yeop: 800, jade: 6, silver: 4, gold: 2, label: "엽전 800 + 옥반지 6 + 은화 4 + 금화 2" };
    }

    function canAfford(cost) {
      return progress.yeop >= cost.yeop && progress.jade >= cost.jade && progress.silver >= cost.silver && progress.gold >= cost.gold;
    }

    function payCost(cost) {
      progress.yeop -= cost.yeop; progress.jade -= cost.jade; progress.silver -= cost.silver; progress.gold -= cost.gold;
      requestSave();          // [v38] 구매·수련 → 자동 저장
    }

    function renderSkillModal() {
      const grid = document.getElementById("skill-grid");
      grid.innerHTML = "";
      // [v48] 콤보 순서 편집기는 '공격 스킬' 탭에서만 보인다
      const ceEl = document.getElementById("combo-editor");
      if (ceEl) {
        if (skillUiType === "active") { ceEl.style.display = "block"; renderComboEditor(); }
        else ceEl.style.display = "none";
      }
      // [v36] 커맨드 무공 탭 — 각 무공의 발동 커맨드를 배지로 보여 준다
      if (skillUiType === "command") {
        const arts = COMMAND_ARTS[skillUiChar];
        COMMAND_ORDER.forEach((cmdKey) => {
          const art = arts[cmdKey];
          if (!art) return;      // [v48] 캐릭터별로 없는 커맨드(이기어검술은 강찬 전용)
          const lv = Math.max(1, getSkillLevel(skillUiChar === "kangchan" ? "kc_a1" : "sr_a1"));
          void lv;
          const card = document.createElement("div");
          card.className = "card-item";
          card.style.borderColor = art.color;
          card.innerHTML = `
            <div class="ci-main">
              ${skIconHtml("cmd:" + skillUiChar + ":" + cmdKey, "card-ico")}
              <div class="ci-txt">
                <h4><span>${art.name}</span><span class="cmd-badge">${COMMAND_LABEL[cmdKey]}</span></h4>
                <p>${COMMAND_DESC[cmdKey]}</p>
              </div>
            </div>
            <div class="card-footer">
              <span style="color:#fbbf24; font-size:11px;">${art.cost > 0 ? `기력 ${art.cost}칸 소모` : "기력 소모 없음"} · 재사용 ${art.cd || CMD_ART_CD}초</span>
              <span style="color:#67e8f9; font-size:11px;">즉시 발동 · 장착 슬롯과 무관</span>
            </div>
          `;
          grid.appendChild(card);
        });
        return;
      }
      const list = SKILL_DB[skillUiChar][skillUiType];
      const eq = progress.equippedSkills[skillUiChar];

      if (skillUiType === "passive") {
        const unlockedSealIds = progress.sealPassives || [];
        if (unlockedSealIds.length > 0) {
          unlockedSealIds.forEach((pid) => {
            const sp = SEAL_PASSIVE_POOL.find((x) => x.id === pid);
            if (!sp) return;
            const sc = document.createElement("div");
            sc.className = "card-item";
            sc.style.borderColor = "#38bdf8";
            sc.innerHTML = `<div class="ci-main">${skIconHtml(sp.id, "card-ico")}<div class="ci-txt"><h4><span>⚡ ${sp.name}</span><span style="color:#38bdf8;">봉인 각성 · 발동중</span></h4><p>${sp.desc}</p></div></div>`;
            grid.appendChild(sc);
          });
        }
      }

      list.forEach((sk) => {
        const lv = getSkillLevel(sk.id);
        const isMax = lv >= 5;
        const cost = getUpgradeCost(lv + 1);
        const card = document.createElement("div");
        card.className = "card-item";
        const isDedicated = skillUiType === "active" && !!sk.special;   // [v48] 이기어검술 — 아도겐 커맨드 전용
        const badgeText = skillUiType === "active"
          ? (isDedicated
            ? `커맨드 ↓↘→+공격 · 기력 ${sk.cost}칸 · 재사용 ${sk.cd}초 · 지속 ${sk.duration}초 · Lv.${lv}/5`
            : `게이지 ${sk.cost}칸 · Lv.${lv}/5`)
          : `패시브 · Lv.${lv}/5`;
        const cmdKey = skillUiType === "active" ? Object.keys(COMMAND_ARTS[skillUiChar]).find((c) => COMMAND_ARTS[skillUiChar][c].name === sk.name) : null;
        card.innerHTML = `
          <div class="ci-main">
            ${skIconHtml(sk.id, "card-ico")}
            <div class="ci-txt">
              <h4><span>${sk.name}</span><span style="color:#38bdf8;">${badgeText}</span>${cmdKey ? `<span class="cmd-badge">${COMMAND_LABEL[cmdKey]}</span>` : ""}</h4>
              <p>${sk.desc}</p>
            </div>
          </div>
          <div class="card-footer">
            <span style="color:#fbbf24; font-size:11px;">${isMax ? "최고 5단계 달성!" : "필요: " + cost.label}</span>
            <div>
              ${!isMax ? `<button class="btn-buy" ${canAfford(cost) ? "" : "disabled"}>${lv === 0 ? "습득" : "강화"}</button>` : ""}
              ${isDedicated ? '<span style="color:#67e8f9; font-size:11px; font-weight:800;">↓↘→+공격</span>'
                : (skillUiType === "active" && lv > 0 ? `<button class="btn-equip">${eq[0] === sk.id ? "슬롯1 장착중" : (eq[1] === sk.id ? "슬롯2 장착중" : "슬롯 장착")}</button>` : "")}
            </div>
          </div>
        `;
        const buyBtn = card.querySelector(".btn-buy");
        if (buyBtn) {
          buyBtn.onclick = () => {
            if (!canAfford(cost)) return;
            payCost(cost);
            progress.skillLevels[sk.id] = lv + 1;
            SFX.playSkill(); updateHud(); renderSkillModal();
          };
        }
        const eqBtn = card.querySelector(".btn-equip");
        if (eqBtn) {
          eqBtn.onclick = () => {
            if (eq[0] !== sk.id && eq[1] !== sk.id) { eq[1] = eq[0]; eq[0] = sk.id; }
            SFX.playCoin(); updateHud(); renderSkillModal();
          };
        }
        grid.appendChild(card);
      });
    }

    document.getElementById("skill-toggle").onclick = () => { document.getElementById("skill-modal").classList.add("open"); renderSkillModal(); };
    document.getElementById("btn-close-skill").onclick = () => document.getElementById("skill-modal").classList.remove("open");
    document.getElementById("tab-sk-kc").onclick = () => { skillUiChar = "kangchan"; document.getElementById("tab-sk-kc").classList.add("active"); document.getElementById("tab-sk-sr").classList.remove("active"); renderSkillModal(); };
    document.getElementById("tab-sk-sr").onclick = () => { skillUiChar = "saeryeong"; document.getElementById("tab-sk-sr").classList.add("active"); document.getElementById("tab-sk-kc").classList.remove("active"); renderSkillModal(); };
    document.getElementById("tab-sk-active").onclick = () => { skillUiType = "active"; document.getElementById("tab-sk-active").classList.add("active"); document.getElementById("tab-sk-passive").classList.remove("active"); document.getElementById("tab-sk-command").classList.remove("active"); renderSkillModal(); };
    document.getElementById("tab-sk-passive").onclick = () => { skillUiType = "passive"; document.getElementById("tab-sk-passive").classList.add("active"); document.getElementById("tab-sk-active").classList.remove("active"); document.getElementById("tab-sk-command").classList.remove("active"); renderSkillModal(); };
    // [v36] 커맨드 무공 탭
    document.getElementById("tab-sk-command").onclick = () => {
      skillUiType = "command";
      document.getElementById("tab-sk-command").classList.add("active");
      document.getElementById("tab-sk-active").classList.remove("active");
      document.getElementById("tab-sk-passive").classList.remove("active");
      renderSkillModal();
    };

    function openNpcShop(npcId) {
      if (npcId === "master") {
        document.getElementById("skill-modal").classList.add("open");
        renderSkillModal();
        return;
      }
      const modal = document.getElementById("shop-modal");
      const title = document.getElementById("shop-title");
      const line = document.getElementById("shop-npc-line");
      const grid = document.getElementById("shop-grid");
      grid.innerHTML = "";
      modal.classList.add("open");
      // [v44] 상점 주인 초상화
      setPortraitThumb(document.getElementById("shop-npc-portrait"), npcPortraitById(npcId));

      if (npcId === "smith") {
        title.textContent = `${getTownNpcNames(state.doIndex, currentTownIdx()).smith} — 무기 & 도포 방어구 단조`;
        line.textContent = "“산속 악귀들이 단단해졌더군. 엽전과 옥반지를 주면 무기와 도포를 벼려 주지!”";
        const items = [
          { name: `강찬·새령 무기 강화 (현재 Lv.${progress.weaponLv}/5)`, desc: "모든 기본 검술 및 특수 무공 공격력 +22% 상승", isMax: progress.weaponLv >= 5, cost: getUpgradeCost(progress.weaponLv), onBuy: () => { progress.weaponLv++; } },
          { name: `흑모 도포·자수 복식 방어 강화 (현재 Lv.${progress.armorLv}/5)`, desc: "최대 체력 +35 상승 및 맷집 강화", isMax: progress.armorLv >= 5, cost: getUpgradeCost(progress.armorLv), onBuy: () => { progress.armorLv++; state.hp += 35; } }
        ];
        items.forEach((it) => {
          const card = document.createElement("div");
          card.className = "card-item";
          card.innerHTML = `<div><h4>${it.name}</h4><p>${it.desc}</p></div><div class="card-footer"><span style="color:#fbbf24;">${it.isMax ? "최고 단계!" : it.cost.label}</span>${!it.isMax ? `<button class="btn-buy" ${canAfford(it.cost) ? "" : "disabled"}>강화하기</button>` : ""}</div>`;
          const btn = card.querySelector(".btn-buy");
          if (btn) btn.onclick = () => { if (!canAfford(it.cost)) return; payCost(it.cost); it.onBuy(); SFX.playSkill(); updateHud(); openNpcShop("smith"); };
          grid.appendChild(card);
        });
      } else if (npcId === "medic") {
        title.textContent = `${getTownNpcNames(state.doIndex, currentTownIdx()).medic} — 약방 & 회복 탕약`;
        line.textContent = "“다치신 곳은 없나요? 마을 안에서는 탕약으로 기운을 북돋울 수 있어요.”";
        const items = [
          { name: "체력 즉시 완치 치료", desc: "강찬과 새령의 체력을 최대치까지 즉시 회복합니다.", cost: { yeop: 30, jade: 0, silver: 0, gold: 0, label: "엽전 30" }, onBuy: () => { state.hp = state.maxHp; } },
          { name: `산삼 회복 탕약 구매 (보유: ${progress.potions}개)`, desc: "즉시 체력 60을 회복합니다.", cost: { yeop: 50, jade: 0, silver: 0, gold: 0, label: "엽전 50" }, onBuy: () => { progress.potions++; state.hp = Math.min(state.maxHp, state.hp + 60); } }
        ];
        items.forEach((it) => {
          const card = document.createElement("div");
          card.className = "card-item";
          card.innerHTML = `<div><h4>${it.name}</h4><p>${it.desc}</p></div><div class="card-footer"><span style="color:#fbbf24;">${it.cost.label}</span><button class="btn-buy" ${canAfford(it.cost) ? "" : "disabled"}>구매</button></div>`;
          card.querySelector(".btn-buy").onclick = () => { if (!canAfford(it.cost)) return; payCost(it.cost); it.onBuy(); SFX.playCoin(); updateHud(); openNpcShop("medic"); };
          grid.appendChild(card);
        });
      }
    }
    document.getElementById("btn-close-shop").onclick = () => document.getElementById("shop-modal").classList.remove("open");

    // =========================================================================
    // [조선 10도 전체 지도 UI]
    // =========================================================================
    const mapModal = document.getElementById("joseon-map-modal");
    const mapCanvas = document.getElementById("map-canvas");
    const mapCtx = mapCanvas.getContext("2d");

    function renderStageList(doIdx) {
      const d = JOSEON_DOS[doIdx];
      document.getElementById("stage-list-title").textContent = `${d.name} · 거점 마을 & 1~${doStageTotal(doIdx)} 스테이지 (최고 명산: ${d.peakMountain})`;
      const grid = document.getElementById("stage-grid");
      grid.innerHTML = "";
      renderMobCodex(doIdx);   // [v45] 요괴 도감

      const townInfos = getTownListForDo(d);
      const clusters = doStageClusters(doIdx).map((c) => ({ town: townInfos[c.town], stages: c.stages }));   // [v62.2] 전라도는 1마을에 4막 포함
      clusters.forEach((cl) => {
        const tBtn = document.createElement("button");
        tBtn.type = "button";
        const isTCur = state.doIndex === doIdx && state.zoneType === "town" && state.stageIndex === cl.town.townIdx;
        tBtn.className = "stage-item town-stage" + (isTCur ? " active" : "");
        const tGiver = getTownNpcNames(doIdx, cl.town.townIdx).quest;
        tBtn.innerHTML = `<i class="p-thumb stage-thumb" style="background-position:${portraitPosOf(giverPortrait(doIdx, cl.town.townIdx, tGiver))}"></i>`
          + `<span class="stage-tt"><strong>🏘 [마을 ${cl.town.townIdx + 1}] ${cl.town.name}</strong><span>안전 구역 · ${tGiver}</span></span>`;
        tBtn.onclick = () => { mapModal.classList.remove("open"); enterZone(doIdx, "town", cl.town.townIdx); };
        grid.appendChild(tBtn);

        cl.stages.forEach((sIdx) => {
          const vName = d.villages[sIdx];
          const btn = document.createElement("button");
          btn.type = "button";
          const isBoss = sIdx === 9;
          const isSeal = (sIdx === 2 || sIdx === 5 || sIdx === 9);
          const isCur = state.doIndex === doIdx && state.zoneType === "stage" && state.stageIndex === sIdx;
          btn.className = "stage-item" + (isBoss ? " boss-stage" : "") + (isCur ? " active" : "");
          const tag = isBoss ? "★ 보스·봉인" : (isSeal ? "🐯 마지막 필드(봉인)" : "📜 필드(구출·이벤트)");
          // [v44] 카드 왼쪽에 그 구역 얼굴 — 보스=도별 대보스, 필드=산적·악귀
          const isGumihoCard = !isBoss && isGumihoStage(doIdx, sIdx);
          const picKey = isBoss ? DO_BOSS_PORTRAIT[doIdx]
            : (isGumihoCard ? "gumho" : fieldEnemyPortrait(doIdx, sIdx));
          btn.innerHTML = `<i class="p-thumb stage-thumb" style="background-position:${portraitPosOf(picKey)}"></i>`
            + `<span class="stage-tt">`
            + (isBoss
              ? `<strong>★ ${stageActNo(doIdx, sIdx)}막 [${tag}] · ${vName} 산길</strong><span>${d.peakMountain} · ${d.bossTitle}</span>`
              : `<strong>${stageActNo(doIdx, sIdx)}막 [${tag}] · ${vName} 산길</strong>`
                + `<span>${d.villageNotes[sIdx]}${isGumihoCard ? " · 🦊 구미호 출몰" : ""}</span>`)
            + `</span>`;
          btn.onclick = () => { mapModal.classList.remove("open"); enterZone(doIdx, "stage", sIdx); };
          grid.appendChild(btn);
        });
      });
    }

    // [v45] 요괴 도감 렌더 — 선택한 도의 산길에 나오는 요괴를 초상화 칩으로
    function renderMobCodex(doIdx) {
      const box = document.getElementById("mob-codex");
      if (!box) return;
      const list = [
        { key: "bandit", name: "산적 4종" },
        { key: "wonhonggwi", name: "망자" },
        { key: "cheonyeogwisin", name: "처녀귀신" },
        { key: "eodoksini", name: "거신 악귀" }
      ];
      if (doIdx >= GUMIHO_MIN_DO) list.push({ key: "gumho", name: "구미호", hot: true });
      if (doIdx >= DOKKAEBI_MIN_DO) list.push({ key: "dokkaebi", name: "도깨비" });   // [v46]
      box.innerHTML = list.map((m) => `<span class="mob-chip${m.hot ? " top" : ""}">`
        + `<i class="p-thumb mob-thumb" style="background-position:${portraitPosOf(m.key)}"></i>${m.name}</span>`).join("");
    }

    function drawJoseonMap() {
      const w = mapCanvas.width, h = mapCanvas.height;
      mapCtx.clearRect(0, 0, w, h);
      mapCtx.fillStyle = "#1c2434"; mapCtx.strokeStyle = "#8a6d3b"; mapCtx.lineWidth = 2;
      mapCtx.beginPath();
      mapCtx.moveTo(w * 0.20, h * 0.06); mapCtx.lineTo(w * 0.62, h * 0.05); mapCtx.lineTo(w * 0.84, h * 0.14);
      mapCtx.lineTo(w * 0.65, h * 0.36); mapCtx.lineTo(w * 0.82, h * 0.68); mapCtx.lineTo(w * 0.62, h * 0.88);
      mapCtx.lineTo(w * 0.24, h * 0.89); mapCtx.lineTo(w * 0.16, h * 0.52); mapCtx.lineTo(w * 0.17, h * 0.22);
      mapCtx.closePath(); mapCtx.fill(); mapCtx.stroke();

      const routeOrder = [0, 1, 2, 4, 3, 5, 6, 7, 8, 9];
      mapCtx.strokeStyle = "rgba(251, 191, 36, 0.45)"; mapCtx.lineWidth = 2; mapCtx.setLineDash([5, 4]);
      mapCtx.beginPath();
      routeOrder.forEach((idx, i) => {
        const d = JOSEON_DOS[idx];
        if (i === 0) mapCtx.moveTo(d.mx * w, d.my * h);
        else mapCtx.lineTo(d.mx * w, d.my * h);
      });
      mapCtx.stroke(); mapCtx.setLineDash([]);

      JOSEON_DOS.forEach((d, idx) => {
        const px = d.mx * w, py = d.my * h;
        const isSel = state.mapSelectedDo === idx, isCur = state.doIndex === idx;
        mapCtx.fillStyle = isCur ? "#ef4444" : (isSel ? "#f59e0b" : "#38bdf8");
        mapCtx.beginPath(); mapCtx.arc(px, py, isSel || isCur ? 11 : 8, 0, Math.PI * 2); mapCtx.fill();
        mapCtx.strokeStyle = "#fff"; mapCtx.lineWidth = 1.5; mapCtx.stroke();
        mapCtx.fillStyle = "#fef3c7"; mapCtx.font = "bold 12px 'Malgun Gothic', sans-serif"; mapCtx.textAlign = "center";
        mapCtx.fillText(d.name, px, py - 14);
      });
    }

    mapCanvas.addEventListener("pointerdown", (e) => {
      const rect = mapCanvas.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * mapCanvas.width;
      const sy = ((e.clientY - rect.top) / rect.height) * mapCanvas.height;
      let bestIdx = 0, bestDist = Infinity;
      JOSEON_DOS.forEach((d, idx) => {
        const dist = Math.hypot(d.mx * mapCanvas.width - sx, d.my * mapCanvas.height - sy);
        if (dist < bestDist) { bestDist = dist; bestIdx = idx; }
      });
      state.mapSelectedDo = bestIdx;
      drawJoseonMap(); renderStageList(bestIdx);
    });

    document.getElementById("map-toggle").onclick = () => { state.mapSelectedDo = state.doIndex; mapModal.classList.add("open"); drawJoseonMap(); renderStageList(state.mapSelectedDo); };
    document.getElementById("btn-close-map").onclick = () => mapModal.classList.remove("open");

    // [v48] ☰ 메뉴 — ☰ 버튼 왼쪽으로 가로 일렬 슬라이드(오른쪽→왼쪽)
    //   · 항목(지도·인벤·무공)은 그대로 모달을 열고, ⚙️ 기타만 항목 아래로 세부 패널이 펼쳐진다
    (function wireMenuPanel() {
      const panel = document.getElementById("menu-panel");
      const btn = document.getElementById("menu-toggle");
      const bar = document.getElementById("menu-bar");
      const sub = document.getElementById("ms-sub");
      const isOpen = () => panel.classList.contains("open");

      function layout() {
        const wrap = document.getElementById("game-wrap");
        if (!wrap || !btn || !panel) return;
        const wr = wrap.getBoundingClientRect(), br = btn.getBoundingClientRect();
        panel.style.right = Math.max(6, Math.round(wr.right - br.left + 6)) + "px";
        panel.style.top = Math.max(4, Math.round(br.top - wr.top)) + "px";
        if (isOpen() && sub && sub.classList.contains("open")) positionSub(document.getElementById("ms-etc"));
      }
      function positionSub(item) {
        if (!sub || !item) return;
        const br = bar.getBoundingClientRect();
        const ir = item.getBoundingClientRect();
        const pr = panel.getBoundingClientRect();
        sub.style.right = Math.max(0, Math.round(br.right - ir.right)) + "px";
        const portrait = window.innerHeight > window.innerWidth;
        const leftCol = document.querySelector(".left-hud");
        let topAbs;
        if (portrait && leftCol) {
          // 세로 — 왼쪽 위 칸(미니맵·퀘스트) 아래로 내려 겹침 0
          const lc = leftCol.getBoundingClientRect();
          topAbs = Math.round(lc.bottom + 6);
          sub.style.top = Math.max(0, Math.round(topAbs - pr.top)) + "px";
          sub.style.width = Math.max(150, Math.round(Math.min(216, ir.right - lc.right - 10))) + "px";
        } else {
          topAbs = Math.round(pr.bottom + 6);
          sub.style.top = "calc(100% + 6px)";
          sub.style.width = "208px";
        }
        // 화면 밖으로 넘치지 않게 — 남은 높이만큼만 쓰고 안에서 스크롤
        sub.style.maxHeight = Math.max(150, Math.round(window.innerHeight - topAbs - 10)) + "px";
      }
      function closeSub() {
        if (!sub) return;
        sub.classList.remove("open");
        sub.setAttribute("aria-hidden", "true");
        bar.querySelectorAll(".ms-item.active").forEach((x) => x.classList.remove("active"));
      }
      function setOpen(open) {
        layout();
        panel.classList.toggle("open", !!open);
        panel.setAttribute("aria-hidden", open ? "false" : "true");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.classList.toggle("open", !!open);
        if (!open) closeSub();
      }
      btn.onclick = (e) => { if (e && e.stopPropagation) e.stopPropagation(); setOpen(!isOpen()); };
      document.getElementById("menu-close").onclick = () => setOpen(false);
      const barClose = document.getElementById("ms-bar-close");
      if (barClose) barClose.onclick = () => setOpen(false);
      document.getElementById("ms-etc").onclick = (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        const item = e.currentTarget;
        if (sub.classList.contains("open")) { closeSub(); item.classList.remove("active"); return; }
        sub.classList.add("open");
        positionSub(item);
        sub.setAttribute("aria-hidden", "false");
        item.classList.add("active");
      };
      // 지도·인벤·무공은 원래 하던 대로 모달을 열고 메뉴를 접는다
      ["map-toggle", "gear-toggle", "skill-toggle"].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const prev = el.onclick;
        el.onclick = (e) => {
          if (typeof prev === "function") prev(e);
          setOpen(false);
        };
      });
      // 바깥(필드)을 누르면 접는다 — 패널·모달 내부 터치는 예외
      document.addEventListener("pointerdown", (e) => {
        if (!isOpen()) return;
        const t = e.target;
        if (t && t.closest && t.closest("#menu-panel, #menu-toggle, .full-modal, #editor-bar, #editor-palette, #reset-confirm")) return;
        setOpen(false);
      });
      window.addEventListener("resize", layout);
      window.addEventListener("orientationchange", () => setTimeout(layout, 140));
      layout();
      window.__menuPanel = { setOpen, isOpen, layout, closeSub };
      // [분리] 숨은 맵 에디터 배선(v39WireEditorUI)은 js/editor.js 끝에서 부른다 — 파일이 나뉘어 함수 호이스팅이 닿지 않는다.
    })();

    // =========================================================================
    // [v36] 커맨드 무공 · 반격기 · 달리기
    //   · 조이스틱/방향키는 8방으로 양자화해 히스토리에 쌓는다 (중심 데드존 0.30)
    //   · 방향이 바뀔 때만 기록하므로 ↓ → ↘ → → 로 둥글게 쓸어도 ↓→ 커맨드로 인식된다
    //   · 각 단계는 CMD_WINDOW(0.45초) 안에 들어와야 한다
    // =========================================================================
