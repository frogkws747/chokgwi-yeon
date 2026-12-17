/* =========================================================================
 * 착귀갑사-연  js/update.js
 * 게임 상태 갱신 1스텝(update) — 적 AI·충돌·이벤트 진행
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (2개) ---
   lastTime, update
   ------------------------------------ */
    let lastTime = performance.now();

    function update(dt) {
      if (pfOn) { justPressed = {}; return; }   // [v41] 프롤로그 컷신 중에는 세계를 멈춘다
      // [v37] 🎒 인벤토리를 보는 동안에는 전투를 멈춘다
      if (document.getElementById("gear-modal").classList.contains("open")) return;
      state.animTime += dt;
      vfxTick(dt);   // [v63.10] 검궤·참격선·스파크·카메라 펀치·적 피격 플래시 (히트스톱 중에도 흐른다)
      if (editorState.on) return;            // [v39] 맵 에디터 중에는 세계를 멈춘다
      if (state.bannerTimer > 0) { state.bannerTimer -= dt; if (state.bannerTimer <= 0) state.bannerPortrait = null; }
      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 36);
      if (state.comboTimer > 0) {
        state.comboTimer -= dt;
        if (state.comboTimer <= 0) state.comboHits = 0;
      }
      if (state.hudDirty) {
        state.hudDirty = false;
        updateHud();
      }
      // [v38] 구슬 HUD 실시간 채움 · 미니맵 · 4초 주기 자동 저장
      if (orbShown.hp !== state.hp || orbShown.sp !== state.spGauge) updateOrbHud();
      tickMinimap(dt);
      saveAccum += dt;
      if (saveAccum >= 4) {
        saveAccum = 0;
        if (state.mode === "playing") saveGame();
      }
      if (state.lightPillar) {
        state.lightPillar.x = player.x;
        state.lightPillar.y = player.y;
        state.lightPillar.timer -= dt;
        if (state.lightPillar.timer <= 0) state.lightPillar = null;
      }

      if (state.hitstop > 0) { state.hitstop -= dt; justPressed = {}; return; }
      if (state.mode !== "playing") { justPressed = {}; return; }
      // [v46] 필드 이벤트 처치 후 대사 — 다른 컷신이 끝난 뒤 한 번만 띄운다
      if (tickEventTalk(dt)) { justPressed = {}; return; }

      updateYigiSwords(dt);   // [v42] 이기어검술 검 6자루 — 소환·호밍·명중·소멸

      const modalOpen = mapModal.classList.contains("open") ||
                        document.getElementById("skill-modal").classList.contains("open") ||
                        document.getElementById("shop-modal").classList.contains("open");
      if (modalOpen) { justPressed = {}; return; }

      // [v34] 넘어진 동안에는 어떤 입력도 먹지 않는다 (기상 모션 우선)
      if (player.knockdownTimer <= 0 && !(player.castTimer > 0)) {   // [v42] 시전 중에는 스킬·점프·교대 입력도 잠근다
        // [v25] 공격 키는 keydown에서 모으기 시작하고 keyup에서 판정하므로 여기서 바로 때리지 않는다
        // [v63.10.3] PC 키 배정 — Q 스킬1 · W 스킬2 · E 회피 · R 이기어검 · T 특수(다리걸기/반격)
        if (justPressed["KeyQ"]) castComboSlot(0);
        if (justPressed["KeyW"]) castComboSlot(1);
        if (justPressed["KeyE"]) startDodge();
        if (justPressed["KeyR"]) castYiGiSword();   // [v42] 이기어검술 (강찬 전용)
        if (justPressed["KeyT"]) pressHeavyOrSpecial();
        if (justPressed["ShiftLeft"] || justPressed["Tab"]) tagSwitch();
        // [v63.10.3] 점프는 Ctrl — Space 는 공격/차지로 돌아갔다
        if ((justPressed["ControlLeft"] || justPressed["ControlRight"]) && player.z === 0) { player.vz = TUNING.jumpVel; player.moveVx = 0; player.moveVy = 0; player.moveStopRate = 0; SFX.playSlash(310, 0.08); }   // [v63.9] 점프 전환 시 잔여 감속 캔슬
        // [v63.10.3] 상호작용은 F 또는 Enter (대사 넘기기 Enter 와는 모드로 구분된다)
        if ((justPressed["KeyF"] || justPressed["Enter"] || justPressed["NumpadEnter"]) && state.nearbyInteract) state.nearbyInteract.action();
      }

      if (player.isCharging) player.chargeTime = Math.min(3, player.chargeTime + dt);   // [v25] 기 모으기
      if (player.comboWindow > 0) player.comboWindow -= dt;
      if (player.invulnTimer > 0) player.invulnTimer -= dt;
      if (player.hurtTimer > 0) player.hurtTimer -= dt;
      if (player.knockdownCd > 0) player.knockdownCd = Math.max(0, player.knockdownCd - dt);
      if (player.knockdownTimer > 0) {
        player.knockdownTimer = Math.max(0, player.knockdownTimer - dt);
        player.knockVx *= Math.pow(0.02, dt);
        if (player.knockdownTimer <= 0) player.invulnTimer = Math.max(player.invulnTimer, 0.55);
      }
      if (player.dashTime > 0) {
        player.dashTime = Math.max(0, player.dashTime - dt);
        const preDashX = player.x, preDashY = player.y;
        player.x += player.dashVx * dt;
        // [v63.10.1] 박치기·다리걸기 돌진도 걷기와 같은 보정을 탄다 — 물·계곡·절벽·진입 불가 박스를 넘지 않는다
        fieldStepClamp(preDashX, preDashY);
        player.dashVx *= Math.pow(0.05, dt);
      }
      // [v63.1] 🌀 회피 — 앞으로 미끄러지며 잔상을 남긴다 (걷기와 같은 필드 경계 규칙)
      if (player.dodgeCd > 0) player.dodgeCd = Math.max(0, player.dodgeCd - dt);
      if (player.dodgeTimer > 0) {
        player.dodgeTimer = Math.max(0, player.dodgeTimer - dt);
        const preX = player.x, preY = player.y;
        player.x += player.dodgeVx * dt;
        player.x = Math.max(70, Math.min(zoneW() - 70, player.x));
        fieldStepClamp(preX, preY);
        player.dodgeVx *= Math.pow(0.03, dt);
        // [v63.2] 잔상은 회피 시트(kc_dodge/sr_dodge)의 '지금 컷'을 그대로 남긴다.
        //   v63.1 은 frame 키를 쓰고 char 에 기본 시트를 넣어, 그리는 쪽(frameIdx)이
        //   값을 못 읽고 기본 시트 50번(쓰러진 컷)을 55% 알파로 그렸다.
        if (state.animTime - (player.dodgeGhostAt || 0) > 0.045) {
          player.dodgeGhostAt = state.animTime;
          if (player.afterimages.length > 14) player.afterimages.shift();
          player.afterimages.push({ x: player.x, y: player.y, z: player.z, facing: player.facing,
            alpha: 0.75, decay: 2.2, ink: true,
            sheet: (state.activeChar === "kangchan") ? "kc_dodge" : "sr_dodge",
            frameIdx: dodgeFrameIdx() });
        }
      }
      if (player.counterStanceTimer > 0) player.counterStanceTimer -= dt;
      if (player.skillActiveTimer > 0) player.skillActiveTimer = Math.max(0, player.skillActiveTimer - dt);
      // [v36] 반격 태세·섬광·쿨다운·커맨드 히스토리·달리기 먼지
      if (player.parryTimer > 0) player.parryTimer = Math.max(0, player.parryTimer - dt);
      if (player.parryFlashTimer > 0) player.parryFlashTimer = Math.max(0, player.parryFlashTimer - dt);
      if (player.parryCd > 0) player.parryCd = Math.max(0, player.parryCd - dt);
      if (player.cmdCd) { for (const ck in player.cmdCd) if (player.cmdCd[ck] > 0) player.cmdCd[ck] = Math.max(0, player.cmdCd[ck] - dt); }
      if (cmdLog.length) {
        const cut = state.animTime - CMD_WINDOW * 4;
        while (cmdLog.length && cmdLog[0].t < cut) cmdLog.shift();
      }
      updateRunDust(dt);

      for (let i = player.afterimages.length - 1; i >= 0; i--) {
        player.afterimages[i].alpha -= dt * (player.afterimages[i].decay || 2.6);   // [v63.2] 회피 잔상은 2.2
        if (player.afterimages[i].alpha <= 0) player.afterimages.splice(i, 1);
      }

      const { moveSpeed, atkSpeed } = calcPlayerStats();
      player.isMoving = false;
      // [v35] 히트스톱 — 몸과 모션이 아주 짧게 얼어붙어 타격이 묵직하게 꽂힌다
      if (player.hitstop > 0) {
        player.hitstop = Math.max(0, player.hitstop - dt);
        motionStartTime += dt;                 // 스프라이트 모션도 같은 시간만큼 멈춘다
      }
      // [v63.9] 공격·피격·넘어짐·스킬 시전·회피·히트스톱으로 상태가 바뀌면
      //   남아 있던 감속 속도를 즉시 캔슬한다(미끄러지며 자세가 어긋나지 않게).
      const freeMoveNow = player.attackTimer <= 0 && player.hurtTimer <= 0 && player.knockdownTimer <= 0 &&
                          !(player.castTimer > 0) && player.hitstop <= 0 && player.dodgeTimer <= 0;
      if (!freeMoveNow) { player.moveVx = 0; player.moveVy = 0; player.moveStopRate = 0; }
      if (player.attackTimer > 0) {
        if (player.hitstop <= 0) {
          // [v37] '공격 속도' 옵션만큼 모션이 빨리 흐른다
          player.attackTimer -= dt * (1 + (atkSpeed || 0) / 100);
          resolvePlayerAttackHits();
        }
        if (player.attackTimer <= 0) player.attackKind = null;
      } else if (player.hurtTimer <= 0 && player.knockdownTimer <= 0 && !(player.castTimer > 0)) {
        let mx = joyVec.x, my = joyVec.y;
        // [v63.10.3] 이동은 방향키 전용 — WASD(KeyA·KeyD·KeyW·KeyS)는 이동에서 뺐다
        if (keys["ArrowLeft"]) mx -= 1;
        if (keys["ArrowRight"]) mx += 1;
        if (keys["ArrowUp"]) my -= 1;
        if (keys["ArrowDown"]) my += 1;
        const mag = Math.hypot(mx, my);
        // [v63.9] 이동은 '속도'로 굴린다 — 방향을 떼면 남은 속도가 약 0.09초 동안 일정한 마찰로 줄며 미끄러진다
        if (mag > 0.05) {
          player.isMoving = true;
          if (mag > 1) { mx /= mag; my /= mag; }
          // [v36] 걷기/달리기 — →→ 두 번 또는 조이스틱 끝까지 밀기
          updateRunState(mx);
          const spd = moveSpeed * (player.isRunning ? RUN_MULT : 1);
          player.moveVx = mx * spd;
          player.moveVy = my * spd * 0.85;
          player.moveStopRate = 0;
          if (Math.abs(mx) > 0.15) player.facing = mx > 0 ? 1 : -1;
          if (player.isRunning) spawnRunDust(dt);
        } else {
          player.isRunning = false; player.runDir = 0;
          // 입력을 뗐다 — 뗀 순간의 속도에 맞춰 감속도를 정해 두면, 걷기든 달리기든 약 0.09초에 멈춘다
          const spdNow = Math.hypot(player.moveVx, player.moveVy);
          if (spdNow > 0) {
            if (!(player.moveStopRate > 0)) player.moveStopRate = spdNow / MOVE_STOP_TIME;
            const nextSpd = Math.max(0, spdNow - player.moveStopRate * dt);
            const k = nextSpd / spdNow;
            player.moveVx *= k; player.moveVy *= k;
          }
        }
        if (player.moveVx || player.moveVy) {
          const preX = player.x, preY = player.y;
          player.x += player.moveVx * dt;
          player.y += player.moveVy * dt;
          // [v62.1] 🗺️ 필드 — 발이 설 수 없는 열(물·계곡·절벽)로는 들어가지 못한다.
          //   감속 스텝도 같은 보정을 타서 경계·블록 박스 밖으로 밀려나지 않는다.
          fieldStepClamp(preX, preY);
          const restSpd = Math.hypot(player.moveVx, player.moveVy);
          if (restSpd < MOVE_STOP_SNAP) { player.moveVx = 0; player.moveVy = 0; player.moveStopRate = 0; }
          // 남은 미끄러짐 동안에는 걷기 모션을 유지한다(서 있는 자세로 미끄러지지 않게)
          else if (mag <= 0.05 && restSpd > 24) player.isMoving = true;
        } else if (player.moveStopRate) {
          player.moveStopRate = 0;
        }
      }

      // [v35] 담아 둔 입력은 모션 후딜(타격이 끝난 55% 지점)에 이어 친다 — 연타해도 4연타가 끊기지 않는다
      if (player.hitstop <= 0 && player.knockdownTimer <= 0) {
        if (player.bufferLight > 0) {
          if (canChainNow()) { player.bufferLight = 0; pressLightAttack(); }
          else player.bufferLight = Math.max(0, player.bufferLight - dt);
        }
        if (player.bufferHeavy > 0) {
          if (canChainNow()) {
            const k = player.bufferHeavyKind; player.bufferHeavy = 0; player.bufferHeavyKind = null;
            pressHeavyOrSpecial(k);
          } else player.bufferHeavy = Math.max(0, player.bufferHeavy - dt);
        }
      } else {
        player.bufferLight = 0; player.bufferHeavy = 0; player.bufferHeavyKind = null;
      }

      if (player.z > 0 || player.vz !== 0) {
        // [v58.7] 점프 발차기 체공 — 중력을 55% 로 줄여 내려차는 자세를 오래 유지
        player.z += player.vz * dt;
        player.vz -= TUNING.gravity * (player.kickAir ? 0.55 : 1) * dt;
        if (player.z <= 0) {
          if (player.kickAir && player.knockdownTimer <= 0 && player.hurtTimer <= 0) {
            // [v58.7] 점프 발차기 착지 — 앉는 컷(37)을 0.15초 또렷하게
            player.landTimer = 0.15; player.landKick = true;
          } else if (player.vz < -240 && player.knockdownTimer <= 0 && player.hurtTimer <= 0) {
            // [v58.6] 그 밖의 점프 — 빠르게 내려왔으면 착지 자세를 아주 짧게
            player.landTimer = 0.12; player.landKick = false;
          }
          player.kickAir = false;
          player.z = 0; player.vz = 0;
        }
      }
      if (player.landTimer > 0) {
        player.landTimer = Math.max(0, player.landTimer - dt);
        if (player.landTimer <= 0) player.landKick = false;
      }

      player.x = Math.max(70, Math.min(zoneW() - 70, player.x));
      player.y = clampWalkY(player.x, player.y);   // [v62.1] 마을은 돌길 띠 · 필드는 그림에서 잰 경계

      const targetCamX = Math.max(0, Math.min(zoneW() - canvas.width, player.x - canvas.width * 0.45));
      // [v62.2] 전라도 필드에서 계단 꼭대기(y<200)에 올라갔을 때만 카메라를 들어 올린다
      // [v62.3] 37px 까지 — 윗계단(y 86~94)에 서도 머리가 화면 위로 잘리지 않는다
      //   (카메라 최저 -29 = 파노라마 위 끝, 그보다 올리면 화면 맨 위에 하늘 틈이 생긴다)
      // [v63.1] 1막(out)은 오른쪽 계단 꼭대기(y≈50)까지 오르므로 카메라를 더 들어 올린다.
      //   그 높이에서는 fieldDepth 가 0.48 이라 몸이 99px 로 작게 그려져 머리가 잘리지 않는다.
      //   · out  — 최대 -72px (파노라마 위 끝(-29)보다 43px 올라가므로 위쪽은 밤 어둠으로 덮는다)
      //   · 그 밖 — v62.3 그대로 -37px
      const camFloor = (jeonlaFieldWalk() && fieldPanoKeyFor() === "out") ? -172 : -37;
      const camLift = (jeonlaFieldWalk())
        ? Math.max(camFloor, Math.min(0, player.y - 210))
        : 0;
      const targetCamY = fixedCameraY() + camLift;
      // [v62.3] 계단 꼭대기(y<130)에서 상단 HP 바를 흐린다 — 새로 열린 윗마당에서 몸이 가리지 않게
      if (typeof document !== "undefined") {
        const hp = document.getElementById("hud-pair");
        if (hp) {
          const dim = jeonlaFieldWalk() && player.y < 130;
          if (hp.classList.contains("dim") !== dim) hp.classList.toggle("dim", dim);
        }
      }
      state.cameraX += (targetCamX - state.cameraX) * Math.min(1, dt * 8);
      state.cameraY += (targetCamY - state.cameraY) * Math.min(1, dt * 8);

      // [앞 필드 필수 구출 이벤트] 요괴들이 아씨/백성을 감싸고 대화 -> 강찬·새령 분노 컷신 -> 포위 요괴 처치 시 구출 완료!
      if (state.rescueEvent) {
        const re = state.rescueEvent;
        if (re.status === "trapped" && Math.hypot(player.x - re.x, player.y - re.y) < 320) {
          re.status = "fighting";
          re.mobIds = [];
          const outerRing = isOutskirtStage(state.stageIndex);
          // [v45] 둘러싼 놈들 이름에 그 인물 이름을 넣는다
          const vName = re.npcName || "백성";
          // [v51] 고리를 조금 넓혀 가운데 구출민 그림이 요괴에 완전히 가려지지 않게 한다
          const surrounds = outerRing ? [
            { kind: "bandit_axe", dx: -168, dy: -26, name: `${vName} 노리는 도끼 산적` },   // [v63.1] 두목은 소굴 전용
            { kind: "bandit_axe", dx: 168, dy: -22, name: "홀리는 도끼 산적" },
            { kind: "bandit_sword", dx: -196, dy: 84, name: "사나운 검 산적" },
            { kind: "bandit_bow", dx: 196, dy: 78, name: "겨누는 활 산적" }
          ] : [
            { kind: "mangja", dx: -168, dy: -26, name: `${vName} 노리는 망자` },
            { kind: "imugi", dx: 168, dy: -22, name: "홀리는 이무기" },
            { kind: "cheonyeo", dx: -196, dy: 84, name: "사악한 처녀귀신" },
            { kind: "geoshin", dx: 196, dy: 78, name: "미친 거신 악귀" }
          ];
          surrounds.forEach((s) => {
            const diffScale = 1 + (stageTierNo(state.doIndex, state.stageIndex) - 1) * 0.12;   // [v62.2]
            const mobKind = s.kind;
            const mob = {
              id: Math.random(),
              kind: mobKind,
              name: s.name,
              x: re.x + s.dx,
              y: re.y + s.dy,
              z: 0, vz: 0,
              facing: s.dx < 0 ? 1 : -1,
              hp: Math.round(70 * diffScale),
              maxHp: Math.round(70 * diffScale),
              speed: 145,
              vx: 0,
              knockdownTimer: 0, hurtTimer: 0, stunTimer: 0,
              attackTelegraph: 0, attackCooldown: s36(1.35),
              isBoss: false,
              isGhost: !!GHOST_INFO[mobKind],
              isRescueMob: true,
              isRanged: mobKind === "bandit_bow",
              isMoving: false,
              animPhase: Math.random() * 10,
              specialCd: s36(5) + Math.random() * s36(3),
              specialTimer: 0,
              speechText: "크크크... 이 몸에 들어가 조종할까!",
              speechTimer: 2.2
            };
            enemies.push(mob);
            re.mobIds.push(mob.id);
          });
          const dIdx = state.doIndex;
          const sIdx = state.stageIndex;
          let rescueStartLines;
          if (dIdx <= 2) {
            // 초반 (0~2도): 티격태격 콤비, 새령이 강찬을 긁으며 장난기+우아함
            const earlyPool = [
              [
                { speaker: "포위한 요괴", cls: "npc", text: "크크크... 신선한 계집이군! 산 채로 잡아먹을까, 아니면 이 몸속에 들어가 맘껏 조종해 볼까?" },
                { speaker: "강찬", cls: "", text: "(눈에 불을 켜며) 이놈들!! 어찌 감히 무고한 인간사에 관여하려 드느냐! 당장 물러서라!" },
                { speaker: "새령", cls: "saeryeong", text: "어머, 저 입 놀리는 꼴 좀 봐. 나리, 폼 잡다 맞지 말고 조심해! ...하지만 저 놈들 끝장은 확실히 내줘!" }
              ],
              [
                { speaker: "악귀 무리", cls: "npc", text: "히히힉! 아무도 못 오지? 이제 네 혼을 빨아먹고 네 행세를 해주마!" },
                { speaker: "강찬", cls: "", text: "천벌을 받을 놈들! 죄 없는 백성을 건드린 대가를 치르게 하겠소!" },
                { speaker: "새령", cls: "saeryeong", text: "우아하게 비녀 날리기 딱 좋은 각이네~ 나리, 내가 앞길 터줄 테니 쓸데없이 다치지나 마!" }
              ]
            ];
            rescueStartLines = earlyPool[(dIdx + sIdx) % earlyPool.length];
          } else if (dIdx <= 5) {
            // 중반 (3~5도): 여전히 긁으면서도 슬쩍 걱정·호감이 묻어남
            const midPool = [
              [
                { speaker: "포위한 요괴", cls: "npc", text: "크르륵... 저 여인의 몸을 빼앗아 마을 한가운데로 걸어 들어가 볼까!" },
                { speaker: "강찬", cls: "", text: "네놈들 뜻대로는 안 될 것이오! 한 걸음만 더 다가가면 그 목을 베겠소!" },
                { speaker: "새령", cls: "saeryeong", text: "진짜, 나리는 저런 거 보면 눈부터 돌아가더라? ...조심해, 나리 다치면 나 혼자 심심해서 안 돼. 끝장내 버려!" }
              ],
              [
                { speaker: "악귀 무리", cls: "npc", text: "끼야악! 착호갑사 나부랭이가 또 왔구나! 다 같이 덮쳐서 갈기갈기 찢어라!" },
                { speaker: "새령", cls: "saeryeong", text: "어머, 나부랭이래. 기분 나쁘네? 강찬, 내 등 뒤는 믿고 맡겨도 되니까 저 놈들 혼쭐 좀 내줘!" },
                { speaker: "강찬", cls: "", text: "그대가 뒤를 맡아준다면 백 명이라도 두렵지 않소. 갑시다!" }
              ]
            ];
            rescueStartLines = midPool[(dIdx + sIdx) % midPool.length];
          } else {
            // 후반 (6~9도): 진지한 강찬의 오글 심쿵 멘트 + 새령의 붉어진 장난기
            const latePool = [
              [
                { speaker: "포위한 요괴", cls: "npc", text: "크크크... 이한의 탁기가 온 산을 덮었다! 네놈들이 아무리 발버둥 쳐도 이 백성은 우리 먹잇감이다!" },
                { speaker: "새령", cls: "saeryeong", text: "말이 너무 많네. 나리, 저 백성 구하고 저 놈들 싹 정리해 버릴까?" },
                { speaker: "강찬", cls: "", text: "그대 말이라면 소생의 검이 기꺼이 되겠소. ...그리고 그대 손끝 하나라도 다치게 두지 않으리다." },
                { speaker: "새령", cls: "saeryeong", text: "(살짝 당황하며) 어머... 싸움 앞두고 갑자기 그런 말 훅 던지기야? ...치, 조심하고 꼭 이기고 와!" }
              ],
              [
                { speaker: "악귀 무리", cls: "npc", text: "크하하! 무당 이한 님의 뜻대로 이 고을은 끝났다! 덤벼보아라!" },
                { speaker: "강찬", cls: "", text: "어둠이 아무리 짙어도, 소생에겐 지켜야 할 사람이 있소. 저 악귀들을 베어 길을 열겠소!" },
                { speaker: "새령", cls: "saeryeong", text: "진지한 얼굴로 그런 말 하니까 진짜 멋있잖아, 바보... 좋아, 나도 전력으로 날뛸 테니 같이 끝내자고!" }
              ]
            ];
            rescueStartLines = latePool[(dIdx + sIdx) % latePool.length];
          }
          startDialogue(rescueStartLines, `${JOSEON_DOS[dIdx].name} · 구출 작전`);
        } else if (re.status === "fighting") {
          const alive = enemies.some((e) => e.isRescueMob && e.hp > 0);
          if (!alive) {
            re.status = "rescued";
            progress.clearedStages[re.key] = true;
            const persona = rescuePersonaByKey(re.personaKey) || RESCUE_PERSONAS[0];
            giveRescueReward(persona.reward);
            SFX.playSkill();
            // captive NPC 제거(안전 귀가)
            npcs = npcs.filter((n) => n.id !== "captive");
            state.bannerText = re.fixed
              ? "★ [고정 의뢰] 아씨 구출 성공! 다음 구역으로 가는 길이 열렸습니다!"
              : "★ 구출 성공! 다음 구역으로 가는 길이 열렸습니다!";
            state.bannerTimer = 3.0;
            const dIdx = state.doIndex;
            const rewardText = rescueRewardText(persona.reward);
            // 인물마다 다른 서브 퀘스트(부탁)와 단서를 남긴다
            let doneLines = [
              { speaker: persona.npcName, portrait: persona.portrait, cls: "npc", text: `${persona.saved} (${rewardText})` },
              { speaker: persona.npcName, portrait: persona.portrait, cls: "npc", text: `그리고 이것만은 꼭 전해 주시오 — ${persona.clue}` }
            ];
            if (dIdx <= 2) {
              doneLines.push({ speaker: "새령", cls: "saeryeong", text: "어서 안전한 마을로 피하세요! (...나리, 아까 칼 솜씨 좀 보소? 꽤 멋졌어~)" });
              doneLines.push({ speaker: "강찬", cls: "", text: "실없는 소리는 거두시오. 사연을 들으니 더더욱 놈들을 가만둘 수 없구려. 다음 길목으로 갑시다." });
            } else if (dIdx <= 5) {
              doneLines.push({ speaker: "새령", cls: "saeryeong", text: "별말씀을요! (...짝이라니, 강찬 너 들었어? 귀 끝 왜 빨개져?)" });
              doneLines.push({ speaker: "강찬", cls: "", text: "바, 바람이 차서 그렇소! 부디 무사히 마을까지 가시오. 우린 다음 구역으로 움직입시다." });
            } else {
              doneLines.push({ speaker: "강찬", cls: "", text: "그저 곁에 있는 분이 빛나서 소생의 검도 힘을 얻었을 뿐이오." });
              doneLines.push({ speaker: "새령", cls: "saeryeong", text: "이제 아주 능구렁이가 다 됐네, 강찬? 좋아, 사연 들은 만큼 다음 길도 같이 끝장내자고!" });
            }
            startDialogue(doneLines, re.fixed ? `[고정 의뢰] ${re.victim} 구출 완료 · 길 개방` : `${re.victim} 구출 완료 · 길 개방`);
          }
        }
      }

      // [전멸 시 10초 뒤 몹 리젠] 사냥터에서 살아있는 적이 0마리면 10초 카운트다운 후 리젠 (봉인 디펜스 중 제외)
      if (state.zoneType === "stage") {
        const aliveCount = enemies.filter((e) => e.hp > 0).length;
        const isSealing = state.sealNode && state.sealNode.status === "sealing";
        if (aliveCount === 0 && !isSealing) {
          state.respawnTimer += dt;
          if (state.respawnTimer >= 10.0) {
            state.respawnTimer = 0;
            spawnStageWave(5);
            state.bannerText = "⚠ 새로운 요괴 무리가 몰려옵니다!";
            state.bannerTimer = 2.0;
          }
        } else {
          state.respawnTimer = 0;
        }
      }

      // 탁기 구조물 봉인 & 산신 호랑이 소환 디펜스 진행
      if (state.sealNode && state.sealNode.status === "sealing") {
        const sn = state.sealNode;
        sn.timer += dt;
        sn.spawnAccum += dt;
        if (sn.spawnAccum >= 3.2) {
          sn.spawnAccum = 0;
          const leftX = Math.max(420, sn.x - 420);
          const rightX = Math.min(2820, sn.x + 420);
          spawnEnemy(pickRandom(GHOST_KINDS), leftX, laneRandY(8), "봉인 방해 악귀");
          spawnEnemy(pickRandom(GHOST_KINDS), rightX, laneRandY(8), "탁기 추종 악귀");
        }
        if (sn.timer >= sn.duration) {
          sn.status = "sealed";
          sn.sealedAt = state.animTime;   // [v28] 산신 호랑이가 서서히 사라지는 시점
          progress.sealedZones[sn.key] = true;
          gearAward("seal");   // [v37] 봉인석 해체 보상 — 경험치 + 해당 도 장비
          SFX.playSkill();
          spawnEffect(sn.x, sn.y, 70, "#38bdf8", 120, "산신 호랑이 봉인 완료!");
          drops.push({ kind: "yeop", amount: 90, x: sn.x - 24, y: sn.y + 30, vz: 230, z: 12, label: "엽전 +90" });
          drops.push({ kind: "jade", amount: 2, x: sn.x + 24, y: sn.y + 30, vz: 260, z: 12, label: "옥반지 +2" });
          // 하이랜더 빛기둥 각성 연출 + 신규 패시브 스킬 획득 + 다양한 각성 컷신!
          state.lightPillar = {
            x: player.x,
            y: player.y,
            timer: 2.5,
            maxTimer: 2.5,
            color: state.activeChar === "kangchan" ? "#fbbf24" : "#38bdf8"
          };
          // [v30] 봉인 각성 — 빛기둥 뒤로 신령 광휘가 크게 솟는다
          spawnSpriteFx(AWAKEN_FX[state.activeChar] || "sacredSeal",
            { at: "self", x: player.x, y: player.y, z: 0, scale: 1.35, life: 1.0 });
          state.shake = 12;
          const lockedPool = SEAL_PASSIVE_POOL.filter((p) => !progress.sealPassives.includes(p.id));
          let gainedPassive = null;
          if (lockedPool.length > 0) {
            gainedPassive = lockedPool[Math.floor(Math.random() * lockedPool.length)];
            progress.sealPassives.push(gainedPassive.id);
            state.bannerText = `⚡ 빛기둥 각성! 새 패시브 [${gainedPassive.name}] 획득! (${gainedPassive.desc})`;
          } else {
            progress.yeop += 120;
            state.bannerText = "⚡ 빛기둥의 축복! 모든 각성 패시브 보유로 엽전 +120 추가!";
          }
          state.bannerTimer = 4.2;
          const curDoIdx = state.doIndex;
          const curActive = state.activeChar;
          setTimeout(() => {
            if (state.mode !== "playing") return;
            if (gainedPassive) {
              const pName = gainedPassive.name;
              const pDesc = gainedPassive.desc;
              let lines;
              if (curDoIdx <= 2) {
                lines = curActive === "kangchan" ? [
                  { speaker: "새령", cls: "saeryeong", text: "어머, 나리! 방금 하늘에서 빛기둥 떨어지더니 네 몸이 잠깐 번쩍 빛났어! 괜찮아?" },
                  { speaker: "강찬", cls: "", text: "(손을 쥐어 보며) ...이상하구려. 분명 잠깐 스친 빛인데, 온몸에 기운이 넘치고 한층 더 강해진 이 느낌은 대체 무엇이오?" },
                  { speaker: "새령", cls: "saeryeong", text: `봉인석이 깨지면서 영험한 무공 기운이 스며든 거 아냐? [${pName}] 각성 완료네! (${pDesc})` }
                ] : [
                  { speaker: "강찬", cls: "", text: "새령! 방금 그대 몸이 잠깐이지만 맑은 빛으로 물들었소. 어찌 된 일이오?" },
                  { speaker: "새령", cls: "saeryeong", text: `응? 나 방금 빛났어? 우와, 이상하지만 몸 안에 기운이 펄펄 넘쳐! 나 진짜 강해진 것 같아! [${pName}] 각성!` },
                  { speaker: "강찬", cls: "", text: "봉인석에 갇혀 있던 정기가 그대에게 깃든 모양이오. 다행이구려." }
                ];
              } else if (curDoIdx <= 5) {
                lines = curActive === "kangchan" ? [
                  { speaker: "새령", cls: "saeryeong", text: "방금 봤어?! 강찬, 네 몸에서 빛기둥이 확 솟아오를 때 솔직히 좀 눈부셨어." },
                  { speaker: "강찬", cls: "", text: "그대 눈에 그렇게 비쳤단 말이오? 허나 이상하리만치 기운이 넘치고 검이 가벼워졌소." },
                  { speaker: "새령", cls: "saeryeong", text: `[${pName}] 기운이 깃든 거야! 좋아, 나리 더 멋있어졌으니까 다음 구역도 날 믿고 맡겨 보라구!` }
                ] : [
                  { speaker: "강찬", cls: "", text: "(놀란 눈으로) 그대 몸이 잠깐 빛에 감싸였소... 괜찮은지 염려가 되어 심장이 내려앉았구려." },
                  { speaker: "새령", cls: "saeryeong", text: `어머, 걱정까지 해주고~ 아픈 건 전혀 없고, 오히려 온몸이 가볍고 엄청 강해진 느낌이야! [${pName}]까지 깨우쳤어!` },
                  { speaker: "강찬", cls: "", text: "무사하다니 안심이오. 그 힘, 소생의 검과 함께 백성을 위해 씁시다." }
                ];
              } else {
                lines = [
                  { speaker: "강찬", cls: "", text: "(조용히 바라보며) ...방금 그대 몸이 잠깐이지만 찬란한 빛이 났소. 마치 하늘의 별이 내려앉은 듯 눈을 뗄 수가 없었구려." },
                  { speaker: "새령", cls: "saeryeong", text: `(얼굴이 붉어지며) 뭐, 뭐야... 나리도 같이 빛기둥 맞았으면서 그런 말 훅 던지기 반칙이야! ...근데 진짜 온몸에 기운이 넘치고 강해졌네? [${pName}] 각성!` },
                  { speaker: "강찬", cls: "", text: `이 넘치는 기운으로 그대와 끝까지 함께 걸어가겠소. (${pDesc})` }
                ];
              }
              startDialogue(lines, `⚡ 빛기둥 각성 · [${pName}]`);
            } else {
              startDialogue([
                { speaker: "강찬", cls: "", text: "봉인석이 깨질 때마다 맑은 빛이 내려앉는구려. 온몸의 기운이 더욱 단단히 차오르는 느낌이오." },
                { speaker: "새령", cls: "saeryeong", text: "우리 둘 다 이미 깨우칠 건 다 깨우쳤나 봐! 보너스 엽전까지 두둑하니 다음 길목으로 가자고!" }
              ], "⚡ 빛기둥의 축복");
            }
          }, 750);
        }
      }

      let foundInteract = null;
      if (state.sealNode && Math.hypot(player.x - state.sealNode.x, player.y - state.sealNode.y) < 125) {
        const sn = state.sealNode;
        const bossAlive = sn.lockedByBoss && enemies.some((e) => e.isBoss && !e.isMiniBoss && e.hp > 0);
        if (sn.status === "unsealed" && bossAlive) {
          foundInteract = {
            kind: "seal",
            label: "🔒 [최종 봉인석] 먼저 명산 대보스를 처치하세요!",
            action: () => {
              state.bannerText = "⚠ 명산 대보스가 살아있어 봉인석에 다가갈 수 없습니다!";
              state.bannerTimer = 2.2;
            }
          };
        } else if (sn.status === "unsealed") {
          foundInteract = {
            kind: "seal",
            label: "🐯 [탁기 구조물] 산신 호랑이 소환 · 봉인 시작",
            action: () => {
              sn.status = "sealing";
              sn.timer = 0;
              sn.spawnAccum = 2.4;
              SFX.playSkill();
              state.bannerText = "🐯 산신 호랑이 소환! 봉인이 끝날 때까지 악귀들을 막아내세요!";
              state.bannerTimer = 3.0;
              spawnEffect(sn.x - 65, sn.y + 15, 65, "#fbbf24", 90, "어흥—!");
            }
          };
        } else if (sn.status === "sealing") {
          const left = Math.max(0, Math.ceil(sn.duration - sn.timer));
          foundInteract = {
            kind: "seal",
            label: `⏳ 산신 호랑이 봉인 중 (${left}초 남음 · 방해 요괴 처치!)`,
            action: () => {}
          };
        }
      }
      if (!foundInteract) for (const npc of npcs) {
        if (Math.hypot(player.x - npc.x, player.y - npc.y) < 110) {
          if (npc.id === "quest") {
            const qs = getDoQuestState(state.doIndex);
            const qd = questDefFor(state.doIndex);   // [v54] 이 마을 의뢰 내용
            const label = qs.status === "available"
              ? `📜 [${npc.name}] ${qd.title} 수락`
              : (qs.status === "active"
                ? `📜 [${npc.name}] ${qd.title} (${qs.kills}/${qd.goal})`
                : `📜 [${npc.name}] 의뢰 완료`);
            foundInteract = { kind: "npc", label, action: () => handleQuestNpcInteract(state.doIndex) };
          } else if (npc.id === "captive") {
            const re = state.rescueEvent;
            const label = (re && re.status === "fighting")
              ? `🆘 [${npc.name}] 위기! 포위 요괴 처치 중`
              : `💬 [${npc.name}] 사연 듣기`;
            foundInteract = {
              kind: "npc",
              label,
              action: () => {
                // [v45] 아직 둘러싼 놈들이 남아 있으면 감사가 아니라 위급한 도움 요청이 먼저다
                const persona = (re && rescuePersonaByKey(re.personaKey)) || rescuePersonaFor(state.doIndex, state.stageIndex);
                if (re && re.status !== "rescued") {
                  startDialogue([
                    { speaker: npc.name, portrait: persona.portrait, cls: "npc", text: persona.plea },
                    { speaker: "강찬", cls: "", text: "조금만 더 버티시오! 저놈들부터 정리하고 곧 데리러 가겠소!" }
                  ], `${npc.name} 구출 중 · 위급`);
                } else {
                  startDialogue([
                    { speaker: npc.name, portrait: persona.portrait, cls: "npc", text: persona.saved }
                  ], npc.name);
                }
              }
            };
          } else if (npc.id === "fallen") {
            // [v45] 쓰러진 주민 — 살펴보면 생존 사례 / 원혼귀 돌변 중 하나
            const usedKey = `fallen_${state.doIndex}_${state.stageIndex}_${Math.round(npc.x)}_${((npc.fallen || {}).key || "")}`;
            // [v51] 이름을 살려 부른다 — 쓰러진 하인·보부상·포졸…
            const label = progress.fallenSeen[usedKey] ? `🥀 [${npc.name}] 묵념하기` : `🩹 [${npc.name}] 상태 살피기`;
            foundInteract = { kind: "npc", label, action: () => handleFallenRandom(npc) };
          } else if (npc.id === "egg_assi") {
            foundInteract = { kind: "npc", label: "💬 [길 잃은 아씨] 말 걸기", action: () => handleLostLadyEgg(npc) };
          } else if (npc.eventKey) {
            // [v46] 필드 이벤트 3종
            foundInteract = { kind: "npc", label: `💬 [${npc.name}] 말 걸기`, action: () => handleFieldEvent(npc) };
          } else if (npc.id === "messenger") {
            const mKey = `${state.doIndex}_${state.stageIndex}`;
            const ms = getShadowQuestState(mKey);
            const label = ms.status === "available"
              ? "🦅 [그림자 전령] 왕명 밀서 받기"
              : (ms.status === "active"
                ? "🦅 [그림자 전령] 중간보스 토벌 중"
                : (ms.status === "ready" ? "🦅 [그림자 전령] 밀서 보고 (보상)" : "🦅 [그림자 전령] 밀서 완료"));
            foundInteract = { kind: "npc", label, action: () => handleMessengerInteract(state.doIndex, state.stageIndex) };
          } else if (npc.id === "fieldfolk") {
            // [v51] 필드 길손 — 배경 인물, 한두 마디만 건넨다
            foundInteract = { kind: "npc", label: `💬 [${npc.name}] 말 걸기`, action: () => talkToFieldFolk(npc) };
          } else if (npc.id === "ambient") {
            // [v44] 마을 주민에게도 말을 걸 수 있다 — 초상화와 함께 한마디
            foundInteract = { kind: "npc", label: `💬 [${npc.name}] 말 걸기`, action: () => talkToAmbient(npc) };
          } else {
            foundInteract = { kind: "npc", label: `💬 [${npc.name}] ${npc.role} 열기`, action: () => openNpcShop(npc.id) };
          }
          break;
        }
      }
      if (!foundInteract) {
        for (const pt of portals) {
          if (Math.hypot(player.x - pt.x, player.y - pt.y) < 115) {
            const blockedBySeal = pt.requireSeal && state.sealNode && state.sealNode.status !== "sealed";
            const blockedByRescue = pt.requireSeal && state.rescueEvent && state.rescueEvent.status !== "rescued";
            if (blockedBySeal) {
              foundInteract = {
                kind: "portal",
                label: "🔒 먼저 안쪽 [탁기 구조물]을 찾아 봉인하세요!",
                action: () => {
                  state.bannerText = "⚠ 아직 이 구역의 탁기 구조물이 봉인되지 않았습니다!";
                  state.bannerTimer = 2.2;
                }
              };
            } else if (blockedByRescue) {
              foundInteract = {
                kind: "portal",
                label: `🔒 먼저 포위된 [${state.rescueEvent.npcName}]를 구출하세요!`,
                action: () => {
                  state.bannerText = `⚠ 안쪽 길목(오른쪽)에서 요괴들에게 포위된 ${state.rescueEvent.npcName}를 구출해야 통과할 수 있습니다!`;
                  state.bannerTimer = 2.6;
                }
              };
            } else {
              foundInteract = { kind: "portal", label: pt.label, action: pt.action };
            }
            break;
          }
        }
      }
      state.nearbyInteract = foundInteract;
      if (foundInteract) {
        interactBtn.textContent = foundInteract.label;
        interactBtn.classList.add("show");
      } else {
        interactBtn.classList.remove("show");
      }

      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        if (p.kind === "crescent") {
          if (updateCrescentProjectile(p, dt)) projectiles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        if (p.vy) p.y += p.vy * dt;
        p.life -= dt;
        let hit = false;
        if (!p.visualOnly && p.dmg > 0) {
          for (const e of enemies) {
            if (e.hp > 0 && Math.abs(e.x - p.x) < 28 && Math.abs(e.y - p.y) < 28) {
              damageEnemy(e, p.dmg, Math.sign(p.vx) * 80, false, true);
              spawnEffect(e.x, e.y, 34, p.color || "#f472b6", 20, "금비녀!");
              hit = true; break;
            }
          }
        }
        if (hit || p.life <= 0 || p.x < 0 || p.x > TUNING.worldW) projectiles.splice(i, 1);
      }

      for (let i = enemyShots.length - 1; i >= 0; i--) {
        const sh = enemyShots[i];
        sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.life -= dt;
        if (player.invulnTimer <= 0 && Math.hypot(sh.x - player.x, (sh.y - (player.y - 30)) * 1.2) < 30) {
          hurtPlayerFromEnemy(sh.dmg, sh.x);
          enemyShots.splice(i, 1);
          continue;
        }
        if (sh.life <= 0 || sh.x < -60 || sh.x > TUNING.worldW + 60) enemyShots.splice(i, 1);
      }

      for (let i = drops.length - 1; i >= 0; i--) {
        const dr = drops[i];
        if (dr.z > 0 || dr.vz !== 0) {
          dr.z += dr.vz * dt; dr.vz -= 980 * dt;
          if (dr.z <= 0) { dr.z = 0; dr.vz = 0; }
        }
        const dist = Math.hypot(player.x - dr.x, player.y - dr.y);
        if (dist < 140) {
          dr.x += ((player.x - dr.x) / Math.max(1, dist)) * 340 * dt;
          dr.y += ((player.y - dr.y) / Math.max(1, dist)) * 340 * dt;
        }
        if (dist < 36) {
          if (dr.kind === "yeop") progress.yeop += dr.amount;
          else if (dr.kind === "jade") progress.jade += dr.amount;
          else if (dr.kind === "silver") progress.silver += dr.amount;
          else if (dr.kind === "gold") progress.gold += dr.amount;
          else if (dr.kind === "potion") {
            progress.potions += 1;
            state.hp = Math.min(state.maxHp, state.hp + 45);
          }
          SFX.playCoin();
          spawnEffect(player.x, player.y, 48, "#fde047", 20, dr.label);
          updateHud();
          drops.splice(i, 1);
        }
      }



      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.speechTimer > 0) e.speechTimer -= dt;

        if (e.hp <= 0) {
          dropLootFromEnemy(e);
          // [v63.1] 👹 두목 산적 격파 — 중간보스 클리어 보상(구역당 1회) + 복귀 안내
          if (e.isMidBoss) {
            const mk = `${state.doIndex}_${state.stageIndex}`;
            if (!progress.clearedStages[mk]) {
              progress.clearedStages[mk] = true;
              progress.yeop += 220;
              progress.jade += 4;
              progress.silver += 3;
              gearAward("elite");
              drops.push({ kind: "jade", amount: 4, x: e.x - 12, y: e.y - 6, vz: 320, z: 12, label: "두목 산적 격파 · 옥반지 +4" });
              state.bannerText = "★ 중간보스 [두목 산적] 격파! — 입구의 복귀 포탈로 계단 위에 돌아가세요";
              state.bannerTimer = 3.8;
              SFX.playCoin();
              requestSave();
              updateHud();
            }
          }
          // 도 퀘스트 카운트 반영 -> 목표 달성 시 마을 복귀 없이 즉시 자동 완료 + 보상 + 탁기 구조물 등장 이벤트!
          const qs = getDoQuestState(state.doIndex);
          const curDo = JOSEON_DOS[state.doIndex];
          const curQ = questDefFor(state.doIndex);   // [v54] 이 필드가 속한 마을의 의뢰
          if (qs.status === "active" && qs.kills < curQ.goal) {
            qs.kills += 1;
            if (qs.kills >= curQ.goal) {
              qs.status = "completed";
              progress.yeop += curQ.reward.yeop;
              progress.jade += curQ.reward.jade;
              progress.silver += curQ.reward.silver;
              progress.gold += curQ.reward.gold;
              gearAward("quest");   // [v37] 의뢰 완료 보상 — 경험치 + 해당 도 장비
              SFX.playSkill();
              state.bannerText = state.sealNode
                ? `★ 의뢰 자동 완료! (${curQ.reward.label}) — 앞쪽 탁기 구조물을 봉인하세요!`
                : `★ 의뢰 자동 완료! (${curQ.reward.label}) — 이 권역 마지막 필드로 나아가세요!`;
              state.bannerTimer = 3.2;
              if (state.sealNode && state.sealNode.status === "unsealed") {
                state.sealRevealed = true;
                state.sealNode.x = Math.min(fieldX(2550), Math.max(fieldX(760), Math.round(player.x + 240)));
                state.sealNode.y = Math.min(TUNING.walkBottom - 60, Math.max(TUNING.walkTop + 60, Math.round(player.y)));
                spawnEffect(state.sealNode.x, state.sealNode.y, 75, "#c084fc", 95, "탁기 구조물 출현!");
                const isFirstSealEver = Object.keys(progress.sealedZones).length === 0 && state.doIndex === 0 && state.stageIndex === 0;
                startDialogue(isFirstSealEver ? [
                  { speaker: "강찬", cls: "", text: `방금 소동은 정리됐군. ...잠깐, 저기 이상한 기운이 흐르는 구조물이 보인다. 대체 뭘까?` },
                  { speaker: "새령", cls: "saeryeong", text: `느껴져? 저게 바로 이 동네 이변의 근원이야! 어서 산신 호랑이를 불러 봉인하자. 대체 이걸 누가 설치한 건지 밝혀내야지!` }
                ] : [
                  { speaker: "새령", cls: "saeryeong", text: `어, 저기 봐! 이전에 봤던 그 탁기 구조물이 여기도 또 박혀 있잖아? 대체 이걸 전국에 설치한 놈들은 누굴까...` },
                  { speaker: "강찬", cls: "", text: `저게 이변의 근원인 건 분명하다. 하나씩 봉인하면서 뒤에서 판을 짠 놈들의 정체를 밝혀내자.` }
                ], `${curDo.name} · 탁기 구조물 발견`);
              }
            }
            updateHud();
          }
          state.stageKills = (state.stageKills || 0) + 1;
          if (state.stageIndex !== 9 && !state.sealRevealed && state.sealNode && state.sealNode.status === "unsealed" && state.stageKills >= 5) {
            state.sealRevealed = true;
            state.sealNode.x = Math.min(fieldX(2550), Math.max(fieldX(760), Math.round(player.x + 240)));
            state.sealNode.y = Math.min(TUNING.walkBottom - 60, Math.max(TUNING.walkTop + 60, Math.round(player.y)));
            spawnEffect(state.sealNode.x, state.sealNode.y, 75, "#c084fc", 95, "탁기 구조물 출현!");
            if (state.mode === "playing") {
              const isFirstSealEver = Object.keys(progress.sealedZones).length === 0 && state.doIndex === 0 && state.stageIndex === 0;
              startDialogue(isFirstSealEver ? [
                { speaker: "강찬", cls: "", text: "어? 저기 이상한 기운이 흐르는 구조물이 보인다. 대체 뭘까?" },
                { speaker: "새령", cls: "saeryeong", text: "저게 바로 이 동네 이변의 근원이야! 어서 산신 호랑이를 불러 봉인하고, 대체 누가 설치한 건지 쫓아가자." }
              ] : [
                { speaker: "새령", cls: "saeryeong", text: "어, 이전에 봤던 그 탁기 구조물이 여기도 또 있네! 대체 이걸 설치한 놈들은 누굴까?" },
                { speaker: "강찬", cls: "", text: "저것이 문제의 근원이오. 봉인하면서 그 자들의 정체를 끝까지 밝혀냅시다." }
              ], "탁기 구조물 발견");
            }
          }
          // 10막 명산 대보스 격파 시: 최후의 탁기 구조물(봉인석)이 보스 쓰러진 자리에 바로 솟아오르게!
          if (e.isBoss && !e.isMiniBoss) {
            const targetX = Math.min(2720, Math.max(480, Math.round(player.x + (player.facing || 1) * 150)));
            const targetY = Math.min(TUNING.walkBottom - 60, Math.max(TUNING.walkTop + 60, Math.round(player.y)));
            if (!state.sealNode) {
              state.sealNode = {
                key: `${state.doIndex}_${state.stageIndex}`,
                x: targetX,
                y: targetY,
                status: "unsealed",
                lockedByBoss: false,
                timer: 0,
                duration: 16,
                spawnAccum: 0
              };
            } else {
              state.sealNode.lockedByBoss = false;
              state.sealNode.status = "unsealed";
              state.sealNode.timer = 0;
              state.sealNode.x = targetX;
              state.sealNode.y = targetY;
            }
            state.sealRevealed = true;
            spawnEffect(state.sealNode.x, state.sealNode.y, 90, "#c084fc", 120, "최종 봉인석 출현!");
            state.bannerText = "★ 대보스 격파! 쓰러진 자리에 나타난 최종 탁기 구조물을 봉인하세요!";
            state.bannerTimer = 3.6;
            if (state.mode === "playing") {
              startDialogue([
                { speaker: "강찬", cls: "", text: `[${e.name}]... 이 녀석이 근원이 아니었소! 저 뒤편에 박혀 있는 거대한 봉인석, 결국 이것이 모든 화근이었구려!` },
                { speaker: "새령", cls: "saeryeong", text: "대보스조차 이 봉인석 탁기에 잠식돼서 날뛴 거였어... 대체 이걸 누가, 무슨 목적으로 명산마다 박아놓은 걸까? 어서 호랑이 불러서 봉인하자!" }
              ], "명산 대보스 격파 · 최종 봉인석");
            }
          }
          // 그림자 전령 중간보스 토벌 완료 반영
          if (e.isMiniBoss && e.shadowKey) {
            const ms = getShadowQuestState(e.shadowKey);
            if (ms.status === "active") {
              ms.status = "ready";
              state.bannerText = "★ 밀명 중간보스 처치! [그림자 전령]에게 돌아가 보고하세요!";
              state.bannerPortrait = "shadow_crier";
              state.bannerTimer = 3.0;
            }
          }
          const healOnKill = getSkillLevel("kc_p7") * 3;
          if (healOnKill > 0) { state.hp = Math.min(state.maxHp, state.hp + healOnKill); updateHud(); }
          // [v52] 처치 소리 — 원귀·처녀귀신=소멸, 요괴·도깨비=비명, 이무기·대보스=용 포효
          //   (사람인 산적은 기존 신음 대사만 남긴다)
          if (e.isBoss && !e.isMiniBoss) SFX.enemyDeath("dragon_roar");
          else if (e.kind === "imugi") SFX.enemyDeath("dragon_roar");
          else if (e.kind === "baekho") SFX.enemyDeath("tiger_roar");
          else if (GHOST_DEATH_KINDS[e.kind]) SFX.enemyDeath("ghost_death");
          else if (DEMON_DEATH_KINDS[e.kind]) SFX.enemyDeath("demon_death");
          spawnEffect(e.x, e.y, 56, "#fca5a5", 34, e.speechText || pickRandom(MOB_GROANS.death));
          enemies.splice(i, 1);
          continue;
        }

        // [v35] 히트스톱 — 맞은 순간 아주 짧게 몸과 타이머가 멈춰 타격이 묵직하게 꽂힌다
        if (e.hitstop > 0) { e.hitstop = Math.max(0, e.hitstop - dt); e.isMoving = false; continue; }
        if (e.hurtTimer > 0) e.hurtTimer -= dt;
        if (e.stunTimer > 0) e.stunTimer -= dt;
        if (e.attackCooldown > 0) e.attackCooldown -= dt;
        if (Math.abs(e.vx) > 5) { e.x += e.vx * dt; e.vx *= Math.pow(0.02, dt); }
        if (e.z > 0 || e.vz !== 0) {
          e.z += e.vz * dt; e.vz -= TUNING.gravity * 0.85 * dt;
          if (e.z <= 0) { e.z = 0; e.vz = 0; }
        }

        e.isMoving = false;
        if (e.specialCd === undefined) e.specialCd = s36(3 + Math.random() * 3);
        if (e.specialTimer === undefined) e.specialTimer = 0;
        if (e.specialCd > 0) e.specialCd -= dt;

        // ═════════════════════════════════════════════════════════════════
        // [v63.7] 👹 두목 산적 계단 하강 연출 — 계단 위 작은 모습 → 마당 앞 큰 모습
        //   시작 조건: 막 전환 암전이 다 걷히고(ZONE_FADE.phase 'none'), 대화창이 닫힌 뒤.
        //   (update 자체가 state.mode !== 'playing' 이면 위에서 일찍 빠지므로 대화 중에는 안 돈다)
        //   하강 중에는 적 경계(clampEnemyWalkY)·AI·피격을 유예하고,
        //   마당에 닿으면 phase 'done' → 다음 프레임부터 평소 전투 AI 로 돌아간다.
        // ═════════════════════════════════════════════════════════════════
        const des = e.introDescent;
        if (des && des.phase !== "done") {
          if (des.phase === "wait") {
            const fadeOff = (typeof ZONE_FADE === "undefined") ||
              (ZONE_FADE.phase === "none" && ZONE_FADE.a <= 0.02);
            const talkOff = (typeof dialogueQueue === "undefined") || dialogueQueue.length === 0;
            if (fadeOff && talkOff) { des.phase = "walk"; des.t = 0; }
          }
          if (des.phase === "wait") {
            // 대기 중에는 계단 위에 그대로 선다 — AI 도 경계도 둘러보지 않는다
            //   (재방문처럼 대화 없이 들어와도 암전 중에 미리 내려오지 않는다)
            e.x = des.fromX;
            e.y = des.fromY;
            e.isMoving = false;
            continue;
          }
          if (des.phase === "walk") {
            des.t = Math.min(des.dur, des.t + dt);
            const k = des.t / des.dur;                       // 0(계단 상단) → 1(마당)
            e.x = des.fromX + (des.toX - des.fromX) * k;
            e.y = des.fromY + (des.toY - des.fromY) * k;
            e.facing = -1;
            e.isMoving = true;                               // 걷기 모션
            if (des.t >= des.dur) {
              des.phase = "done";
              e.x = des.toX;
              e.y = des.toY;
              e.isMoving = false;
              e.attackCooldown = 1.1;                        // 착지 직후 바로 때리지 않게
              setEnemySpeech(e, "어디서 굴러온 놈이냐! 이 동굴은 내 사당이다!", 3.4);
              state.shake = Math.max(state.shake || 0, 5);   // 발을 내딛는 묵직함
            }
            continue;                                        // 하강 중 경계·AI 유예
          }
        }

        if (e.knockdownTimer > 0) {
          e.knockdownTimer -= dt; e.attackTelegraph = 0; e.specialTimer = 0;
        } else if (e.stunTimer <= 0 && e.hurtTimer <= 0) {
          if (e.specialTimer > 0) {
            e.specialTimer -= dt;
            if (e.specialTimer <= 0) executeEnemySpecial(e);
          } else if (e.attackTelegraph > 0) {
            e.attackTelegraph -= dt;
            if (e.attackTelegraph <= 0) {
              const inMelee = Math.abs(player.x - e.x) < enemyReach(e) && Math.abs(player.y - e.y) < (e.kind === "geoshin" ? 46 : 36) && player.z < 25;
              if (e.isRanged && !inMelee) {
                fireEnemyArrow(e, player.x - e.x, player.y - 30 - e.y);
              } else if (inMelee) {
                hurtPlayerFromEnemy(e.isBoss ? 18 : 9, e.x);
              }
              e.attackCooldown = e.isBoss ? ENEMY_CD_ATTACK.boss : (e.isRanged ? ENEMY_CD_ATTACK.ranged : ENEMY_CD_ATTACK.melee);
            }
          } else {
            const dx = player.x - e.x, dy = player.y - e.y;
            if (Math.hypot(dx, dy) < 760) {
              if (Math.abs(dx) > 5) e.facing = dx > 0 ? 1 : -1;
              const ideal = e.isRanged ? 280 : enemyStandoff(e);
              const gap = e.isRanged ? 100 : 0;
              if (Math.abs(dx) > ideal + gap || Math.abs(dy) > (e.isRanged ? 48 : 16)) {
                const ang = Math.atan2(dy * 1.2, dx);
                e.x += Math.cos(ang) * e.speed * ENEMY_MOVE_SCALE * dt;
                e.y += Math.sin(ang) * e.speed * ENEMY_MOVE_SCALE * 0.8 * dt;
                e.isMoving = true;
              } else if (e.isRanged && Math.abs(dx) < 170) {
                e.x -= Math.sign(dx || 1) * e.speed * ENEMY_MOVE_SCALE * 0.55 * dt;
                e.isMoving = true;
              } else if (e.attackCooldown <= 0) {
                // [v35] 예비동작을 1.5배 길게 — 모션을 보고 점프·다리걸기·박치기로 대응할 수 있다
                e.attackTelegraph = e.isRanged ? ENEMY_TELE_RANGED : ENEMY_TELE_MELEE;
                e.teleMax = e.attackTelegraph;
                e.isMoving = false;
              }
              if (!e.isBoss && e.specialCd <= 0 && e.attackTelegraph <= 0 && Math.abs(dx) < (e.kind === "geoshin" || e.kind === "imugi" ? 400 : 360) && Math.abs(dy) < 70) {
                e.specialTimer = ENEMY_SPECIAL_WINDUP;
                e.specialMax = ENEMY_SPECIAL_WINDUP;
                e.specialCd = s36(8) + Math.random() * s36(4);
                e.attackCooldown = s36(3.2);
                e.isMoving = false;
              }
            }
          }
        }
        e.x = isCave2Room()                          // [v63.7] 보스방은 마당 폭 안에서만
          ? Math.max(CAVE2_WALK_X1 + 30, Math.min(CAVE2_WALK_X2 - 30, e.x))
          : Math.max(60, Math.min(TUNING.worldW - 60, e.x));
        e.y = clampEnemyWalkY(e.x, e.y);   // [v62.2] 적·보스는 바닥 전투 구역까지만 (계단·다리 위로 못 올라온다)
      }

      for (let i = effects.length - 1; i >= 0; i--) {
        effects[i].life -= dt; effects[i].z += 28 * dt;
        if (effects[i].life <= 0) effects.splice(i, 1);
      }

      justPressed = {};
    }

    // =========================================================================
    // [렌더링]
    // =========================================================================
    // 도별 산속 계절 테마 (봄·여름·가을·겨울)
