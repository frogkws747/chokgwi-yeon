/* =========================================================================
 * 착귀갑사-연  js/main.js
 * 게임 루프·커스텀맵 로드·에디터 배선·첫 프레임 시작
 * 이 파일은 원본의 게임 루프(loop)와 마지막 초기화 구간을 이어 붙였다.
 *   loop 는 파일 맨 위에 있고, 이 파일의 마지막 줄 requestAnimationFrame(loop) 로 시작한다.
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (4개) ---
   loop · fsApi · v6381ToggleFullscreen · v6381LabelFullscreen
   ([v63.8.1] 전체화면 — ☰ 메뉴 '⛶ 전체화면' 버튼이 부른다)
   ------------------------------------ */
    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      update(dt);
      zoneFadeTick(dt);    // [v63.6] 막 전환 암전 — 새 배경이 준비되면 걷어 올린다
      v58EditorTick(dt);   // [v58] 에디터 조이스틱 — 카메라/선택물 이동
      draw();
      dhTick(dt);          // [v49] 호랑이 프레임 HUD — 모달·일시정지와 무관하게 항상 돈다
      skBtnTick(dt);       // [v50] 우측 스킬 버튼 쿨다운·기력 차오름
      dodgeBtnTick();      // [v63.1] 회피 버튼 쿨다운
      requestAnimationFrame(loop);
    }

    loadCustomMaps();

    // [v39] ?dev=1 파라미터로 비밀 개발자 모드 진입 (일반 URL에는 흔적 없음)
    try {
      const search = (typeof location !== "undefined" && location && location.search) || "";
      if (/(?:^|[?&])dev=1(?:&|$)/.test(search)) v39UnlockDev();
    } catch (e) {}

    // =========================================================================
    // [v63.8.1] ⛶ 전체화면 — ☰ 메뉴 → 기타 맨 위 버튼
    //   · 폰 가로에서 주소창·툴바를 걷어내고 화면을 가득 채운다
    //   · 들어갈 때 가로 고정(screen.orientation.lock)을 시도하고, 안 되는 브라우저는 조용히 넘긴다
    //   · 버튼 라벨만 상태를 따라간다 (⛶ 전체화면 / ⛶ 전체화면 해제)
    // =========================================================================
    const fsApi = {
      on: () => !!(document.fullscreenElement || document.webkitFullscreenElement),
      request: () => {
        const de = document.documentElement;
        const fn = de.requestFullscreen || de.webkitRequestFullscreen;
        if (typeof fn !== "function") return null;                       // 미지원(구형 iOS 등) — 조용히 무시
        try { return fn.call(de, { navigationUI: "hide" }); } catch (e) { return null; }
      },
      exit: () => {
        const fn = document.exitFullscreen || document.webkitExitFullscreen;
        if (typeof fn !== "function") return null;
        try { return fn.call(document); } catch (e) { return null; }
      },
      lock: () => {
        try {
          const p = screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape");
          if (p && p.catch) p.catch(() => {});
        } catch (e) {}
      },
      unlock: () => {
        try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
      }
    };

    function v6381LabelFullscreen() {
      const btn = document.getElementById("fullscreen-toggle");
      if (!btn) return;
      btn.innerHTML = fsApi.on() ? "⛶ 전체화면 해제 <em>가로 고정</em>" : "⛶ 전체화면 <em>가로 고정</em>";
    }

    function v6381ToggleFullscreen() {
      if (!fsApi.on()) {
        const p = fsApi.request();
        if (p && p.then) {
          p.then(() => { fsApi.lock(); setTimeout(layoutHud, 60); }).catch(() => {});
        } else {
          fsApi.lock();
        }
      } else {
        const p = fsApi.exit();
        if (p && p.catch) p.catch(() => {});
        fsApi.unlock();
      }
      setTimeout(v6381LabelFullscreen, 80);
    }

    (function v6381WireFullscreen() {
      const btn = document.getElementById("fullscreen-toggle");
      if (!btn) return;
      btn.addEventListener("click", (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        v6381ToggleFullscreen();
      });
      const sync = () => { v6381LabelFullscreen(); setTimeout(() => { if (typeof layoutHud === "function") layoutHud(); }, 60); };
      document.addEventListener("fullscreenchange", sync);
      document.addEventListener("webkitfullscreenchange", sync);
      v6381LabelFullscreen();
    })();

    // [v39] 하네스/검수용 핸들 (일반 화면에는 영향 없음)
    if (typeof window !== "undefined") {
      window.__v39 = {
        version: "v52",
        hideDefaults: () => zoneHideDefaults,
        setHideDefaults: (v) => v39SetHideDefaults(v),
        toggleHideDefaults: () => v39ToggleHideDefaults(),
        defaultLayerFor: (k) => v39DefaultLayer(k),
        isFloorKey: (k) => v39IsFloorKey(k),
        sortYOf: (it) => v39SortY(it),
        lastFrame: () => (typeof window !== "undefined" ? (window.__v40Frame || null) : null),
        npcList: () => npcs.map((n) => ({ id: n.id, name: n.name, x: n.x, y: n.y })),
        portalList: () => portals.map((p) => ({ x: p.x, y: p.y, label: p.label })),
        isDev: () => editorState.dev,
        isEditorOpen: () => editorState.on,
        tapBadge: () => v39TapBadge(),
        unlockDev: () => v39UnlockDev(),
        openEditor,
        closeEditor,
        zoneKey: () => currentZoneKey(),
        getZoneItems: () => zoneCustom,
        getMaps: () => customMaps,
        placeAt: (key, x, y, opts) => v39Place(key, x, y, opts),
        selectAt: (x, y) => v39HitAt(x, y),
        moveTo: (it, x, y) => { it.x = Math.round(x); it.y = Math.round(y); saveCustomMaps(); return it; },
        deleteItem: (it) => v39Delete(it),
        duplicate: (it) => v39Duplicate(it),
        undo: () => v39Undo(),
        resetZone: () => v39Reset(),
        scaleSel: (d) => { editorState.sel = editorState.sel; v39Scale(d); },
        select: (it) => { editorState.sel = it; v39SyncEditRow(); },
        setTool: (k) => { editorState.tool = k; },
        setSnap: (v) => { editorState.snap = !!v; },
        order: (d) => v39Order(d),                 // [v52] 뒤로(-1) / 앞으로(+1)
        zOf: (it) => (it && (it.z | 0)) || 0,
        layerDrawOrder: (layer) => zoneCustom
          .map((c, i) => ({ i, c }))
          .filter((x) => (x.c.layer || "back") === layer)
          .sort((a, b) => ((a.c.z | 0) - (b.c.z | 0)) || (a.i - b.i))
          .map((x) => ({ key: x.c.key, z: x.c.z | 0 })),
        exportJson: () => v39Export(),
        loadMaps: () => loadCustomMaps(),
        metaKeys: () => Object.keys(V39_META),
        def: (k) => v39Def(k),
        atlasReady: () => !!(IMG_CACHE.v39 && IMG_CACHE.v39.ready),
        atlasSize: () => [V39_ATLAS_W, V39_ATLAS_H],
        snapshotCount: () => editorState.undoStack.length
      };
      window.__v40 = window.__v39;   // [v40] 같은 핸들의 새 이름
      // [v63.6] 검수 창구 — 막 전환 암전 · 동굴 판정 · 지연 로드 상태
      window.__v636 = {
        version: "v63.8",
        fade: () => ({ phase: ZONE_FADE.phase, a: +ZONE_FADE.a.toFixed(2), key: ZONE_FADE.key,
          held: ZONE_FADE.held, timeout: ZONE_FADE.timeout }),
        caveZone: () => (!state || state.zoneType === "town") ? false
          : (fieldPanoKeyFor() === "cave" || fieldPanoKeyFor() === "cave2"),
        panoReady: (k) => zonePanoReady(k),
        bootHeavy: () => ({ v39: !!IMG_CACHE.v39, v58: !!IMG_CACHE.v58,
          buildings: Object.keys(BUILDING_CACHE).length, hanok: Object.keys(HANOK_CACHE).length,
          tiles: !!IMG_CACHE.tiles }),
        ensureEditorAssets: () => ensureEditorAssets(),
        ensureTileAtlas: () => ensureTileAtlas(),
        prefetchNext: () => prefetchNextFieldPano(),
        loadedKeys: () => Object.keys(IMG_CACHE)
      };
      // [v63.7] 검수 창구 — 산적 소굴 1024×576 고정 보스방 · 두목 계단 하강 연출
      window.__v637 = {
        version: "v63.8",
        room: () => ({
          isCave2: isCave2Room(), w: zoneW(), camX: Math.round(state.cameraX), camY: Math.round(state.cameraY),
          walkY: [fieldWalkTopAt(state.cameraX + 512), fieldWalkBottomAt(0)],
          walkX: [CAVE2_WALK_X1, CAVE2_WALK_X2],
          boxes: (FIELD_BLOCK_BOXES_JEONLA.cave2 || []).map((b) => b.slice()),
          portal: portals.length ? { x: portals[0].x, y: portals[0].y } : null,
          player: { x: Math.round(player.x), y: Math.round(player.y) }
        }),
        boss: () => {
          const e = enemies.find((m) => m.isMidBoss);
          if (!e) return null;
          return {
            x: +e.x.toFixed(1), y: +e.y.toFixed(1),
            depth: zoneDepth(e.y), phase: e.introDescent ? e.introDescent.phase : null,
            descent: e.introDescent ? { t: +e.introDescent.t.toFixed(3), dur: e.introDescent.dur,
              fromX: e.introDescent.fromX, fromY: e.introDescent.fromY,
              toX: e.introDescent.toX, toY: e.introDescent.toY } : null,
            facing: e.facing, moving: !!e.isMoving, hp: e.hp
          };
        },
        depthAt: (y) => zoneDepth(y),
        fade: () => ({ phase: ZONE_FADE.phase, a: +ZONE_FADE.a.toFixed(2) }),
        pano: () => (window.__v62 && window.__v62.pano) ? window.__v62.pano : null,
        // 계단 하강을 기다리지 않고 끝내기 — 검수용
        skipDescent: () => {
          const e = enemies.find((m) => m.isMidBoss);
          if (!e || !e.introDescent) return null;
          e.x = e.introDescent.toX; e.y = e.introDescent.toY;
          e.introDescent.phase = "done"; e.isMoving = false;
          return { x: e.x, y: e.y };
        },
        // 그 자리에서 바로 대기/하강 상태를 확인하기 위한 강제 시작
        startDescent: () => {
          const e = enemies.find((m) => m.isMidBoss);
          if (!e || !e.introDescent) return null;
          e.introDescent.phase = "walk"; e.introDescent.t = 0;
          return e.introDescent.phase;
        }
      };
      // [v63.8] 검수 창구 — 스프라이트 튜닝표 · 발바닥/그림자 실측 · DEV 튜닝 패널
      window.__v638 = {
        version: "v63.8",
        tune: () => CHAR_SPRITE_TUNE,
        tuneJson: () => JSON.stringify(CHAR_SPRITE_TUNE),
        tuneOf: (k, a) => ({ scale: charTuneScale(k, a), footY: charTuneFoot(k, a), flipX: charTuneFlip(k, a) }),
        setTune: (k, a, patch) => { v638Tune.key = k; v638Tune.anim = a; return v638TuneSet(patch || {}); },
        resetTune: (k, a) => { if (k) v638Tune.key = k; if (a) v638Tune.anim = a; return v638TuneReset(); },
        clearTune: () => { Object.keys(CHAR_SPRITE_TUNE).forEach((k) => delete CHAR_SPRITE_TUNE[k]); charTuneBust(null); return true; },
        panel: () => ({ open: !!v638Tune.open, key: v638Tune.key, anim: v638Tune.anim,
          chars: TUNE_CHARS.length, anims: v638TuneAnims(),
          bodyClass: !!(document.body && document.body.className.indexOf("tuning") >= 0) }),
        open: () => v638TuneOpen(),
        close: () => v638TuneClose(),
        step: (f, d) => v638TuneStep(f, d),
        flip: () => v638TuneFlip(),
        copy: () => v638TuneCopy(),
        // 발바닥 실측 — 그 캐릭터·동작·컷을 (x, y) 에만 그리고 실제 픽셀의 발끝·중심을 돌려준다
        footProbe: (charKey, fixFrame, x, y, animKey) => {
          const px = (x == null) ? 420 : x, py = (y == null) ? 400 : y;
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const drew = drawSpriteFrameAt(charKey, px, py, 0, 1, false, false, false, null, 1,
            null, null, (fixFrame == null ? null : fixFrame), false, false, 1, animKey || null);
          const box = pixelBox(px - 220, py - 300, 440, 360, px, py);
          ctx.restore();
          return { drew, box };
        },
        // 바닥 그림자 실측 — 높이 z 별로 그림자의 폭·진하기가 반응하는지
        shadowProbe: (rx, z) => {
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          drawGroundShadow(420, 400, rx || 50, (rx || 50) * 0.35, z || 0, 0.45);
          const box = pixelBox(300, 330, 260, 110, 420, 400);
          ctx.restore();
          return box;
        },
        // 화면 없이 결정 — 발끝·중심·키를 그 자리에서 계산(픽셀 측정 없이)
        anchorMath: (charKey, fixFrame, depth) => {
          const cfg = EMBEDDED_SPRITES[charKey];
          const entry = spriteCache[charKey];
          if (!cfg || !entry || !entry.ready) return null;
          const boxes = charFrameBoxes(charKey, cfg, entry);
          const b = boxes[fixFrame | 0];
          if (!b) return null;
          const isHero = !!HERO_SHEETS[charKey];
          const dq = depthQuant(depth || 1);
          const sc = isHero ? heroFrameScale(charKey, cfg, fixFrame | 0) * dq : CHAR_S * dq;
          const left = -cfg.drawW * sc / 2 + b.x * sc;
          return {
            footY: (-cfg.drawH * sc + cfg.offsetY * sc + b.y * sc + b.h * sc),
            cx: left + b.w * sc / 2, w: b.w * sc, h: b.h * sc, scale: sc
          };
        }
      };
      // (블록 안 const — 전역 이름을 만들지 않는다)
      const pixelBox = (x0, y0, w, h, cx, cy) => {
        const W = Math.min(w, canvas.width), H = Math.min(h, canvas.height);
        const d = ctx.getImageData(Math.max(0, x0 | 0), Math.max(0, y0 | 0), W, H).data;
        const gx0 = Math.max(0, x0 | 0), gy0 = Math.max(0, y0 | 0);
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, sumX = 0, n = 0, alphaSum = 0;
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            if (d[(y * W + x) * 4 + 3] > 24) {
              const gx = x + gx0, gy = y + gy0;
              if (gx < minX) minX = gx; if (gx > maxX) maxX = gx;
              if (gy < minY) minY = gy; if (gy > maxY) maxY = gy;
              sumX += gx; n += 1; alphaSum += d[(y * W + x) * 4 + 3];
            }
          }
        }
        if (n === 0) return { empty: true };
        // 두 번째 통과 — 발끝 위 6px 띠의 중심(발바닥 중앙)을 잰다
        let bx = 0, bn = 0, band = 0;
        for (let y = 0; y < H; y++) {
          const gy = y + gy0;
          if (gy < maxY - 6) continue;
          for (let x = 0; x < W; x++) {
            if (d[(y * W + x) * 4 + 3] > 24) { bx += x + gx0; bn += 1; }
          }
          band += 1;
        }
        const bCx = bn ? bx / bn : minX;
        return {
          empty: false, x0: minX, x1: maxX, y0: minY, y1: maxY,
          w: maxX - minX + 1, h: maxY - minY + 1,
          cx: +(sumX / n).toFixed(2), bottomCx: +bCx.toFixed(2), bandRows: band,
          footDy: +(maxY - cy).toFixed(1), cxDy: +(bCx - cx).toFixed(1),
          alpha: +(alphaSum / n).toFixed(1)
        };
      };
      // [v58] 검수용 — 신규 38종 · 광원 · 에디터 조이스틱
      window.__v58 = {
        version: "v58",
        atlas: () => ({ w: V58_ATLAS_W, h: V58_ATLAS_H, ready: !!(IMG_CACHE.v58 && IMG_CACHE.v58.ready) }),
        keys: () => Object.keys(V58_META),
        def: (k) => V58_META[k] || null,
        catOf: (k) => (V58_META[k] ? V58_META[k].cat : null),
        lightDefs: () => Object.keys(V58_META).filter((k) => V58_META[k].lightOnly),
        lightItems: () => zoneCustom.filter((it) => { const d = v39Def(it.key); return !!(d && d.lights && d.lights.length); }).map((it) => it.key),
        lightDraws: () => window.__v58LightDraws || 0,
        resetLightDraws: () => { window.__v58LightDraws = 0; },
        stampKeys: () => Object.keys(V58_LIGHT_STAMPS),
        stampOf: (k) => { const c = v58LightStamp(k); return c ? { w: c.width, h: c.height } : null; },
        setCat: (c) => { editorState.cat = c; v39BuildPalette(); return editorState.cat; },
        paletteCount: (c) => { editorState.cat = c; v39BuildPalette();
          const box = document.getElementById("ep-items");
          return (box && box.children) ? box.children.length : -1; },
        pointerDown: (e) => v39PointerDown(e),
        pointerMove: (e) => v39PointerMove(e),
        pointerUp: () => v39PointerUp(),
        joy: () => ({ mode: edJoy.mode, x: edJoy.x, y: edJoy.y, active: edJoy.active, moving: edJoy.moving }),
        setJoyMode: (m) => edJoySetMode(m),
        pushJoy: (x, y) => { edJoy.x = x; edJoy.y = y; },
        releaseJoy: () => edJoyRelease(),
        tick: (dt) => v58EditorTick(dt),
        cam: () => ({ x: Math.round(state.cameraX), y: Math.round(state.cameraY) })
      };
      window.__v52 = window.__v39;   // [v52] 같은 핸들의 새 이름
      // [v53] 검수용 — 원경 벽타일(A/B) · 미러링 타일 폭 · 지평선 · 시차
      window.__v53 = window.__v53 || {};
      window.__v53.version = "v53";
      window.__v53.keyFor = () => vistaKeyForZone();
      window.__v53.imgReady = (k) => !!(VISTA_IMGS[k] && VISTA_IMGS[k].width);
      window.__v53.imgs = () => ({ a: !!VISTA_IMGS.a, b: !!VISTA_IMGS.b });
      window.__v53.geom = () => ({
        h: VISTA_H, w: Math.round(VISTA_H * (VISTA_IMGS[vistaKeyForZone()] ? VISTA_IMGS[vistaKeyForZone()].width / VISTA_IMGS[vistaKeyForZone()].height : 1)),
        parallax: VISTA_PARALLAX, bleed: VISTA_BLEED
      });
      // [v62.1] 검수 창구 — 필드 걷기 경계(walkTop(x))·필드 원근(fieldDepth)
      window.__v621 = {
        version: "v63.8",
        keys: () => Object.keys(FIELD_WALK),
        table: (k) => (FIELD_WALK[k] || []).map((p) => [p[0], p[1]]),
        topAt: (x) => fieldWalkTopAt(x),
        bottomAt: (x) => fieldWalkBottomAt(x),
        clamp: (x, y) => clampWalkY(x, y),
        clampEnemy: (x, y) => clampEnemyWalkY(x, y),          // [v62.2]
        mobTop: (x) => fieldMobWalkTopAt(x),                  // [v62.2]
        jeonlaWalk: (k) => (FIELD_WALK_JEONLA[k] || []).map((p) => [p[0], p[1]]),   // [v62.2]
        jeonlaBoxes: (k) => (FIELD_BLOCK_BOXES_JEONLA[k] || []).map((b) => b.slice()),   // [v62.3]
        stageActNo: (d, st) => stageActNo(d, st),
        stageTierNo: (d, st) => stageTierNo(d, st),
        doStageTotal: (d) => doStageTotal(d),
        doStageClusters: (d) => doStageClusters(d),
        extraStage: { doIdx: EXTRA_STAGE_DO, index: EXTRA_STAGE_INDEX, after: EXTRA_STAGE_AFTER },
        depth: (y) => fieldDepth(y),
        townDepth: (y) => townDepth(y),
        zoneDepth: (y) => zoneDepth(y),
        bandW: (x) => fieldWalkBottomAt(x) - fieldWalkTopAt(x),
        fieldKey: () => fieldPanoKeyFor(),
        bottom: FIELD_WALK_BOTTOM,
        depthTop: FIELD_DEPTH_TOP, depthBottom: FIELD_DEPTH_BOTTOM,
        depthMin: FIELD_DEPTH_MIN, depthMax: FIELD_DEPTH_MAX,
        // 마지막으로 그린 주인공의 원근 배율 (그리기 결과 확인용)
        playerDepth: () => (window.__v621 && window.__v621._pd) || 1,
        _pd: 1
      };
      // [v62.0] 검수 창구 — 필드 파노라마 5단계 · 새령 공격/달리기 배율 · 쓰러진 주민 20종
      window.__v62 = {
        version: "v63.8",
        worldW: TUNING.worldW, fieldW: FIELD_PANO_W, scale: FIELD_PANO_SCALE,
        srcY: FIELD_PANO_SRC_Y, bottomY: FIELD_PANO_BOTTOM_Y,
        panoKeyFor: (i) => fieldPanoKeyFor(i),
        panoReady: (k) => !!(IMG_CACHE[k] && IMG_CACHE[k].ready),
        panoImgW: (k) => { const e = IMG_CACHE[k]; return (e && e.img && e.img.width) ? e.img.width : 0; },
        animScale: (k, a) => heroAnimScale(k, a),
        atkAnims: ATK_ANIMS.slice(),
        fallenFrames: () => FALLEN_FRAMES.length,
        fallenFrame: (i) => FALLEN_FRAMES[((i % FALLEN_FRAMES.length) + FALLEN_FRAMES.length) % FALLEN_FRAMES.length],
        fallenIdxFor: (k, d, s) => fallenIdxFor(k, d, s),
        fallenReady: () => !!fallenAtlasReady,
        fieldX: (x) => fieldX(x),
        band: () => [bandTop(), bandBottom()],
        bandField: () => [TUNING.walkTop, TUNING.walkBottom],
        portals: () => portals.map((p) => ({ x: p.x, y: p.y, label: p.label, seal: !!p.requireSeal })),
        activatePortal: (i) => {                       // [v62.2] 검수용 — 포탈을 눌러 다음 구역으로
          const p = portals[i];
          if (!p || !p.action) return null;
          p.action();
          return { doIndex: state.doIndex, zoneType: state.zoneType, stageIndex: state.stageIndex };
        },
        playerPos: () => ({ x: Math.round(player.x), y: Math.round(player.y), z: +(player.z || 0).toFixed(1) }),   // [v62.2] 검수용
        mobPos: () => enemies.map((e) => ({ x: Math.round(e.x), y: Math.round(e.y), boss: !!e.isBoss })),           // [v62.2] 검수용
        panoDrawn: () => !!(window.__v62 && window.__v62.pano && window.__v62.pano.drawn)
      };
      // [v62.3] 검수 창구 — 지금 구역의 걷기 경계·차단 박스를 그대로 돌려준다 (오버레이 검수용)
      window.__v623 = {
        version: "v63.8",
        key: () => (state && state.zoneType === "stage") ? fieldPanoKeyFor() : null,
        table: (k) => { const t = FIELD_WALK_JEONLA[k || fieldPanoKeyFor()] || []; return t.map((p) => [p[0], p[1]]); },
        boxes: (k) => { const b = FIELD_BLOCK_BOXES_JEONLA[k || fieldPanoKeyFor()] || []; return b.map((r) => r.slice()); },
        walkNow: () => {
          if (!state || state.zoneType !== "stage") return null;
          const t = fieldWalkTable() || [];
          return t.map((p) => [p[0], p[1]]);
        },
        boxesNow: () => (jeonlaBlockBoxes() || []).map((b) => b.slice()),
        inBox: (x, y) => !!inBlockBox(x, y, jeonlaBlockBoxes()),
        topAt: (x) => fieldWalkTopAt(x),
        bottom: FIELD_WALK_BOTTOM,
        depth: (y) => fieldDepth(y),
        camLift: () => ((jeonlaFieldWalk()) ? Math.max(-37, Math.min(0, player.y - 200)) : 0),
        // 걷기 시뮬레이션 — 키 입력 없이 이동 규칙만 그대로 돌려 본다 (검수용)
        probe: (x, y) => {
          const t = fieldWalkTopAt(x), b = fieldWalkBottomAt(x);
          let py = Math.max(t, Math.min(b, y));
          const hit = inBlockBox(x, py, jeonlaBlockBoxes());
          return { top: t, bottom: b, y: py, blocked: !!hit };
        }
      };
      // [v61.0] 검수 창구 — 마을 띠·원근·파노라마 바닥·주민 키·달리기 보정
      window.__v61 = {
        version: "v62.2",
        band: () => [bandTop(), bandBottom()],
        bandField: () => [TUNING.walkTop, TUNING.walkBottom],
        depth: (y) => zoneDepth(y),
        pano: () => ({ top: Math.round(TOWN_PANO_TOP), bottom: TOWN_PANO_BOTTOM_Y, scale: +TOWN_PANO_SCALE.toFixed(4),
          screenBottomPct: +(100 * (TOWN_PANO_BOTTOM_Y - state.cameraY) / canvas.height).toFixed(2),
          drawn: !!(window.__v60 && window.__v60.pano && window.__v60.pano.drawn) }),
        runScale: heroAnimScale("kangchan", "run"),
        animScale: (k, a) => heroAnimScale(k, a),
        folkKeys: () => Object.keys(EMBEDDED_SPRITES).filter((k) => k.indexOf("folk_") === 0),
        folkReady: () => Object.keys(EMBEDDED_SPRITES).filter((k) => k.indexOf("folk_") === 0)
          .every((k) => !!(spriteCache[k] && spriteCache[k].ready)),
        folkNpcs: () => npcs.filter((n) => n.folk).map((n) => ({ id: n.id, folk: n.folk, name: n.name,
          x: Math.round(n.x), y: Math.round(n.y), want: folkHeight(n), h: Math.round(folkHeight(n) * zoneDepth(n.y)) })),
        // 달리기/서기 실루엣 실측 — 알파 크롭까지 반영한 실제 그려지는 픽셀 크기
        heroSizes: (key) => {
          const k = key || "kangchan";
          const cfg = EMBEDDED_SPRITES[k], ent = spriteCache[k];
          if (!cfg || !ent || !ent.ready) return null;
          const of = HERO_SHEETS[k] ? heroScaleOf(k, cfg) : null;
          const pick = (anim) => {
            const set = charFrameSet(k, cfg, ent, HERO_S, of);
            let h = 0, w = 0;
            (anim.indices || []).forEach((i) => { const f = set.frames[i]; if (f) { if (f.height > h) h = f.height; if (f.width > w) w = f.width; } });
            return { h: h, w: w };
          };
          return { idle: pick(cfg.anims.idle),
            walk: pick(cfg.anims.walk),
            run: pick(cfg.anims.run),
            runScale: heroAnimScale(k, "run") };
        },
        folkSize: (k) => { const c = EMBEDDED_SPRITES[k]; return c ? [c.drawW, c.drawH] : null; },
        villagerSheets: () => Object.keys(EMBEDDED_SPRITES).filter((k) => k.indexOf("villager_") === 0).length
      };
      // [v61.2] 선명도 검수 핸들 — 굽기 샤프닝·프레임별 배율·경계 경사도(선명도 지표)
      window.__v612 = {
        version: "v62.2",
        sharpAmount: CHAR_SHARP_AMOUNT,
        frameScale: (k, i) => { const c = EMBEDDED_SPRITES[k]; return c ? heroFrameScale(k, c, i) : HERO_S; },
        setInfo: (k) => {
          const set = CHAR_FRAME_CACHE.get(k + "@hero");
          if (!set) return null;
          let bytes = 0, n = 0;
          const scales = {};
          set.frames.forEach((f) => { if (f) { bytes += f.width * f.height * 4; n++; scales[(+f.__sc).toFixed(3)] = (scales[(+f.__sc).toFixed(3)] || 0) + 1; } });
          return { frames: n, MB: +(bytes / 1048576).toFixed(1), scales: scales };
        },
        totalMB: () => {
          let t = 0;
          CHAR_FRAME_CACHE.forEach((set) => set.frames.forEach((f) => { if (f) t += f.width * f.height * 4; }));
          return +(t / 1048576).toFixed(1);
        },
        // 알파 경계의 평균 경사(선명도) — 높을수록 칼같다. 굽지 않은 원본 경로면 null.
        edgeScore: (k, anim, scale) => {
          const cfg = EMBEDDED_SPRITES[k], ent = spriteCache[k];
          if (!cfg || !ent || !ent.ready) return null;
          const of = HERO_SHEETS[k] ? heroScaleOf(k, cfg) : null;
          const sc = scale || HERO_S;
          const set = charFrameSet(k, cfg, ent, sc, of);
          const idx = (cfg.anims[anim] || cfg.anims.idle).indices || [];
          let sum = 0, cnt = 0, frames = 0;
          idx.forEach((i) => {
            const cv = set.frames[i];
            if (!cv) return;
            frames++;
            const c = cv.getContext("2d", { willReadFrequently: true });
            const d = c.getImageData(0, 0, cv.width, cv.height).data;
            const w = cv.width, h = cv.height;
            for (let y = 1; y < h - 1; y++) {
              for (let x = 1; x < w - 1; x++) {
                const p = (y * w + x) * 4;
                if (d[p + 3] < 200) continue;
                const gx = Math.abs(d[p] - d[p + 4]) + Math.abs(d[p + 1] - d[p + 5]) + Math.abs(d[p + 2] - d[p + 6]);
                const gy = Math.abs(d[p] - d[p + w * 4]) + Math.abs(d[p + 1] - d[p + w * 4 + 1]) + Math.abs(d[p + 2] - d[p + w * 4 + 2]);
                sum += gx + gy; cnt++;
              }
            }
          });
          return cnt ? { score: +(sum / cnt).toFixed(2), frames: frames } : null;
        }
      };
      window.__v591 = {
        version: "v59.1",
        geom: () => {
          const hz = (state.zoneType === "town" && !zoneHideDefaults && TOWN_GROUND) ? TOWN_GROUND.top : HORIZON_Y;
          const camY = Math.round(state.cameraY);
          return {
            H: canvas.height, camY: camY, horizon: hz,
            horizonPct: +((100 * (hz - camY)) / canvas.height).toFixed(1),
            feetPct: +((100 * (player.y - camY)) / canvas.height).toFixed(1),
            lane: [bandTop(), bandBottom()],        // [v61.0] 마을은 내려간 돌길 띠
            props: props.length, npcs: npcs.length, portals: portals.length,
            npcY: npcs.map((n) => Math.round(n.y)),
            portalY: portals.map((p) => Math.round(p.y)),
            enemyY: enemies.map((e) => Math.round(e.y))
          };
        },
        laneY: (y) => laneY(y)
      };
      // [v59.2] 최상단 듀얼 HUD · 넓어진 걷는 띠 검수 창구
      window.__v592 = {
        version: "v62.2",
        hud: () => {
          const out = {
            w: Math.round(DHR.panelW), h: Math.round(DHR.panelH), active: DHR.active,
            hp: +DHR.hpDisp.toFixed(3), mp: +DHR.mpDisp.toFixed(3), drawn: DHR.drawn,
            cells: { kc: HUD_CELLS.kc.length, sr: HUD_CELLS.sr.length },
            rect: {}
          };
          for (const side of HUD_SIDES) {
            const el = document.getElementById("hudp-" + side);
            if (el && el.getBoundingClientRect) {
              const r = el.getBoundingClientRect();
              out.rect[side] = { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
            }
          }
          return out;
        },
        setHp: (v) => { DHR.hp = v; DHR.dirty = true; },
        laneBottom: () => TUNING.walkBottom,
        // [v59.3] 플로팅 터치 패드가 실제로 열렸는지·가드가 어디를 막는지
        pad: () => ({
          active: !!joyVec.active, x: +joyVec.x.toFixed(3), y: +joyVec.y.toFixed(3),
          open: !!(padLayer && padLayer.classList && !padLayer.classList.contains("off")),
          px: Math.round(player.x), py: Math.round(player.y)
        }),
        padBlockedAt: (x, y) => padBlocked(x, y)
      };
      window.__v53.horizonNow = () => (state.zoneType === "town" && !zoneHideDefaults)
        ? (TOWN_GROUND ? TOWN_GROUND.top : HORIZON_Y) : HORIZON_Y;
      window.__v53.state = () => ({ ...(window.__v53 || {}) });
      // [v54] 검수용 — 그림자 전령 8종 · NPC/건물 접지 · 마을별 의뢰 분리
      window.__v54 = {
        version: "v54",
        envoyFrames: () => ENVOY_FRAMES.map((f) => ({ tag: f.tag, w: f.w, h: f.h, pad: f.pad, head: f.head, bx: f.bx, bw: f.bw, r: f.r.slice() })),
        envoyIdxFor: envoyIdxFor,
        envoyReady: () => !!envoyAtlasReady,
        drawEnvoyNpc: drawEnvoyNpc,
        questKey: questKey,
        questDefFor: questDefFor,
        getDoQuestState: getDoQuestState,
        handleQuestNpcInteract: handleQuestNpcInteract,
        currentTownIdx: currentTownIdx,
        residentFrames: () => RESIDENT_FRAMES.map((f) => ({ r: f.r.slice(), w: f.w, h: f.h, ax: f.ax, pose: f.pose }))
      };
      // [v55] 검수용 — 구역 BGM · 꾸민 기본 필드 · 지평선 블렌딩 · 달리기 모션 배율
      window.__v55 = {
        version: "v55",
        bgmTracks: () => Object.keys(BGM_TRACKS),
        bgmInfo: (k) => (BGM_TRACKS[k] ? { label: BGM_TRACKS[k].label, vol: BGM_TRACKS[k].vol, dur: BGM_TRACKS[k].dur, len: BGM_TRACKS[k].src.length } : null),
        bgmKeyForZone: () => BGM.keyForZone(),
        bgmState: () => BGM.state(),
        bgmPlay: (k) => BGM.play(k || BGM.keyForZone()),
        bgmStop: (sec) => BGM.stop(sec),
        bgmPrime: () => BGM.prime(),
        bgm: BGM,
        decor: null,
        decorList: () => ({ floor: decorFloor.map((d) => [d.key, d.x, d.y, d.s]), back: decorBack.map((d) => [d.key, d.x, d.y, d.s]), front: decorFront.map((d) => [d.key, d.x, d.y, d.s]) }),
        decorCount: () => ({ floor: decorFloor.length, back: decorBack.length, front: decorFront.length }),
        buildDecor: () => { buildZoneDecor(); return { floor: decorFloor.length, back: decorBack.length, front: decorFront.length }; },
        isMountainField: isMountainField,
        runAnimMul: () => RUN_ANIM_MUL,
        vistaMasked: () => Object.keys(VISTA_MASKED),
        vistaTint: () => JSON.parse(JSON.stringify(VISTA_TINT)),
        haze: () => ({ h: VISTA_HAZE ? VISTA_HAZE.height : 0 }),
        enterZone: (d, z, st) => enterZone(d, z, st)
      };
      // [v52] 검수용 — 효과음 16종 · 타이틀 3버튼 · 처치 소리 분류
      window.__v52info = {
        version: "v52",
        sfxKeys: Object.keys(SFX_DATA),
        sfxChars: Object.keys(SFX_DATA).reduce((n, k) => n + String(SFX_DATA[k]).length, 0),
        sfxData: (k) => SFX_DATA[k] || null,
        sample: (k, o) => SFX.sample(k, o),
        lastAt: () => Object.assign({}, SFX.lastAt),
        setEnabled: (v) => { SFX.enabled = !!v; return SFX.enabled; },
        bankKeys: () => Object.keys(SFX.bank),
        volOf: (k) => SFX_VOL[k],
        enabled: () => SFX.enabled,
        vol: (k) => SFX_VOL[k],
        skillSfx: (id) => SKILL_SFX[id] || null,
        cmdSfx: (cmd) => CMD_SFX[cmd] || null,
        deathSfx: (kind, isBoss) => (isBoss ? "dragon_roar"
          : (kind === "imugi" ? "dragon_roar"
          : (kind === "baekho" ? "tiger_roar"
          : (GHOST_DEATH_KINDS[kind] ? "ghost_death"
          : (DEMON_DEATH_KINDS[kind] ? "demon_death" : null))))),
        title: () => {
          const m = document.getElementById("start-modal");
          const cb = document.getElementById("btn-continue");
          const bg = document.querySelector("#start-modal .title-bg");
          let img = "";
          try { img = (window.getComputedStyle ? window.getComputedStyle(bg).backgroundImage : "") || ""; } catch (e) {}
          return {
            active: !!(m && m.classList.contains("active")),
            buttons: ["btn-start", "btn-continue", "btn-title-prologue"].filter((id) => !!document.getElementById(id)).length,
            labels: ["btn-start", "btn-continue", "btn-title-prologue"].map((id) => {
              const b = document.getElementById(id);
              return b ? b.textContent.replace(/\s+/g, " ").trim() : "";
            }),
            continueShown: !!(cb && !cb.classList.contains("hidden")),
            bgIsData: img.indexOf("data:image/webp") >= 0,
            bgLen: img.length
          };
        }
      };
      // [v59.0] 하네스/검수용 — 캐릭터 배율 · 판정 배율 · 몹 접근/사거리 · 구운 프레임 수
      window.__v59 = {
        version: "v59",
        scale: CHAR_S,
        heroScale: HERO_S,
        heroMul: HERO_MUL,
        hitScale: HIT_S,
        fxScale: FX_S,
        townW: TOWN_W,
        townDepth: (y) => townDepth(y),
        bandTop: () => bandTop(),
        bandBottom: () => bandBottom(),
        panoTop: () => TOWN_PANO_TOP,
        panoBottom: () => TOWN_PANO_BOTTOM_Y,
        runScale: heroAnimScale("kangchan", "run"),
        panoScale: () => TOWN_PANO_SCALE,
        panoReady: () => !!townPanoImg(),
        vistaKey: () => vistaKeyForZone(),
        standoff: (kind, isBoss) => enemyStandoff({ kind: kind, isBoss: !!isBoss, spriteKind: kind }),
        reach: (kind, isBoss) => enemyReach({ kind: kind, isBoss: !!isBoss, spriteKind: kind }),
        bakedSets: () => CHAR_FRAME_CACHE.size,
        headTop: charHeadTop
      };
      // [v46] 하네스/검수용 — 도깨비 · 필드 이벤트 3종 · 에디터 회전/반전 · 한옥 팔레트
      window.__v46 = {
        DOKKAEBI_MIN_DO: DOKKAEBI_MIN_DO, DOKKAEBI_STAGES: DOKKAEBI_STAGES,
        DOKKAEBI_LINES: DOKKAEBI_LINES, isDokkaebiStage: isDokkaebiStage,
        FIELD_EVENTS: FIELD_EVENTS, FIELD_EVENT_KEYS: FIELD_EVENT_KEYS,
        addFieldEventNpcs: addFieldEventNpcs, handleFieldEvent: handleFieldEvent,
        getPendingTalk: () => (pendingEventTalk ? { label: pendingEventTalk.label, lines: pendingEventTalk.lines } : null),
        tickEventTalk: tickEventTalk, queueEventTalk: queueEventTalk,
        HANOK_KEYS: Object.keys(HANOK_SPRITES).slice(),
        hanokReady: (k) => !!(HANOK_CACHE[k] && HANOK_CACHE[k].ready),
        hanokDef: (k) => v39Def(k),
        rotOf: (it) => v46RotOf(it), flipOf: (it) => v46FlipOf(it),
        rotate: (d) => v39Rotate(d), flipToggle: () => v39FlipToggle(),
        placeRot: (k, x, y, o) => v39Place(k, x, y, o),
        editorRot: () => editorState.rot, editorFlip: () => !!editorState.flip,
        getDialogue: () => dialogueQueue.map((l) => ({ speaker: l.speaker, text: l.text, portrait: l.portrait || null })),
        getDialogueCurrent: () => document.getElementById("dialogue-line").textContent,
        endDialogue: () => {
          dialogueQueue.length = 0;
          if (state.mode === "dialogue") state.mode = "playing";
          if (cutsceneEl && cutsceneEl.classList) cutsceneEl.classList.remove("active");
          if (dialogueLineEl) dialogueLineEl.textContent = "";
        }
      };
      // [v63.8.1] 하네스/검수용 — 화면 배율 · HUD 점유율 · 전체화면 상태
      window.__v6381 = {
        version: "v63.8.1",
        uiScale: () => getComputedStyle(document.getElementById("game-wrap")).getPropertyValue("--ui-s").trim(),
        boxes: () => {
          const wrap = document.getElementById("game-wrap");
          const wr = wrap.getBoundingClientRect();
          const pick = (sel) => {
            const el = document.querySelector(sel);
            if (!el) return null;
            const r = el.getBoundingClientRect();
            if (!r.width) return null;
            return { w: Math.round(r.width), h: Math.round(r.height),
                     pw: Math.round((r.width / wr.width) * 1000) / 10, ph: Math.round((r.height / wr.height) * 1000) / 10 };
          };
          return { wrap: { w: Math.round(wr.width), h: Math.round(wr.height) },
                   minimap: pick("#minimap"), leftHud: pick(".left-hud"), cluster: pick(".action-cluster"),
                   atk: pick("#btn-atk"), dodge: pick("#btn-dodge"), hudp: pick("#hudp-kc") };
        },
        fullscreen: () => ({ on: fsApi.on(),
          label: (document.getElementById("fullscreen-toggle") || {}).textContent || "" }),
        toggle: () => v6381ToggleFullscreen()
      };
      // [v63.9] 하네스/검수용 — 이동 감속 · 공격 타이밍 대비 · 적중 히트스톱
      window.__v639 = {
        version: "v63.9",
        stopMs: { light: HITSTOP_LIGHT * 1000, heavy: HITSTOP_HEAVY * 1000, max: HITSTOP_MAX * 1000, guard: HITSTOP_GUARD * 1000 },
        moveStop: { timeSec: MOVE_STOP_TIME, snap: MOVE_STOP_SNAP },
        velocity: () => ({ vx: +(player.moveVx || 0).toFixed(2), vy: +(player.moveVy || 0).toFixed(2),
                           speed: +Math.hypot(player.moveVx || 0, player.moveVy || 0).toFixed(2),
                           rate: +(player.moveStopRate || 0).toFixed(1) }),
        hitstop: () => ({ player: +(player.hitstop || 0).toFixed(4), screen: +(state.hitstop || 0).toFixed(4),
                          enemyMax: +enemies.reduce((m, e) => Math.max(m, e.hitstop || 0), 0).toFixed(4) }),
        // 공격 프레임 진행 곡선 — 공격 진행도 q(0~1) → 화면 프레임 진행도(0~1)
        warp: (kind, q) => attackTimingProgress(q, PLAYER_HIT_PROGRESS[kind] || 0.30),
        warpTable: (kind) => {
          const h = PLAYER_HIT_PROGRESS[kind] || 0.30, out = [];
          for (let i = 0; i <= 20; i++) { const q = i / 20; out.push([+q.toFixed(2), +attackTimingProgress(q, h).toFixed(3)]); }
          return { hitAt: h, table: out };
        },
        // 지금 그려진 공격 컷과 진행도
        attackNow: () => ({ kind: player.attackKind,
          q: player.attackMaxTimer > 0 ? +(1 - player.attackTimer / player.attackMaxTimer).toFixed(3) : null,
          frame: lastRenderedFrameIdx, hitstop: +(player.hitstop || 0).toFixed(4) }),
        // 방향을 뺀 뒤 미끄러지는 이론 거리(px) — 일정 마찰이면 v0 × 시간 / 2
        stopDistance: (speed) => +(Math.abs(Number(speed) || 0) * MOVE_STOP_TIME / 2).toFixed(2)
      };
    }

    requestAnimationFrame(loop);
