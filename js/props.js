/* =========================================================================
 * 착귀갑사-연  js/props.js
 * 배경 구조물·포탈·폐가·소품·연기(ash)·월드 배경 조립
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (10개) ---
   drawWorldBackground, drawWorldPortals, drawRuinHouse, buildingGimmickFrame, drawBuildingAmbience, V52_VECTOR_PROP_KINDS
   drawProp, TOWN_FOG_BLOB, townFogBlob, drawTownAsh
   ------------------------------------ */
    function drawWorldBackground() {
      const isTown = state.zoneType === "town";
      const sn = getCurrentSeason();
      // [v63.6] 🕳️ 동굴 판정은 '구역 키'만 본다.
      //   v63.5 는 이 판정을 파노라마 준비 여부(fieldPanoReady)와 묶어 두어서, 그 그림이 도착하는
      //   동안(로컬에서도 수백 ms) cavePano 가 false 가 되었고 → 야외 밤하늘·보름달·구름이 동굴 안에
      //   그대로 비쳤다(사용자: "동굴에서 하늘이 보인다", 팝인). 그림 로딩과 무관하게 키로 먼저 정한다.
      const zonePanoKey = isTown ? null : fieldPanoKeyFor();
      const isCave = !isTown && (zonePanoKey === "cave" || zonePanoKey === "cave2");
      window.__skyCache = window.__skyCache || {};
      // [v32] 마을은 보라 하늘 대신 흙언덕과 이어지는 먹빛 밤안개 — 위 띠가 뚝 끊겨 보이지 않는다
      const skyKey = sn.key + (isTown ? "_town" : "");
      const skyPal = (isTown && sn.townSky) ? sn.townSky : sn.sky;
      // [v43] ⚡ 하늘 — 매 프레임 전면(1024×576) 그라디언트를 채우던 것을
      //   (1) 8px 폭 스트립 캔버스에 한 번만 구워 두고 (2) 지면이 덮는 아래쪽은 아예 칠하지 않는다.
      //   모바일 소프트웨어 래스터에서 프레임당 전면 그라디언트 채우기가 1순위 병목이었다.
      // [v63.6] 화면(screen) y 좌표에서 지면 타일이 시작하는 높이 — 동굴 분기와 아래 폴백이 함께 쓴다
      const groundScreenTop = TUNING.walkTop - 40 - Math.round(state.cameraY);
      const skyLimit = Math.max(0, Math.min(canvas.height, groundScreenTop + 2));
      // [v63.6] 🕳️ 동굴은 하늘 띠 자체를 칠하지 않는다 — 이전 프레임 잔상이 남지 않도록
      //   암부 단색(#0b0c12)으로만 덮고, 하늘 그라디언트·원경(달)·안개는 아예 실행하지 않는다.
      if (isCave) {
        if (skyLimit > 0) {
          ctx.fillStyle = "#0b0c12";
          ctx.fillRect(0, 0, canvas.width, skyLimit);
        }
      } else {
        let sky = window.__skyCache[skyKey];
        if (!sky) {
          const sc = document.createElement("canvas");
          sc.width = 8; sc.height = Math.max(1, (canvas.height | 0));
          const sg = sc.getContext("2d");
          const grad = sg.createLinearGradient(0, 0, 0, sc.height);
          grad.addColorStop(0, skyPal[0]);
          grad.addColorStop(0.55, skyPal[1]);
          grad.addColorStop(1, skyPal[2]);
          sg.fillStyle = grad;
          sg.fillRect(0, 0, sc.width, sc.height);
          sky = sc;
          window.__skyCache[skyKey] = sky;
        }
        {
          // 그 아래는 어차피 지면이 덮는다.
          if (skyLimit > 0) {
            // 스트립의 같은 비율만큼만 잘라 쓴다 — 잘라 쓴 높이에서도 그라디언트 색 위치가 원본과 같다
            const sh = sky.height * (skyLimit / canvas.height);
            ctx.drawImage(sky, 0, 0, sky.width, sh, 0, 0, canvas.width, skyLimit);
          }
        }
      }

      ctx.save();
      // [v25] 서브픽셀 카메라로 인한 화면 떨림 방지 — 정수 픽셀 스냅
      ctx.translate(-Math.round(state.cameraX), -Math.round(state.cameraY));

      // 이동 가능 지면 — [v30] 거점 마을은 36종 맵타일로 깐 오프스크린 타일맵
      // [v62.0] 필드 바닥 타일은 파노라마로 대체 — 계절 타일은 더 쓰지 않는다
      const pat = isTown ? TILE_PATTERNS.town : null;
      const viewX = Math.max(0, Math.round(state.cameraX) - 20);
      const viewW = canvas.width + 40;
      const groundH = TUNING.groundBottom - (TUNING.walkTop - 40) + 160;   // [v59.1] 화면 아래까지 덮는다
      // [v40] 🧹 기본물 숨김 — 기본 타일맵·대로·균열·잔해를 깔지 않고 깨끗한 바닥만 남긴다
      const hideBase = !!zoneHideDefaults;
      // [v63.5] ⚡ 마을 통 파노라마가 준비되면 지면 캔버스(ensureTownGround, 2600×~600 굽기)를
      //   아예 만들지 않는다 — 파노라마가 화면 아래 끝까지 발라 덮는다.
      //   길을 잃은 예외(파노라마 미준비·로드 실패)에만 옛 지면 폴백을 그대로 탄다.
      const townPanoOn = isTown && !hideBase && state.mode !== "title" && !!townPanoImg();
      // [v63.6] 제목 화면은 불투명한 타이틀 그림이 캔버스를 덮으므로, 그동안 옛 지면(마을 바닥 타일
      //   아틀라스 232KB · 디코드 7MB)을 굽지 않는다 — 부팅 프리로드에서 빼둔 타일을 첫 화면이 도로 받아
      //   가는 것을 막는다. 게임을 시작하면 마을 통 파노라마가 이미 준비돼 있어 지면이 필요 없다.
      const townGround = (isTown && !hideBase && !townPanoOn && state.mode !== "title") ? ensureTownGround() : null;
      // [v62.0] 필드 파노라마 — 마을 파노라마와 절대 섞이지 않는다 (구역으로만 갈린다)
      const fieldPanoOn = (!isTown && !hideBase && state.mode !== "title");
      // [v63.5] 이 막의 파노라마 키·준비 여부를 한 번만 재서 아래 폴백 분기와 공유한다
      //   (fieldPanoEnt 가 처음 부를 때 그 한 장을 지연 로드한다)
      const fieldKey = fieldPanoOn ? fieldPanoKeyFor() : null;
      const fieldPanoReady = !!(fieldKey && fieldPanoEnt(fieldKey));
      // 파노라마가 지면을 덮는 구역 — 단색·타일 바닥 채우기를 통째로 건너뛴다
      const panoCoversGround = townPanoOn || fieldPanoReady;
      // 검수용 표시는 매 프레임 새로 쓴다 (마을로 돌아오면 지워진다)
      if (typeof window !== "undefined" && window.__v62) window.__v62.pano = null;

      // [v53] 🏔️ 원경 벽타일 — 단조로운 보라 하늘 띠 자리에 야경 산맥을 미러링 타일 + 시차로 깐다.
      //   지평선 = 지면(타일맵)이 시작하는 세계 Y. 바닥과 만나는 자리는 안개로 잇는다.
      const horizonY = townGround ? townGround.top : HORIZON_Y;   // [v59.1] 필드·마을 같은 지평선
      const vistaKey = vistaKeyForZone();
      // [v63.5] 🕳️ 동굴(cave·cave2)은 천장·벽·바닥이 한 장이라 뒤쪽 밤하늘 원경을 깔 이유가 없다 —
      //   보스전 동굴에서 하늘 띠가 비치는 것을 막고 매 프레임 원경 채우기도 줄인다.
      // [v63.6] 동굴은 준비 여부와 상관없이 원경 띠를 절대 깔지 않는다 (로딩 중 1프레임도 노출 금지)
      const vistaOn = (state.mode !== "title") && !isCave && drawVistaBand(vistaKey, horizonY, sn.key);

      // 원경 산맥 실루엣 (지역별 겹산맥) — 원경이 없거나 파노라마가 이미 덮은 때엔 그리지 않는다
      if (!vistaOn && !panoCoversGround && !isCave) {
        ctx.fillStyle = sn.mtn;
        ctx.beginPath();
        ctx.moveTo(0, TUNING.walkTop + 60);
        ctx.lineTo(320, 130); ctx.lineTo(860, 215); ctx.lineTo(1480, 115); ctx.lineTo(2180, 195); ctx.lineTo(2880, 125); ctx.lineTo(TUNING.worldW, 175);
        ctx.lineTo(TUNING.worldW, TUNING.walkTop + 60);
        ctx.closePath(); ctx.fill();
      }
      if (townGround && townGround.canvas) {
        // [v32] 화면 맨 위가 하늘색 띠로 비지 않도록, 잘라 오는 시작점을 카메라 기준으로 맞춘다
        const sx = Math.max(0, viewX);
        const sy = Math.max(0, Math.round(state.cameraY) - townGround.top);
        const sw = Math.min(townGround.width - sx, viewW);
        // [v43] ⚡ 목적지가 화면 y=0 에서 시작하므로 화면 높이까지만 잘라 온다(120px 초과 blit 제거)
        const sh = Math.min(townGround.height - sy, canvas.height + 8);
        if (sw > 0 && sh > 0) {
          ctx.drawImage(townGround.canvas, sx, sy, sw, sh, sx, townGround.top + sy, sw, sh);
        }
      } else if (!panoCoversGround) {
        if (pat && !hideBase) {   // [v52] 숨김 구역은 필드도 기본 계절 타일을 깔지 않는다
          // [v59.0] ⚡ 어둡기는 타일 그림에 이미 입혀 있다(tile-tint) — 화면 전체 한 겹 채우기 제거
          ctx.fillStyle = pat;
          ctx.fillRect(viewX, TUNING.walkTop - 40, viewW, groundH);
        } else {
          // [v40] 숨김 구역 — 필드는 잔디, 마을은 어두운 흙바닥만 깔린다
          // [v63.6] 동굴은 파노라마가 오기 전에도 암부 단색 — 야외 바닥색이 비치지 않는다
          ctx.fillStyle = isCave ? "#0b0c12" : sn.ground[1];
          ctx.fillRect(viewX, TUNING.walkTop - 40, viewW, groundH);
          if (hideBase) {
            ctx.fillStyle = isTown ? "rgba(22, 18, 16, 0.55)" : "rgba(10, 14, 24, 0.18)";
            ctx.fillRect(viewX, TUNING.walkTop - 40, viewW, groundH);
          }
        }
      }

      // [v53] 지평선 안개 — 원경 아래 끝과 바닥 타일을 어둡게 녹여 잇는다
      //   거점 마을 타일맵에는 이미 위쪽 둑 그라데이션이 구워져 있어 한 번 더 덮지 않는다
      // [v62.0] 필드 파노라마 위에는 지평선 안개를 깔지 않는다 — 파노라마가 이미 원경·바닥을 그린다
      // [v63.5] 마을 통 파노라마가 준비된 때도 마찬가지 — 파노라마가 지면·지붕을 다 덮는다
      if (vistaOn && !fieldPanoOn && !townPanoOn) drawVistaHaze(horizonY, vistaKey, !townGround);   // [v55] 마을 위아래로 넓게
      // [v60.0] 🏘️ 마을 통 파노라마 — 광장 돌길 위에 건물 한 줄을 얹는다 (필드에는 절대 그리지 않는다)
      if (townPanoOn) drawTownPano(viewX, viewW);
      // [v62.0] 🏞️ 필드 파노라마 — 이 구역 단계의 그림 한 장만 (마을 그림은 절대 안 나온다)
      if (fieldPanoOn) drawFieldPano(viewX, viewW);

      // [v52] 검수용 — 이번 프레임 지면을 어떤 모드로 깔았는지 (숨김 구역 점검)
      if (typeof window !== "undefined") {
        window.__v52Ground = {
          hideBase: !!hideBase,
          isTown: !!isTown,
          townGround: !!townGround,
          pattern: !!(pat && !hideBase)
        };
      }

      // [v23] 폐허 마을 전용 바닥 연출 — 그을린 자국, 갈라진 땅, 부서진 담장 자리
      if (isTown) {
        // 하늘에서 내려앉은 탁기 그늘 ([v25] 그라디언트 1회 생성 후 캐시)
        // [v63.5] 파노라마가 지면을 덮은 때는 이 그늘도 얹지 않는다 (예전엔 지면 캔버스가 늘 있어서
        //   자동으로 걸러졌다 — 지면 캔버스를 안 굽게 되었으니 여기서 같이 막아 둔다)
        if (!townGround && !townPanoOn) {
          ctx.fillStyle = "rgba(38, 32, 36, 0.14)";
          ctx.fillRect(viewX, TUNING.walkTop - 40, viewW, groundH);
        }

        // 땅바닥 그을음 얼룩 + 불탄 자리 (타일맵·파노라마 위에서는 그림이 이미 그을려 있어 생략)
        if (!townGround && !hideBase && !townPanoOn) for (let i = 0; i < 26; i++) {
          const bx = 120 + ((i * 523.7) % (TUNING.worldW - 240));
          const by = TUNING.walkTop + 40 + ((i * 197.3) % (TUNING.walkBottom - TUNING.walkTop - 80));
          const br = 46 + ((i * 37) % 54);
          ctx.fillStyle = i % 3 === 0 ? "rgba(18, 14, 16, 0.5)" : "rgba(38, 26, 24, 0.34)";
          ctx.beginPath();
          ctx.ellipse(bx, by, br, br * 0.36, (i % 5) * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }

        // 갈라진 땅 금
        ctx.strokeStyle = "rgba(12, 10, 12, 0.55)";
        ctx.lineWidth = 2;
        if (!townGround && !hideBase && !townPanoOn) for (let i = 0; i < 16; i++) {
          const cx0 = 140 + ((i * 431.3) % (TUNING.worldW - 280));
          const cy0 = TUNING.walkTop + 70 + ((i * 151.7) % (TUNING.walkBottom - TUNING.walkTop - 140));
          ctx.beginPath();
          ctx.moveTo(cx0, cy0);
          ctx.lineTo(cx0 + 34, cy0 + 14);
          ctx.lineTo(cx0 + 58, cy0 + 6);
          if (i % 2 === 0) ctx.lineTo(cx0 + 92, cy0 + 26);
          ctx.stroke();
        }

      }

      // [v56] 바닥에 일정 간격으로 늘어서던 계절 풀숲 타원(분홍·초록 반투명)은 그리지 않는다.
      //   사용자: "캐릭터 위쪽 바닥 라인을 따라 분홍색 타원이 쭉 나열" → 렌더에서 완전히 제거.

      // 계절별 날리는 꽃잎 / 반딧불 / 단풍 / 눈송이 파티클 (마을은 옅고 작게)
      ctx.fillStyle = sn.particle;
      if (isTown) ctx.globalAlpha = 0.5;
      for (let i = 0; i < (isTown ? 16 : 28); i++) {
        const px = ((i * 197 + state.animTime * (sn.key === "summer" ? 18 : 38)) % (TUNING.worldW - 100)) + 50;
        const py = ((i * 113 + state.animTime * (sn.key === "winter" ? 42 : 24)) % 680) + 60;
        ctx.beginPath();
        if (sn.key === "winter" || sn.key === "summer") {
          ctx.arc(px, py, sn.key === "winter" ? 3.2 : 2.6, 0, Math.PI * 2);
        } else {
          ctx.ellipse(px, py, isTown ? 3.5 : 5, isTown ? 1.8 : 2.5, state.animTime * 2 + i, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      if (isTown) ctx.globalAlpha = 1;

      ctx.restore();
    }

    // =========================================================================
    // [v52] 포탈은 바닥(floor) 레이어보다 위에 그린다
    //   예전에는 drawWorldBackground 안에서 포탈을 먼저 그려, 에디터로 깐 물·길이
    //   포탈을 덮었다. 그리는 자리(월드 좌표)는 그대로 두고 순서만 draw()로 옮겼다.
    // =========================================================================
    function drawWorldPortals() {
      portals.forEach((pt) => {
        const pulse = Math.sin(state.animTime * 5) * 8;
        const pd = zoneDepth(pt.y);         // [v62.1] 포탈도 서 있는 자리만큼 원근
        // [v63.1] 포탈마다 색을 준다 — 숨은 동굴문은 보라빛 안개 + 어두운 아치
        const col = pt.color || "#38bdf8";
        const rgb = col === "#c084fc" ? "192, 132, 252" : (col === "#f472b6" ? "244, 114, 182" : "56, 189, 248");
        ctx.fillStyle = `rgba(${rgb}, 0.25)`;
        ctx.beginPath(); ctx.ellipse(pt.x, pt.y, (58 + pulse) * pd, (24 + pulse * 0.4) * pd, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = col; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(pt.x, pt.y, 44 * pd, 18 * pd, 0, 0, Math.PI * 2); ctx.stroke();

        // [v25] 그라디언트 대신 반투명 단색 2단 — 매 프레임 할당 없음
        // [v63.1] 숨은 동굴문은 빛기둥 없이 아치 그림만
        if (!pt.caveGate) {
          ctx.fillStyle = `rgba(${rgb}, 0.16)`;
          ctx.fillRect(pt.x - 28 * pd, pt.y - 110 * pd, 56 * pd, 110 * pd);
          ctx.fillStyle = `rgba(${rgb}, 0.26)`;
          ctx.fillRect(pt.x - 18 * pd, pt.y - 78 * pd, 36 * pd, 78 * pd);
        }

        if (pt.caveGate) {
          // 동굴 입구 — 어두운 아치와 안쪽에서 새어 나오는 보랏빛 연기
          ctx.fillStyle = "rgba(8, 6, 12, 0.88)";
          ctx.beginPath();
          ctx.moveTo(pt.x - 34 * pd, pt.y + 2 * pd);
          ctx.lineTo(pt.x - 34 * pd, pt.y - 62 * pd);
          ctx.quadraticCurveTo(pt.x, pt.y - 104 * pd, pt.x + 34 * pd, pt.y - 62 * pd);
          ctx.lineTo(pt.x + 34 * pd, pt.y + 2 * pd);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = `rgba(${rgb}, 0.75)`; ctx.lineWidth = 2.5; ctx.stroke();
          const sw = Math.sin(state.animTime * 2.2) * 5;
          ctx.fillStyle = `rgba(${rgb}, 0.20)`;
          ctx.beginPath(); ctx.ellipse(pt.x + sw * 0.4, pt.y - 34 * pd, (22 + pulse * 0.5) * pd, (30 + pulse * 0.4) * pd, 0, 0, Math.PI * 2); ctx.fill();
        }

        ctx.fillStyle = "#fef3c7"; ctx.font = "bold 14px 'Malgun Gothic', sans-serif"; ctx.textAlign = "center";
        // [v63.1] 계단 꼭대기 포탈은 라벨을 아래에 단다(위로 달면 화면 밖으로 나간다)
        const ly = pt.labelBelow ? pt.y + 34 * pd : pt.y - 118 * pd;
        // [v63.1] 동굴문 앞에 바짝 서면 화면 아래 안내문과 겹친다 — 캔버스 글자는 감춘다
        if (pt.caveGate && Math.hypot(player.x - pt.x, player.y - pt.y) < 120) return;
        // [v63.1] 필드 오른쪽 끝 포탈은 라벨이 화면 밖으로 잘린다 — 화면 안으로 당긴다
        const lbx = Math.max(state.cameraX + 118, Math.min(state.cameraX + canvas.width - 118, pt.x));
        ctx.fillText(pt.label, lbx, ly);
      });
    }

    // [v23] 폐허 마을의 무너진 한옥 — 기둥이 기울고 지붕 한쪽이 함몰된 채 그을려 있다
    function drawRuinHouse(p) {
      const dmg = p.dmg || 1;              // 1: 반쯤 무너짐, 2: 크게 함몰
      const w = p.w, h = p.h;
      const sink = dmg === 2 ? 16 : 8;     // 지붕이 주저앉은 정도
      // 바닥 주춧돌 그림자
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(-w / 2 - 12, -6, w + 24, 14);

      // 회벽 (그을리고 금이 간 벽)
      ctx.fillStyle = "#7d7164";
      ctx.fillRect(-w / 2, -h + sink, w, h - sink);
      // 벽 그늘/그을음
      ctx.fillStyle = "rgba(24, 18, 16, 0.35)";
      ctx.fillRect(-w / 2, -h + sink, w, (h - sink) * 0.42);
      ctx.fillStyle = "rgba(14, 11, 10, 0.4)";
      ctx.fillRect(-w / 2, -18, w, 18);

      // 세워진 기둥 두 개 — 한쪽은 기울고 한쪽은 부러졌다
      ctx.save();
      ctx.translate(-w / 2 + 6, 0);
      ctx.rotate(-0.06 * dmg);
      ctx.fillStyle = "#3a2314";
      ctx.fillRect(-6, -(h - sink), 12, h - sink);
      ctx.restore();
      ctx.fillStyle = "#3a2314";
      ctx.fillRect(w / 2 - 18, -(h - sink) + (dmg === 2 ? 26 : 12), 12, (h - sink) - (dmg === 2 ? 26 : 12));
      // 부러진 기둥 단면
      ctx.fillStyle = "#1d120b";
      ctx.beginPath();
      ctx.moveTo(w / 2 - 18, -(h - sink) + (dmg === 2 ? 26 : 12));
      ctx.lineTo(w / 2 - 6, -(h - sink) + (dmg === 2 ? 32 : 18));
      ctx.lineTo(w / 2 - 6, -(h - sink) + (dmg === 2 ? 26 : 12));
      ctx.closePath();
      ctx.fill();

      // 벽 구멍 (뚫린 자리) — 부서진 벽돌 테두리
      ctx.fillStyle = "#0d0b0c";
      ctx.beginPath();
      ctx.moveTo(-w * 0.14, -h * 0.58 + sink);
      ctx.lineTo(w * 0.02, -h * 0.64 + sink);
      ctx.lineTo(w * 0.12, -h * 0.34 + sink);
      ctx.lineTo(-w * 0.08, -h * 0.3 + sink);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(122, 106, 88, 0.9)";
      [[-w * 0.17, -h * 0.6], [w * 0.05, -h * 0.66], [w * 0.15, -h * 0.33], [-w * 0.11, -h * 0.28]].forEach((pt) => {
        ctx.fillRect(pt[0] + sink * 0.1, pt[1] + sink, 9, 6);
      });

      // 금 간 벽면
      ctx.strokeStyle = "rgba(20, 16, 14, 0.7)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-w * 0.34, -h * 0.86 + sink); ctx.lineTo(-w * 0.28, -h * 0.52 + sink); ctx.lineTo(-w * 0.36, -h * 0.34 + sink);
      ctx.moveTo(w * 0.3, -h * 0.58 + sink); ctx.lineTo(w * 0.2, -h * 0.3 + sink);
      ctx.stroke();

      // 남은 창호지 문짝 하나는 찢어져 있다
      ctx.fillStyle = "rgba(196, 178, 142, 0.55)";
      ctx.fillRect(-26, -64 + sink, 30, 58);
      ctx.strokeStyle = "#2c1a10"; ctx.lineWidth = 2;
      ctx.strokeRect(-26, -64 + sink, 30, 58);
      ctx.beginPath(); ctx.moveTo(-11, -64 + sink); ctx.lineTo(-11, -6 + sink); ctx.stroke();
      ctx.fillStyle = "rgba(12, 10, 10, 0.6)";
      ctx.beginPath(); ctx.moveTo(-26, -40 + sink); ctx.lineTo(4, -52 + sink); ctx.lineTo(4, -8 + sink); ctx.lineTo(-26, -18 + sink); ctx.closePath(); ctx.fill();

      // 무너진 지붕 — 불에 그을린 초가짚이 절반 남고 오른쪽은 뜯겨 서까래가 드러났다
      const roofL = -w / 2 - 26;
      const roofR = w / 2 + 22;
      const eaveY = -h + sink + 10;
      const ridgeX = w * 0.14;
      const ridgeY = -h - 40 + sink + dmg * 10;

      // 지붕 덩어리 (왼쪽은 온전, 오른쪽은 뜯긴 톱니)
      ctx.fillStyle = "#3a3126";
      ctx.beginPath();
      ctx.moveTo(roofL, eaveY);
      ctx.quadraticCurveTo(roofL + w * 0.3, ridgeY - 6, ridgeX, ridgeY);
      ctx.quadraticCurveTo(w * 0.3, ridgeY + 10 + dmg * 6, w * 0.42, eaveY + 4);
      // 뜯겨 나간 자리 (톱니)
      ctx.lineTo(w * 0.36, eaveY - 12);
      ctx.lineTo(w * 0.4, eaveY - 34 - dmg * 12);
      ctx.lineTo(w * 0.5, eaveY - 26);
      ctx.lineTo(w * 0.58, eaveY - 52 - dmg * 14);
      ctx.lineTo(roofR, eaveY - 20);
      ctx.lineTo(roofR, eaveY + 8);
      ctx.closePath();
      ctx.fill();

      // 짚 결 — 지붕 윗경계를 따라 짧게만 새긴다 (지붕 밖으로 삐져나오지 않게)
      const roofTopY = (x) => {
        const f = Math.max(0, Math.min(1, (x - roofL) / (ridgeX - roofL)));
        return eaveY + (ridgeY - eaveY) * f;
      };
      for (let i = 0; i < 24; i++) {
        const f = (i + 0.5) / 24;
        const x = roofL + 4 + f * (ridgeX - roofL - 6);
        const y0 = roofTopY(x) + 2;
        const len = 9 + (i % 3) * 4;
        ctx.strokeStyle = i % 3 === 0 ? "rgba(122, 100, 66, 0.55)" : "rgba(92, 76, 50, 0.45)";
        ctx.lineWidth = i % 3 === 0 ? 1.6 : 1.1;
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x + 3, y0 + len);
        ctx.stroke();
      }
      // 처마 끝에 늘어진 짚 (지붕 아래로 살짝)
      for (let i = 0; i < 14; i++) {
        const f = i / 13;
        const x = roofL + 6 + f * (ridgeX - roofL - 10);
        const y0 = eaveY - 2 + f * (ridgeY + 4 - eaveY) * 0.25;
        ctx.strokeStyle = "rgba(110, 90, 60, 0.5)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(x, y0 - 8);
        ctx.lineTo(x + 2, y0 + 6);
        ctx.stroke();
      }
      // 오른쪽 남은 조각의 짚결
      for (let i = 0; i < 10; i++) {
        const f = i / 9;
        const bx = w * 0.18 + f * w * 0.2;
        ctx.strokeStyle = "rgba(84, 70, 46, 0.5)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(bx, ridgeY + 12 + f * 6);
        ctx.lineTo(bx + 8, ridgeY + 26 + f * 8);
        ctx.stroke();
      }
      // 지붕 윗면 하이라이트 (어두운 하늘에서 윤곽)
      ctx.strokeStyle = "rgba(120, 104, 76, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(roofL + 2, eaveY - 2);
      ctx.quadraticCurveTo(roofL + w * 0.3, ridgeY - 8, ridgeX, ridgeY - 2);
      ctx.stroke();
      // 용마루 새끼줄 (지붕마루 동아줄)
      ctx.strokeStyle = "rgba(150, 128, 88, 0.5)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ridgeX - 12, ridgeY - 1);
      ctx.lineTo(ridgeX + 10, ridgeY + 1);
      ctx.stroke();
      // 그을음 덩어리 — 불에 탄 자리
      ctx.fillStyle = "rgba(12, 10, 9, 0.55)";
      ctx.beginPath();
      ctx.ellipse(ridgeX + w * 0.1, ridgeY + 14, w * 0.16, 13, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(roofL + w * 0.18, eaveY - 6, w * 0.12, 9, -0.12, 0, Math.PI * 2);
      ctx.fill();

      // 뜯긴 자리 — 지붕 속이 검게 뚫린 구멍 + 틈 안쪽에만 남은 짧은 서까래
      ctx.fillStyle = "#0b0908";
      ctx.beginPath();
      ctx.moveTo(w * 0.2, eaveY - 34 - dmg * 6);
      ctx.lineTo(w * 0.34, eaveY - 20);
      ctx.lineTo(w * 0.47, eaveY - 30);
      ctx.lineTo(w * 0.52, eaveY - 4);
      ctx.lineTo(w * 0.24, eaveY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#4a3320"; ctx.lineWidth = 2.6;
      for (let i = 0; i < 3; i++) {
        const bx = w * 0.25 + i * w * 0.07;
        ctx.beginPath();
        ctx.moveTo(bx, eaveY - 8 - i * 4);
        ctx.lineTo(bx + w * 0.06, eaveY - 2 - i * 3);
        ctx.stroke();
      }
      ctx.strokeStyle = "#6b4a2c"; ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const bx = w * 0.25 + i * w * 0.07;
        ctx.beginPath();
        ctx.moveTo(bx, eaveY - 9 - i * 4);
        ctx.lineTo(bx + w * 0.06, eaveY - 3 - i * 3);
        ctx.stroke();
      }
      // 처마 밑 그늘
      ctx.fillStyle = "rgba(8, 8, 10, 0.55)";
      ctx.fillRect(-w / 2 - 20, eaveY + 6, w + 44, 8);
      // 떨어진 기와 조각 (마당에 흩어짐)
      ctx.fillStyle = "#232a33";
      ctx.beginPath(); ctx.moveTo(w * 0.1, -6); ctx.lineTo(w * 0.26, -14); ctx.lineTo(w * 0.3, -4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w * 0.32, -2); ctx.lineTo(w * 0.42, -8); ctx.lineTo(w * 0.45, -1); ctx.closePath(); ctx.fill();

      // 꺼져가는 잔불 (아주 약하게)
      const ember = 0.35 + Math.sin(state.animTime * 2.2 + p.x * 0.01) * 0.18;
      ctx.fillStyle = `rgba(255, 138, 61, ${ember.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(-w / 2 + 20, -8, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255, 138, 61, ${(ember * 0.18).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(-w / 2 + 20, -8, 14, 0, Math.PI * 2); ctx.fill();

      // 기울어 걸린 현판
      ctx.save();
      ctx.translate(0, -h + 16 + sink);
      ctx.rotate(0.09);
      ctx.fillStyle = "rgba(20, 15, 12, 0.9)";
      ctx.fillRect(-70, 0, 140, 22);
      ctx.strokeStyle = "#5c3a1a"; ctx.lineWidth = 1.5;
      ctx.strokeRect(-70, 0, 140, 22);
      ctx.fillStyle = "#c9a86a"; ctx.font = "bold 11px 'Malgun Gothic', sans-serif"; ctx.textAlign = "center";
      ctx.fillText(String(p.label || "").replace(" (외관 슬롯)", ""), 0, 15);
      ctx.restore();
    }

    // [v30] 건물 기믹 프레임 — 건물마다 위상(phase)을 달리해 0→4→0 왕복(초당 5프레임)
    function buildingGimmickFrame(p, n) {
      const fps = 5;
      const t = state.animTime * fps + (p.phase || 0) * fps;
      const span = n * 2 - 2;
      const step = ((Math.floor(t) % span) + span) % span;
      return step < n ? step : span - step;
    }

    // [v31] 고정 건물 스프라이트 위에 얹는 아주 가벼운 코드 연출 — 파티클 3개 + 등불 2겹뿐
    function drawBuildingAmbience(p, w, h) {
      const t = state.animTime;
      // 초가집·폐허집·주막 굴뚝 연기 (모락모락)
      if (p.smoke) {
        ctx.save();
        for (let i = 0; i < 3; i++) {
          const k = (t * 0.30 + i * 0.34 + (p.x % 11) * 0.05) % 1;
          const px = w * 0.19 + Math.sin(k * 5.2 + i * 1.7) * 7 + k * 16;
          const py = -h * 0.84 - k * h * 0.36;
          ctx.globalAlpha = (1 - k) * 0.16;
          ctx.fillStyle = "#ded7cc";
          ctx.beginPath(); ctx.arc(px, py, 4 + k * 10, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      // 의원·무구점·관아 문간의 은은한 등불 온기
      if (p.glow) {
        const pulse = 0.62 + Math.sin(t * 2.3 + p.x * 0.013) * 0.24;
        ctx.save();
        ctx.globalAlpha = 0.09 * pulse;
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath(); ctx.ellipse(0, -h * 0.30, w * 0.30, h * 0.15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.15 * pulse;
        ctx.beginPath(); ctx.ellipse(0, -h * 0.20, w * 0.12, h * 0.06, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // [v52] 코드로 그린 구형 도형 프롭 — 나무·바위·장승·잔해는 더 이상 그리지 않는다.
    //   (사용자: "이거 코드나무 지워주고", "저기 보이는 기본 돌도" — 필드·에디터 기본물에서 완전 제거)
    const V52_VECTOR_PROP_KINDS = {
      tree: 1, rock: 1, jangseung: 1, dead_tree: 1,
      ruin_pillar: 1, broken_fence: 1, broken_jars: 1, rubble: 1, charred_cart: 1
    };
    function drawProp(p) {
      if (p && V52_VECTOR_PROP_KINDS[p.kind] && !p.sprite && !p.tile) return;
      ctx.save();
      ctx.translate(p.x, p.y);
      // [v31] 되돌린 v29 폐허 건물 — 프레임 1장 고정이라 절대 흔들리지 않는다
      if (p.sprite && (BUILDING_CACHE[p.sprite] || HANOK_CACHE[p.sprite])
          && (BUILDING_CACHE[p.sprite] || HANOK_CACHE[p.sprite]).ready) {
        const cfg = BUILDING_SPRITES[p.sprite] || HANOK_SPRITES[p.sprite];
        const ent = BUILDING_CACHE[p.sprite] || HANOK_CACHE[p.sprite];
        const w = p.w;
        const h = p.h || w * ((cfg.frameH || 240) / (cfg.frameW || 420));
        // [v54] 건물 밑 캐릭터용 타원 그림자는 뺐다 — 그림자가 발밑에 깔리면 건물이 떠 보인다.
        //   대신 아틀라스 프레임의 하단 투명 여백(bottomPad)만큼 내려 그려, 실제 기단·기둥 바닥이
        //   배치 좌표 y에 정확히 닿게 한다.
        const n = cfg.frames || 1;
        const fi = n > 1 ? buildingGimmickFrame(p, n) : 0;
        const fw = cfg.frameW || 420;
        const fh = cfg.frameH || Math.round(fw * (h / w));
        const padPx = Math.round((cfg.bottomPad || 0) * (h / fh));
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(ent.img, fi * fw, 0, fw, fh, -w / 2, -h + padPx, w, h);
        drawBuildingAmbience(p, w, h);
        ctx.restore();
        return;
      }
      // [v30] 길목 프롭 (울타리·바리케이드·짚더미·돌무더기)
      //   [v63.6] 바닥 타일 아틀라스도 지연 로드 — 아직 준비 전이면 이 프롭만 건너뛴다
      if (p.tile) ensureTileAtlas();
      if (p.tile && IMG_CACHE.props && IMG_CACHE.props.ready) {
        const idx = TILE_PROP_KEYS.indexOf(p.tile);
        const w = p.w || 150;
        const h = w * (PROP_CH / PROP_CW);
        // [v54] 소품 밑 타원 그림자 제거 — 아틀라스 내용이 이미 하단에 딱 붙어 있다
        ctx.imageSmoothingEnabled = true;
        if (idx >= 0) ctx.drawImage(IMG_CACHE.props.img, idx * PROP_CW, 0, PROP_CW, PROP_CH, -w / 2, -h, w, h);
        ctx.restore();
        return;
      }
      if (p.kind === "house_slot" && state.zoneType === "town") {
        drawRuinHouse(p);
        ctx.restore();
        return;
      }
      if (p.kind === "house_slot") {
        // 바닥 주춧돌 그림자
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.fillRect(-p.w / 2 - 10, -6, p.w + 20, 14);
        // 한옥 회벽 & 목조 기둥
        ctx.fillStyle = "#d6c7b2";
        ctx.fillRect(-p.w / 2, -p.h, p.w, p.h);
        ctx.fillStyle = "#5c2d16";
        ctx.fillRect(-p.w / 2, -p.h, 12, p.h);
        ctx.fillRect(p.w / 2 - 12, -p.h, 12, p.h);
        ctx.fillRect(-p.w / 2, -p.h, p.w, 12);
        // 창호지 문 & 문살
        ctx.fillStyle = "#fef3c7";
        ctx.fillRect(-26, -64, 52, 60);
        ctx.strokeStyle = "#5c2d16"; ctx.lineWidth = 2;
        ctx.strokeRect(-26, -64, 52, 60);
        ctx.beginPath(); ctx.moveTo(0, -64); ctx.lineTo(0, -4); ctx.moveTo(-26, -34); ctx.lineTo(26, -34); ctx.stroke();
        // 처마 기와 지붕 + 기왓골
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.moveTo(-p.w / 2 - 24, -p.h + 4);
        ctx.quadraticCurveTo(0, -p.h - 24, 0, -p.h - 54);
        ctx.quadraticCurveTo(0, -p.h - 24, p.w / 2 + 24, -p.h + 4);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#475569"; ctx.lineWidth = 2;
        for (let rx = -p.w / 2 + 12; rx <= p.w / 2 - 12; rx += 18) {
          ctx.beginPath(); ctx.moveTo(rx * 0.25, -p.h - 38); ctx.lineTo(rx, -p.h + 2); ctx.stroke();
        }
        // 처마 밑 홍사초롱 등불
        ctx.fillStyle = "#f97316";
        ctx.beginPath(); ctx.arc(-p.w / 2 + 24, -p.h + 22, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(251, 191, 36, 0.22)";
        ctx.beginPath(); ctx.arc(-p.w / 2 + 24, -p.h + 22, 16, 0, Math.PI * 2); ctx.fill();
        // 현판
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(-70, -p.h + 14, 140, 22);
        ctx.strokeStyle = "#b45309"; ctx.lineWidth = 1.5;
        ctx.strokeRect(-70, -p.h + 14, 140, 22);
        ctx.fillStyle = "#fde68a"; ctx.font = "bold 11px 'Malgun Gothic', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(p.label.replace(" (외관 슬롯)", ""), 0, -p.h + 29);
      } else if (p.kind === "ruin_pillar") {
        // 불탄 채 부러진 기둥 — 위쪽이 뭉툭하게 꺾여 있다
        ctx.rotate(p.tilt || 0);
        ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.ellipse(0, 2, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#2a1d14";
        ctx.beginPath();
        ctx.moveTo(-11, 0); ctx.lineTo(-8, -92); ctx.lineTo(2, -104); ctx.lineTo(10, -88);
        ctx.lineTo(12, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#170f09";
        ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-8, -92); ctx.lineTo(-2, -100); ctx.lineTo(-1, 0); ctx.closePath(); ctx.fill();
        // 꺾인 단면의 삐죽한 나뭇결
        ctx.strokeStyle = "#6b4a2c"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-6, -88); ctx.lineTo(3, -96); ctx.moveTo(1, -84); ctx.lineTo(8, -90); ctx.stroke();
        // 그을음
        ctx.fillStyle = "rgba(10, 8, 8, 0.55)";
        ctx.beginPath(); ctx.ellipse(0, -46, 12, 30, 0, 0, Math.PI * 2); ctx.fill();
        // 무너진 주춧돌
        ctx.fillStyle = "#4b4a4f";
        ctx.beginPath(); ctx.ellipse(16, -2, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === "broken_fence") {
        // 뽑히고 부러진 울타리
        ctx.fillStyle = "rgba(0,0,0,0.36)"; ctx.beginPath(); ctx.ellipse(0, 2, 54, 8, 0, 0, Math.PI * 2); ctx.fill();
        for (let i = -1; i <= 1; i++) {
          const tilt = i === 0 ? 0.06 : (i < 0 ? -0.24 : 0.2);
          ctx.save();
          ctx.translate(i * 34, 0);
          ctx.rotate(tilt);
          ctx.fillStyle = "#3a2617";
          ctx.fillRect(-4, -46, 8, 46);
          ctx.fillStyle = "#1d130c";
          ctx.fillRect(-4, -46, 3, 46);
          ctx.restore();
        }
        // 중간이 뜯겨 나간 가로대
        ctx.fillStyle = "#4a3220";
        ctx.fillRect(-50, -34, 34, 5);
        ctx.fillRect(18, -30, 32, 5);
        ctx.fillStyle = "rgba(12, 10, 10, 0.5)";
        ctx.fillRect(-12, -40, 22, 26);
      } else if (p.kind === "broken_jars") {
        // 깨진 장독 — 옆으로 굴러간 독과 파편
        ctx.fillStyle = "rgba(0,0,0,0.34)"; ctx.beginPath(); ctx.ellipse(0, 2, 40, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#4a3324";
        ctx.beginPath(); ctx.ellipse(-14, -14, 13, 15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#3a2519";
        ctx.beginPath(); ctx.ellipse(-14, -28, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
        // 깨진 단면
        ctx.fillStyle = "#241610";
        ctx.beginPath(); ctx.moveTo(-14, -30); ctx.lineTo(-2, -18); ctx.lineTo(-8, -2); ctx.closePath(); ctx.fill();
        // 굴러간 독
        ctx.fillStyle = "#553a28";
        ctx.beginPath(); ctx.ellipse(18, -9, 15, 9, -0.3, 0, Math.PI * 2); ctx.fill();
        // 파편
        ctx.fillStyle = "#6b4a34";
        ctx.fillRect(-34, -4, 7, 4); ctx.fillRect(30, -2, 6, 3); ctx.fillRect(2, -3, 5, 3);
        // 엎질러진 검붉은 액
        ctx.fillStyle = "rgba(52, 20, 24, 0.5)";
        ctx.beginPath(); ctx.ellipse(-4, 2, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === "rubble") {
        // 무너진 담장·기와 잔해 더미
        ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.beginPath(); ctx.ellipse(0, 2, 52, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#3f3b38";
        ctx.beginPath();
        ctx.moveTo(-48, 0); ctx.lineTo(-26, -30); ctx.lineTo(6, -40); ctx.lineTo(34, -22); ctx.lineTo(50, 0);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#2a2624";
        ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-4, -30); ctx.lineTo(18, -20); ctx.lineTo(24, 0); ctx.closePath(); ctx.fill();
        // 튀어나온 기와 조각과 부러진 서까래
        ctx.fillStyle = "#1e1b1a";
        ctx.beginPath(); ctx.moveTo(-44, -6); ctx.lineTo(-30, -14); ctx.lineTo(-22, -4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#33241a"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(8, -8); ctx.lineTo(46, -40); ctx.stroke();
        ctx.fillStyle = "rgba(12, 10, 10, 0.45)";
        ctx.beginPath(); ctx.ellipse(-6, -12, 20, 12, 0, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === "charred_cart") {
        // 불탄 수레 — 바퀴 하나가 부서져 기울었다
        ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.ellipse(0, 2, 44, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.rotate(-0.14);
        ctx.fillStyle = "#241813"; ctx.fillRect(-38, -36, 76, 24);
        ctx.fillStyle = "#120c0a"; ctx.fillRect(-38, -36, 76, 7);
        ctx.strokeStyle = "#3d2a1e"; ctx.lineWidth = 3;
        for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 10, -35); ctx.lineTo(i * 10, -13); ctx.stroke(); }
        // 성한 바퀴
        ctx.strokeStyle = "#1b1310"; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(-20, -10, 11, 0, Math.PI * 2); ctx.stroke();
        // 부서진 바퀴
        ctx.beginPath(); ctx.arc(24, -8, 10, 0.6, 3.1); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = "#2f2219";
        ctx.beginPath(); ctx.moveTo(20, -2); ctx.lineTo(52, -6); ctx.lineTo(56, 0); ctx.lineTo(22, 4); ctx.closePath(); ctx.fill();
        // 잿가루
        ctx.fillStyle = "rgba(180, 174, 168, 0.16)";
        ctx.beginPath(); ctx.ellipse(-10, 4, 46, 9, 0, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === "dead_tree") {
        // 잎이 다 타버린 고목
        const sn = getCurrentSeason();
        ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.beginPath(); ctx.ellipse(0, 3, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#241812";
        ctx.beginPath();
        ctx.moveTo(-9, 0); ctx.lineTo(-6, -92); ctx.lineTo(4, -104); ctx.lineTo(9, -88); ctx.lineTo(7, 0);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#241812"; ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-4, -74); ctx.lineTo(-34, -104);
        ctx.moveTo(2, -84); ctx.lineTo(30, -108);
        ctx.moveTo(-2, -60); ctx.lineTo(-26, -74);
        ctx.moveTo(3, -66); ctx.lineTo(24, -80);
        ctx.stroke();
        ctx.strokeStyle = "#120c0a"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-28, -98); ctx.lineTo(-40, -96); ctx.moveTo(24, -102); ctx.lineTo(38, -112); ctx.stroke();
        // 그을음 덩어리
        ctx.fillStyle = "rgba(8, 7, 8, 0.5)";
        ctx.beginPath(); ctx.ellipse(0, -50, 12, 34, 0, 0, Math.PI * 2); ctx.fill();
        if (sn.key === "winter") {
          ctx.fillStyle = "rgba(226, 232, 240, 0.5)";
          ctx.beginPath(); ctx.ellipse(-2, -100, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
        }
      } else if (p.kind === "jangseung") {
        ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(0, 2, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.burned ? "#241710" : "#452719"; ctx.fillRect(-12, -92, 24, 92);
        if (p.burned) {
          // 폐허 마을 장승: 갈라진 몸통과 그을음
          ctx.strokeStyle = "rgba(8, 6, 6, 0.75)"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-6, -88); ctx.lineTo(-2, -58); ctx.lineTo(-7, -34); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(5, -80); ctx.lineTo(9, -52); ctx.stroke();
          ctx.fillStyle = "rgba(10, 8, 8, 0.5)";
          ctx.beginPath(); ctx.ellipse(0, -40, 12, 26, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#2b170e"; ctx.fillRect(-14, -96, 28, 10);
        // 눈·코·입 조각
        ctx.fillStyle = "#fef3c7"; ctx.fillRect(-7, -76, 5, 5); ctx.fillRect(2, -76, 5, 5);
        ctx.fillStyle = "#ef4444"; ctx.fillRect(-8, -62, 16, 4);
      } else if (p.kind === "jars") {
        ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(0, 2, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#5c2d16";
        ctx.beginPath(); ctx.ellipse(-10, -15, 11, 15, 0, 0, Math.PI * 2); ctx.ellipse(11, -13, 9, 13, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#92400e"; ctx.fillRect(-16, -29, 12, 4); ctx.fillRect(5, -25, 12, 4);
      } else if (p.kind === "cart") {
        ctx.fillStyle = "#3f2718"; ctx.fillRect(-36, -34, 72, 22);
        ctx.strokeStyle = "#1c1917"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(-20, -10, 10, 0, Math.PI * 2); ctx.arc(20, -10, 10, 0, Math.PI * 2); ctx.stroke();
      } else if (p.kind === "rock") {
        ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(0, 2, 38, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.moveTo(-36, 0); ctx.lineTo(-26, -30); ctx.lineTo(4, -38); ctx.lineTo(32, -22); ctx.lineTo(38, 0);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.beginPath(); ctx.moveTo(-20, -24); ctx.lineTo(4, -34); ctx.lineTo(18, -20); ctx.closePath(); ctx.fill();
      } else if (p.kind === "tree") {
        const sn = getCurrentSeason();
        ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.beginPath(); ctx.ellipse(0, 3, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#3b2316"; ctx.fillRect(-10, -98, 20, 98);
        ctx.fillStyle = "#26150c"; ctx.fillRect(-10, -98, 6, 98);
        // 2겹 풍성한 나뭇잎 수관
        ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.arc(0, -104, 48, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = sn.treeLeaf;
        ctx.beginPath(); ctx.arc(-20, -110, 32, 0, Math.PI * 2); ctx.arc(20, -108, 30, 0, Math.PI * 2); ctx.arc(0, -128, 36, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // [v23] 폐허 마을 대기 연출 — 검은 재가 흩날리고 보라 탁기가 낮게 깔린다
    // [v43] 탁기 연기 블롭 — 방사형 그라디언트를 한 번만 구워 두고 스케일 blit으로 쓴다
    let TOWN_FOG_BLOB = null;
    function townFogBlob() {
      if (TOWN_FOG_BLOB) return TOWN_FOG_BLOB;
      const S = 96;
      const c = document.createElement("canvas");
      c.width = S; c.height = S;
      const g2 = c.getContext("2d");
      if (!g2) return null;
      const rg = g2.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      rg.addColorStop(0, "rgba(124, 74, 170, 0.15)");
      rg.addColorStop(1, "rgba(124, 74, 170, 0)");
      g2.fillStyle = rg;
      g2.fillRect(0, 0, S, S);
      TOWN_FOG_BLOB = c;
      return c;
    }

    function drawTownAsh() {
      const t = state.animTime;
      ctx.save();
      // 낮게 깔린 탁기 안개
      for (let i = 0; i < 10; i++) {
        const fx = ((i * 337 + t * 11) % (TUNING.worldW + 380)) - 190;
        const fy = TUNING.walkTop + 90 + ((i * 131) % Math.max(120, TUNING.walkBottom - TUNING.walkTop - 120));
        const fr = 96 + (i % 4) * 34;
        // [v43] ⚡ 방사형 그라디언트를 매 프레임 10번 그리던 것을 1회 구운 블롭 이미지 blit으로
        const fogBlob = townFogBlob();
        // [v63.5] 🧹 짝 맞추기 — 예전에는 이 루프 안에서 ctx.restore() 를 10번 불러
        //   함수의 save 하나를 9번 더 되감았다. 그 바람에 draw() 가 열어 둔 카메라 변환이
        //   풀려 재·빛기둥·연기가 월드 좌표가 아닌 화면 좌표에 찍혔고, 캔버스 상태 스택이
        //   비어 다음 restore 들이 헛돌았다. 블롭은 상태를 바꾸지 않으므로 save/restore 는
        //   함수 양끝 한 쌍만 둔다.
        if (fogBlob) ctx.drawImage(fogBlob, fx - fr, fy - fr * 0.4, fr * 2, fr * 0.8);
      }
      // 흩날리는 검은 재
      for (let i = 0; i < 54; i++) {
        const seed = i * 97.13;
        const speed = 16 + (i % 6) * 7;
        const fall = ((t * speed + seed * 3) % 780);
        const wx = ((i * 211 + t * (7 + (i % 5) * 3) + Math.sin(t * 0.9 + i) * 22) % (TUNING.worldW + 120)) - 60;
        const wy = 40 + fall;
        const size = 1.2 + (i % 4) * 0.7;
        ctx.fillStyle = i % 5 === 0 ? "rgba(158, 132, 190, 0.5)" : "rgba(26, 22, 30, 0.62)";
        ctx.beginPath();
        ctx.ellipse(wx, wy, size, size * 0.8, (i % 7) * 0.3 + t * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      // 바닥 근처를 기어다니는 탁기 김
      for (let i = 0; i < 6; i++) {
        const mx = ((i * 421 + t * 5) % (TUNING.worldW + 240)) - 120;
        const my = TUNING.walkBottom - 30 - ((i * 53) % 60);
        ctx.fillStyle = "rgba(88, 52, 120, 0.10)";
        ctx.beginPath();
        ctx.ellipse(mx, my, 130, 22 + Math.sin(t + i) * 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // [v28] 산신 호랑이 — 출현 → 기운 집중 → 기운 주입(봉인) → 순환 유지
