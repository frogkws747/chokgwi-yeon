/* =========================================================================
 * 착귀갑사-연  js/editor.js
 * DEV 맵 에디터 (상태·조이스틱 + 팔레트·배치·내보내기) — 아래 NOTE 참조
 * 이 파일은 원본에서 두 구간(에디터 조이스틱·상태 + 팔레트·배치·내보내기)을 이어 붙였다.
 *   앞 구간이 먼저 실행되어야 하므로 순서를 바꾸지 않는다.
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (100개) ---
   edJoy, ED_JOY_R, edJoyEl, edJoySyncMode, edJoySetMode, edJoyTrack
   edJoyRelease, v58EditorTick, v58WireEditorJoy, customMaps, zoneCustom, zoneHideDefaults
   v39Seq, editorState, TILE_TW, PROP_CW, TILE_PROP_KEYS, TOTEM_KEYS
   TOTEM_FW, CUSTOM_MAPS_KEY, V39_CATS, V39_LAYER_NAME, V39_LAYER_ORDER, V39_BUILDING_ITEMS
   V39_FLOOR_CATS, V39_FLOOR_KEYS, v39IsFloorKey, v39IsFloorDef, v39DefaultLayer, v39SortY
   v39ExportText, v39ToastTimer, v39Def, currentZoneKey, v39NormZone, v39ZoneEntry
   loadCustomMaps, saveCustomMaps, refreshZoneCustom, drawV39Prop, v39Z, decorFloor
   decorSeed, decorRand, isMountainField, DECOR_KEEP_OUT, decorBlocked, decorTry
   buildZoneDecor, decorBelt, DECOR_BELT_H, drawDecorSprite, bakeDecorBelt, drawDecorItem
   drawDecorBelt, drawDecorLayer, drawCustomMapLayer, v39ClampCam, v39HitAt, v39Snapshot
   v39Place, v39Delete, v39Duplicate, v39Undo, v39Scale, v39CycleLayer
   v39Order, v46RotOf, v46FlipOf, v39Rotate, v39FlipToggle, v39SnapXY
   openEditor, closeEditor, v39WorldPoint, v39PointerDown, v39PointerMove, v39PointerUp
   drawEditorOverlay, drawEditorSelection, v39El, v39Toast, v39SyncZoneLabel, v39SyncHideBtn
   v39SetHideDefaults, v39ToggleHideDefaults, v39SyncEditRow, v39Chip, v39BuildPalette, v39Export
   v39CopyExport, v39Reset, v39TapBadge, v39UnlockDev, v39WireEditorUI
   TUNE_CHARS, TUNE_ANIM_LABEL, v638Tune, v638TuneAnims, v638TuneRaw, v638TuneCharIndex, v638TuneFillChars
   v638TuneFillAnims, v638TuneBuild, v638TuneCycle, v638TunePickKey, v638TunePickAnim, v638TuneSync, v638TuneSet
   v638TuneStep, v638TuneFlip, v638TuneReset, v638TuneCopy, v638TuneOpen, v638TuneClose, v638TuneWire
   ------------------------------------ */
    const edJoy = { x: 0, y: 0, active: false, id: null, mode: "cam", moving: false, lastWarn: 0, presses: 0 };
    const ED_JOY_R = 42;
    function edJoyEl(id) { return document.getElementById(id); }
    function edJoySyncMode() {
      const c = edJoyEl("ej-mode-cam"), s = edJoyEl("ej-mode-sel");
      if (c && c.classList) c.classList.toggle("on", edJoy.mode === "cam");
      if (s && s.classList) s.classList.toggle("on", edJoy.mode === "sel");
    }
    function edJoySetMode(m) {
      edJoy.mode = (m === "sel") ? "sel" : "cam";
      edJoy.x = 0; edJoy.y = 0; edJoy.moving = false;
      const knob = edJoyEl("ej-knob");
      if (knob && knob.style) knob.style.transform = "translate(0,0)";
      edJoySyncMode();
      v39Toast(edJoy.mode === "cam"
        ? "📷 화면 이동 — 조이스틱으로 맵을 둘러보세요 (드래그해도 장식은 안 집힙니다)"
        : "🎯 선택물 이동 — 먼저 오브젝트를 톡 눌러 고른 뒤 조이스틱을 미세요");
      return edJoy.mode;
    }
    function edJoyTrack(cx, cy) {
      const ring = edJoyEl("ej-ring");
      let ox = 0, oy = 0;
      if (ring && ring.getBoundingClientRect) {
        const r = ring.getBoundingClientRect();
        if (r && r.width > 4) { ox = r.left + r.width / 2; oy = r.top + r.height / 2; }
      }
      let dx = cx - ox, dy = cy - oy;
      const d = Math.hypot(dx, dy);
      const lim = ED_JOY_R;
      if (d > lim && d > 0) { dx = dx / d * lim; dy = dy / d * lim; }
      edJoy.x = dx / lim;
      edJoy.y = dy / lim;
      const knob = edJoyEl("ej-knob");
      if (knob && knob.style) knob.style.transform = "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px)";
    }
    function edJoyRelease() {
      if (!edJoy.active && !edJoy.moving) { edJoy.x = 0; edJoy.y = 0; return; }
      edJoy.active = false; edJoy.id = null;
      edJoy.x = 0; edJoy.y = 0;
      const knob = edJoyEl("ej-knob");
      if (knob && knob.style) knob.style.transform = "translate(0,0)";
      if (edJoy.moving) {
        edJoy.moving = false;
        const it = editorState.sel;
        if (it) {
          // 조이스틱은 '미세 이동' — 격자 스냅 없이 1px 단위로만 다듬는다 (손으로 놓을 때만 격자)
          it.x = Math.round(it.x); it.y = Math.round(it.y);
          saveCustomMaps();
          v39SyncEditRow();
          v39Toast("🎯 " + it.x + ", " + it.y + " 로 옮겼습니다");
        }
      }
    }
    function v58EditorTick(dt) {
      if (!editorState.on) return;
      const mag = Math.hypot(edJoy.x, edJoy.y);
      if (mag < 0.09) return;
      if (edJoy.mode === "cam") {
        state.cameraX += edJoy.x * 980 * dt;
        state.cameraY += edJoy.y * 680 * dt;
        v39ClampCam();
        return;
      }
      const it = editorState.sel;
      if (!it) {
        const now = Date.now();
        if (now - (edJoy.lastWarn || 0) > 1800) {
          edJoy.lastWarn = now;
          v39Toast("🎯 먼저 옮길 오브젝트를 톡 눌러 고르세요");
        }
        return;
      }
      if (!edJoy.moving) { v39Snapshot(); edJoy.moving = true; }
      // 미세 이동이라 격자에 물리지 않는다 — 놓을 때 1px 단위로만 다듬는다
      it.x = Math.max(-240, Math.min(TUNING.worldW + 240, it.x + edJoy.x * 280 * dt));
      it.y = Math.max(TUNING.walkTop - 240, Math.min(TUNING.walkBottom + 200, it.y + edJoy.y * 210 * dt));
      v39SyncEditRow();
    }
    function v58WireEditorJoy() {
      if (edJoy.wired) { edJoySyncMode(); return; }
      edJoy.wired = true;
      const ring = edJoyEl("ej-ring");
      if (ring && ring.addEventListener) {
        const dn = (e) => {
          if (!editorState.on) return;
          edJoy.active = true; edJoy.id = e.pointerId; edJoy.presses = (edJoy.presses || 0) + 1;
          try { if (ring.setPointerCapture) ring.setPointerCapture(e.pointerId); } catch (err) {}
          edJoyTrack(e.clientX, e.clientY);
          if (e.preventDefault) e.preventDefault();
        };
        const mv = (e) => {
          if (!edJoy.active) return;
          if (edJoy.id != null && e.pointerId !== edJoy.id) return;
          edJoyTrack(e.clientX, e.clientY);
          if (e.preventDefault) e.preventDefault();
        };
        const up = () => edJoyRelease();
        ring.addEventListener("pointerdown", dn);
        ring.addEventListener("pointermove", mv);
        ring.addEventListener("pointerup", up);
        ring.addEventListener("pointercancel", up);
        ring.addEventListener("pointerleave", () => { if (edJoy.active) edJoyRelease(); });
      }
      const cb = edJoyEl("ej-mode-cam"), sb = edJoyEl("ej-mode-sel");
      if (cb) cb.onclick = (e) => { if (e && e.preventDefault) e.preventDefault(); edJoySetMode("cam"); };
      if (sb) sb.onclick = (e) => { if (e && e.preventDefault) e.preventDefault(); edJoySetMode("sel"); };
      edJoySyncMode();
    }

    // [v39] 에디터 상태는 부팅 시 loadCustomMaps()보다 먼저 선언되어야 한다 (TDZ 방지)
    let customMaps = {};
    let zoneCustom = [];
    let zoneHideDefaults = false;   // [v40] 이 구역의 기본 구조물 숨김 상태
    let v39Seq = 1;
    const editorState = {
      dev: false, on: false, tool: null, cat: "road", layer: "back", snap: true,
      rot: 0, flip: false,   // [v46] 새로 놓는 오브젝트의 기본 회전(도)·좌우 반전
      sel: null, undoStack: [], drag: null, pan: null, moved: false,
      resetArmed: 0, badgeTaps: []
    };

    const TILE_TW = 213, TILE_TH = 201, TILE_COLS = 6;
    const PROP_CW = 255, PROP_CH = 195;
    const TILE_PROP_KEYS = ["fence_a", "fence_b", "barricade", "straw", "dirt_mound", "rocks"];
    const TOTEM_KEYS = ["doltap", "shindang_tree", "hahoetal", "gayageum", "buried_sword", "jangseung", "baekho_stone", "carcass_mound", "sotdae", "sangyeo"];
    const TOTEM_FW = 215.0, TOTEM_FH = 161.4;

    // 동작 시작 시점 기록용 타임스탬프 (뚝뚝 끊김 없이 1번 프레임부터 연속 재생)
    const CUSTOM_MAPS_KEY = "hanyang-combo.customMaps.v1";
    const V39_CATS = [
      { id: "road", name: "길·바닥" },
      { id: "hanok", name: "강찬 집·한옥" },   // [v46]
      { id: "creek", name: "개울·물가" },
      { id: "village", name: "마을소품" },
      { id: "nature", name: "나무·자연" },
      { id: "building", name: "건물" },
      { id: "wall", name: "돌담·장승" },        // [v58] 기와 돌담 11 + 장승 10
      { id: "public", name: "관아·대장간" },     // [v58] 대장간 3 + 훈련소 3 + 관아 3
      { id: "light", name: "불빛·광원" }         // [v58] 초롱·화톳불·도깨비불
    ];
    // [v40] 층(레이어) 표기를 직관적으로 — 발밑(바닥) / Y정렬(중간) / 맨앞(전경)
    const V39_LAYER_NAME = { floor: "발밑(바닥)", back: "Y정렬(중간)", front: "맨앞(전경)" };
    const V39_LAYER_ORDER = ["floor", "back", "front"];
    // 기존 폐허 마을 건물 8채도 팔레트에 그대로 올린다 (추가 용량 없음)
    const V39_BUILDING_ITEMS = [
      { key: "house_thatch", label: "민가 초가집", cat: "building", building: true, w: 296, h: 182 },
      { key: "yangban", label: "양반 기와집", cat: "building", building: true, w: 344, h: 200 },
      { key: "house_derelict", label: "폐허 초가집", cat: "building", building: true, w: 320, h: 174 },
      { key: "shrine", label: "신당·감시초소", cat: "building", building: true, w: 316, h: 200 },
      { key: "tavern", label: "주막", cat: "building", building: true, w: 350, h: 221 },
      { key: "blacksmith", label: "무구점(대장간)", cat: "building", building: true, w: 336, h: 206 },
      { key: "clinic", label: "의원", cat: "building", building: true, w: 330, h: 204 },
      { key: "office", label: "포도청·관아", cat: "building", building: true, w: 372, h: 217 },
      // [v46] 강찬 집 · 한옥 6채 — 3열×2행 시트에서 누끼 딴 투명 스프라이트
      { key: "hanok_main", label: "강찬 집·본채", cat: "hanok", building: true, w: 380, h: 265 },
      { key: "hanok_annex", label: "강찬 집·별채", cat: "hanok", building: true, w: 300, h: 246 },
      { key: "hanok_gate", label: "강찬 집·대문", cat: "hanok", building: true, w: 330, h: 255 },
      { key: "hanok_thatch", label: "한옥 초가집", cat: "hanok", building: true, w: 340, h: 251 },
      { key: "hanok_l", label: "ㄱ자 한옥", cat: "hanok", building: true, w: 380, h: 280 },
      { key: "hanok_wallgate", label: "돌담 중문", cat: "hanok", building: true, w: 320, h: 233 }
    ];

    // ── [v40] 카테고리별 기본 레이어 ──────────────────────────────────
    //   발밑에 깔리고 캐릭터가 그 위를 걸어야 하는 것(길·바닥, 개울·물가 전체,
    //   밟고 지나가는 소품(평상))은 배치할 때 자동으로 floor(발밑) 레이어로 내린다.
    //   건물·나무·바위처럼 앞뒤로 서는 구조물만 back(Y정렬) 레이어에서 y로 정렬된다.
    const V39_FLOOR_CATS = { road: 1, creek: 1 };
    const V39_FLOOR_KEYS = ["bench_front", "bench_night"];   // 밟고 지나가는 평상
    // def 는 V39_META 항목이라 key가 없을 수 있으므로 key를 따로 받는다
    function v39IsFloorKey(key, def) {
      const d = def || v39Def(key);
      if (!d) return false;
      return !!(d.tile || V39_FLOOR_CATS[d.cat] || V39_FLOOR_KEYS.indexOf(key) >= 0);
    }
    function v39IsFloorDef(def) {
      return !!def && v39IsFloorKey(def.key, def);
    }
    function v39DefaultLayer(keyOrDef) {
      if (typeof keyOrDef === "string") return v39IsFloorKey(keyOrDef) ? "floor" : "back";
      const d = keyOrDef;
      if (!d) return "back";
      return v39IsFloorKey(d.key, d) ? "floor" : "back";
    }
    // [v40] 발밑(시각적 바닥) 정렬 키 — 아틀라스·건물 스프라이트는 아래 투명 여백이 없어 y가 곱 발밑이다.
    //   def.anchorY(0~1)를 지정하면 이미지 높이 비율로 발밑을 보정한다 (기본 1.0 = 이미지 하단 = 발밑)
    function v39SortY(it) {
      const def = v39Def(it.key);
      if (!def) return it.y;
      const a = (def.anchorY == null) ? 1 : def.anchorY;
      return it.y - Math.round(def.h * (it.s || 1) * (1 - a));
    }

    let v39ExportText = "";
    let v39ToastTimer = null;

    function v39Def(key) {
      if (V39_META[key]) return V39_META[key];
      if (V58_META[key]) return V58_META[key];   // [v58] 한옥·돌담·장승·광원
      for (let i = 0; i < V39_BUILDING_ITEMS.length; i++) {
        if (V39_BUILDING_ITEMS[i].key === key) return V39_BUILDING_ITEMS[i];
      }
      return null;
    }

    // ── 저장/로드 ─────────────────────────────────────────────────────────
    function currentZoneKey() {
      return `${state.doIndex}_${state.zoneType}_${state.stageIndex}`;
    }
    // [v40] 저장 포맷을 { items: [...], hideDefaults: boolean } 로 확장한다.
    //   v39까지의 배열 포맷([...])도 그대로 읽어낸다 (하위 호환).
    function v39NormZone(entry) {
      if (Array.isArray(entry)) return { items: entry, hideDefaults: false };
      if (entry && typeof entry === "object") {
        return {
          items: Array.isArray(entry.items) ? entry.items : [],
          hideDefaults: !!entry.hideDefaults
        };
      }
      return { items: [], hideDefaults: false };
    }
    function v39ZoneEntry(key) {
      const k = key || currentZoneKey();
      const entry = v39NormZone(customMaps[k]);
      customMaps[k] = entry;
      return entry;
    }
    function loadCustomMaps() {
      try {
        const raw = localStorage.getItem(CUSTOM_MAPS_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        const src = (parsed && typeof parsed === "object" && !Array.isArray(parsed)) ? parsed : {};
        customMaps = {};
        Object.keys(src).forEach((k) => { customMaps[k] = v39NormZone(src[k]); });
      } catch (e) { customMaps = {}; }
      refreshZoneCustom();
    }
    function saveCustomMaps() {
      try {
        const out = {};
        Object.keys(customMaps).forEach((k) => {
          const z = v39NormZone(customMaps[k]);
          out[k] = { items: z.items, hideDefaults: !!z.hideDefaults };
        });
        localStorage.setItem(CUSTOM_MAPS_KEY, JSON.stringify(out));
      } catch (e) {}
    }
    function refreshZoneCustom() {
      const entry = v39ZoneEntry();
      zoneCustom = entry.items;
      // [v59.1] 📏 예전 넓은 바닥 띠(310~1380)에 저장된 직접 배치도 압축 띠로 옮긴다.
      //   이미 띠 안(y ≤ 460)인 것은 건드리지 않으므로 다시 불러도 자리가 흔들리지 않는다.
      for (let ci = 0; ci < zoneCustom.length; ci++) {
        const cit = zoneCustom[ci];
        if (cit && typeof cit.y === "number" && cit.y > TUNING.walkBottom) cit.y = laneY(cit.y);
        // [v62.0] 📏 필드 폭이 3200 → 2600 으로 줄었다 — 옛 폭 기준으로 저장한 자리는 x 도 함께 옮긴다.
        //   (이미 2600 안에 있는 것은 건드리지 않으므로 다시 불러도 자리가 흔들리지 않는다)
        if (cit && state.zoneType === "stage" && typeof cit.x === "number" && cit.x > TUNING.worldW) cit.x = fieldX(cit.x);
      }
      zoneHideDefaults = !!entry.hideDefaults;
      v39SyncHideBtn();
      // [v63.6] 🛠️ 이 구역에 저장된 직접 배치가 있으면 에디터 아틀라스·건물 스프라이트를 1회 지연 로드.
      //   (일반 플레이에서도 유저가 깔아 둔 배치는 그대로 보여야 한다 — 깨지지 않게 유지)
      if (zoneCustom.length) ensureEditorAssets();
    }

    // ── 렌더링 ────────────────────────────────────────────────────────────
    function drawV39Prop(it) {
      const def = v39Def(it.key);
      if (!def) return;
      if (def.lightOnly) return;          // [v58] 광원 전용 소품 — 빛은 drawV58Lights 가 그린다
      const s = it.s || 1;
      // [v46] 회전(도)·좌우 반전 — 발밑(sortY)을 축으로 돌리고 뒤집는다
      const rotDeg = v46RotOf(it);
      const rotRad = rotDeg * Math.PI / 180;
      const flipX = v46FlipOf(it);
      if (def.building) {
        // [v40] 에디터 건물도 발밑(sortY)에 발을 붙이고, 현판 이름이 비지 않게 label을 함께 넘긴다
        ctx.save();
        ctx.translate(it.x, v39SortY(it));
        if (rotRad) ctx.rotate(rotRad);
        if (flipX) ctx.scale(-1, 1);
        drawProp({ kind: "house_slot", sprite: it.key, label: def.label || it.key, x: 0, y: 0, w: def.w * s, h: def.h * s });
        ctx.restore();
        return;
      }
      const cache = IMG_CACHE[def.sheet || "v39"];      // [v58] 시트별 아틀라스
      if (!cache || !cache.ready || !cache.img) return;
      const w = def.w * s, h = def.h * s;
      ctx.save();
      // [v40] 발밑(시각적 바닥) 좌표로 그린다 — sortY와 그리는 위치가 어깋나지 않게
      ctx.translate(it.x, v39SortY(it));
      if (rotRad) ctx.rotate(rotRad);
      if (flipX) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = true;
      if (def.tile) {
        ctx.drawImage(cache.img, def.ax, def.ay, def.w, def.h, -w / 2, -h / 2, w, h);
      } else {
        // [v54] 캐릭터용 타원 그림자 제거 — 아틀라스 64종은 모두 내용이 프레임 하단에 붙어 있어
        //   보정 없이 그리면 기단·뿌리가 배치 좌표 y에 정확히 닿는다 (실측 pad 0)
        ctx.drawImage(cache.img, def.ax, def.ay, def.w, def.h, -w / 2, -h, w, h);
      }
      ctx.restore();
    }
    // [v52] 층 안 순서 — z(뒤로 −/앞으로 +) 다음에 놓은 순서. 그리는 자리(sortY)는 건드리지 않는다.
    //   back 층에서는 z 1단계가 y정렬 1000px 편차라, 통째로 뒤/앞으로 보내는 효과가 난다.
    function v39Z(it) { return it && it.z ? (it.z | 0) * 1000 : 0; }
    // =========================================================================
    // [v55] 기본 필드 꾸미기 — 이미 내장된 고화질 아틀라스 에셋(소나무·고목·바위·풀숲·개울·
    //   울타리·석등·이정표·장독대 등 64종)만으로 구역마다 다른 배치를 만든다.
    //   · 지평선(y=270)을 가로지르는 '먼 나무줄기 → 경계 풀숲 → 앞쪽 큰 나무' 3겹으로 깔아
    //     원경 벽과 바닥 타일이 칼같이 끊어지지 않고 한 폭의 풍경으로 이어지게 한다
    //   · 안쪽은 걷는 길을 비우고 가장자리·위아래 띠에만 흩뿌린다 (동선을 막지 않는다)
    //   · 🧹 기본물 숨김(hideDefaults) 구역에서는 하나도 그리지 않는다
    // =========================================================================
    let decorFloor = [], decorBack = [], decorFront = [], decorSeq = 1;
    function decorSeed(a, b) {
      const s = (Math.imul((a | 0) + 1, 0x9E3779B1) ^ Math.imul((b | 0) + 7, 0x85EBCA6B)) >>> 0;
      return s || 12345;
    }
    function decorRand(seed) {
      let s = seed >>> 0;
      return function () {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    // 원경 B(안개 바위산)가 깔리는 구역 = 깊은 산속 (3막~)
    function isMountainField(stageIdx) {
      const st = (stageIdx == null ? state.stageIndex : stageIdx) | 0;
      return st >= 2;
    }
    // 포탈·시작 지점·구출민·봉인석·보스 자리는 비워 둔다
    const DECOR_KEEP_OUT = [[fieldX(160), 408], [320, 400], [fieldX(3020), 404], [fieldX(1760), 380], [fieldX(1760), 376],
      [fieldX(2560), 376], [fieldX(2480), 404], [fieldX(1120), 344], [fieldX(1500), 408]];   // [v59.1] 압축 띠 기준 · [v62.0] 2600 폭
    function decorBlocked(x, y) {
      for (let i = 0; i < DECOR_KEEP_OUT.length; i++) {
        // [v59.1] 압축 띠(310~460)에서는 세로 여유가 50px이면 충분하다
        if (Math.abs(x - DECOR_KEEP_OUT[i][0]) < 120 && Math.abs(y - DECOR_KEEP_OUT[i][1]) < 56) return true;
      }
      return false;
    }
    function decorTry(list, key, x, y, s, flip) {
      if (!v39Def(key) || decorBlocked(x, y)) return null;
      const def = v39Def(key);
      const it = {
        id: "d" + (decorSeq++), key: key,
        x: Math.round(x), y: Math.round(y),
        s: Math.round((s || 1) * 100) / 100,
        f: flip ? 1 : 0, flipX: !!flip, rot: 0,
        layer: def.tile ? "floor" : "back", z: 0
      };
      list.push(it);
      return it;
    }
    function buildZoneDecor() {
      decorFloor = []; decorBack = []; decorFront = [];
      if (state.zoneType !== "stage") return;      // 마을은 이미 건물 8채가 지평선을 채운다
      // [v62.0] 🧹 필드 파노라마가 나무·바위·길을 이미 그린다 — 그 위에 옛 소품을 또 심으면
      //   벽에 붙은 그림처럼 어긋난다. 기본 꾸미기는 끄고, 🛠️ 맵 에디터로 놓은 것만 그린다.
      if (typeof FIELD_PANO !== "undefined") {     // (파노라마 자산이 있는 판)
        if (typeof window !== "undefined" && window.__v55) window.__v55.decor = { floor: 0, back: 0, front: 0, off: true };
        return;
      }
      const st = state.stageIndex | 0;
      const mount = isMountainField(st);
      const rnd = decorRand(decorSeed(state.doIndex, st));
      const HZ = TUNING.walkTop - 40;              // 270 — 원경 벽과 바닥이 만나는 세계 Y
      const W = TUNING.worldW;
      const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];

      // [v56] 사용자 지적 — 들판 한복판의 장독대·항아리·울타리·석등·수레 같은 인공 소품을 전부 뺀다.
      //   남기는 것은 나무·풀숲·갈대·바위 같은 자연물뿐이고, 자리도 지평선 경계와 좌우 외곽으로 한정한다.
      //   수량도 절반 이하로 줄여 화면을 비운다(전투 자리 한가운데는 아무것도 놓지 않는다).
      const farKeys = mount ? ["pine", "snow_pine", "old_tree"]
                            : ["cherry_night", "maple_night", "pine"];
      const edgeKeys = mount ? ["shrub", "silver_grass", "mountain_rock", "reed_night"]
                             : ["shrub", "silver_grass", "mountain_rock"];
      const nearKeys = mount ? ["pine", "old_tree", "snow_pine", "rock_pampas"]
                             : ["cherry_night", "maple_night", "pine", "rock_pampas"];
      const sideKeys = mount ? ["mountain_rock", "pine", "shrub", "reed_night"]
                             : ["pine", "shrub", "mountain_rock", "rock_pampas"];

      // ── 1) [v58.1] 지평선 위에는 아무것도 심지 않는다.
      //   사용자: "필드에 벽에다가 나무를 왜 심어.. 캐릭터 움직이면 스크롤 되는 곳에 나무 있으니 부자연스럽자나"
      //   원경 벽은 0.4배로 흐르는 판이라 그 위에 1.0배 소품을 올리면 벽에 붙은 그림처럼 어긋난다.
      //   소품은 걷는 땅(walkTop 310)보다 충분히 아래, 지평선에서 60px 내려온 자리부터만 놓는다.
      const GY0 = LANE_TOP + 2;                    // [v59.1] 332 — 지평선 바로 아래(벽 밑동)

      // ── 2) 지평선 아래 첫 줄 — 낮은 풀숲 5점 (벽 밑동을 정갈하게 덮는다)
      for (let i = 0, n = 5; i < n; i++) {
        decorTry(decorBack, pick(edgeKeys), 210 + i * ((W - 420) / Math.max(1, n - 1)) + (rnd() - 0.5) * 110,
                 GY0 + 4 + rnd() * 14, 0.34 + rnd() * 0.14, rnd() < 0.5);
      }

      // ── 3) 뒤쪽 큰 나무 — [v59.1] 벽 밑동에 3그루만, 서로 멀리 떨어뜨린다
      {
        const spots = mount ? [0.18, 0.5, 0.8] : [0.16, 0.46, 0.8];
        for (let i = 0; i < spots.length; i++) {
          const bx = 320 + spots[i] * (W - 640) + (rnd() - 0.5) * 90;
          decorTry(decorBack, pick(nearKeys), bx, GY0 + 8 + rnd() * 14, 0.58 + rnd() * 0.12, rnd() < 0.5);
        }
      }

      // ── 4) 좌우 외곽 — 화면 가장자리 바깥쪽에 자연물 1점씩 (동선 가운데는 비운다)
      decorTry(decorBack, pick(sideKeys), 40 + rnd() * 50, GY0 + 24 + rnd() * 18, 0.7 + rnd() * 0.14, rnd() < 0.5);
      decorTry(decorBack, pick(sideKeys), W - 90 + rnd() * 40, GY0 + 24 + rnd() * 18, 0.7 + rnd() * 0.14, rnd() < 0.5);

      // ── 5) 발밑(floor) — [v59.1] 좁아진 바닥 띠에서는 개울·연못을 깔지 않는다
      //   (예전에는 화면 아래 넓은 흙바닥에 깔았지만, 이제 그 자리는 백호 HUD 뒤다)

      // ── 6) 맨앞(전경) — 화면 아래 모서리에 작은 갈대 두 포기만 (가운데 동선은 비운다)
      for (let i = 0, n = 2; i < n; i++) {
        const fx = i === 0 ? 80 + rnd() * 120 : W - 210 + rnd() * 120;
        decorTry(decorFront, pick(["silver_grass", "reed_night"]), fx,
                 TUNING.walkBottom + 16 + rnd() * 10, 0.44 + rnd() * 0.12, rnd() < 0.5);
      }

      bakeDecorBelt();      // 지평선 띠는 한 장으로 굽는다
      if (typeof window !== "undefined" && window.__v55) {
        window.__v55.decor = { floor: decorFloor.length, back: decorBack.length, front: decorFront.length };
      }
    }
    // 지평선 띠(발끝 y ≤ 310)는 캐릭터보다 항상 뒤에 서므로 구역마다 한 장으로 구워 둔다.
    //   → 프레임당 소품 수십 개 drawImage 대신 잘라 붙이기 1회 (모바일 렉 방지)
    let decorBelt = null;
    const DECOR_BELT_H = TUNING.walkTop + 2;      // 312 — 지평선 띠가 덮는 세계 Y 범위
    function drawDecorSprite(g, it) {
      const def = v39Def(it.key);
      const cache = IMG_CACHE.v39;
      if (!def || !cache || !cache.ready || !cache.img) return;
      const s = it.s || 1, w = def.w * s, h = def.h * s;
      g.save();
      g.translate(it.x, v39SortY(it));
      if (it.flipX) g.scale(-1, 1);
      g.imageSmoothingEnabled = true;
      if (def.tile) g.drawImage(cache.img, def.ax, def.ay, def.w, def.h, -w / 2, -h / 2, w, h);
      else g.drawImage(cache.img, def.ax, def.ay, def.w, def.h, -w / 2, -h, w, h);
      g.restore();
    }
    function bakeDecorBelt() {
      decorBelt = null;
      if (!decorBack.length) return;
      const belt = decorBack.filter((d) => d.y <= DECOR_BELT_H - 2);
      if (!belt.length) return;
      const W = TUNING.worldW;
      let c = null;
      try {
        c = document.createElement("canvas");
        c.width = W; c.height = DECOR_BELT_H;
        c.__key = "decorBelt";
        const g = c.getContext("2d");
        if (!g) return;
        g.clearRect(0, 0, W, DECOR_BELT_H);
        belt.sort((a, b) => v39SortY(a) - v39SortY(b));
        belt.forEach((d) => drawDecorSprite(g, d));
      } catch (e) { return; }
      belt.forEach((d) => { d.belt = true; });
      decorBelt = c;
      if (typeof window !== "undefined" && window.__v55) window.__v55.belt = { w: W, h: DECOR_BELT_H, items: belt.length };
    }

    // 검수용 카운터 — 이번 프레임에 꾸미기 에셋을 몇 개 그렸는지
    function drawDecorItem(d) {
      if (typeof window !== "undefined") window.__v55DecorDraws = (window.__v55DecorDraws || 0) + 1;
      drawV39Prop(d);
    }
    function drawDecorBelt() {
      if (!decorBelt) return;
      const bx = Math.max(0, Math.round(state.cameraX) - 8);
      const bw = Math.min(decorBelt.width - bx, canvas.width + 16);
      if (bw <= 0) return;
      if (typeof window !== "undefined") window.__v55DecorDraws = (window.__v55DecorDraws || 0) + 1;
      ctx.drawImage(decorBelt, bx, 0, bw, decorBelt.height, bx, 0, bw, decorBelt.height);
    }
    function drawDecorLayer(layer) {
      const list = layer === "front" ? decorFront : decorFloor;
      for (let i = 0; i < list.length; i++) {
        const d = list[i];
        if (d.x < state.cameraX - 420 || d.x > state.cameraX + canvas.width + 420) continue;
        drawDecorItem(d);
      }
    }

    function drawCustomMapLayer(layer) {
      const list = [];
      for (let i = 0; i < zoneCustom.length; i++) {
        const it = zoneCustom[i];
        if ((it.layer || "back") === layer) list.push(it);
      }
      if (layer !== "back") list.sort((a, b) => (a.z | 0) - (b.z | 0));
      for (let i = 0; i < list.length; i++) drawV39Prop(list[i]);
    }

    // ── 카메라 ────────────────────────────────────────────────────────────
    function v39ClampCam() {
      const maxX = Math.max(0, TUNING.worldW - canvas.width);
      const maxY = Math.max(0, TUNING.worldH - canvas.height);
      state.cameraX = Math.max(0, Math.min(maxX, state.cameraX));
      state.cameraY = Math.max(0, Math.min(maxY, state.cameraY));
    }

    // ── 선택/배치/편집 ────────────────────────────────────────────────────
    function v39HitAt(x, y) {
      for (let i = zoneCustom.length - 1; i >= 0; i--) {
        const it = zoneCustom[i];
        const def = v39Def(it.key);
        if (!def) continue;
        const s = it.s || 1, w = def.w * s, h = def.h * s;
        if (def.tile || def.lightOnly) {     // [v58] 광원은 중심 기준
          if (Math.abs(x - it.x) <= w / 2 && Math.abs(y - it.y) <= h / 2) return it;
        } else if (x >= it.x - w / 2 && x <= it.x + w / 2 && y >= it.y - h && y <= it.y + 10) {
          return it;
        }
      }
      return null;
    }
    function v39Snapshot() {
      const arr = v39ZoneEntry().items;
      editorState.undoStack.push(JSON.stringify(arr));
      if (editorState.undoStack.length > 50) editorState.undoStack.shift();
    }
    function v39Place(key, x, y, opts) {
      const def = v39Def(key);
      if (!def) return null;
      const zoneKey = currentZoneKey();
      const arr = v39ZoneEntry(zoneKey).items;
      if (zoneCustom !== arr) zoneCustom = arr;
      v39Snapshot();
      const o = opts || {};
      const floorish = v39IsFloorKey(key, def);
      const it = {
        id: "v" + (v39Seq++),
        key: key,
        x: Math.round(x),
        y: Math.round(y),
        s: o.s || 1,
        f: o.f ? 1 : 0,
        layer: o.layer || (floorish ? "floor" : (editorState.layer === "front" ? "front" : "back")),
        z: (typeof o.z === "number") ? (o.z | 0) : 0   // [v52] 층 안 순서 (뒤로 − / 앞으로 +)
      };
      // [v46] 회전·반전 — 새로 놓는 오브젝트는 에디터에 설정된 기본값(또는 복제 원본)을 이어받는다
      it.rot = (typeof o.rot === "number") ? v46RotOf({ rot: o.rot }) : (editorState.rot || 0);
      const flipInit = (o.flipX != null) ? !!o.flipX : (o.f != null ? !!o.f : !!editorState.flip);
      it.flipX = flipInit;
      it.f = flipInit ? 1 : 0;
      arr.push(it);
      saveCustomMaps();
      v39SyncZoneLabel();
      return it;
    }
    function v39Delete(it) {
      if (!it) return false;
      const arr = v39ZoneEntry().items;
      const idx = arr.indexOf(it);
      if (idx < 0) return false;
      v39Snapshot();
      arr.splice(idx, 1);
      if (editorState.sel === it) editorState.sel = null;
      saveCustomMaps();
      v39SyncEditRow();
      v39SyncZoneLabel();
      return true;
    }
    function v39Duplicate(it) {
      if (!it) return null;
      const copy = v39Place(it.key, it.x + 64, it.y + 24,
        { s: it.s, f: it.f, flipX: v46FlipOf(it), rot: v46RotOf(it), layer: it.layer, z: it.z | 0 });
      if (copy) { editorState.sel = copy; v39SyncEditRow(); }
      return copy;
    }
    function v39Undo() {
      const arr = v39ZoneEntry().items;
      if (!editorState.undoStack.length) { v39Toast("되돌릴 작업이 없습니다"); return false; }
      const prev = JSON.parse(editorState.undoStack.pop());
      arr.length = 0;
      prev.forEach((x) => arr.push(x));
      zoneCustom = arr;
      editorState.sel = null;
      saveCustomMaps();
      v39SyncEditRow();
      v39SyncZoneLabel();
      v39Toast("⟲ 실행취소");
      return true;
    }
    function v39Scale(d) {
      const it = editorState.sel;
      if (!it) return;
      const cur = it.s || 1;
      const next = Math.max(0.5, Math.min(2, Math.round((cur + d) * 10) / 10));
      if (next === cur) return;
      v39Snapshot();
      it.s = next;
      saveCustomMaps();
      v39SyncEditRow();
    }
    function v39CycleLayer() {
      const it = editorState.sel;
      if (!it) {
        // [v40] 발밑(floor)은 에셋 종류가 정한다 — 구조물은 Y정렬↔맨앞만 고른다
        editorState.layer = (editorState.layer === "front") ? "back" : "front";
        v39SyncEditRow();
        return;
      }
      v39Snapshot();
      const cur = V39_LAYER_ORDER.indexOf(it.layer || "back");
      it.layer = V39_LAYER_ORDER[(cur + 1) % 3];
      saveCustomMaps();
      v39SyncEditRow();
    }
    // [v52] ◀ 뒤로 / 앞으로 ▶ — 고른 오브젝트를 같은 층 안에서만 앞뒤로 보낸다.
    //   · floor(물·길·땅): 겹친 타일 중 어느 쪽이 위로 올지
    //   · back(구조물): y정렬을 무시하고 통째로 뒤/앞으로 (1단계 = 1000px 편차, 그림은 안 움직임)
    //   · 저장본(customMaps)에 z 로 함께 저장된다.
    function v39Order(d) {
      const it = editorState.sel;
      if (!it) { v39Toast("먼저 오브젝트를 톡 눌러 선택하세요"); return null; }
      v39Snapshot();
      it.z = Math.max(-9, Math.min(9, (it.z | 0) + d));
      saveCustomMaps();
      v39SyncEditRow();
      const tag = it.z > 0 ? `앞으로 ${it.z}단계` : (it.z < 0 ? `뒤로 ${-it.z}단계` : "원래 순서");
      v39Toast(`${d > 0 ? "▲" : "▼"} ${tag} — 저장됨`);
      return it.z;
    }
    // ── [v46] 회전 · 좌우 반전 ──────────────────────────────────────────
    //   저장 포맷: rot = 도(degree, -180~180), flipX = boolean.
    //   v45까지 저장된 오브젝트는 두 값이 없어도 rot 0 · flipX = 기존 f 값으로 그대로 읽힌다(하위 호환).
    function v46RotOf(it) {
      const r = (it && typeof it.rot === "number") ? it.rot : 0;
      return Math.round(((r % 360) + 540) % 360 - 180);
    }
    function v46FlipOf(it) {
      if (!it) return !!editorState.flip;
      return it.flipX != null ? !!it.flipX : !!it.f;
    }
    function v39Rotate(d) {
      const it = editorState.sel;
      if (!it) {
        // 선택이 없으면 '다음에 놓을 오브젝트'의 기본 회전을 돌린다
        editorState.rot = v46RotOf({ rot: (editorState.rot || 0) + d });
        v39SyncEditRow();
        v39Toast(`다음 배치 회전 ${editorState.rot}°`);
        return editorState.rot;
      }
      v39Snapshot();
      it.rot = v46RotOf({ rot: v46RotOf(it) + d });
      it.flipX = v46FlipOf(it);
      it.f = it.flipX ? 1 : 0;
      saveCustomMaps();
      v39SyncEditRow();
      v39Toast(`↻ ${it.rot}°`);
      return it.rot;
    }
    function v39FlipToggle() {
      const it = editorState.sel;
      if (!it) {
        editorState.flip = !editorState.flip;
        v39SyncEditRow();
        v39Toast(editorState.flip ? "⇄ 다음 배치 좌우 반전" : "⇄ 다음 배치 반전 해제");
        return editorState.flip;
      }
      v39Snapshot();
      const next = !v46FlipOf(it);
      it.flipX = next;
      it.f = next ? 1 : 0;
      saveCustomMaps();
      v39SyncEditRow();
      v39Toast(next ? "⇄ 좌우 반전" : "⇄ 반전 해제");
      return next;
    }

    function v39SnapXY(x, y, def) {
      if (!editorState.snap) return { x: Math.round(x), y: Math.round(y) };
      const step = (def && def.tile) ? Math.max(48, Math.round(def.w)) : 96;
      return { x: Math.round(x / step) * step, y: Math.round(y / step) * step };
    }

    // ── 열기/닫기 ─────────────────────────────────────────────────────────
    function openEditor() {
      if (editorState.on) return false;
      // 일반 유저 보호 — 개발자 모드가 열려 있지 않으면 어떤 경로로도 열리지 않는다
      if (!editorState.dev) return false;
      if (state.mode === "title") { v39Toast("게임을 시작한 뒤에 맵 에디터를 열 수 있습니다"); return false; }
      editorState.on = true;
      editorState.sel = null;
      editorState.tool = null;
      editorState.undoStack.length = 0;
      refreshZoneCustom();
      ensureEditorAssets();     // [v63.6] 🛠️ 에디터 진입 시 1회 — 팔레트·배치에 필요한 아틀라스·건물
      if (document.body && document.body.classList) document.body.classList.add("editing");
      const bar = document.getElementById("editor-bar");
      if (bar && bar.classList) bar.classList.add("open");
      const pal = document.getElementById("editor-palette");
      if (pal && pal.classList) pal.classList.add("open");
      v39BuildPalette();
      v39SyncZoneLabel();
      v39SyncEditRow();
      v39ClampCam();
      v58WireEditorJoy();      // [v58] 에디터 전용 조이스틱 배선
      // 팔레트 높이만큼 위로 올려 칩을 가리지 않게 (화면이 짧으면 자동으로 더 붙는다)
      try {
        const _pal = document.getElementById("editor-palette");
        const _joy = document.getElementById("editor-joy");
        if (_pal && _joy && _pal.offsetHeight) _joy.style.bottom = (_pal.offsetHeight + 8) + "px";
      } catch (e) {}
      edJoySetMode("cam");
      v39Toast("🛠️ 맵 에디터 — 팔레트에서 고르고 맵을 터치해 배치하세요");
      return true;
    }
    function closeEditor() {
      if (!editorState.on) return false;
      editorState.on = false;
      editorState.tool = null;
      editorState.sel = null;
      editorState.drag = null;
      editorState.pan = null;
      if (document.body && document.body.classList) document.body.classList.remove("editing");
      const bar = document.getElementById("editor-bar");
      if (bar && bar.classList) bar.classList.remove("open");
      const pal = document.getElementById("editor-palette");
      if (pal && pal.classList) pal.classList.remove("open");
      saveCustomMaps();
      state.cameraX = Math.max(0, Math.min(zoneW() - canvas.width, player.x - canvas.width * 0.42));
      state.cameraY = fixedCameraY();       // [v59.1] 📏 Y는 고정 — 지평선이 늘 화면 46%
      v39Toast("✅ 저장 완료 — 플레이 화면에 이 배치가 그대로 나옵니다");
      return true;
    }

    // ── 포인터 조작 ───────────────────────────────────────────────────────
    function v39WorldPoint(e) {
      const r = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: canvas.width, height: canvas.height };
      const rw = r.width || canvas.width, rh = r.height || canvas.height;
      const sx = (e.clientX - r.left) * (canvas.width / rw);
      const sy = (e.clientY - r.top) * (canvas.height / rh);
      return { x: sx + Math.round(state.cameraX), y: sy + Math.round(state.cameraY) };
    }
    function v39PointerDown(e) {
      if (!editorState.on) return;
      const p = v39WorldPoint(e);
      const hit = v39HitAt(p.x, p.y);
      editorState.moved = false;
      // ── [v58] 📷 화면 이동 모드 ────────────────────────────────────────
      //   드래그는 무조건 카메라. 바닥에 깔린 장식이 딸려 움직이지 않는다.
      //   배치 도구가 골라져 있으면 톡 누른 자리에 놓는다(그건 의도된 동작).
      if (edJoy.mode === "cam") {
        if (editorState.tool) {
          const def = v39Def(editorState.tool);
          const q = v39SnapXY(p.x, p.y, def);
          const it = v39Place(editorState.tool, q.x, q.y);
          if (it) { editorState.sel = it; editorState.moved = true; v39SyncEditRow(); }
          if (e.preventDefault) e.preventDefault();
          return;
        }
        editorState.pan = { cx: e.clientX, cy: e.clientY, camX: state.cameraX, camY: state.cameraY,
                            hit: hit, dragged: false };
        if (e.preventDefault) e.preventDefault();
        return;
      }
      // ── [v58] 🎯 선택물 이동 모드 — 탭=선택, 오브젝트 드래그=손으로 옮기기 ──
      if (hit) {
        editorState.sel = hit;
        editorState.drag = { it: hit, ox: hit.x - p.x, oy: hit.y - p.y, snapped: false };
        v39SyncEditRow();
        if (e.preventDefault) e.preventDefault();
        return;
      }
      if (editorState.tool) {
        const def = v39Def(editorState.tool);
        const q = v39SnapXY(p.x, p.y, def);
        const it = v39Place(editorState.tool, q.x, q.y);
        if (it) { editorState.sel = it; editorState.moved = true; v39SyncEditRow(); }
        if (e.preventDefault) e.preventDefault();
        return;
      }
      editorState.sel = null;
      v39SyncEditRow();
      editorState.pan = { cx: e.clientX, cy: e.clientY, camX: state.cameraX, camY: state.cameraY,
                          hit: null, dragged: false };
      if (e.preventDefault) e.preventDefault();
    }
    function v39PointerMove(e) {
      if (!editorState.on) return;
      if (editorState.drag) {
        const p = v39WorldPoint(e);
        const it = editorState.drag.it;
        const def = v39Def(it.key);
        const q = v39SnapXY(p.x + editorState.drag.ox, p.y + editorState.drag.oy, def);
        if (!editorState.drag.snapped) { v39Snapshot(); editorState.drag.snapped = true; }
        it.x = q.x;
        it.y = q.y;
        editorState.moved = true;
        v39SyncEditRow();
        if (e.preventDefault) e.preventDefault();
      } else if (editorState.pan) {
        const dx = e.clientX - editorState.pan.cx, dy = e.clientY - editorState.pan.cy;
        if (Math.hypot(dx, dy) > 7) editorState.pan.dragged = true;
        if (editorState.pan.dragged) {
          state.cameraX = editorState.pan.camX - dx;
          state.cameraY = editorState.pan.camY - dy;
          v39ClampCam();
        }
        if (e.preventDefault) e.preventDefault();
      }
    }
    function v39PointerUp() {
      if (!editorState.on) return;
      if (editorState.drag) {
        if (editorState.moved) saveCustomMaps();
        editorState.drag = null;
      }
      if (editorState.pan) {
        // [v58] 끌지 않고 톡 눌렀다 뗀 경우에만 선택 (화면 이동 중 장식이 잡히지 않게)
        if (!editorState.pan.dragged && editorState.pan.hit) {
          editorState.sel = editorState.pan.hit;
          v39SyncEditRow();
        }
        editorState.pan = null;
      }
    }

    // ── 오버레이 ─────────────────────────────────────────────────────────
    function drawEditorOverlay() {
      const camX = Math.round(state.cameraX), camY = Math.round(state.cameraY);
      const x0 = camX, x1 = camX + canvas.width, y0 = camY, y1 = camY + canvas.height;
      const step = 96;
      ctx.save();
      ctx.strokeStyle = "rgba(120, 200, 255, 0.15)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = Math.floor(x0 / step) * step; gx <= x1; gx += step) { ctx.moveTo(gx, y0); ctx.lineTo(gx, y1); }
      for (let gy = Math.floor(y0 / step) * step; gy <= y1; gy += step) { ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); }
      ctx.stroke();
      // 이동 가능 영역(맵 경계)
      ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, TUNING.walkTop - 40, TUNING.worldW, TUNING.walkBottom - TUNING.walkTop + 120);
      ctx.restore();
    }
    function drawEditorSelection() {
      if (!editorState.on) return;
      const it = editorState.sel;
      if (!it) return;
      const def = v39Def(it.key);
      if (!def) return;
      const s = it.s || 1, w = def.w * s, h = def.h * s;
      const rotRad = v46RotOf(it) * Math.PI / 180;
      ctx.save();
      // [v46] 오브젝트와 같은 축(발밑)에서 같은 각도로 돌려 선택 박스를 그린다
      ctx.translate(it.x, def.tile ? it.y : v39SortY(it));
      if (rotRad) ctx.rotate(rotRad);
      const by = (def.tile || def.lightOnly) ? -h / 2 : -h;   // [v58] 광원은 중심 기준
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2;
      if (ctx.setLineDash) ctx.setLineDash([6, 5]);
      ctx.strokeRect(-w / 2, by, w, h);
      if (ctx.setLineDash) ctx.setLineDash([]);
      ctx.fillStyle = "rgba(8,10,15,0.84)";
      ctx.fillRect(-w / 2, by - 18, Math.min(w, 210), 16);
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 11px 'Malgun Gothic', sans-serif";
      ctx.textAlign = "left";
      const rotTag = v46RotOf(it) ? ` · ${v46RotOf(it)}°` : "";
      const flipTag = v46FlipOf(it) ? " · ⇄" : "";
      const zTag = (it.z | 0) ? ` · ${it.z > 0 ? "▲" + it.z : "▼" + (-it.z)}` : "";   // [v52] 층 안 순서
      ctx.fillText(`${def.label} · ${(it.s || 1).toFixed(1)}x · ${V39_LAYER_NAME[it.layer || "back"]}${rotTag}${flipTag}${zTag}`, -w / 2 + 3, by - 6);
      ctx.restore();
    }

    // ── UI ───────────────────────────────────────────────────────────────
    function v39El(id) { return document.getElementById(id); }
    function v39Toast(msg) {
      const el = v39El("dev-toast");
      if (!el) return;
      el.textContent = msg;
      if (el.classList) el.classList.add("show");
      try {
        if (v39ToastTimer) clearTimeout(v39ToastTimer);
        v39ToastTimer = setTimeout(() => { if (el.classList) el.classList.remove("show"); }, 2300);
      } catch (e) {}
    }
    function v39SyncZoneLabel() {
      const el = v39El("eb-zone");
      if (!el) return;
      const d = JOSEON_DOS[state.doIndex] || JOSEON_DOS[0];
      const zoneName = state.zoneType === "town"
        ? `${d.name} ${((state.stageIndex | 0) % 3) + 1}거점 마을`
        : (isMidBossStage(state.stageIndex) ? `${d.name} · 산적 소굴`
          : `${d.name} ${stageActNo(state.doIndex, state.stageIndex)}막 필드`);   // [v62.2]
      el.textContent = `${zoneName} · ${currentZoneKey()} · ${zoneCustom.length}개` + (zoneHideDefaults ? " · 🧹 기본물 숨김" : "");
    }
    // [v40] 🧹 기본 구조물 숨기기 토글 — 구역별로 저장되어 플레이·새로고침 후에도 유지된다
    function v39SyncHideBtn() {
      const b = v39El("eb-hide-defaults");
      if (!b) return;
      b.textContent = zoneHideDefaults ? "🧹 기본물 숨김" : "🧹 기본물 ON";
      if (b.classList) b.classList.toggle("on", !!zoneHideDefaults);
    }
    function v39SetHideDefaults(v) {
      const entry = v39ZoneEntry();
      entry.hideDefaults = !!v;
      zoneHideDefaults = !!v;
      saveCustomMaps();
      v39SyncHideBtn();
      v39SyncZoneLabel();
      return zoneHideDefaults;
    }
    function v39ToggleHideDefaults() {
      const next = v39SetHideDefaults(!zoneHideDefaults);
      v39Toast(next
        ? "🧹 기본 구조물 숨김 — 빈 바닥 위에 내가 깔은 것만 보입니다 (NPC·포탈은 유지)"
        : "기본 구조물 표시 — 원래 마을·필드 장식이 다시 나옵니다");
      return next;
    }
    function v39SyncEditRow() {
      const it = editorState.sel;
      const row = v39El("eb-edit-row");
      if (row && row.classList) row.classList.toggle("active", !!it);
      const nm = v39El("eb-sel-name");
      if (nm) {
        const def = it ? v39Def(it.key) : null;
        nm.textContent = it ? ((def && def.label) || it.key) : "선택 없음";
      }
      const sc = v39El("eb-scale");
      if (sc) sc.textContent = (it ? (it.s || 1) : 1).toFixed(1) + "x";
      const ly = v39El("eb-layer");
      const zNow = it ? (it.z | 0) : 0;
      if (ly) ly.textContent = "층: " + (V39_LAYER_NAME[it ? (it.layer || "back") : editorState.layer] || "배경") + (zNow ? (zNow > 0 ? ` ▲${zNow}` : ` ▼${-zNow}`) : "");
      const rt = v39El("eb-rot");
      if (rt) rt.textContent = `${Math.round(it ? v46RotOf(it) : (editorState.rot || 0))}°`;
      const fb = v39El("eb-flip");
      if (fb && fb.classList) fb.classList.toggle("on", !!(it ? v46FlipOf(it) : editorState.flip));
      const ps = v39El("eb-pos");
      if (ps) ps.textContent = it ? `${Math.round(it.x)}, ${Math.round(it.y)}` : "-";
    }
    function v39Chip(def) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ep-chip" + (editorState.tool === def.key ? " active" : "");
      const th = document.createElement("i");
      th.className = "ep-th";
      const bThumb = def.building ? (BUILDING_SPRITES[def.key] || HANOK_SPRITES[def.key]) : null;
      if (def.lightOnly) {
        // [v58] 광원 전용 소품 — 그림 대신 아이콘
        th.className = "ep-th emoji";
        th.textContent = def.icon || "🏮";
      } else if (bThumb) {
        th.style.backgroundImage = `url(${bThumb.src})`;
        th.style.backgroundSize = "contain";
        th.style.backgroundPosition = "center";
      } else {
        // [v58] 시트(v39/v58)별 아틀라스에서 잘라 보여 준다 — 비율 유지 + 가운데 정렬
        const sheet = def.sheet || "v39";
        const AW = sheet === "v58" ? V58_ATLAS_W : V39_ATLAS_W;
        const AH = sheet === "v58" ? V58_ATLAS_H : V39_ATLAS_H;
        const uri = sheet === "v58" ? V58_ATLAS.src : V39_ATLAS.src;
        const sc = Math.min(46 / Math.max(1, def.w), 38 / Math.max(1, def.h));
        const offX = (46 - def.w * sc) / 2, offY = (38 - def.h * sc) / 2;
        th.style.backgroundImage = `url(${uri})`;
        th.style.backgroundSize = `${Math.round(AW * sc)}px ${Math.round(AH * sc)}px`;
        th.style.backgroundPosition = `${-Math.round(def.ax * sc - offX)}px ${-Math.round(def.ay * sc - offY)}px`;
      }
      b.appendChild(th);
      const span = document.createElement("span");
      span.textContent = def.label;
      b.appendChild(span);
      b.onclick = () => {
        editorState.tool = def.key;
        if (def.cat) editorState.cat = def.cat;
        // 타일은 바닥, 소품은 배경 — 바닥이 선택된 상태에서 소품을 고르면 배경으로 되돌린다
        // [v40] 발밑에 까는 것(길·개울·평상)은 floor, 구조물은 Y정렬로 시작
        if (v39IsFloorKey(def.key, def)) editorState.layer = "floor";
        else if (editorState.layer === "floor") editorState.layer = "back";
        v39BuildPalette();
        v39Toast(`${def.label} — 맵을 터치해 배치 (격자 ${editorState.snap ? "ON" : "OFF"})`);
      };
      return b;
    }
    function v39BuildPalette() {
      const tabs = v39El("ep-tabs"), box = v39El("ep-items");
      if (!tabs || !box) return;
      tabs.innerHTML = "";
      V39_CATS.forEach((c) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ep-tab" + (editorState.cat === c.id ? " active" : "");
        b.textContent = c.name;
        b.onclick = () => { editorState.cat = c.id; v39BuildPalette(); };
        tabs.appendChild(b);
      });
      box.innerHTML = "";
      const panBtn = document.createElement("button");
      panBtn.type = "button";
      panBtn.className = "ep-chip" + (editorState.tool === null ? " active" : "");
      const panTh = document.createElement("i");
      panTh.className = "ep-th pan";
      panTh.textContent = "🖐";
      panBtn.appendChild(panTh);
      const panLabel = document.createElement("span");
      panLabel.textContent = "이동·선택";
      panBtn.appendChild(panLabel);
      panBtn.onclick = () => {
        editorState.tool = null;
        v39BuildPalette();
        v39Toast("🖐 빈 곳 드래그=화면 이동 · 오브젝트 터치=선택/이동");
      };
      box.appendChild(panBtn);

      // [v58] 기존 8+6채(V39_BUILDING_ITEMS) · v39 아틀라스 · v58 아틀라스를 한 목록으로
      const list = [];
      if (editorState.cat === "building" || editorState.cat === "hanok") {
        V39_BUILDING_ITEMS.filter((d) => (d.cat || "building") === editorState.cat).forEach((d) => list.push(d));
      }
      [V39_META, V58_META].forEach((src) => {
        Object.keys(src).forEach((k) => {
          const d = src[k];
          if (d.cat !== editorState.cat) return;
          list.push({ key: k, label: d.label, cat: d.cat, tile: d.tile, w: d.w, h: d.h, ax: d.ax, ay: d.ay,
                      sheet: d.sheet, lightOnly: d.lightOnly, icon: d.icon });
        });
      });
      list.forEach((def) => box.appendChild(v39Chip(def)));
      const cnt = v39El("ep-count");
      if (cnt) cnt.textContent = `${list.length}종`;
    }
    function v39Export() {
      const payload = { zone: currentZoneKey(), savedAt: new Date().toISOString(), hideDefaults: !!zoneHideDefaults, items: zoneCustom };
      v39ExportText = JSON.stringify(payload, null, 1);
      const ta = v39El("ed-json");
      if (ta) ta.value = v39ExportText;
      const m = v39El("editor-export");
      if (m && m.classList) m.classList.add("open");
      return v39ExportText;
    }
    function v39CopyExport() {
      const txt = v39ExportText || v39Export();
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(
            () => v39Toast("📋 JSON 복사 완료"),
            () => v39Toast("복사 실패 — 창에서 길게 눌러 선택하세요")
          );
        } else {
          v39Toast("복사 실패 — 창에서 길게 눌러 선택하세요");
        }
      } catch (e) { v39Toast("복사 실패 — 창에서 길게 눌러 선택하세요"); }
    }
    function v39Reset() {
      const b = v39El("eb-reset");
      const now = Date.now();
      if (now - (editorState.resetArmed || 0) > 2600) {
        editorState.resetArmed = now;
        if (b) { b.textContent = "⚠️ 한 번 더 = 초기화"; if (b.classList) b.classList.add("arm"); }
        v39Toast("이 구역 커스텀 배치를 모두 지웁니다 — 한 번 더 누르세요");
        return false;
      }
      editorState.resetArmed = 0;
      if (b) { b.textContent = "🔄 초기화"; if (b.classList) b.classList.remove("arm"); }
      const arr = v39ZoneEntry().items;
      v39Snapshot();
      arr.length = 0;
      editorState.sel = null;
      v39SyncEditRow();
      v39SyncZoneLabel();
      saveCustomMaps();
      v39Toast("🔄 이 구역 배치를 초기화했습니다 (⟲ 실행취소 가능)");
      return true;
    }
    function v39TapBadge() {
      const now = Date.now();
      editorState.badgeTaps = (editorState.badgeTaps || []).filter((t) => now - t < 2500);
      editorState.badgeTaps.push(now);
      if (editorState.badgeTaps.length >= 5) {
        editorState.badgeTaps = [];
        v39UnlockDev();
      }
      return editorState.badgeTaps.length;
    }
    function v39UnlockDev() {
      if (editorState.dev) return false;
      editorState.dev = true;
      if (document.body && document.body.classList) document.body.classList.add("devmode");
      const et = v39El("editor-toggle");
      if (et && et.style) et.style.display = "flex";
      const tt = v39El("tune-toggle");            // [v63.8] 🎛️ 스프라이트 튜닝 패널도 함께 열린다
      if (tt && tt.style) tt.style.display = "flex";
      const badge = document.querySelector("#menu-panel .ver-badge");
      if (badge && badge.classList) badge.classList.add("dev");
      v39Toast("🛠️ 개발자 모드 — ☰ 메뉴에 [맵 에디터]·[스프라이트 튜닝]이 열렸습니다");
      return true;
    }
    function v39WireEditorUI() {
      const on = (id, fn) => {
        const b = v39El(id);
        if (b) b.onclick = (e) => { if (e && e.preventDefault) e.preventDefault(); fn(); };
      };
      on("eb-cam-l", () => { state.cameraX -= 260; v39ClampCam(); });
      on("eb-cam-r", () => { state.cameraX += 260; v39ClampCam(); });
      on("eb-snap", () => {
        editorState.snap = !editorState.snap;
        const b = v39El("eb-snap");
        if (b) b.textContent = "🧲 격자 " + (editorState.snap ? "ON" : "OFF");
      });
      on("eb-undo", () => v39Undo());
      on("eb-hide-defaults", () => v39ToggleHideDefaults());
      on("eb-export", () => v39Export());
      on("eb-reset", () => v39Reset());
      on("eb-done", () => closeEditor());
      on("eb-scale-dn", () => v39Scale(-0.1));
      on("eb-scale-up", () => v39Scale(0.1));
      // [v46] 회전(−15° / +15° / 90°) · 좌우 반전
      on("eb-rot-ccw", () => v39Rotate(-15));
      on("eb-rot-cw", () => v39Rotate(15));
      on("eb-rot90", () => v39Rotate(90));
      on("eb-flip", () => v39FlipToggle());
      on("eb-layer", () => v39CycleLayer());
      on("eb-back", () => v39Order(-1));
      on("eb-front", () => v39Order(1));
      on("eb-dup", () => v39Duplicate(editorState.sel));
      on("eb-del", () => { if (v39Delete(editorState.sel)) v39Toast("🗑 삭제 — ⟲ 실행취소로 되돌릴 수 있습니다"); });
      on("ed-close", () => { const m = v39El("editor-export"); if (m && m.classList) m.classList.remove("open"); });
      on("ed-copy", () => v39CopyExport());

      // ☰ 메뉴 [v39] 배지 5연타 → 비밀 개발자 모드
      const badge = document.querySelector("#menu-panel .ver-badge");
      if (badge && badge.addEventListener) {
        badge.addEventListener("pointerdown", (e) => {
          if (e && e.stopPropagation) e.stopPropagation();
          v39TapBadge();
        });
      }
      const et = v39El("editor-toggle");
      if (et) et.onclick = () => { if (window.__menuPanel && window.__menuPanel.setOpen) window.__menuPanel.setOpen(false); openEditor(); };

      // 캔버스 포인터 — 에디터가 켜졌을 때만 반응
      canvas.addEventListener("pointerdown", v39PointerDown);
      canvas.addEventListener("pointermove", v39PointerMove);
      canvas.addEventListener("pointerup", v39PointerUp);
      canvas.addEventListener("pointercancel", v39PointerUp);
      window.addEventListener("pointerup", v39PointerUp);

    }

    // [v39] 부팅 시 커스텀 맵 로드 — 모든 상수/함수가 준비된 이 시점에 한 번

    // ═══════════════════════════════════════════════════════════════════════
    // [v63.8] 🎛️ 스프라이트 튜닝 패널 (DEV 전용) — CHAR_SPRITE_TUNE 미세조정기
    //   캐릭터 시트 → 동작을 고르고 배율(±1%)/발높이(±1px)/좌우반전을 바로 바꿔 본다.
    //   바꾼 값은 그 자리에서 다시 구워( charTuneBust ) 게임 화면에 바로 반영되고,
    //   [📋 JSON 복사] 로 표 전체를 복사해 작업자에게 넘기면 다음 판에 기본값이 된다.
    //   모바일: 칩·버튼은 손가락 크기(26px), 패널은 좌하단에 고정.
    // ═══════════════════════════════════════════════════════════════════════
    const TUNE_CHARS = [
      { key: "kangchan", name: "강찬" },
      { key: "kangchan_l", name: "강찬 좌" },
      { key: "saeryeong", name: "새령" },
      { key: "saeryeong_l", name: "새령 좌" },
      { key: "kc_dodge", name: "강찬 회피" },
      { key: "sr_dodge", name: "새령 회피" },
      { key: "kangchan_cast", name: "시전 3/4", anims: ["*"] },
      { key: "bandit_boss", name: "두목 산적" },
      { key: "bandit_sword", name: "산적 검" },
      { key: "bandit_axe", name: "산적 도끼" },
      { key: "bandit_bow", name: "산적 활" },
      { key: "gumiho", name: "구미호" },
      { key: "dokkaebi", name: "도깨비" },
      { key: "cheonyeo", name: "처녀귀신" },
      { key: "mangja", name: "망자" },
      { key: "imugi", name: "이무기" },
      { key: "geoshin", name: "거신" },
      { key: "sanshin_tiger", name: "산신 호랑이" }
    ];
    const TUNE_ANIM_LABEL = {
      "*": "전체", idle: "서기", walk: "걷기", run: "달리기", attack: "공격",
      attack1: "공격1", attack2: "공격2", attack3: "공격3", attack4: "공격4",
      kick: "발차기", sweep: "다리걸기", headbutt: "박치기", headbuttKick: "박치기발차기",
      pinThrow: "비녀", backstab: "배후", counterStance: "반격", hurt: "피격", knockdown: "넘어짐",
      special: "특수", dodge: "회피", castSeal: "주문", skill1: "스킬1", skill2: "스킬2",
      jump_up: "점프↑", jump_apex: "점프정점", jump_down: "점프↓", jump_land: "점프착지",
      jumpAttack_up: "점프공격↑", jumpAttack_apex: "점프공격정점", jumpAttack_down: "점프공격↓",
      jumpKick_up: "점프발차기↑", jumpKick_hold: "발차기유지", jumpKick_low: "발차기내림",
      jumpKick_land: "발차기착지", appear: "등장", gather: "모임", infuse: "깃들임", loop: "반복", arrow: "화살"
    };
    const v638Tune = { open: false, key: "kangchan", anim: "idle" };

    function v638TuneAnims() {
      const c = TUNE_CHARS.find((x) => x.key === v638Tune.key);
      if (c && c.anims) return c.anims.slice();
      const cfg = EMBEDDED_SPRITES[v638Tune.key];
      const list = (cfg && cfg.anims) ? Object.keys(cfg.anims) : ["idle"];
      return list.length ? list : ["idle"];
    }
    // 지금 고른 시트×동작이 표에 올라가 있는가(기본값과 다른가)
    function v638TuneRaw(key, anim) {
      const row = CHAR_SPRITE_TUNE[key];
      return (row && row[anim]) ? row[anim] : null;
    }
    // [v63.9.1] 가로로 길게 잘리던 칩 나열 → [◀] [<select>] [▶]
    //   v63.8 은 캐릭터 18종·동작을 가로로 늘어놓은 칩이었는데, 전역 `* { touch-action: none; }` 와
    //   문서 touchmove 가드가 패널 안 스크롤을 막아 모바일 가로(780×310)에서 오른쪽 끝
    //   (18번째 시트·마지막 동작)에 손이 닿지 않았다. 드롭다운 목록은 OS 가 그려 주므로
    //   잘림 없이 전부 고를 수 있고, 화살표는 끝에서 처음으로 되돌아오며 한 칸씩 돈다.
    function v638TuneCharIndex(key) {
      const k = key || v638Tune.key;
      const i = TUNE_CHARS.findIndex((c) => c.key === k);
      return i < 0 ? 0 : i;
    }
    function v638TuneFillChars() {
      const sel = v39El("tp-char");
      if (!sel) return;
      let html = "";
      TUNE_CHARS.forEach((c) => {
        html += "<option value=\"" + c.key + "\">" + c.name +
          (CHAR_SPRITE_TUNE[c.key] ? " •" : "") + "</option>";
      });
      sel.innerHTML = html;
    }
    function v638TuneFillAnims() {
      const sel = v39El("tp-anim");
      if (!sel) return;
      const anims = v638TuneAnims();
      if (anims.indexOf(v638Tune.anim) < 0) v638Tune.anim = anims[0];
      let html = "";
      anims.forEach((a) => {
        html += "<option value=\"" + a + "\">" + (TUNE_ANIM_LABEL[a] || a) +
          (v638TuneRaw(v638Tune.key, a) ? " •" : "") + "</option>";
      });
      sel.innerHTML = html;
    }
    function v638TuneBuild() {
      v638TuneFillChars();
      v638TuneFillAnims();
      const cs = v39El("tp-char"), as = v39El("tp-anim");
      if (cs) {
        cs.value = v638Tune.key;
        if (cs.classList) cs.classList.toggle("dirty", !!CHAR_SPRITE_TUNE[v638Tune.key]);
      }
      if (as) {
        as.value = v638Tune.anim;
        if (as.classList) as.classList.toggle("dirty", !!v638TuneRaw(v638Tune.key, v638Tune.anim));
      }
    }
    // ◀▶ — 목록을 한 칸씩. 첫 항목에서 ◀ 을 누르면 마지막으로, 마지막에서 ▶ 을 누르면 첫 항목으로
    function v638TuneCycle(which, dir) {
      const d = dir < 0 ? -1 : 1;
      if (which === "anim") {
        const list = v638TuneAnims();
        if (!list.length) return null;
        let i = list.indexOf(v638Tune.anim);
        if (i < 0) i = 0;
        v638Tune.anim = list[(i + d + list.length) % list.length];
      } else {
        const n = TUNE_CHARS.length;
        v638Tune.key = TUNE_CHARS[(v638TuneCharIndex() + d + n) % n].key;
        v638Tune.anim = v638TuneAnims()[0] || "idle";
      }
      v638TuneSync();
      return { key: v638Tune.key, anim: v638Tune.anim };
    }
    // 드롭다운에서 고른 값 (change)
    function v638TunePickKey(key) {
      if (!key || !TUNE_CHARS.some((c) => c.key === key)) return null;
      v638Tune.key = key;
      v638Tune.anim = v638TuneAnims()[0] || "idle";
      v638TuneSync();
      return { key: v638Tune.key, anim: v638Tune.anim };
    }
    function v638TunePickAnim(anim) {
      if (!anim || v638TuneAnims().indexOf(anim) < 0) return null;
      v638Tune.anim = anim;
      v638TuneSync();
      return { key: v638Tune.key, anim: v638Tune.anim };
    }
    function v638TuneSync() {
      v638TuneBuild();
      const key = v638Tune.key, anim = v638Tune.anim;
      const scEl = v39El("tp-scale"), ftEl = v39El("tp-foot"), flEl = v39El("tp-flip"), cntEl = v39El("tp-count");
      const sc = charTuneScale(key, anim), ft = charTuneFoot(key, anim), fl = charTuneFlip(key, anim);
      if (scEl) scEl.textContent = sc.toFixed(3);
      if (ftEl) ftEl.textContent = (ft > 0 ? "+" : "") + ft;
      if (flEl) {
        flEl.textContent = "⇄ 반전 " + (fl ? "ON" : "OFF");
        if (flEl.classList) flEl.classList.toggle("on", fl);
      }
      if (cntEl) {
        let n = 0;
        Object.keys(CHAR_SPRITE_TUNE).forEach((k) => { n += Object.keys(CHAR_SPRITE_TUNE[k]).length; });
        cntEl.textContent = n ? n + "칸 조정" : "기본값";
      }
    }
    function v638TuneSet(patch) {
      const key = v638Tune.key, anim = v638Tune.anim;
      if (!key || !anim) return null;
      let row = CHAR_SPRITE_TUNE[key];
      if (!row) { row = {}; CHAR_SPRITE_TUNE[key] = row; }
      let e = row[anim];
      if (!e) { e = { scale: 1, footY: 0, flipX: false }; row[anim] = e; }
      const prevScale = e.scale;
      if (patch.scale != null) {
        const v = Math.round(Math.max(0.40, Math.min(2.20, Number(patch.scale) || 1)) * 1000) / 1000;
        e.scale = v;
      }
      if (patch.footY != null) {
        e.footY = Math.round(Math.max(-48, Math.min(48, Number(patch.footY) || 0)));
      }
      if (patch.flipX != null) e.flipX = !!patch.flipX;
      // 기본값(1 · 0 · false)으로 돌아오면 줄을 지운다 — 복사할 JSON 이 깔끔해진다
      if (e.scale === 1 && !e.footY && !e.flipX) delete row[anim];
      if (!Object.keys(row).length) delete CHAR_SPRITE_TUNE[key];
      if (prevScale !== e.scale) charTuneBust(key);    // 굽는 배율이 바뀌었으니 그 시트 캐시를 버린다
      v638TuneSync();
      return { key, anim, scale: charTuneScale(key, anim), footY: charTuneFoot(key, anim), flipX: charTuneFlip(key, anim) };
    }
    function v638TuneStep(field, dir) {
      const key = v638Tune.key, anim = v638Tune.anim;
      if (field === "scale") return v638TuneSet({ scale: +(charTuneScale(key, anim) + dir * 0.01).toFixed(3) });
      return v638TuneSet({ footY: charTuneFoot(key, anim) + dir });
    }
    function v638TuneFlip() {
      return v638TuneSet({ flipX: !charTuneFlip(v638Tune.key, v638Tune.anim) });
    }
    function v638TuneReset() {
      const key = v638Tune.key, anim = v638Tune.anim;
      const row = CHAR_SPRITE_TUNE[key];
      if (!row) { v638TuneSync(); return null; }
      const had = !!row[anim];
      delete row[anim];
      if (!Object.keys(row).length) delete CHAR_SPRITE_TUNE[key];
      charTuneBust(key);
      v638TuneSync();
      v39Toast(had ? "↺ " + key + " · " + anim + " 초기화" : "이미 기본값입니다");
      return { key, anim, had };
    }
    function v638TuneCopy() {
      let txt = "{}";
      try { txt = JSON.stringify(CHAR_SPRITE_TUNE, null, 2); } catch (_) { txt = "{}"; }
      let n = 0;
      Object.keys(CHAR_SPRITE_TUNE).forEach((k) => { n += Object.keys(CHAR_SPRITE_TUNE[k]).length; });
      const done = () => v39Toast("📋 CHAR_SPRITE_TUNE 복사 완료 — " + n + "칸 조정");
      const fail = () => {
        const note = v39El("tp-note");
        if (note) { note.textContent = txt; note.style.color = "#a7f3d0"; note.style.userSelect = "text"; }
        v39Toast("복사 실패 — 패널 아래 JSON 을 길게 눌러 복사하세요");
      };
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(done, fail);
          return txt;
        }
      } catch (_) {}
      // clipboard API 가 막힌 환경(구형 웹뷰) — 임시 textarea + execCommand
      try {
        const ta = document.createElement("textarea");
        ta.value = txt;
        ta.style.position = "fixed"; ta.style.opacity = "0"; ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand && document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) { done(); return txt; }
      } catch (_) {}
      fail();
      return txt;
    }
    function v638TuneOpen() {
      if (!editorState.dev) return false;          // DEV 모드에서만 열린다
      v638Tune.open = true;
      if (document.body && document.body.classList) document.body.classList.add("tuning");
      const p = v39El("tune-panel");
      if (p) p.setAttribute("aria-hidden", "false");
      // 지금 조종 중인 캐릭터로 맞춰 둔다
      const act = (state && state.activeChar === "saeryeong") ? "saeryeong" : "kangchan";
      v638Tune.key = act;
      v638Tune.anim = v638TuneAnims()[0] || "idle";
      v638TuneSync();
      return true;
    }
    function v638TuneClose() {
      v638Tune.open = false;
      if (document.body && document.body.classList) document.body.classList.remove("tuning");
      const p = v39El("tune-panel");
      if (p) p.setAttribute("aria-hidden", "true");
      return true;
    }
    function v638TuneWire() {
      const on = (id, fn) => {
        const b = v39El(id);
        if (b) b.onclick = (e) => { if (e && e.preventDefault) e.preventDefault(); fn(); };
      };
      on("tp-close", () => v638TuneClose());
      on("tp-scale-dn", () => v638TuneStep("scale", -1));
      on("tp-scale-up", () => v638TuneStep("scale", 1));
      on("tp-foot-dn", () => v638TuneStep("foot", -1));
      on("tp-foot-up", () => v638TuneStep("foot", 1));
      on("tp-flip", () => v638TuneFlip());
      on("tp-reset", () => v638TuneReset());
      on("tp-copy", () => v638TuneCopy());
      // [v63.9.1] ◀▶ 순환 + 드롭다운 선택
      on("tp-char-prev", () => v638TuneCycle("char", -1));
      on("tp-char-next", () => v638TuneCycle("char", 1));
      on("tp-anim-prev", () => v638TuneCycle("anim", -1));
      on("tp-anim-next", () => v638TuneCycle("anim", 1));
      const charSel = v39El("tp-char"), animSel = v39El("tp-anim");
      if (charSel) charSel.addEventListener("change", (e) => {
        if (!v638TunePickKey(e && e.target ? e.target.value : null)) v638TuneSync();
      });
      if (animSel) animSel.addEventListener("change", (e) => {
        if (!v638TunePickAnim(e && e.target ? e.target.value : null)) v638TuneSync();
      });
      // [v63.9.1] 패널 안 조작이 뒤쪽 캔버스(이동 패드·에디터 포인터)로 새지 않게 막는다.
      //   문서·캔버스에 달린 pointerdown 리스너가 패널 터치를 받으면 캐릭터가 같이 움직인다.
      //   preventDefault 는 쓰지 않는다 — 버튼 클릭과 드롭다운 열림을 막기 때문(SPEC v63.9.1).
      const panel = v39El("tune-panel");
      if (panel) {
        ["pointerdown", "touchstart", "touchmove"].forEach((ev) => {
          panel.addEventListener(ev, (e) => { if (e && e.stopPropagation) e.stopPropagation(); }, { passive: true });
        });
      }
      const tt = v39El("tune-toggle");
      if (tt) tt.onclick = () => {
        if (window.__menuPanel && window.__menuPanel.setOpen) window.__menuPanel.setOpen(false);
        v638TuneOpen();
      };
      v638TuneSync();
    }

    // [분리] 원래 ui.js 의 wireMenuPanel 끝에서 불렀다 — 지금은 정의가 있는 이 파일 끝에서 부른다.
    v39WireEditorUI();
    v638TuneWire();            // [v63.8] 🎛️ DEV 튜닝 패널 배선
