/* =========================================================================
 * 착귀갑사-연  js/assets.js
 * 에셋 레지스트리(스프라이트·배경·아틀라스)·프리로드(preloadSpriteSet)·광원
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (42개) ---
   EMBEDDED_SPRITES, SHEET_FRAMES_PER_ROW, spriteCache, BUILDING_SPRITES, EFFECT_SPRITES, BUILDING_CACHE
   EFFECT_CACHE, preloadSpriteSet, HANOK_SPRITES, HANOK_CACHE, spriteWarmDone, warmupEnemyTextures
   TILE_ATLAS, TOTEM_SPRITES, TOWN_PLAZA, TOWN_PANO, FIELD_PANO, UI_INK
   IMG_CACHE, ensureFieldPano, ensureTownPlaza, ensureTileAtlas, ensureEditorAssets, V39_ATLAS_W, V39_ATLAS, V39_META
   V58_ATLAS_W, V58_ATLAS, V58_META, V58_LIGHT_COLORS, V58_LIGHT_STAMPS, v58LightStamp, v58LightPhase, v58BlitLight
   drawV58Lights, drawV58LightMarkers, ZONE_FADE, zonePanoReady, zoneFadeTo, zoneFadeTick, drawZoneFade
   prefetchNextFieldPano
   ------------------------------------ */
    const EMBEDDED_SPRITES = {
      // [v58.5] 강찬 — 사용자가 새로 보낸 16장 풀세트(대기·걷기·달리기 좌우 / 점프 / 점프 발차기 /
      //   공격 1·2·3 / 주문 / 피격)에서 흰·보라 배경을 정밀 누끼하고 별(◆) 워터마크를 지운 뒤
      //   발바닥 기준선과 몸 높이(서 있는 몸 110px)를 통일해 구운 6열 시트.
      //   줄: 1 대기 · 2 걷기 · 3 달리기 · 4 점프 · 5 점프 발차기 · 6 공격1(발도 횡베기)
      //       7 공격2(내려치기) · 8 공격3(회전 하이킥) · 9 피격·날아가 넘어짐·기상
      // [v58.6] 강찬 — 흰 배경 7장을 다시 누끼했다(닫힌 흰 구멍·흰 프린지 0).
      //   달리기는 사용자가 보낸 MP4(124760)에서 뽑은 8컷, 점프는 시트에 베이크된 띄움을 걷어내
      //   p.z 가 띄우는 만큼만 뜬다. 6열 → 8열.
      //   줄: 1 대기 · 2 걷기 · 3 달리기 · 4 점프 · 5 점프 발차기 · 6 공격1(발도 횡베기)
      //       7 공격2(내려치기) · 8 공격3(회전 하이킥) · 9 피격·날아가 넘어짐·기상
      kangchan: {
        src: "assets/sprites/kangchan.webp?v=63.9.1",
        cols: 8,
        rows: 9,
        frameW: 186,
        frameH: 124,
        drawW: 186,
        drawH: 124,
        px: 1.4,   // [v63.4] packed atlas density (vs 1x art)
        rects: [[0.0,0.0,66,6,50,114],[51.4286,0.0,67,6,49,114],[102.1429,0.0,64,6,52,114],[155.7143,0.0,66,6,50,114],null,null,null,null,[317.8571,0.0,63,8,54,112],[260.7143,0.0,63,7,56,113],[373.5714,0.0,61,8,54,112],[207.1429,0.0,66,6,52,114],[429.2857,0.0,61,9,56,111],null,null,null,[898.5714,0.0,27,13,98,107],[486.4286,0.0,26,11,99,109],[587.1429,0.0,27,13,105,108],[693.5714,0.0,30,12,98,108],[1202.8571,0.0,31,14,95,106],[997.8571,0.0,31,13,99,107],[1098.5714,0.0,31,13,103,107],[792.8571,0.0,28,12,104,108],[683.5714,222.1429,53,38,72,82],[636.4286,115.7143,66,20,87,100],[1299.2857,0.0,63,15,85,105],[596.4286,222.1429,43,28,86,92],[279.2857,115.7143,18,17,90,103],[953.5714,222.1429,50,45,84,75],null,null,[757.1429,222.1429,53,38,73,82],[725.0,115.7143,66,20,87,100],[0.0,115.7143,62,15,87,105],[831.4286,222.1429,33,38,121,82],[370.7143,115.7143,18,17,91,103],[1039.2857,222.1429,50,45,84,75],null,null,[813.5714,115.7143,36,22,103,98],[917.8571,115.7143,36,22,107,98],[1026.4286,115.7143,26,23,151,97],[1286.4286,222.1429,36,55,116,65],null,null,null,null,[0.0,222.1429,30,25,149,95],[1265.0,115.7143,10,28,174,96],[333.5714,222.1429,1,27,172,93],[462.8571,115.7143,7,19,172,101],null,null,null,null,[1178.5714,115.7143,46,23,85,97],[200.7143,115.7143,53,16,77,104],[88.5714,115.7143,45,15,111,105],[150.7143,222.1429,44,25,102,95],null,null,null,null,[507.1429,222.1429,38,27,88,93],[1125.0,222.1429,57,49,79,71],[0.0,318.5714,32,69,93,51],[1205.7143,222.1429,46,49,79,71],[254.2857,222.1429,50,26,78,94],null,null,null],   // [v63.4] per-frame [atlasX, atlasY, anchorX, anchorY, w, h]
        offsetY: 6,
        painted: true,
        anims: {
          idle: { indices: [0, 1, 2, 3], fps: 5, loop: true },
          walk: { indices: [8, 9, 10, 11, 12], fps: 14, loop: true },
          run: { indices: [16, 17, 18, 19, 20, 21, 22, 23], fps: 11, loop: true },
          // [v63.10.2.1] 🐯 43번 컷 제외 — 시트 원화에서 이 컷만 인물이 다른 컷의 57% 크기로
          //   작게 그려져 있다(실측: 40·41·42 = 202px · 43 = 134px · 서기 235px).
          //   평타 1타·하단 다리걸기의 **마지막 컷**이라 매번 그 작은 자세로 끝나
          //   "캐릭터가 작아지며 하단베기가 나온다"로 보였다. 원화는 그대로 두고 시퀀스에서만 뺀다.
          attack1: { indices: [40, 41, 42], fps: 10, loop: false },
          attack2: { indices: [48, 49, 50, 51], fps: 10, loop: false },
          attack3: { indices: [56, 57, 58, 59], fps: 10, loop: false },
          attack4: { indices: [56, 57, 58, 59], fps: 10, loop: false },
          kick: { indices: [56, 57, 58, 59], fps: 9, loop: false },
          sweep: { indices: [40, 41, 42], fps: 9, loop: false },   // [v63.10.2.1] 43번 컷 제외
          headbutt: { indices: [48, 49, 50], fps: 8, loop: false },
          headbuttKick: { indices: [48, 49, 56, 57], fps: 9, loop: false },
          // [v58.6] 점프 — 공중에서는 땅에 웅크린 0·5번 컷을 쓰지 않는다 (vz 로 상승/정점/하강)
          jump_up: { indices: [25, 26], fps: 10, loop: false },
          jump_apex: { indices: [27], fps: 8, loop: false },
          jump_down: { indices: [28], fps: 8, loop: false },
          jump_land: { indices: [29], fps: 10, loop: false },
          jumpAttack_up: { indices: [33, 34], fps: 10, loop: false },
          jumpAttack_apex: { indices: [35], fps: 8, loop: false },
          jumpAttack_down: { indices: [36], fps: 8, loop: false },
          // [v58.7] 사용자: "점프발차기를 발찬상태를좀만더 길게해줘 바닥에내려올때 앉는걸로 판정"
          //   도약 2컷(33·34)은 0.14초만 스치고, 발차기 35컷을 하강 대부분까지 붙잡는다.
          //   바닥 26px 위에서 발 내리는 36컷, 착지하면 앉는 37컷(0.15초 + 후딜).
          // [v58.8] 공중은 35 한 컷만 — 33·34(도약)·36(발 내리기)은 공중에서 쓰지 않는다.
          jumpKick_up: { indices: [33, 34], fps: 14, loop: false },
          jumpKick_hold: { indices: [35], fps: 6, loop: false },
          jumpKick_low: { indices: [36], fps: 12, loop: false },
          jumpKick_land: { indices: [37], fps: 10, loop: false },
          hurt: { indices: [64, 65], fps: 8, loop: false },
          knockdown: { indices: [65, 66, 67, 68], fps: 7, loop: false }
        }
      },
      // [v58.7] 강찬 왼쪽 전용 — 대기·걷기는 왼쪽 그림, 달리기는 새로 보내주신 왼쪽 보기
      //   MP4(124764, 24fps 72프레임 · 1사이클 21프레임)에서 뽑은 8컷. 영상이 처음부터
      //   왼쪽을 보므로 좌우 반전을 하지 않는다(반전 컷에 남던 보라/흰 테두리 제거).
      //   실루엣 1px 밝은 테두리는 게임 크기에서 직접 걷어냈다(defringe). 셀 폭 150 → 186
      //   — 달리기 망토가 뒤로 109px 까지 뻗어 150 셀에서 오른쪽이 잘리던 것도 함께 해결.
      //   줄: 1 대기(5) · 2 걷기(5) · 3 달리기(8). 발 오가는 중심 = player.x.
      kangchan_l: {
        src: "assets/sprites/kangchan_l.webp?v=63.9.1",
        cols: 8,
        rows: 3,
        frameW: 186,
        frameH: 126,
        drawW: 186,
        drawH: 126,
        px: 1.4,   // [v63.4] packed atlas density (vs 1x art)
        rects: [[0.0,0.0,72,1,57,125],[58.5714,0.0,72,1,57,125],[117.1429,0.0,71,1,57,125],[175.7143,0.0,72,1,57,125],[234.2857,0.0,71,1,57,125],null,null,null,[474.2857,0.0,69,12,58,114],[356.4286,0.0,70,11,56,115],[533.5714,0.0,71,12,63,114],[292.8571,0.0,69,10,62,116],[413.5714,0.0,69,11,59,115],null,null,null,[597.8571,0.0,47,17,109,109],[1330.0,0.0,44,21,114,105],[911.4286,0.0,46,18,113,108],[1124.2857,0.0,54,19,105,107],[708.5714,0.0,54,17,102,109],[812.1429,0.0,53,17,98,109],[1025.7143,0.0,53,18,97,108],[1230.7143,0.0,53,19,98,107]],   // [v63.4] per-frame [atlasX, atlasY, anchorX, anchorY, w, h]
        offsetY: 2,
        painted: true,
        anims: {
          idle: { indices: [0, 1, 2, 3, 4], fps: 5, loop: true },
          walk: { indices: [8, 9, 10, 11, 12], fps: 14, loop: true },
          run: { indices: [16, 17, 18, 19, 20, 21, 22, 23], fps: 11, loop: true }
        }
      },
      // [v58.5] 강찬 주문·스킬 시전 — 새 4프레임 주문 시트(이기어검술 시전에도 같은 그림)
      kangchan_cast: {
        src: "assets/sprites/kangchan_cast.webp?v=63.9.1",
        cols: 4,
        rows: 1,
        frameW: 132,
        frameH: 106,
        drawW: 132,
        drawH: 106,
        px: 1.4,   // [v63.4] packed atlas density (vs 1x art)
        rects: [[0.0,0.0,21,1,81,105],[82.1429,0.0,19,1,84,105],[167.8571,0.0,17,1,112,105],[281.4286,0.0,28,1,86,105]],   // [v63.4] per-frame [atlasX, atlasY, anchorX, anchorY, w, h]
        offsetY: 2,
        painted: true,
        anims: {
          idle: { indices: [0], fps: 4, loop: true },
          castSeal: { indices: [0, 1, 2, 3], fps: 6, loop: false },
          skill1: { indices: [0, 1, 2, 3], fps: 9, loop: false },
          skill2: { indices: [0, 1, 2, 3], fps: 9, loop: false }
        }
      },
      // [v58.9] 새령 풀세트 — 사용자가 보낸 MP4 3종(대기·걷기·달리기·피격·넘어짐)과
      //   2×3 6프레임 시트 4장(쌍검 교차 X베기 · 회전 회오리 · 도약 덤블링 내려찍기 · 돌진 찔러베기).
      //   원본은 모두 왼쪽 보기 → 이 시트는 좌우를 뒤집은 '오른쪽 보기'(facing>0). 왼쪽은 saeryeong_l.
      //   보라 배경은 B-G 색조로 누끼(반투명 황금 검기를 마젠타로 굳히지 않는다), 우하단 별은 제거.
      //   서 있는 몸 높이 104px(강찬 104~110 과 동일 인물 크기). 발바닥 y=138(offsetY 2).
      saeryeong: {
        src: "assets/sprites/saeryeong.webp?v=63.9.1",
        cols: 8,
        rows: 7,
        frameW: 208,
        frameH: 140,
        drawW: 208,
        drawH: 140,
        px: 1.4,   // [v63.4] packed atlas density (vs 1x art)
        rects: [[0.0,0.0,78,28,45,112],[46.4286,0.0,79,28,46,112],[93.5714,0.0,79,28,47,112],[142.1429,0.0,74,28,50,112],[289.2857,0.0,74,30,57,110],[347.8571,0.0,78,29,47,110],[193.5714,0.0,80,28,45,111],[240.0,0.0,74,28,48,111],[673.5714,113.5714,19,35,110,102],[339.2857,113.5714,19,34,110,103],[0.0,113.5714,20,36,110,104],[450.7143,113.5714,19,36,110,103],[785.0,113.5714,16,35,112,102],[1265.0,0.0,16,35,112,105],[111.4286,113.5714,17,36,111,104],[562.1429,113.5714,18,35,110,103],[57.1429,219.2857,53,41,108,99],[898.5714,113.5714,56,38,91,102],[223.5714,113.5714,54,36,114,104],[990.7143,113.5714,28,37,138,102],[1130.0,113.5714,33,38,129,102],[475.0,0.0,55,32,109,108],[585.7143,0.0,78,32,46,108],null,[921.4286,219.2857,61,51,99,89],[275.7143,219.2857,48,42,136,98],[632.8571,0.0,50,32,135,108],[990.7143,0.0,49,32,135,106],[412.8571,219.2857,52,42,128,98],[876.4286,0.0,72,33,113,107],null,null,[0.0,321.4286,55,58,101,82],[396.4286,0.0,75,31,77,109],[1260.7143,113.5714,71,35,108,101],[656.4286,219.2857,58,36,118,92],[775.7143,219.2857,48,49,144,91],[769.2857,0.0,76,31,106,108],null,null,[460.0,321.4286,68,73,99,67],[102.1429,321.4286,62,62,118,78],[1252.1429,219.2857,71,55,129,85],[1022.1429,219.2857,61,52,128,88],[542.1429,219.2857,67,47,113,93],[1127.1429,0.0,97,34,87,106],null,null,[1215.7143,0.0,78,34,48,106],[1370.0,113.5714,68,38,56,101],[0.0,219.2857,75,33,56,101],[1151.4286,219.2857,61,40,99,87],[221.4286,321.4286,55,43,118,73],[340.7143,321.4286,52,61,118,72],[560.7143,321.4286,41,90,147,50],[166.4286,219.2857,53,41,108,99]],   // [v63.4] per-frame [atlasX, atlasY, anchorX, anchorY, w, h]
        offsetY: 2,
        painted: true,
        anims: {
          idle: { indices: [22], fps: 4, loop: true },
          walk: { indices: [0, 1, 2, 3, 4, 5, 6, 7], fps: 19, loop: true },
          run: { indices: [8, 9, 10, 11, 12, 13, 14, 15], fps: 17, loop: true },
          // ① 쌍검 교차 X자 베기 (6컷)
          attack1: { indices: [16, 17, 18, 19, 20, 21], fps: 11, loop: false },
          attack2: { indices: [24, 25, 26, 27, 28, 29], fps: 11, loop: false },
          attack3: { indices: [32, 33, 34, 35, 36, 37], fps: 10, loop: false },
          attack4: { indices: [40, 41, 42, 43, 44, 45], fps: 11, loop: false },
          pinThrow: { indices: [40, 41, 42], fps: 11, loop: false },
          backstab: { indices: [40, 41, 42], fps: 9, loop: false },
          counterStance: { indices: [55], fps: 6, loop: false },
          // 공중 — 시트의 도약(33)·덤블링(34)·내려찍기(35) 컷
          jump: { indices: [32, 33], fps: 9, loop: false },
          jump_up: { indices: [33], fps: 8, loop: false },
          jump_apex: { indices: [33], fps: 6, loop: false },
          jump_down: { indices: [35], fps: 8, loop: false },
          jumpAttack: { indices: [33, 34, 35], fps: 9, loop: false },
          jumpAttack_up: { indices: [33], fps: 9, loop: false },
          jumpAttack_apex: { indices: [34], fps: 8, loop: false },
          jumpAttack_down: { indices: [35], fps: 8, loop: false },
          hurt: { indices: [48, 49], fps: 7, loop: false },
          knockdown: { indices: [50, 51, 52, 53, 54], fps: 7, loop: false },
          skill1: { indices: [16, 17, 18, 19, 20, 21], fps: 9, loop: false },
          skill2: { indices: [24, 25, 26, 27, 28, 29], fps: 10, loop: false }
        }
      },
      // [v58.9] 새령 왼쪽 전용 — 원본(왼쪽 보기) 그대로. 대기·걷기·달리기만.
      //   나머지 모션은 오른쪽 시트를 뒤집어 쓴다(그림이 대칭이라 이질감 없음).
      saeryeong_l: {
        src: "assets/sprites/saeryeong_l.webp?v=63.9.1",
        cols: 8,
        rows: 3,
        frameW: 208,
        frameH: 140,
        drawW: 208,
        drawH: 140,
        px: 1.4,   // [v63.4] packed atlas density (vs 1x art)
        rects: [[0.0,0.0,85,28,45,112],[46.4286,0.0,83,28,46,112],[93.5714,0.0,82,28,47,112],[142.1429,0.0,84,28,50,112],[289.2857,0.0,77,30,57,110],[347.8571,0.0,83,29,47,110],[193.5714,0.0,83,28,45,111],[240.0,0.0,86,28,48,111],[1115.0,0.0,79,35,110,102],[780.7143,0.0,79,34,110,103],[557.1429,0.0,78,36,110,104],[892.1429,0.0,79,36,110,103],[1226.4286,0.0,80,35,112,102],[443.5714,0.0,80,35,112,105],[668.5714,0.0,80,36,111,104],[1003.5714,0.0,80,35,110,103],[396.4286,0.0,84,32,46,108],null,null,null,null,null,null,null],   // [v63.4] per-frame [atlasX, atlasY, anchorX, anchorY, w, h]
        offsetY: 2,
        painted: true,
        anims: {
          idle: { indices: [16], fps: 4, loop: true },
          walk: { indices: [0, 1, 2, 3, 4, 5, 6, 7], fps: 19, loop: true },
          run: { indices: [8, 9, 10, 11, 12, 13, 14, 15], fps: 17, loop: true }
        }
      },
      // [v63.1] 🌀 강찬 회피 — 사용자가 보낸 2×3 6컷 시트(124850)에서 보라를 정밀 누끼.
      //   0 서기 · 1 돌진 · 2 베며 돌진 · 3 그림자 돌진 · 4 착지 · 5 마무리 자세.
      //   발끝 y=158(offsetY 2) · 몸 높이 104px(서기 시트와 같은 인물 크기), 오른쪽 보기.
      kc_dodge: {
        src: "assets/sprites/kc_dodge.webp?v=63.9.1",
        cols: 3,
        rows: 2,
        frameW: 208,
        frameH: 160,
        drawW: 208,
        drawH: 160,
        px: 1.4,   // [v63.4] packed atlas density (vs 1x art)
        rects: [[0.0,0.0,49,47,100,113],[350.7143,0.0,33,53,112,107],[220.0,0.0,20,52,129,108],[558.5714,0.0,28,55,124,105],[101.4286,0.0,40,48,117,112],[464.2857,0.0,61,54,93,106]],   // [v63.4] per-frame [atlasX, atlasY, anchorX, anchorY, w, h]
        offsetY: 2,
        painted: true,
        anims: {
          idle: { indices: [0], fps: 4, loop: true },
          dodge: { indices: [0, 1, 2, 3, 4, 5], fps: 16.7, loop: false }   // [v63.2] 6컷 전부 — 0.36초에 걸쳐 16.7fps
        }
      },
      // [v63.1] 🌀 새령 회피 — 2×3 6컷 시트(124851). 같은 규격(발끝 158 · 몸 104px).
      sr_dodge: {
        src: "assets/sprites/sr_dodge.webp?v=63.9.1",
        cols: 3,
        rows: 2,
        frameW: 208,
        frameH: 160,
        drawW: 208,
        drawH: 160,
        px: 1.4,   // [v63.4] packed atlas density (vs 1x art)
        rects: [[239.2857,0.0,64,52,82,108],[125.7143,0.0,39,50,112,110],[565.7143,0.0,30,57,123,103],[322.8571,0.0,40,53,123,107],[0.0,0.0,36,44,124,116],[447.1429,0.0,39,54,117,106]],   // [v63.4] per-frame [atlasX, atlasY, anchorX, anchorY, w, h]
        offsetY: 2,
        painted: true,
        anims: {
          idle: { indices: [0], fps: 4, loop: true },
          dodge: { indices: [0, 1, 2, 3, 4, 5], fps: 16.7, loop: false }   // [v63.2] 6컷 전부 — 0.36초에 걸쳐 16.7fps
        }
      },
      bandit_boss: {
        // [v63.0] 👹 두목 산적 — 걷기 MP4(124892) 8컷 (옛 낫 산적 자리)
        // [v63.1] 공격 4컷(8~11)을 사용자가 새로 보낸 고화질 시트(124903)로 교체 —
        //   보라 크로마키 누끼 · 오른쪽 아래 ✦ 제거 · 발끝 y=155/몸 높이 100px 로 걷기와 일치.
        src: "assets/sprites/bandit_boss.webp?v=63.9.1",
        cols: 8,
        rows: 2,
        frameW: 160,
        frameH: 160,
        drawW: 160,
        drawH: 160,
        offsetY: 5,
        banditFall: true,
        anims: {
          idle: { indices: [4], fps: 4, loop: true },
          walk: { indices: [0, 1, 2, 3, 4, 5, 6, 7], fps: 11, loop: true },
          attack: { indices: [8, 9, 10, 11], fps: 12, loop: false },
          hurt: { indices: [13], fps: 8, loop: false },
          knockdown: { indices: [14], fps: 4, loop: false },
          special: { indices: [9, 10, 11], fps: 11, loop: false }
        }
      },
      bandit_bow: {
        // [v63.0] 🏹 활 산적 — 걷기 MP4(124887) 8컷 + 공격 4컷 + 화살(15번 칸, 옛 화살 그림 그대로)
        src: "assets/sprites/bandit_bow.webp?v=63.9.1",
        cols: 8,
        rows: 2,
        frameW: 160,
        frameH: 160,
        drawW: 160,
        drawH: 160,
        offsetY: 5,
        banditFall: true,
        arrowW: 89,
        arrowH: 21,
        anims: {
          idle: { indices: [4], fps: 4, loop: true },
          walk: { indices: [0, 1, 2, 3, 4, 5, 6, 7], fps: 11, loop: true },
          attack: { indices: [8, 9, 10, 11], fps: 12, loop: false },
          hurt: { indices: [13], fps: 8, loop: false },
          knockdown: { indices: [14], fps: 4, loop: false },
          special: { indices: [9, 10, 11], fps: 11, loop: false },
          arrow: { indices: [15], fps: 1, loop: true }
        }
      },
      bandit_axe: {
        // [v63.0] 🪓 도끼 산적 — 걷기 MP4(124890) 8컷 + 공격 4컷. (옛 몽둥이 산적 자리)
        src: "assets/sprites/bandit_axe.webp?v=63.9.1",
        cols: 8,
        rows: 2,
        frameW: 160,
        frameH: 160,
        drawW: 160,
        drawH: 160,
        offsetY: 5,
        banditFall: true,
        anims: {
          idle: { indices: [4], fps: 4, loop: true },
          walk: { indices: [0, 1, 2, 3, 4, 5, 6, 7], fps: 11, loop: true },
          attack: { indices: [8, 9, 10, 11], fps: 12, loop: false },
          hurt: { indices: [13], fps: 8, loop: false },
          knockdown: { indices: [14], fps: 4, loop: false },
          special: { indices: [9, 10, 11], fps: 11, loop: false }
        }
      },
      // ═══════════════════════════════════════════════════════════════════
      // [v61.0] 🧑‍🌾 실사풍 조선 주민 8종 — 사용자가 보낸 두 시트(2048×1152, 4×5)의 보라
      //   배경을 거리 기반 알파 + 언프리멀티플라이 + 마젠타 스필 제거로 정밀 누끼하고,
      //   알파 연결 성분으로 한 사람씩 떼어낸 뒤 테두리 색을 안쪽 색으로 밀어 넣어
      //   프린지 0 으로 구운 WebP(총 ~120KB). 계절 SD 주민 4장(430KB)을 걷어내고 그 자리에 넣었다.
      // ═══════════════════════════════════════════════════════════════════
      // 다과상 든 주모 월향 — 124822 1행 2열
      folk_jumo: {
        src: "assets/sprites/folk_jumo.webp?v=63.9.1",
        cols: 1,
        rows: 1,
        frameW: 140,
        frameH: 263,
        drawW: 140,
        drawH: 263,
        offsetY: 0,
        painted: true,
        anims: { idle: { indices: [0], fps: 1, loop: true } }
      },
      // 쪽진머리 약통 가방 의녀 소연 — 124823 4행 3열
      folk_medic: {
        src: "assets/sprites/folk_medic.webp?v=63.9.1",
        cols: 1,
        rows: 1,
        frameW: 113,
        frameH: 284,
        drawW: 113,
        drawH: 284,
        offsetY: 0,
        painted: true,
        anims: { idle: { indices: [0], fps: 1, loop: true } }
      },
      // 꽃 든 여자아이 돌개 — 124822 2행 4열
      folk_kid: {
        src: "assets/sprites/folk_kid.webp?v=63.9.1",
        cols: 1,
        rows: 1,
        frameW: 109,
        frameH: 234,
        drawW: 109,
        drawH: 234,
        offsetY: 0,
        painted: true,
        anims: { idle: { indices: [0], fps: 1, loop: true } }
      },
      // 망치 든 대장장이 철산 — 124822 1행 3열
      folk_smith: {
        src: "assets/sprites/folk_smith.webp?v=63.9.1",
        cols: 1,
        rows: 1,
        frameW: 147,
        frameH: 277,
        drawW: 147,
        drawH: 277,
        offsetY: 0,
        painted: true,
        anims: { idle: { indices: [0], fps: 1, loop: true } }
      },
      // 창 든 포졸 억쇠 — 124822 2행 1열
      folk_guard2: {
        src: "assets/sprites/folk_guard2.webp?v=63.9.1",
        cols: 1,
        rows: 1,
        frameW: 155,
        frameH: 278,
        drawW: 155,
        drawH: 278,
        offsetY: 0,
        painted: true,
        anims: { idle: { indices: [0], fps: 1, loop: true } }
      },
      // 검 찬 무사 백운 — 124823 3행 4열
      folk_master: {
        src: "assets/sprites/folk_master.webp?v=63.9.1",
        cols: 1,
        rows: 1,
        frameW: 166,
        frameH: 303,
        drawW: 166,
        drawH: 303,
        offsetY: 0,
        painted: true,
        anims: { idle: { indices: [0], fps: 1, loop: true } }
      },
      // 갓 쓴 어르신 이장 만석 — 124822 1행 1열
      folk_quest: {
        src: "assets/sprites/folk_quest.webp?v=63.9.1",
        cols: 1,
        rows: 1,
        frameW: 136,
        frameH: 282,
        drawW: 136,
        drawH: 282,
        offsetY: 0,
        painted: true,
        anims: { idle: { indices: [0], fps: 1, loop: true } }
      },
      // 전립 쓴 포도대장 말복 — 124823 2행 2열
      folk_guard1: {
        src: "assets/sprites/folk_guard1.webp?v=63.9.1",
        cols: 1,
        rows: 1,
        frameW: 160,
        frameH: 306,
        drawW: 160,
        drawH: 306,
        offsetY: 0,
        painted: true,
        anims: { idle: { indices: [0], fps: 1, loop: true } }
      },

      bandit_sword: {
        // [v63.0] 🗡️ 검 산적 — 사용자가 보낸 걷기 MP4(124889) 8컷 + 같은 세트 공격 시트 4컷.
        //   보라 배경을 알파·스필 제거로 누끼했고, 발끝 y=155 · 몸 높이 100px 로 기존 산적 덩치에 맞췄다.
        //   12 대기 / 13 피격 / 14 쓰러짐(회전은 drawEnemy 의 banditFall 이 맡는다).
        src: "assets/sprites/bandit_sword.webp?v=63.9.1",
        cols: 8,
        rows: 2,
        frameW: 160,
        frameH: 160,
        drawW: 160,
        drawH: 160,
        offsetY: 5,
        banditFall: true,
        anims: {
          idle: { indices: [0], fps: 4, loop: true },
          walk: { indices: [0, 1, 2, 3, 4, 5, 6, 7], fps: 11, loop: true },
          attack: { indices: [8, 9, 10, 11], fps: 12, loop: false },
          hurt: { indices: [13], fps: 8, loop: false },
          knockdown: { indices: [14], fps: 4, loop: false },
          special: { indices: [9, 10, 11], fps: 11, loop: false }
        }
      },
      // [v28] 악귀 4종 + 산신 호랑이 (Walk 4 · Normal 4 · Special 5 / 호랑이 4행)
      mangja: {
        src: "assets/sprites/mangja.webp?v=63.9.1",
        cols: 5,
        rows: 3,
        frameW: 144,
        frameH: 158,
        drawW: 144,
        drawH: 158,
        offsetY: 8,
        ghoul: true,
        bossScale: 1.42,
        anims: {
          idle: { indices: [0], fps: 4, loop: true },
          walk: { indices: [0, 1, 2, 3], fps: 9, loop: true },
          attack: { indices: [5, 6, 7, 8], fps: 13, loop: false },
          special: { indices: [10, 11, 12, 13, 14], fps: 11, loop: false },
          hurt: { indices: [5], fps: 6, loop: false },
          knockdown: { indices: [8], fps: 4, loop: false }
        }
      },
      cheonyeo: {
        src: "assets/sprites/cheonyeo.webp?v=63.9.1",
        cols: 5,
        rows: 3,
        frameW: 162,
        frameH: 160,
        drawW: 162,
        drawH: 160,
        offsetY: 9,
        ghoul: true,
        bossScale: 1.45,
        anims: {
          idle: { indices: [0], fps: 4, loop: true },
          walk: { indices: [0, 1, 2, 3], fps: 9, loop: true },
          attack: { indices: [5, 6, 7, 8], fps: 13, loop: false },
          special: { indices: [10, 11, 12, 13, 14], fps: 11, loop: false },
          hurt: { indices: [5], fps: 6, loop: false },
          knockdown: { indices: [8], fps: 4, loop: false }
        }
      },
      imugi: {
        src: "assets/sprites/imugi.webp?v=63.9.1",
        cols: 5,
        rows: 3,
        frameW: 259,
        frameH: 211,
        drawW: 259,
        drawH: 211,
        offsetY: 9,
        ghoul: true,
        bossScale: 1.75,
        anims: {
          idle: { indices: [0], fps: 4, loop: true },
          walk: { indices: [0, 1, 2, 3], fps: 9, loop: true },
          attack: { indices: [5, 6, 7, 8], fps: 13, loop: false },
          special: { indices: [10, 11, 12, 13, 14], fps: 11, loop: false },
          hurt: { indices: [5], fps: 6, loop: false },
          knockdown: { indices: [8], fps: 4, loop: false }
        }
      },
      geoshin: {
        src: "assets/sprites/geoshin.webp?v=63.9.1",
        cols: 5,
        rows: 3,
        frameW: 219,
        frameH: 226,
        drawW: 219,
        drawH: 226,
        offsetY: 10,
        ghoul: true,
        bossScale: 1.28,
        anims: {
          idle: { indices: [0], fps: 4, loop: true },
          walk: { indices: [0, 1, 2, 3], fps: 9, loop: true },
          attack: { indices: [5, 6, 7, 8], fps: 13, loop: false },
          special: { indices: [10, 11, 12, 13, 14], fps: 11, loop: false },
          hurt: { indices: [5], fps: 6, loop: false },
          knockdown: { indices: [8], fps: 4, loop: false }
        }
      },
      // [v45] 구미호 — 6열×2행(160×160). 1행 = 대기·이동, 2행 = 공격(부채 바람·여우구슬)
      //   시트는 꼬리가 오른쪽으로 부채처럼 펼쳐진 '왼쪽을 보는' 그림 — mirror 로 뒤집어 방향을 맞춘다.
      gumiho: {
        src: "assets/sprites/gumiho.webp?v=63.9.1",
        cols: 6,
        rows: 2,
        frameW: 160,
        frameH: 160,
        drawW: 160,
        drawH: 160,
        offsetY: 6,
        ghoul: true,
        bossScale: 1.34,
        mirror: true,
        anims: {
          idle: { indices: [0, 1], fps: 3, loop: true },
          walk: { indices: [0, 1, 2, 3, 4, 5], fps: 8, loop: true },
          attack: { indices: [6, 7, 8, 9, 10, 11], fps: 10, loop: false },
          special: { indices: [6, 7, 8, 9, 10, 11], fps: 12, loop: false },
          hurt: { indices: [0], fps: 6, loop: false },
          knockdown: { indices: [0], fps: 4, loop: false }
        }
      },
      // [v46] 도깨비 — 6열×3행(160×160). 1행 = 대기, 2행 = 방망이 공격, 3행 = 이동
      //   시트가 오른쪽을 보고 그려져 있어 gumiho 와 달리 mirror 없이 facing 을 그대로 쓴다.
      dokkaebi: {
        // [v63.0] 👺 도깨비 N1 — 걷기 4컷 + 방망이 공격 4컷 + 특수(불붙은 방망이 내려찍기) 4컷.
        //   시트가 오른쪽을 보고 그려져 있어 gumiho 와 달리 mirror 없이 facing 을 그대로 쓴다.
        //   1행 = 걷기(0~3) · 공격(4~7) / 2행 = 특수(8~11). 대기 0 · 피격 4 · 쓰러짐 2.
        src: "assets/sprites/dokkaebi.webp?v=63.9.1",
        cols: 6,
        rows: 2,
        frameW: 160,
        frameH: 160,
        drawW: 160,
        drawH: 160,
        offsetY: 12,
        ghoul: true,
        bossScale: 1.32,
        anims: {
          idle: { indices: [0], fps: 3, loop: true },
          walk: { indices: [0, 1, 2, 3], fps: 8, loop: true },
          attack: { indices: [4, 5, 6, 7], fps: 11, loop: false },
          special: { indices: [8, 9, 10, 11], fps: 10, loop: false },
          hurt: { indices: [4], fps: 6, loop: false },
          knockdown: { indices: [2], fps: 4, loop: false }
        }
      },
      sanshin_tiger: {
        src: "assets/sprites/sanshin_tiger.webp?v=63.9.1",
        cols: 5,
        rows: 4,
        frameW: 221,
        frameH: 154,
        drawW: 221,
        drawH: 154,
        offsetY: 8,
        spirit: true,
        anims: {
          idle: { indices: [0], fps: 3, loop: true },
          appear: { indices: [0, 1, 2, 3], fps: 3, loop: false },
          gather: { indices: [5, 6, 7, 8], fps: 6, loop: true },
          infuse: { indices: [10, 11, 12, 13, 14], fps: 8, loop: false },
          loop: { indices: [15, 16, 17, 18], fps: 6, loop: true }
        }
      }
    };

    // [v30] 새 모션 시트의 행별 실제 프레임 수 (마지막 칸은 빈 칸 — 애니메이션이 넘어가면 안 된다)
    const SHEET_FRAMES_PER_ROW = {
      kangchan: [4, 5, 8, 6, 6, 4, 4, 4, 5],
      kangchan_l: [5, 5, 8],
      // [v58.9] 새령 새 시트 7행 — 1 걷기(8) 2 달리기(8) 3 공격1+대기(7) 4 공격2(6)
      //   5 공격3(6) 6 공격4(6) 7 피격·넘어짐·반격(8)
      saeryeong: [8, 8, 7, 6, 6, 6, 8],
      saeryeong_l: [8, 8, 1]
    };

    const spriteCache = {};
    Object.entries(EMBEDDED_SPRITES).forEach(([key, cfg]) => {
      const img = new Image();
      const cacheEntry = { img: null, ready: false };
      spriteCache[key] = cacheEntry;
      // [v32] 몹 시트는 표시 크기 그대로 프레임마다 잘라 오프스크린 캔버스에 구워 둔다.
      //   큰 시트를 그대로 그리면 첫 등장 프레임에서 GPU 텍스처 업로드가 몰려 랙이 생긴다.
      const bakeFrames = () => {
        if (typeof document === "undefined" || !cacheEntry.img) return;
        if (cfg.rects) return;                       // [v63.4] 팩 아틀라스는 주인공 굽기 경로만 쓴다
        if (!cfg.frameW || !cfg.frameH) return;
        const cols = cfg.cols || 1;
        const rows = cfg.rows || 1;
        const maxFrame = cols * rows - 1;
        const used = new Set();
        Object.values(cfg.anims || {}).forEach((a) => (a.indices || []).forEach((i) => used.add(i)));
        if (!used.size) for (let i = 0; i <= maxFrame; i++) used.add(i);
        const frames = [];
        used.forEach((idx) => {
          if (idx < 0 || idx > maxFrame) return;
          try {
            const fc = document.createElement("canvas");
            fc.width = cfg.frameW;
            fc.height = cfg.frameH;
            const fx = fc.getContext("2d");
            if (!fx) return;
            fx.imageSmoothingEnabled = false;
            fx.drawImage(cacheEntry.img, (idx % cols) * cfg.frameW, Math.floor(idx / cols) * cfg.frameH,
              cfg.frameW, cfg.frameH, 0, 0, cfg.frameW, cfg.frameH);
            frames[idx] = fc;
          } catch (_) {}
        });
        cacheEntry.frames = frames;
      };
      const promote = () => {
        try {
          if (typeof document !== "undefined") {
            const c = document.createElement("canvas");
            c.width = img.naturalWidth || img.width || (cfg.cols * cfg.frameW);
            c.height = img.naturalHeight || img.height || (cfg.rows * cfg.frameH);
            const cctx = c.getContext("2d");
            if (cctx) {
              cctx.imageSmoothingEnabled = false;
              cctx.drawImage(img, 0, 0);
              cacheEntry.img = c;
              cacheEntry.ready = true;
              if (!/^(kangchan|saeryeong|folk_)/.test(key)) bakeFrames();
              return;
            }
          }
        } catch (_) {}
        cacheEntry.img = img;
        cacheEntry.ready = true;
        if (!/^(kangchan|saeryeong|folk_)/.test(key)) bakeFrames();
      };
      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().then(promote).catch(promote);
        } else {
          promote();
        }
      };
      img.onerror = () => { cacheEntry.img = null; cacheEntry.ready = false; };
      img.src = cfg.src;
    });

    // =========================================================================
    // [v29] 폐허 마을 건물 8채 — 시트 2장에서 누끼 딴 WebP (순백 제거 · 회벽/기둥/등불 보존)
    // =========================================================================
    // =========================================================================
    // [v30] 기믹 애니메이션 건물 6종 — 5프레임(기와집 쥐 눈·초가집 연기·의원 약재 빛·
    //        무구점 검기·무도관 유령 까꿍·포도청 탁기 안개)을 시간에 맞춰 왕복 재생
    // =========================================================================
        // [v31] 폐허 마을 건물 8채 — v29에서 쓰던 고정 스프라이트 그대로.
    //   프레임이 1장뿐이라 건물이 1px도 흔들리지 않고, 모바일에서 프레임 교체 비용도 0.
    const BUILDING_SPRITES = {
      house_thatch: { label: "민가 초가집", src: "assets/sprites/buildings/house_thatch.webp?v=63.9.1", frames: 1, frameW: 420, frameH: 258, bottomPad: 3 },
      blacksmith: { label: "무구공방(대장간)", src: "assets/sprites/buildings/blacksmith.webp?v=63.9.1", frames: 1, frameW: 420, frameH: 258, bottomPad: 3 },
      tavern: { label: "주막", src: "assets/sprites/buildings/tavern.webp?v=63.9.1", frames: 1, frameW: 420, frameH: 265, bottomPad: 3 },
      house_derelict: { label: "폐허 초가집", src: "assets/sprites/buildings/house_derelict.webp?v=63.9.1", frames: 1, frameW: 420, frameH: 229, bottomPad: 3 },
      clinic: { label: "의원", src: "assets/sprites/buildings/clinic.webp?v=63.9.1", frames: 1, frameW: 420, frameH: 260, bottomPad: 3 },
      office: { label: "포도청/관아", src: "assets/sprites/buildings/office.webp?v=63.9.1", frames: 1, frameW: 420, frameH: 245, bottomPad: 2 },
      yangban: { label: "양반 기와집", src: "assets/sprites/buildings/yangban.webp?v=63.9.1", frames: 1, frameW: 420, frameH: 245, bottomPad: 3 },
      shrine: { label: "신당/감시초소", src: "assets/sprites/buildings/shrine.webp?v=63.9.1", frames: 1, frameW: 420, frameH: 265, bottomPad: 3 }
    };

    // =========================================================================
    // [v30] 스킬 이펙트 5종 × 6프레임 — 검기 궤적 · 주변 회전 · 탁기 파동 · 신령 봉인 · 타격 충격파
    //   layer:"back" = 캐릭터 뒤(몸을 가리지 않음) / front = 전방 타격 지점
    // =========================================================================
    const EFFECT_SPRITES = {
      slashArc: { variants: true, src: "assets/sprites/fx/slashArc.webp?v=63.9.1", cols: 6, frameW: 233.5, frameH: 240, layer: "front", base: 0.62, glow: true, shadow: false },
      spiralBurst: { src: "assets/sprites/fx/spiralBurst.webp?v=63.9.1", cols: 6, frameW: 235.33, frameH: 240, layer: "back", base: 0.56, glow: true, shadow: false, back: [0, 1, 2, 3] },
      darkQi: { src: "assets/sprites/fx/darkQi.webp?v=63.9.1", cols: 6, frameW: 240.0, frameH: 238, layer: "front", base: 0.7, glow: true, shadow: false },
      sacredSeal: { src: "assets/sprites/fx/sacredSeal.webp?v=63.9.1", cols: 6, frameW: 234.5, frameH: 240, layer: "back", base: 0.56, glow: true, shadow: false, back: [0, 1, 4, 5] },
      impact: { src: "assets/sprites/fx/impact.webp?v=63.9.1", cols: 6, frameW: 240.0, frameH: 221, layer: "front", base: 0.52, glow: false, shadow: true },
    };

    const BUILDING_CACHE = {};
    const EFFECT_CACHE = {};

    // 악귀 시트와 같은 방식: img.decode() + 오프스크린 canvas 사전 디코딩 → 첫 발동 순간 끊김 없음
    function preloadSpriteSet(registry, cache) {
      Object.entries(registry).forEach(([key, cfg]) => {
        const img = new Image();
        const entry = { img: null, ready: false, error: false };
        cache[key] = entry;
        const promote = () => {
          try {
            if (typeof document !== "undefined") {
              const c = document.createElement("canvas");
              c.width = img.naturalWidth || img.width;
              c.height = img.naturalHeight || img.height;
              c.__key = "cvs_" + key;   // 사전 디코딩 캔버스 식별(검수용)
              const cctx = c.getContext("2d");
              if (cctx && c.width && c.height) {
                cctx.drawImage(img, 0, 0);
                entry.img = c;
                entry.ready = true;
                return;
              }
            }
          } catch (_) {}
          entry.img = img;
          entry.ready = true;
        };
        img.onload = () => {
          if (typeof img.decode === "function") img.decode().then(promote).catch(promote);
          else promote();
        };
        img.onerror = () => { entry.img = null; entry.ready = false; entry.error = true; };
        img.src = cfg.src;
      });
    }

    // [분리] 이기어검 검 스프라이트 — 원본에서는 preloadSpriteSet 정의보다 앞에서 호출했지만
    //   파일이 나뉘어 함수 호이스팅이 닿지 않으므로 정의 직후에 부른다 (동작 동일).
    preloadSpriteSet(YIGI_SPRITES, YIGI_CACHE);
    // =========================================================================
    // [v46] 강찬 집 · 한옥 6채 — 흰 배경을 누끼 딴 투명 WebP (창·문 틈으로 뚫린 배경만 제거,
    //   창호지/회벽과 검은 외곽선은 그대로 보존). 표시 크기의 1.5배 해상도로 담았다.
    // =========================================================================
    const HANOK_SPRITES = {
      hanok_main: { label: "강찬 집 본채", src: "assets/sprites/hanok/hanok_main.webp?v=63.9.1", frames: 1, frameW: 570, frameH: 397, bottomPad: 0 },
      hanok_annex: { label: "강찬 집 별채", src: "assets/sprites/hanok/hanok_annex.webp?v=63.9.1", frames: 1, frameW: 450, frameH: 369, bottomPad: 5 },
      hanok_gate: { label: "강찬 집 대문", src: "assets/sprites/hanok/hanok_gate.webp?v=63.9.1", frames: 1, frameW: 495, frameH: 382, bottomPad: 5 },
      hanok_thatch: { label: "초가집", src: "assets/sprites/hanok/hanok_thatch.webp?v=63.9.1", frames: 1, frameW: 510, frameH: 376, bottomPad: 4 },
      hanok_l: { label: "ㄱ자 한옥", src: "assets/sprites/hanok/hanok_l.webp?v=63.9.1", frames: 1, frameW: 570, frameH: 420, bottomPad: 0 },
      hanok_wallgate: { label: "돌담 중문", src: "assets/sprites/hanok/hanok_wallgate.webp?v=63.9.1", frames: 1, frameW: 480, frameH: 349, bottomPad: 5 }
    };
    const HANOK_CACHE = {};
    // [v63.6] 🧹 건물·한옥 스프라이트는 부팅 프리로드에서 뺐다 (아래 ensureEditorAssets 참고).
    preloadSpriteSet(EFFECT_SPRITES, EFFECT_CACHE);

    // [v32] 시작 화면에서 몹 프레임을 실제 게임 캔버스에 한 번 그려 GPU 텍스처까지 올려 둔다.
    //   이렇게 해 두면 스테이지 진입·몹 리젠 순간 drawImage 스파이크가 사라진다.
    let spriteWarmDone = false;
    function warmupEnemyTextures() {
      if (spriteWarmDone || !ctx) return;
      const baseAlpha = ctx.globalAlpha;
      try {
        ctx.save();
        ctx.globalAlpha = 0.01;
        ctx.imageSmoothingEnabled = false;
        Object.keys(spriteCache).forEach((k) => {
          if (/^(kangchan|saeryeong|folk_)/.test(k)) return;
          const ent = spriteCache[k];
          if (!ent || !ent.ready) return;
          if (ent.frames && ent.frames.length) {
            ent.frames.forEach((f) => { if (f) ctx.drawImage(f, 0, 0, f.width, f.height, 0, 0, 3, 3); });
          } else if (ent.img && EMBEDDED_SPRITES[k]) {
            ctx.drawImage(ent.img, 0, 0, 16, 16, 0, 0, 3, 3);
          }
        });
        ctx.restore();
      } catch (_) {}
      ctx.globalAlpha = baseAlpha;
      spriteWarmDone = true;
      if (typeof window !== "undefined") window.__spriteWarm = true;
    }
    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("load", () => setTimeout(warmupEnemyTextures, 120));
    }
    setTimeout(warmupEnemyTextures, 600);

    // =========================================================================
    // [v30] 마을 맵타일 36종 + 잔해 + 길목 프롭, 탁기 조형물 10종 × 4프레임
    // =========================================================================
    const TILE_ATLAS = {
      tiles: { src: "assets/bg/tiles/tiles.webp?v=63.9.1" },
      debris: { src: "assets/bg/tiles/debris.webp?v=63.9.1" },
      props: { src: "assets/bg/tiles/props.webp?v=63.9.1" },
    };
    const TOTEM_SPRITES = {
      src: "assets/bg/totems.webp?v=63.9.1",     // 4열 × 10행
    };
    // [v57] 마을 광장 돌길 바닥 — 사용자가 보낸 그림(2720×1530)에서 우하단 별 워터마크를
    //   주변 풀·돌 패턴으로 인페인팅해 지우고, 마을 이동 영역 비율(3200×1228)에 맞춰
    //   세로만 잘라(2720×1044) 다시 구운 WebP. 가로/세로 같은 1.176배로 깔린다.
    const TOWN_PLAZA = { plaza: { src: "assets/bg/plaza.webp?v=63.9.1" } };
    // [v60.0] 🏘️ 마을 통 파노라마 — 사용자가 보낸 마을 한 장(2048×683)의 보라 크로마키 하늘만
    //   정밀 누끼(언프리멀티플라이 + 마젠타 스필 제거 → 프린지 0)하고 WebP 알파로 구웠다.
    //   기와·나뭇가지·초롱 불빛·돌바닥이 그대로 살아나고, 하늘 자리로는 밤하늘 원경이 비친다.
    const TOWN_PANO = { pano: { src: "assets/bg/town_pano.webp?v=63.9.1" } };
    // =========================================================================
    // [v62.0] 🏞️ 5단계 필드 파노라마 — 사용자가 보낸 2048×683 밤 풍경 5장.
    //   · 야외 4단계(마을 외곽 → 산 초입 → 산 중간 → 산 정상)는 보라 크로마키 하늘만
    //     정밀 누끼(언프리멀티플라이 + 마젠타 스필 제거)해 두고, 그 자리로 보름달 밤하늘이 비친다.
    //   · 보스전 동굴은 천장·벽·바닥이 한 장이라 누끼 없이 그대로 쓴다.
    //   · 위 200px 는 화면에 절대 안 들어오는 하늘 여백이라 잘라 담았다(화면 맨 윗줄 = 원본 229).
    //   · 세로는 1.2695배(마을과 같은 배율) — 바닥 끝이 화면 하단(576)에 딱 닿는다.
    // =========================================================================
    const FIELD_PANO = {
      out:  { src: "assets/bg/field_out.webp?v=63.9.1" },
      ent:  { src: "assets/bg/field_ent.webp?v=63.9.1" },
      mid:  { src: "assets/bg/field_mid.webp?v=63.9.1" },
      top:  { src: "assets/bg/field_top.webp?v=63.9.1" },
      cave: { src: "assets/bg/field_cave.webp?v=63.9.1" },
      cave2: { src: "assets/bg/field_cave2.webp?v=63.9.1" }
    };
    // [v63.1] 🖌️ 먹물 붓터치 — 콤보 표시 배경(초록 크로마키를 알파로 누끼, 320px WebP)
    const UI_INK = { ink: { src: "assets/ui/ink.webp?v=63.9.1" } };
    const IMG_CACHE = {};
    // [v63.6] 🧹 마을 바닥 타일 아틀라스(tiles·debris·props)도 부팅 프리로드에서 뺐다.
    //   일반 플레이에서는 마을 통 파노라마가 지면을 전부 덮어 이 타일을 한 장도 안 쓴다.
    //   쓰이는 곳은 딱 둘 — 파노라마가 못 떠서 옛 지면을 구울 때(ensureTownGround)와
    //   에디터에서 깐 '타일 프롭'(IMG_CACHE.props). 그 순간에만 아래 ensureTileAtlas 가 받는다.
    function ensureTileAtlas() {
      if (!IMG_CACHE.tiles) preloadSpriteSet(TILE_ATLAS, IMG_CACHE);
      return IMG_CACHE.tiles || null;
    }
    preloadSpriteSet(UI_INK, IMG_CACHE);
    preloadSpriteSet(TOWN_PANO, IMG_CACHE);
    preloadSpriteSet({ totems: TOTEM_SPRITES }, IMG_CACHE);
    // =========================================================================
    // [v63.5] ⚡ 지연 로드 — 부팅 때 한꺼번에 받지 않고 '그 구역에 들어설 때' 한 장만 받는다.
    //   · FIELD_PANO 6장(1.37MB, 디코드 3.77MB×6) — 부팅 프리로드에서 빼고 막에 들어설 때 그 한 장만.
    //   · TOWN_PLAZA(150KB, 디코드 11.4MB) — 마을 통 파노라마가 준비되면 지면 폴백이 필요 없어
    //     아예 요청하지 않는다(미준비·로드 실패 때만 ensureTownGround 가 이 함수로 늦게 받는다).
    //   같은 키를 두 번 요청하지 않는다(IMG_CACHE 에 자리가 생기면 그대로 돌려준다).
    // =========================================================================
    function ensureFieldPano(key) {
      const k = key || (typeof fieldPanoKeyFor === "function" ? fieldPanoKeyFor() : "out");
      if (!FIELD_PANO[k]) return null;
      if (!IMG_CACHE[k]) preloadSpriteSet({ [k]: FIELD_PANO[k] }, IMG_CACHE);
      return IMG_CACHE[k] || null;
    }
    function ensureTownPlaza() {
      if (!IMG_CACHE.plaza) preloadSpriteSet(TOWN_PLAZA, IMG_CACHE);
      return IMG_CACHE.plaza || null;
    }

    // =========================================================================
    // [v39] 자연·개울·길·마을소품 64종 내장 아틀라스 (WebP 0.84MB)
    //   시트 8장(신규 5 + 밤 마을 3)을 칸별로 정밀 크롭 → 흰 배경 투명화 → 아틀라스
    //   ※ 달이 그려진 나무(밤 소나무·밤 고목)는 제외, 바닥 사각 타일은 불투명 유지
    // =========================================================================
    // [v63.6] 🧹 V39 아틀라스(0.84MB · 디코드 10.5MB)는 이제 부팅 프리로드가 아니다.
    //   일반 플레이(props 빈 배열 · 기본 꾸미기 OFF)는 이 그림을 쓰지 않고,
    //   에디터를 열 때나 저장된 직접 배치(customMaps)가 있는 구역에 들어설 때만 필요하다.
    //   → ensureEditorAssets() 가 그 순간에 1회 받는다.
    const V39_ATLAS_W = 1024, V39_ATLAS_H = 2560;
    const V39_ATLAS = { src: "assets/atlas/v39_atlas.webp?v=63.9.1" };
    const V39_META = {
      bridge_front: { label: "정면 나무다리", cat: "creek", tile: false, w: 190, h: 108, ax: 806, ay: 2327 },
      wall_tile_front: { label: "정면 기와 돌담", cat: "village", tile: false, w: 190, h: 117, ax: 614, ay: 2327 },
      fence_talisman: { label: "부적 울타리", cat: "village", tile: false, w: 190, h: 121, ax: 2, ay: 2327 },
      bench_front: { label: "평상", cat: "village", tile: false, w: 190, h: 83, ax: 598, ay: 2450 },
      jangdok_front: { label: "장독대", cat: "village", tile: false, w: 190, h: 120, ax: 194, ay: 2327 },
      well_front: { label: "우물", cat: "village", tile: false, w: 186, h: 190, ax: 592, ay: 1604 },
      straw_cart_front: { label: "짚단 수레", cat: "village", tile: false, w: 190, h: 105, ax: 2, ay: 2450 },
      signpost_front: { label: "이정표", cat: "village", tile: false, w: 71, h: 170, ax: 194, ay: 1990 },
      stone_lamp_front: { label: "석등", cat: "village", tile: false, w: 73, h: 170, ax: 267, ay: 1990,
        lights: [{ x: 0.5, y: 0.35, r: 0.42, c: "warm", a: 0.46 }] },
      pine: { label: "소나무", cat: "nature", tile: false, w: 198, h: 220, ax: 2, ay: 543 },
      willow: { label: "버드나무", cat: "nature", tile: false, w: 188, h: 220, ax: 202, ay: 543 },
      cherry_night: { label: "밤 벚꽃나무", cat: "nature", tile: false, w: 205, h: 220, ax: 392, ay: 543 },
      maple_night: { label: "밤 단풍나무", cat: "nature", tile: false, w: 213, h: 220, ax: 599, ay: 543 },
      snow_pine: { label: "설송", cat: "nature", tile: false, w: 178, h: 220, ax: 814, ay: 543 },
      rock_pampas: { label: "억새 절벽 바위", cat: "nature", tile: false, w: 182, h: 220, ax: 2, ay: 765 },
      creek_h: { label: "가로 개울", cat: "creek", tile: false, w: 200, h: 93, ax: 194, ay: 2450 },
      creek_step_v: { label: "세로 징검다리 개울", cat: "creek", tile: false, w: 174, h: 200, ax: 231, ay: 1207 },
      creek_h2: { label: "가로 개울(연장)", cat: "creek", tile: false, w: 226, h: 118, ax: 386, ay: 2327 },
      creek_v: { label: "세로 개울", cat: "creek", tile: false, w: 109, h: 285, ax: 355, ay: 2 },
      creek_corner_l: { label: "좌하 굽이 개울", cat: "creek", tile: false, w: 206, h: 217, ax: 196, ay: 987 },
      creek_corner_r: { label: "우하 굽이 개울", cat: "creek", tile: false, w: 192, h: 218, ax: 2, ay: 987 },
      creek_t: { label: "T자 개울", cat: "creek", tile: false, w: 227, h: 260, ax: 687, ay: 2 },
      creek_bridge_v: { label: "세로 개울 나무다리", cat: "creek", tile: false, w: 160, h: 288, ax: 193, ay: 2 },
      waterfall: { label: "바위 폭포", cat: "creek", tile: false, w: 189, h: 291, ax: 2, ay: 2 },
      lotus_pond: { label: "연꽃 연못", cat: "creek", tile: false, w: 219, h: 281, ax: 466, ay: 2 },
      road_h: { label: "가로 흙길", cat: "road", tile: true, w: 192, h: 192, ax: 407, ay: 1207 },
      road_v: { label: "세로 흙길", cat: "road", tile: true, w: 192, h: 192, ax: 601, ay: 1207 },
      road_corner: { label: "꺾임 흙길", cat: "road", tile: true, w: 192, h: 192, ax: 795, ay: 1207 },
      road_t: { label: "T자 흙길", cat: "road", tile: true, w: 192, h: 192, ax: 2, ay: 1410 },
      road_cross: { label: "십자 흙길", cat: "road", tile: true, w: 192, h: 192, ax: 196, ay: 1410 },
      stone_path: { label: "돌 판석길", cat: "road", tile: true, w: 192, h: 192, ax: 390, ay: 1410 },
      night_grass_tile: { label: "밤 풀밭 타일", cat: "road", tile: true, w: 192, h: 192, ax: 584, ay: 1410 },
      night_gravel_tile: { label: "밤 자갈 흙바닥", cat: "road", tile: true, w: 192, h: 192, ax: 778, ay: 1410 },
      bamboo_grove: { label: "대나무 숲", cat: "nature", tile: false, w: 182, h: 220, ax: 186, ay: 765 },
      log_bridge: { label: "이끼 통나무 다리", cat: "creek", tile: false, w: 200, h: 84, ax: 396, ay: 2450 },
      seonghwang: { label: "성황당 돌무더기", cat: "nature", tile: false, w: 200, h: 180, ax: 580, ay: 1798 },
      old_tree: { label: "고목", cat: "nature", tile: false, w: 219, h: 220, ax: 370, ay: 765 },
      shrub: { label: "관목 풀숲", cat: "nature", tile: false, w: 180, h: 140, ax: 588, ay: 2163 },
      silver_grass: { label: "억새풀", cat: "nature", tile: false, w: 180, h: 166, ax: 673, ay: 1990 },
      mountain_rock: { label: "산길 바위", cat: "nature", tile: false, w: 200, h: 162, ax: 2, ay: 2163 },
      palisade: { label: "목책", cat: "village", tile: false, w: 190, h: 126, ax: 770, ay: 2163 },
      bridge_night: { label: "밤 나무다리", cat: "creek", tile: false, w: 190, h: 186, ax: 165, ay: 1798 },
      wall_night: { label: "밤 기와 돌담", cat: "village", tile: false, w: 190, h: 170, ax: 342, ay: 1990 },
      fence_night: { label: "밤 울타리", cat: "village", tile: false, w: 190, h: 190, ax: 780, ay: 1604 },
      bench_night: { label: "밤 평상", cat: "village", tile: false, w: 190, h: 153, ax: 204, ay: 2163 },
      jangdok_night: { label: "밤 장독대", cat: "village", tile: false, w: 190, h: 171, ax: 2, ay: 1990 },
      well_night: { label: "밤 우물", cat: "village", tile: false, w: 161, h: 190, ax: 2, ay: 1798 },
      cart_night: { label: "밤 수레", cat: "village", tile: false, w: 190, h: 153, ax: 396, ay: 2163 },
      signpost_night: { label: "밤 이정표", cat: "village", tile: false, w: 71, h: 170, ax: 534, ay: 1990 },
      lantern_night: { label: "밤 석등", cat: "village", tile: false, w: 64, h: 170, ax: 607, ay: 1990,
        lights: [{ x: 0.5, y: 0.35, r: 0.42, c: "warm", a: 0.46 }] },
      willow_night: { label: "밤 버드나무", cat: "nature", tile: false, w: 168, h: 220, ax: 591, ay: 765 },
      rock_moss_night: { label: "밤 이끼 바위", cat: "nature", tile: false, w: 200, h: 191, ax: 390, ay: 1604 },
      reed_night: { label: "밤 갈대·풀숲", cat: "nature", tile: false, w: 180, h: 173, ax: 782, ay: 1798 },
      night_lawn_tile: { label: "밤 풀밭(사각)", cat: "road", tile: true, w: 192, h: 192, ax: 2, ay: 1604 },
      night_dirt_tile: { label: "밤 흙길(사각)", cat: "road", tile: true, w: 192, h: 192, ax: 196, ay: 1604 },
      creek_h_night: { label: "밤 가로 개울", cat: "creek", tile: false, w: 221, h: 182, ax: 357, ay: 1798 },
      creek_bend_night: { label: "밤 굽이 개울", cat: "creek", tile: false, w: 215, h: 237, ax: 461, ay: 295 },
      creek_diag_night: { label: "밤 대각선 개울", cat: "creek", tile: false, w: 219, h: 231, ax: 678, ay: 295 },
      creek_step_night: { label: "밤 징검다리 개울", cat: "creek", tile: false, w: 230, h: 208, ax: 637, ay: 987 },
      lotus_pond_night: { label: "밤 연꽃 연못", cat: "creek", tile: false, w: 231, h: 211, ax: 404, ay: 987 },
      waterfall_night: { label: "밤 바위 폭포", cat: "creek", tile: false, w: 222, h: 241, ax: 237, ay: 295 },
      dock_night: { label: "밤 나루터", cat: "creek", tile: false, w: 219, h: 219, ax: 761, ay: 765 },
      firefly_water_night: { label: "밤 반딧불이 물가", cat: "creek", tile: false, w: 227, h: 201, ax: 2, ay: 1207 },
      night_creek_tile: { label: "밤 개울(사각)", cat: "creek", tile: true, w: 233, h: 246, ax: 2, ay: 295 }
    };
    // [v63.6] ↓ 여기서는 부팅 프리로드를 하지 않는다 (ensureEditorAssets 가 필요할 때 1회)
    // =========================================================================
    // [v58] 한옥·돌담·장승·대장간·훈련소·관아 38종 내장 아틀라스 (WebP 0.59MB)
    //   시트 8장(마젠타 크로마키 6 + 회색 배경 2)을 칸별로 정밀 누끼 → 알파 bbox 크롭
    //   → 건물·소품 모두 캐릭터용 그림자를 넣지 않고 '그림 맨 아래 = 땅에 닿는 발밑'
    //     이 되도록 아래 여백(bottomPad)을 0으로 맞췄다
    //   → 같은 배율(최대 0.42)로 줄여 1024 폭 아틀라스에 선반 패킹 (팔레트 썸네일 = 같은 그림)
    // =========================================================================
    const V58_ATLAS_W = 1024, V58_ATLAS_H = 2332;
    const V58_ATLAS = { src: "assets/atlas/v58_atlas.webp?v=63.9.1" };
    const V58_META = {
      tavern_l: { label: "주막(좌향)", cat: "hanok", tile: false, w: 461, h: 330, ax: 4, ay: 4, sheet: "v58",
        lights: [{ x: 0.875, y: 0.44, r: 0.3, c: "red", a: 0.44 }, { x: 0.145, y: 0.8, r: 0.42, c: "fire", a: 0.44 }] },
      tavern_r: { label: "주막(우향)", cat: "hanok", tile: false, w: 462, h: 330, ax: 469, ay: 4, sheet: "v58",
        lights: [{ x: 0.115, y: 0.44, r: 0.3, c: "red", a: 0.44 }, { x: 0.855, y: 0.8, r: 0.42, c: "fire", a: 0.5 }] },
      clinic_l: { label: "약방(좌향)", cat: "hanok", tile: false, w: 446, h: 330, ax: 4, ay: 338, sheet: "v58" },
      clinic_r: { label: "약방(우향)", cat: "hanok", tile: false, w: 423, h: 330, ax: 454, ay: 338, sheet: "v58" },
      hanok_long: { label: "긴 한옥 본채", cat: "hanok", tile: false, w: 457, h: 312, ax: 4, ay: 672, sheet: "v58" },
      hanok_l2: { label: "ㄱ자 한옥", cat: "hanok", tile: false, w: 447, h: 280, ax: 465, ay: 672, sheet: "v58" },
      hanok_shop: { label: "한옥 점포", cat: "hanok", tile: false, w: 348, h: 262, ax: 93, ay: 1266, sheet: "v58" },
      hanok_gate2: { label: "한옥 대문채", cat: "hanok", tile: false, w: 282, h: 253, ax: 445, ay: 1266, sheet: "v58" },
      smithy_l: { label: "대장간(좌향)", cat: "public", tile: false, w: 268, h: 231, ax: 731, ay: 1266, sheet: "v58",
        lights: [{ x: 0.68, y: 0.53, r: 0.4, c: "fire", a: 0.5 }] },
      smithy_f: { label: "대장간(정면)", cat: "public", tile: false, w: 257, h: 203, ax: 531, ay: 1539, sheet: "v58",
        lights: [{ x: 0.72, y: 0.62, r: 0.4, c: "fire", a: 0.5 }] },
      smithy_r: { label: "대장간(우향)", cat: "public", tile: false, w: 270, h: 230, ax: 4, ay: 1539, sheet: "v58",
        lights: [{ x: 0.22, y: 0.55, r: 0.4, c: "fire", a: 0.5 }] },
      train_l: { label: "훈련소(좌향)", cat: "public", tile: false, w: 258, h: 194, ax: 509, ay: 1773, sheet: "v58" },
      train_f: { label: "훈련소(정면)", cat: "public", tile: false, w: 247, h: 178, ax: 4, ay: 1978, sheet: "v58" },
      train_r: { label: "훈련소(우향)", cat: "public", tile: false, w: 248, h: 200, ax: 257, ay: 1773, sheet: "v58" },
      office_l: { label: "관아(좌향)", cat: "public", tile: false, w: 249, h: 201, ax: 4, ay: 1773, sheet: "v58",
        lights: [{ x: 0.855, y: 0.42, r: 0.26, c: "red", a: 0.4 }] },
      office_f: { label: "관아(정면)", cat: "public", tile: false, w: 241, h: 180, ax: 771, ay: 1773, sheet: "v58" },
      office_r: { label: "관아(우향)", cat: "public", tile: false, w: 249, h: 204, ax: 278, ay: 1539, sheet: "v58" },
      wall_h: { label: "담장 가로", cat: "wall", tile: false, w: 176, h: 107, ax: 666, ay: 2160, sheet: "v58" },
      wall_v: { label: "담장 세로", cat: "wall", tile: false, w: 61, h: 178, ax: 255, ay: 1978, sheet: "v58" },
      wall_diag_r: { label: "담장 대각↗", cat: "wall", tile: false, w: 164, h: 177, ax: 320, ay: 1978, sheet: "v58" },
      wall_diag_l: { label: "담장 대각↖", cat: "wall", tile: false, w: 164, h: 177, ax: 488, ay: 1978, sheet: "v58" },
      wall_c_rd: { label: "모서리 우하", cat: "wall", tile: false, w: 168, h: 165, ax: 234, ay: 2160, sheet: "v58" },
      wall_c_ld: { label: "모서리 좌하", cat: "wall", tile: false, w: 167, h: 165, ax: 406, ay: 2160, sheet: "v58" },
      wall_c_ru: { label: "모서리 우상", cat: "wall", tile: false, w: 157, h: 170, ax: 656, ay: 1978, sheet: "v58" },
      wall_c_lu: { label: "모서리 좌상", cat: "wall", tile: false, w: 157, h: 170, ax: 817, ay: 1978, sheet: "v58" },
      wall_post: { label: "담장 기둥", cat: "wall", tile: false, w: 85, h: 147, ax: 577, ay: 2160, sheet: "v58" },
      wall_gate: { label: "담장 대문", cat: "wall", tile: false, w: 226, h: 167, ax: 4, ay: 2160, sheet: "v58" },
      wall_low: { label: "낮은 담장", cat: "wall", tile: false, w: 128, h: 106, ax: 846, ay: 2160, sheet: "v58" },
      jang_a1: { label: "대장군 정면", cat: "wall", tile: false, w: 132, h: 271, ax: 529, ay: 988, sheet: "v58" },
      jang_a2: { label: "대장군 정면(좌)", cat: "wall", tile: false, w: 119, h: 274, ax: 4, ay: 988, sheet: "v58" },
      jang_a3: { label: "대장군 정면(우)", cat: "wall", tile: false, w: 120, h: 274, ax: 127, ay: 988, sheet: "v58" },
      jang_a4: { label: "대장군 옆모습", cat: "wall", tile: false, w: 88, h: 272, ax: 437, ay: 988, sheet: "v58" },
      jang_a5: { label: "대장군 뒷모습", cat: "wall", tile: false, w: 132, h: 271, ax: 665, ay: 988, sheet: "v58" },
      jang_b1: { label: "하장군 정면", cat: "wall", tile: false, w: 93, h: 270, ax: 801, ay: 988, sheet: "v58" },
      jang_b2: { label: "하장군 정면(좌)", cat: "wall", tile: false, w: 89, h: 273, ax: 251, ay: 988, sheet: "v58" },
      jang_b3: { label: "하장군 정면(우)", cat: "wall", tile: false, w: 89, h: 273, ax: 344, ay: 988, sheet: "v58" },
      jang_b4: { label: "하장군 옆모습", cat: "wall", tile: false, w: 85, h: 269, ax: 4, ay: 1266, sheet: "v58" },
      jang_b5: { label: "하장군 뒷모습", cat: "wall", tile: false, w: 93, h: 270, ax: 898, ay: 988, sheet: "v58" },
      // ── 광원 전용 소품 (그림 없이 빛만 — 에디터가 닫히면 빛만 은은하게 남는다) ──
      light_lantern: { label: "🏮 초롱 불빛", cat: "light", tile: false, lightOnly: true, icon: "🏮", w: 150, h: 150,
        lights: [{ x: 0.5, y: 0.5, r: 0.92, c: "red", a: 0.52 }, { x: 0.5, y: 0.5, r: 0.36, c: "warm", a: 0.42 }] },
      light_campfire: { label: "🔥 화톳불 빛", cat: "light", tile: false, lightOnly: true, icon: "🔥", w: 190, h: 190,
        lights: [{ x: 0.5, y: 0.5, r: 0.95, c: "fire", a: 0.54 }, { x: 0.5, y: 0.5, r: 0.44, c: "warm", a: 0.46 }] },
      light_ghost: { label: "💙 도깨비불", cat: "light", tile: false, lightOnly: true, icon: "💙", w: 160, h: 160,
        lights: [{ x: 0.5, y: 0.5, r: 0.9, c: "blue", a: 0.52 }, { x: 0.5, y: 0.5, r: 0.34, c: "ghost", a: 0.40 }] }
    };
    // [v63.6] ↓ 여기서는 부팅 프리로드를 하지 않는다 (ensureEditorAssets 가 필요할 때 1회)
    // ＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝
    // [v63.6] 🛠️ 에디터·구건물 에셋 지연 로드 (부팅 메모리 −약 28MB)
    //   전수 확인 결과 일반 플레이에서는 아래 네 벌을 쓰지 않는다:
    //   · V39_ATLAS(64종 자연·길·마을소품) / V58_ATLAS(38종 한옥·돌담·장승)
    //     → drawCustomMapLayer·drawDecorItem 이 쓰지만, enterZone 이 props=[] 로 비우고
    //       buildZoneDecor 는 필드 파노라마가 있으면 즉시 return 하므로 배치가 빈 채로 돈다.
    //   · BUILDING_SPRITES(폐허 건물 8채) / HANOK_SPRITES(한옥 6채) → drawProp 의 p.sprite 분기 전용
    //   예외: 사용자가 에디터로 직접 깐 배치(customMaps, localStorage)는 일반 플레이에도 그대로 보여야
    //   한다 — 그 구역에 들어설 때(zoneCustom.length > 0) refreshZoneCustom 이 이 함수를 부른다.
    //   → 일반 플레이 에셋은 깨지지 않고, 배치가 없는 대부분의 유저는 한 장도 받지 않는다.
    // ＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝
    function ensureEditorAssets() {
      if (!IMG_CACHE.v39) preloadSpriteSet({ v39: V39_ATLAS }, IMG_CACHE);
      if (!IMG_CACHE.v58) preloadSpriteSet({ v58: V58_ATLAS }, IMG_CACHE);
      if (!Object.keys(BUILDING_CACHE).length) preloadSpriteSet(BUILDING_SPRITES, BUILDING_CACHE);
      if (!Object.keys(HANOK_CACHE).length) preloadSpriteSet(HANOK_SPRITES, HANOK_CACHE);
      return { v39: !!(IMG_CACHE.v39 && IMG_CACHE.v39.ready), v58: !!(IMG_CACHE.v58 && IMG_CACHE.v58.ready) };
    }
    // ＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝
    // [v63.6] 🎬 막 전환 암전 — 지연 로드한 배경이 도착하기 전, 폴백 바닥·야외 하늘이
    //   한 프레임 "팝" 하고 비치던 것을 막는다. 구역이 바뀌면 암전으로 덮고,
    //   대상 배경이 준비되면(또는 2.6초 타임아웃 — 무한 암전 방지) 0.42초 동안 걷어 올린다.
    //   암전 중에도 그리기는 계속 돌기 때문에 ensureFieldPano 의 지연 로드가 바로 시작된다.
    // ＝＝＝＝＝＝＝＝＝＝＝＝＝════════════════════════════════════════════
    const ZONE_FADE = { phase: "none", a: 0, key: null, wait: 0, out: 0, timeout: 2.6, dur: 0.42, held: 0 };
    function zonePanoReady(key) {
      if (!key) return true;
      const e = IMG_CACHE[key];
      return !!(e && e.ready && e.img);
    }
    function zoneFadeTo(key) {
      ZONE_FADE.key = key || null;
      ZONE_FADE.phase = "hold";
      ZONE_FADE.a = 1;
      ZONE_FADE.wait = 0;
      ZONE_FADE.out = 0;
      ZONE_FADE.held = 0;
      return ZONE_FADE;
    }
    function zoneFadeTick(dt) {
      if (ZONE_FADE.phase === "none") return;
      if (ZONE_FADE.phase === "hold") {
        ZONE_FADE.wait += dt;
        const e = ZONE_FADE.key ? IMG_CACHE[ZONE_FADE.key] : null;
        const err = !!(e && e.error);
        if (zonePanoReady(ZONE_FADE.key) || err || ZONE_FADE.wait >= ZONE_FADE.timeout) {
          ZONE_FADE.phase = "out";
          ZONE_FADE.out = 0;
          ZONE_FADE.held = +ZONE_FADE.wait.toFixed(2);
          prefetchNextFieldPano();     // 암전이 끝난 뒤 인접 다음 막 배경 1장만 미리 받는다
        }
        return;
      }
      ZONE_FADE.out += dt;
      const k = Math.min(1, ZONE_FADE.out / ZONE_FADE.dur);
      ZONE_FADE.a = 1 - k;
      if (k >= 1) { ZONE_FADE.phase = "none"; ZONE_FADE.a = 0; }
    }
    function drawZoneFade() {
      if (ZONE_FADE.phase === "none" || ZONE_FADE.a <= 0) return;
      ctx.save();
      ctx.globalAlpha = ZONE_FADE.a;
      ctx.fillStyle = "#07080d";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    // 구역을 옮길 때마다 '바로 이어지는 다음 막' 파노라마 한 장만 미리 받는다 (전체 일괄 프리로드 금지).
    //   다음 막 계산은 world.js 의 doStageTotal·fieldPanoKeyFor 를 그대로 쓴다(둘 다 실행 시점에 존재).
    function prefetchNextFieldPano() {
      if (typeof state === "undefined" || !state || state.zoneType !== "stage") return null;
      const nextSt = (state.stageIndex | 0) + 1;
      if (nextSt >= doStageTotal(state.doIndex)) return null;
      const k = fieldPanoKeyFor(nextSt);
      if (!k || k === fieldPanoKeyFor()) return null;
      if (!IMG_CACHE[k]) ensureFieldPano(k);
      return k;
    }
    // ── [v58] 불빛 광원 ───────────────────────────────────────────────────
    //   성능 규칙: 매 프레임 radialGradient를 만들지 않는다.
    //   색깔별 광원 스탬프(192×192)를 처음 한 번만 오프스크린 캔버스에 구워 두고,
    //   'lighter' 합성으로 drawImage 만 한다 (알파는 sin 으로 미세하게 일렁인다).
    const V58_LIGHT_COLORS = {
      warm: [255, 205, 128], red: [255, 104, 76], fire: [255, 152, 62],
      blue: [118, 205, 255], ghost: [120, 255, 218], white: [255, 246, 224]
    };
    const V58_LIGHT_STAMPS = {};
    function v58LightStamp(key) {
      if (V58_LIGHT_STAMPS[key]) return V58_LIGHT_STAMPS[key];
      const col = V58_LIGHT_COLORS[key] || V58_LIGHT_COLORS.warm;
      let c = null;
      try {
        c = document.createElement("canvas");
        c.width = 192; c.height = 192;
        c.__key = "v58light_" + key;
        const g = c.getContext("2d");
        if (!g) return null;
        const grd = g.createRadialGradient(96, 96, 0, 96, 96, 96);
        grd.addColorStop(0.00, "rgba(" + col[0] + "," + col[1] + "," + col[2] + ",0.96)");
        grd.addColorStop(0.20, "rgba(" + col[0] + "," + col[1] + "," + col[2] + ",0.58)");
        grd.addColorStop(0.52, "rgba(" + col[0] + "," + col[1] + "," + col[2] + ",0.22)");
        grd.addColorStop(1.00, "rgba(" + col[0] + "," + col[1] + "," + col[2] + ",0)");
        g.fillStyle = grd;
        g.fillRect(0, 0, 192, 192);
      } catch (e) { return null; }
      V58_LIGHT_STAMPS[key] = c;
      return c;
    }
    function v58LightPhase(it) {
      const s = (it && (it.id || it.key)) || "x";
      let h = 0;
      for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
      return (Math.abs(h) % 628) / 100;
    }
    // 광원 하나를 그린다 — 좌표는 이미 월드 좌표
    function v58BlitLight(wx, wy, rad, colKey, baseA, phase, ax, ay) {
      const stamp = v58LightStamp(colKey || "warm");
      if (!stamp) return false;
      const t = state.animTime;
      const fl = 0.84 + 0.13 * Math.sin(t * 4.7 + phase) + 0.05 * Math.sin(t * 11.9 + phase * 1.7);
      const a = Math.max(0, Math.min(1, (baseA == null ? 0.55 : baseA) * fl));
      const r = rad * (0.97 + 0.03 * Math.sin(t * 3.1 + phase));
      const rx = r * (ax || 1), ry = r * (ay || 1);
      const a0 = ctx.globalAlpha;
      ctx.globalAlpha = a;
      ctx.drawImage(stamp, Math.round(wx - rx), Math.round(wy - ry), Math.round(rx * 2), Math.round(ry * 2));
      ctx.globalAlpha = a0;
      return true;
    }
    // 배치된 소품/건물의 광원 + 광원 전용 소품을 한 번에 — 화면 밖은 건너뛴다
    function drawV58Lights() {
      if (!zoneCustom.length) return;
      let n = 0;
      const t = state.animTime;
      const prevOp = ctx.globalCompositeOperation;
      const prevA = ctx.globalAlpha;
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < zoneCustom.length; i++) {
        const it = zoneCustom[i];
        const def = v39Def(it.key);
        if (!def || !def.lights || !def.lights.length) continue;
        if (it.x < state.cameraX - 520 || it.x > state.cameraX + canvas.width + 520) continue;
        const s = it.s || 1;
        const w = (def.w || 100) * s, h = (def.h || 100) * s;
        const sy = v39SortY(it);
        const rot = v46RotOf(it) * Math.PI / 180;
        const flip = v46FlipOf(it);
        const ph0 = v58LightPhase(it);
        for (let k = 0; k < def.lights.length; k++) {
          const L = def.lights[k];
          let px = (L.x - 0.5) * w;
          let py = (L.y - 1) * h;
          if (flip) px = -px;
          let lx = px, ly = py;
          if (rot) {
            const cs = Math.cos(rot), sn = Math.sin(rot);
            lx = px * cs - py * sn;
            ly = px * sn + py * cs;
          }
          const rad = Math.max(22, (L.r == null ? 0.3 : L.r) * h);
          // 광원 전용 소품은 바닥에 깔리는 타원(가로로 넓고 세로로 얇게) — '바닥면 광원'
          const wide = def.lightOnly ? 1.3 : 1, tall = def.lightOnly ? 0.68 : 1;
          if (v58BlitLight(it.x + lx, sy + ly, rad, L.c, L.a, ph0 + k * 2.1, wide, tall)) n++;
        }
      }
      ctx.globalAlpha = prevA;
      ctx.globalCompositeOperation = prevOp;
      if (typeof window !== "undefined") window.__v58LightDraws = (window.__v58LightDraws || 0) + n;
      return n;
    }
    // 에디터에서만 보이는 광원 표식 (플레이 화면에서는 숨긴다)
    function drawV58LightMarkers() {
      if (!editorState.on) return;
      for (let i = 0; i < zoneCustom.length; i++) {
        const it = zoneCustom[i];
        const def = v39Def(it.key);
        if (!def || !def.lightOnly) continue;
        if (it.x < state.cameraX - 200 || it.x > state.cameraX + canvas.width + 200) continue;
        const s = it.s || 1;
        const r = Math.max(16, (def.w || 120) * s * 0.36);
        const selected = editorState.sel === it;
        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.strokeStyle = selected ? "#fbbf24" : "rgba(125,211,252,0.75)";
        ctx.lineWidth = selected ? 2.5 : 1.6;
        if (ctx.setLineDash) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        if (ctx.setLineDash) ctx.setLineDash([]);
        ctx.font = "bold 15px 'Malgun Gothic', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#e0f2fe";
        ctx.fillText(def.icon || "🏮", 0, 6);
        ctx.restore();
      }
    }

    // =========================================================================
    // [v58] 맵 에디터 전용 자유이동 조이스틱
    //   📷 화면 이동 — 조이스틱으로 카메라만 움직인다. 맵을 드래그해도 바닥 장식이
    //      집히지 않는다(드래그=화면, 톡=선택). 실수로 장식이 딸려가는 일이 없어진다.
    //   🎯 선택물 이동 — 골라 둔 건물·돌담·장승·광원을 조이스틱으로 부드럽게 미세 이동.
    //      y가 바뀌면 정렬(sortY)도 같이 따라온다.
    // =========================================================================
