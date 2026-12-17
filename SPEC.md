# SPEC — 착귀갑사-연 (捉鬼甲士·緣) 저장소 규칙서

> 이 문서는 피클·제미나이·챗GPT 등 **여러 AI와 사람이 같은 저장소를 함께 고칠 때 지키는 공용 규칙**이다.
> 코드를 고치기 전에 이 문서를 끝까지 읽고, 고친 뒤에는 아래 「검수 체크리스트」를 그대로 밟는다.
> 기준 판: **`[v63.10.3]`**(2026-12-17). **PC 키 개편** 판이다 — 이동은 방향키 전용, 공격/차지는 `Space`,
> 점프는 `Ctrl`, 스킬은 `Q/W/E/R/T`, 상호작용은 `F`/`Enter`. 가까이 가면 캔버스 주인공 머리 위에
> 작은 **`[F]` 배지**가 뜬다. 모바일 5버튼·차지 임계값(0.38초)·손맛·연출 수치는 v63.10.2.1 그대로다.
> 아래 「v63.10.3 변경 요약」 참고.
> (이하 v63.10.2.1 설명) v63.10.2 의 연타 시계·검궤 정리는 그대로 두고,
> 강찬 시트 **43번 컷(원화 자체가 다른 컷의 57% 크기로 작게 그려진 하단베기)** 을 **모든 시퀀스에서 제외**한 판이다.
> 그 컷이 평타 1타·다리걸기의 **마지막 컷**이라 매번 그 작은 자세로 끝나 "캐릭터가 작아진다"로 보였다.
> 원화(WebP)는 손대지 않았고, 아래 「v63.10.2.1 변경 요약」 참고.
> (이하 v63.10.2 설명) v63.10.1 의 **수묵·불티 WebP 시트 3장** 연출은 그대로 두고,
> **평타·무공의 검궤 '오버레이'를 껐으며**(캐릭터 시트가 이미 검궤를 갖고 있다), **무공 연타 시 모션이
> 첫 컷(낮게 웅크린 베기)에 붙어 있던 버그**를 고친 판이다. 게임 규칙·좌표·저장 형식·손맛 수치는 그대로다.
> 바뀐 것은 아래 「v63.10.2 변경 요약」 참고.

---

## 0-0. v63.10.3 변경 요약 (2026-12-17)

**PC 키 개편 판.** 키보드 조작을 격투게임식으로 다시 배치했다. 게임 규칙·좌표·저장 형식·에셋·
손맛(v63.9)·연출(v63.10~v63.10.2.1) 수치는 **하나도 건드리지 않았다** — 바뀐 것은 **입력 배정**과
**상호작용 안내 표시** 둘뿐이다.

| 항목 | v63.10.2.1 | v63.10.3 |
|---|---|---|
| 이동 | 방향키 + `WASD` | **방향키 전용** (`ArrowLeft/Right/Up/Down`) — `DIR_KEYS`·`update()` 이동·`heldUp()`/`heldDown()` 에서 `KeyW/A/S/D` 제거 |
| 공격·차지 검기 | `J` / `Z` (`ATTACK_KEYS`) | **`Space`** 하나 — 누르고 있으면 모으기, 떼면 차지(0.38초↑) 또는 4연타 |
| 점프 | `Space` | **`Ctrl`**(`ControlLeft`·`ControlRight`) — `preventDefault` 하지 않아 `Ctrl+R`·`Ctrl+W`·`Ctrl+T`·`Ctrl+Shift+R` 같은 브라우저 단축키를 막지 않는다 |
| 스킬 1 / 2 | `Q` / `E` | **`Q` / `W`** (`castComboSlot(0)` / `castComboSlot(1)`) — `W` 가 더 이상 위쪽 이동이 아니라 스킬2 |
| 회피 | `C` / `L` | **`E`** (`startDodge()`) |
| 이기어검술 | `R` | `R` 그대로 (`castYiGiSword()`, 강찬 전용) |
| 특수기 | `K` / `X` | **`T`** (`pressHeavyOrSpecial()` — ↓ 다리걸기 · ↑ 반격 · 공중 발차기) |
| 상호작용 | `F` | **`F` 또는 `Enter`** (`NumpadEnter` 포함) — `state.mode === "playing"` 이고 `state.nearbyInteract` 가 있을 때만 |
| 교대 | `Shift` / `Tab` | 그대로 |
| 공격 입력 가드 | 없음(`onAttackPress` 는 keydown 마다) | **`pcUiBlocked()`** — 모달(`.full-modal.open`)·프리로드 필름(`#pf-film.on`)·초기화 확인(`#reset-confirm.open`)·타이틀(`#start-modal.active`)·프롤로그(`#prologue-overlay.on`)·DEV 에디터(`editorState.on`)·DEV 튜닝 패널(`body.tuning`)일 때는 공격·상호작용 입력을 게임으로 보내지 않는다. 대화창은 `state.mode === "dialogue"` 로 걸러 **`Space`/`Enter` 가 다음 대사만** 넘긴다 |
| 대화 닫기 직후 | — | 대화를 닫은 `Enter` 는 그 입력을 소모한다(`justPressed[e.code] = false`) — 다음 프레임에 같은 키가 상호작용으로 다시 먹지 않는다 |
| 캔버스 `[F]` 배지 | 없음 | `state.mode === "playing"` + `state.nearbyInteract` 일 때 **주인공 머리 위**(`y − z − 238×zoneDepth − 20`)에 34×24 배지 — 어두운 판 + 노란 테두리(은은한 맥동) + `[F]`. **DOM `#interact-prompt` 는 그대로** 함께 뜬다 |
| 모바일 | 5버튼(공격·스킬1·스킬2·점프·회피) | **그대로** — 버튼 추가·삭제 없음, `--ui-s` 배율(780×310 에서 0.58)도 그대로 |
| 차지 임계값 | `CHARGE_THRESHOLD 0.38` | **그대로**(PC `Space` 홀드·모바일 `#btn-atk` 홀드 동일) |
| 메뉴 도움말 | 터치·커맨드 안내만 | `☰ → ⚙️ 기타` 아래에 **PC 키 두 줄** 추가(방향키·Space·Ctrl·Q/W·E·R·T·F/Enter·Shift) |
| 배지·쿼리 | `[v63.10.2.1]` · `?v=63.10.2.1` | `[v63.10.3]` — **수정한 파일만**: `js/player.js` · `js/update.js` · `js/draw.js` · `index.html` |

**실측(헤드리스 Chromium 1024×576 · 로컬 서버)**
- 이동: `ArrowRight` **+80.5px** · `ArrowLeft` **−80.5px** · `ArrowUp` **−68.4px** · `ArrowDown` **+68.4px** / `KeyD`·`KeyA`·`KeyS` **0px**,
  `KeyW` 는 **`moveVx`·`moveVy` 0 · `isMoving` false** (스킬2만 발동)
- 공격: `Space` 탭 4회 → `kc1 → kc2 → kc3 → kc4` / **0.30초 홀드 = `kc1`(차지 아님)** · **0.42초 홀드 = `kc_charge` + 반달 검기 1발**
- 점프: `Ctrl` → `z` 최대 **59px**, 착지 후 0 / `Space` 는 `z` 0(점프하지 않음)
- 스킬: `Q` → `kc_a1`(skillActiveTimer 1.02s) · `W` → 특수 `kc_sweep`/`kc_headbutt_kick` · `E` → 회피 0.29s ·
  `R` → 이기어검 시전 0.92s · `T` → `kc_headbutt_kick` · `Shift`·`Tab` → 강찬↔새령 교대
- 상호작용: NPC 40px 앞에서 `nearbyInteract` 생성 → **`F`·`Enter` 모두 대화 열림**, 멀어지면 `nearbyInteract null` + 배지 사라짐
- `[F]` 배지: 머리 위 120×80 영역에서 노란 픽셀 **219개**(배지 있음) / 대상이 없을 때 **0개** — 모바일 780×310 에서도 **201개**
- 가드: 대화 중 `Space` 0.5초 홀드 → 공격 0·검기 0 / `#start-modal` 이 열린 상태에서 `Space` → 공격 0
- 모바일: 버튼 5개(56·49·49·37·39px) · 무리 150×114(게임 상자 27.2%×36.7%) · 터치 탭 `kc1` · 터치 홀드 `kc_charge`+검기 1발 · 플로팅 패드 이동 정상
- 회귀 없음: `__v638.anchorMath('kangchan',0/40)` **235.1 / 202.1px · scale 2.0625**, `footProbe` `footDy −1 · cxDy −1.1`,
  `__v639.warpTable('kc1')` q0.32=0.32, `__v6310` caps·spec 그대로, `SKILL_MOTION.kc_a1 = [40,41,42]`(43 없음),
  무공 시전 `arc 0 · arcSkipped 1`, `preview('kc_charge')` `arc 1`, 저장→새로고침→이어하기 정상,
  **pageerror 0 · console error 0 · HTTP 4xx/5xx 0 · 평균 60.6fps**

검수 훅: 새 전역은 `pcUiBlocked()` 하나(`js/player.js`). 기존 `__v636`·`__v637`·`__v638`·`__v6381`·`__v639`·`__v6310` 은 글자 그대로다.

---

## 0-1. v63.10.2.1 변경 요약 (2026-12-16)

**작은 컷 제거 판.** 실기기(모바일 크롬)에서 호랑이 무공(`kc_a5`)을 연타하다 **마지막 타격 순간 캐릭터가
작아지며 하단베기 자세**가 나오던 증상의 원인은 **강찬 시트 43번 컷의 원화**였다. 48~51(호랑이 컷)은 정상이고,
43번만 **다른 컷의 57% 크기**로 그려져 있다.

**왜 호랑이 연타 끝에 그 컷이 나왔나** — 무공 버튼 1칸(콤보 슬롯)의 **기본값이 `["kc_a1", "kc_a5"]`** 이고
`castComboSlot()` 이 누를 때마다 `COMBO_IDX` 를 넘긴다. 그래서 연타하면 **철두박치기(kc_a1) → 호랑이 포효파(kc_a5) →
다시 철두박치기**가 번갈아 나가고, `SKILL_MOTION.kc_a1 = [40, 41, 42, 43]` 의 **마지막 43번이 그 작은 하단 자세**다.
무공의 `skillActiveTimer` 가 1.04초인데 `kc_a1` 모션은 0.4초라, **43번이 약 0.6초간 화면에 붙어 있다**(실측 550ms 간격 탭에서
5.5초 동안 **109프레임 = 1.22초** 노출). 48~51 다음에 그 작은 컷이 오니 "호랑이 연타 막타가 축소"로 보였다.
같은 이유로 평타 1타(`attack1`)·하단 다리걸기(`sweep`)의 **마지막 컷**, 산군 맹호 돌진(`kc_a8`)·차지 검기(`kc_charge`)의
**끝 컷**도 그 컷이어서 마무리 일격·차지 자세가 항상 작은 자세로 끝났다.
**원화 파일은 그대로 두고 시퀀스에서만 뺐다**(사용자 지정: "그 부분을 지워도 됨").

| 항목 | v63.10.2 | v63.10.2.1 |
|---|---|---|
| 강찬 `attack1`(평타 1타) | `[40, 41, 42, 43]` — 마지막이 작은 컷 | **`[40, 41, 42]`** |
| 강찬 `sweep`(↓+특수 하단 다리걸기) | `[40, 41, 42, 43]` | **`[40, 41, 42]`** |
| `SKILL_MOTION.kc_a1`(철두박치기) | `[40, 41, 42, 43]` | **`[40, 41, 42]`** |
| `SKILL_MOTION.kc_a8`(산군 맹호 돌진) | `[41, 42, 43]` | **`[41, 42]`** |
| `SKILL_MOTION.kc_charge`(차지 반달 검기) | `[40, 43]` — 0.17초 뒤 **43 에 붙어** 0.35초를 그 자세로 버팀 | **`[40]`** — 차지 자세(40)를 유지 |
| 원화·굽기 | — | `assets/sprites/kangchan.webp` **파일 그대로**. 43번은 어떤 시퀀스에도 없으므로 **굽지도 그리지도 않는다**. 배율표(`heroFrameScale`)·`CHAR_SPRITE_TUNE`·발바닥 앵커(`footDy`)·DEV 튜닝 패널 로직 **무변경** |
| 배지·쿼리 | `[v63.10.2]` · `?v=63.10.2` | `[v63.10.2.1]` — **수정한 파일만**: `js/assets.js` · `js/animation.js` · `index.html` |

**실측(수정 전 → 후, 같은 자리·원근 1.0)**
- 그려지는 키: 서기(0번) **235.1px** · 40/41/42 **202.1/202.1/200.1px(85~86%)** · **43번 134.1px(57%)** · 48~51 **191.8~208.3px(82~89%)**
- 시나리오별 그려진 컷(수정 후, 전부 `43 = 0회`): 평타 단독 `40·41·42` / 4연타 `48·49·50 → 56·57·58 → kick 56~59 → 40·41·42` /
  다리걸기 `40·41·42` / 박치기 `48·49·56·57` / **차지 `sk_kc_charge 40`** / **전진+호랑이 연타 `48·49·50·51`(막타·복귀 포함)** /
  철두박치기 `40·41·42` / 맹호 돌진 `41·42`
- 배율: 강찬이 그린 모든 컷 `heroFrameScale` **2.0625**(걷기 2.1017 은 v63.9 그대로) — 갈라짐 0건
- 오류 0건(pageerror·console·HTTP 4xx/5xx) · `새령` 시트의 40~45번은 **다른 그림**이라 그대로(무변경)
- **연타 재현 비교**(스킬1 버튼을 550ms 간격으로 10번, 전진 유지): v63.10.2 는 매번 `kc_a1 40→41→42→`**`43(134px)`**`→ kc_a5 48→49→50→51`,
  **43번 109프레임(1.22초)** / v63.10.2.1 은 `kc_a1 40→41→42` 에서 42(200px)를 유지하고 바로 `kc_a5 48~51` — **43번 0회**

검수 훅은 v63.10.2 와 같다(`window.__v6310`·`__v638.anchorMath`·`__v639`) — 새 파일·새 전역 없음.

---

## 0-2. v63.10.2 변경 요약 (2026-12-16)

**연타 버그 판.** 전진(이동 입력 유지) 상태에서 **호랑이 무공(kc_a5 호랑이 포효파)을 연타**하면
낮게 웅크려 베는 첫 컷에 캐릭터가 붙어 있고 그 위로 330px 짜리 수묵 검궤가 겹겹이 덮여,
플레이어가 "캐릭터가 비정상적으로 작아진다"고 느꼈다. **스프라이트 배율 자체는 한 번도 줄지 않았다**(아래 실측) —
원인은 **① 매 시전마다 모션 시계가 0 으로 되돌아가 첫 컷에 고정**된 것과 **② 평타·무공에 시트 검궤를 한 장 더 얹은 것**이었다.

| 항목 | v63.10.1 | v63.10.2 |
|---|---|---|
| 무공 모션 시계 | `castActiveSkill` 이 매 시전마다 `lastMotionSignature = ""` → 스프라이트가 **첫 컷(48)** 에 붙음. 게다가 `drawSpriteFrameAt` 의 v63.9 **공격 타이밍 곡선**이 `sk_` 모션까지 덮어써(`animKey.indexOf("skill")` 검사는 `skill1`·`skill2` 만 잡는다) `attackTimer` 가 매번 0.5 로 되돌아가므로 `elapsed ≈ 0` 고정 | 같은 무공이 재생 중이면 **시계를 이어 간다**. 모션 길이(`SKILL_MOTION frames/fps = 0.5초`)를 다 채운 뒤의 시전에서만 첫 컷부터 다시 휘두른다 → 연타하면 **48→49→50→51 반복** |
| `sk_` 모션과 공격 곡선 | `sk_kc_a5` 가 공격 곡선에 걸려 첫 컷 고정 | **`isSkillMotion`**(`skill…` 또는 **`sk_…`**)은 곡선에서 제외 — 무공은 자기 fps 로 재생 |
| 평타·무공 검궤 오버레이 | `spawnSlashArc` 가 모든 동작에 시트 검궤를 그림(무공 341~356px) → 시트 자체 검궤와 **이중**, 연타 시 3~4장 겹침 | **`VFX_ARC_SHEET_ON`** 표에 있는 동작만 그린다 — 지금은 **차지·검기 3종**(`kc_charge`·`sr_charge`·`sr_charge_dash`)만. 평타·무공은 `arcSkipped` 로 세고 **아무것도 그리지 않는다** |
| 보존 | — | `assets/vfx/slash_kang.webp`·`slash_sae.webp` **파일과 그리기 코드 그대로**(v63.10.3 차지/검기용). `hit_impact`(0~4프레임+4번 후반 페이드)·`vfxLunge`(12/14/22·공중 8)·적 경련·피격 플래시·히트스톱·방향성 카메라 펀치·참격선·스파크·링·암전·잔상 전부 그대로 |
| 배지·쿼리 | `[v63.10.1]` · `?v=63.10.1` | `[v63.10.2]` — **수정한 파일만**: `js/skills.js` · `js/sprites.js` · `js/vfx.js` · `index.html` |

**실측(수정 전 → 후)**
- 프레임 배율: 강찬 0·48·49·50·51 컷 모두 **`heroFrameScale` 2.0625**(원근 배율 곱 전). 굽는 배율 `bakedSc` = 배율 × `dq` 로 **항상 일치** — 누적·이중 축소 0건
- 연타 중 그려진 컷: `[48]` → **`[48, 49, 50, 51]`**
- 무공 연타 중 검궤 오버레이: 최대 **4장 겹침** → **0장**(`stat().arc 0 · arcSkipped 26`)
- 캐릭터 픽셀 노출률(무공 순간, 같은 화면 차분): 검궤 1장 **66.8%** · 4장 겹침 **60.4%** → **100%**
- 시트 아트 자체: 첫 컷(48)은 웅크린 자세라 서기(≈208px)보다 **17% 짧고** 발이 바닥에서 **4~16px** 뜬다(아트 고유값 — 배율 버그 아님). 49~51 컷은 서기와 거의 같다

---

## 0-3. v63.10.1 변경 요약 (2026-12-16)

**그림 판(2차).** v63.10 이 코드로 그리던 **두꺼운 네온 초승달 검궤**와 **뾰족한 다각형 별표(💥) 스파크**를 지우고,
사용자가 만든 **수묵·불티 투명 WebP 시트 3장**(`assets/vfx/slash_kang.webp`·`slash_sae.webp`·`hit_impact.webp`)을
프레임 단위로 재생한다. 평타·근접 베기에는 **바라보는 방향으로 짧게 파고드는 전진 스텝**이 붙고,
여러 적이 한꺼번에 맞을 때 **피격 말풍선·데미지 숫자가 주인공을 덮지 않도록** 상한·오프셋을 걸었다.
좌표·저장 형식·**v63.7~v63.10 의 손맛 수치는 그대로**다(적 경련·피격 플래시·방향성 카메라 펀치·막타 넉백·암전 대비 보존).

| 항목 | v63.10 | v63.10.1 |
|---|---|---|
| 검궤 | Canvas 2D 벡터 초승달(`vfxArcBand` 10겹 + `lighter`) | **투명 WebP 시트** `vfxDrawSheetFrame()` — 3열×2행의 **앞 5프레임(0~4)만**, `source-over` |
| 검궤 규격 | `VFX_MOVE` 의 `[등급, 벌어짐, 반지름, 두께, 기울기, 수명]` 로 벡터를 그림 | 같은 표에서 **지름(`r × 1.85`)·수명·기울기**만 쓰고 회전은 `× 0.34` + 타수 변주. 벡터 경로 함수(`vfxArcBand`)·`VFX_ARC_LAYERS`·칼끝 섬광 제거 |
| 타수 변주 | 없음 | **`VFX_SHEET_VARY`** — 1타 0rad/1.00 · 2타 **−0.22rad/0.97** · 3타 +0.16rad/1.05 · **막타 −0.10rad/1.12**, 3등급(차지·무공)은 ×1.10 |
| 위치 | `player.x + facing×26`, `player.y − 56` | `player.x + facing×26`, **`player.y − 104`**(몸통 한가운데) + 전방 `size × 0.17`, 좌 보기면 `ctx.scale(-1,1)` 반전 |
| 프레임·페이드 | 벡터라 없음 | `vfxFrameOf(k)` — `frameCount 5`, **인덱스 0~4 고정**, **4번 프레임 후반부에서 `globalAlpha` 1→0** (6번 칸 워터마크 원천 차단) |
| 적중 임팩트 | `assets/sprites/fx/impact.webp`(뾰족한 별표, `seq:[0,1]`) | **`hit_impact.webp` 시트** — `vfxImpact()` 가 피격 적 몸통 중심(`y−104`)에 약타 **146px** · 막타 **196px**, 랜덤 회전 ±0.23/±0.31rad · 지터 ±4.5px. 상한 10 |
| 전진 스텝 | 즉시 좌표 이동(`+16`/`+30`, 경계 무시) | **`vfxLunge(px)`** — 약타 **12px** · 3타 **14px** · 막타 **22px** · 공중 약타 8px, 5px 씩 나눠 `fieldStepClamp()` 를 타므로 **물·절벽·담장·`FIELD_BLOCK_BOXES_JEONLA`·`cave2` 박스를 넘지 않는다** |
| 돌진 클램프 | `dashVx` 이동에 보정 없음 | 박치기·다리걸기 돌진도 `fieldStepClamp()` 를 탄다 (`update.js` 대시 분기) |
| 다수 피격 숫자 | 제한 없음 | `vfxPopupSlot()` — 0.16초 창에 **3개까지**, 2·3번째는 `dx ±13`·`dy −14/−28`, 같은 기술명은 **한 번만**. 초과분은 숫자·기술명만 생략(연출은 그대로) |
| 다수 피격 말풍선 | 제한 없음 | `vfxBubbleSlot()` — 한 프레임 **2개까지**(보스 예외), 두 번째는 **30px 위**, 주인공 몸통과 걸치면 **추가 34px 위** |
| 보존 | — | 적 경련(3/5px)·피격 플래시(0.042/0.058초)·방향성 카메라 펀치(1.7/4.0)·막타 넉백 ×1.35·암전 0.055초·충격파 링·흙먼지·참격선·비산 스파크·전진 베기 잔상 |
| 금지 | — | `ctx.shadowBlur` · `ctx.filter` **0건**(주석 경고 1줄), 새 오프스크린 캔버스 0장, `import/export` 없음 |
| 배지·쿼리 | `[v63.10]` · `?v=63.10` | `[v63.10.1]` · `?v=63.10.1` — **수정한 파일만**(`index.html`·`js/vfx.js`·`js/combat.js`·`js/player.js`·`js/draw.js`·`js/render-enemy.js`·`js/update.js`) + 시트 3장은 `assets/vfx/…?v=63.10.1` |

검수 훅: `window.__v6310`(`version "v63.10.1"`) = `caps()` · `counts()` · `stat()` · `arcs()` · `lines()` · `punch()` · `dim()` · `flash()` · `spec(kind)` ·
`preview(kind, char)` · `hold(v)` · `reset()` + **[v63.10.1] `sheets()` · `frameOf(k)` · `impactSheet()` · `lunge(px)` · `popup()` · `bubbles()`**.

---

## 0-4. v63.10 변경 요약 (2026-12-15)

**타격감 판(1차).** 때리는 맛을 화면으로 만든 판이다. 평타·특수·무공이 **실제로 휘두르는 순간**에 맞춰
캐릭터 체급의 1.5~2배 크기 **초승달 검궤**가 그려지고, 맞은 적은 **경련 + 흰 플래시**로 튕기며,
**카메라가 공격 방향으로 밀렸다 탄성 복귀**한다. 막타·강스킬에는 **참격선·스파크·발밑 충격파 링·짧은 암전 대비**가 더 붙는다.
좌표·저장 형식·에셋·v63.7~v63.9.1 기능과 손맛 수치는 손대지 않았고, 연출은 **새 파일 `js/vfx.js` 한 곳**에만 있다.

| 항목 | v63.9.1 | v63.10 |
|---|---|---|
| 대형 초승달 검궤 | 없음 | **`spawnSlashArc(kind)`** — Canvas 2D 벡터 경로(`vfxArcBand`) + `globalCompositeOperation = "lighter"`. 폭을 10겹으로 나눠 중심으로 갈수록 뜨겁게(외곽 주황·자줏 → 심 흰금·청백) |
| 검궤 크기 3등급 | — | **1등급(평타 1~3타)** r 100~116 · 폭 25~31 · 0.135~0.165초 (날카롭고 빠른 호) / **2등급(막타·특수)** r 124~146 · 폭 36~44 · 0.195~0.225초 / **3등급(차지·무공)** r 160~172 · 폭 50~56 · 0.255~0.275초 |
| 캐릭터 색 대비 | — | **강찬** 외곽 주황 화염(249,120,34) + 중심 흰금색(255,252,232) · **새령** 외곽 자줏(150,84,250)·청색(120,180,255) + 중심 청백색(236,250,255) |
| 검궤 그려지는 때 | — | 공격 진행도 q 가 **`PLAYER_HIT_PROGRESS[kind] - 0.05`** 를 넘는 프레임에 한 번(`vfxSwingTick`) — 판정이 터지는 순간의 컷과 같은 구간이다. 무공은 `castActiveSkill` 이 3등급 검궤를 직접 내고 `vfxMarkSwing()` 으로 중복을 막는다 |
| 적 경련(Hit-Shake) | 없음 | 히트스톱이 걸린 동안 그 적만 **좌우 3px(약타) / 5px(막타)** 진동 — `sin((animTime - hitShakeAt) × 68 + seed)` |
| 피격 플래시 | 없음 | 적중 직후 **42ms(약타) / 58ms(막타)** — 같은 구운 프레임을 `lighter` 로 한 번 더 찍는 경량 합성. **새 오프스크린 캔버스 0장** |
| 방향성 카메라 펀치 | 무작위 `state.shake` 만 | **공격 방향으로 밀렸다 스프링 복귀**(k=640 · c=27). 약타 **2.1px** · 막타 **5.1px** 실측, 상한 ±7px. 다수 적 동시 적중에도 **더하지 않고 센 쪽만** |
| 관통 참격선 | 없음 | 적중 지점에서 적을 대각선으로 가르는 흰 직선 **80ms(약타) / 110ms(막타)** — 3겹 동심선 |
| 비산 스파크 | 없음 | 공격 방향으로 튀는 길쭉한 파편 **6개(약타) / 9개(막타)** — 상한 60 |
| 발밑 충격파 링·흙먼지 | 없음 | 막타·강스킬만 — 바닥의 얇은 타원 테두리(0.34초) + 흙먼지 6개. **같은 자리 0.16초 안 중복은 건너뛴다**(링이 겹쳐 타지 않게) |
| 강타 암전 대비 | 없음 | 막타·강스킬 적중 **55ms · alpha 0.30** 오버레이(실측 화면 밝기 0.747배) — 검궤·스파크가 선명히 튄다 |
| 전진 베기 잔상 | 회피 잔상만 | 돌진·전진 베기·강스킬 이동 구간에 **반투명 잔상 2~3장** (`player.afterimages`, 상한 10) |
| 막타 넉백 | v63.9 값 | **× 1.35** (`VFX_KNOCK_HEAVY`) |
| 상한 | — | 검궤 12 · 참격선 12 · 스파크 60 · 링 10 · 흙먼지 24 · 잔상 10 — 배열은 매 프레임 **제자리 압축** |
| 금지 | — | `ctx.shadowBlur` · `ctx.filter` 를 **새 연출에 쓰지 않는다**(vfx.js 0건 — 주석의 경고 문구뿐) |
| 배지·쿼리 | `[v63.9.1]` · `?v=63.9.1` | `[v63.10]` · `?v=63.10` — **수정한 파일만**(`skills.js`·`combat.js`·`update.js`·`render-enemy.js`·`draw.js`·`vfx.js`) |

검수 훅: `window.__v6310` = `caps()` · `counts()` · `stat()` · `arcs()` · `lines()` · `punch()` · `dim()` · `flash()` · `spec(kind)` ·
`preview(kind, char)` · `hold(v)`(진행도에 얼려 스크린샷) · `reset()`.

---

## 0-5. v63.9.1 변경 요약 (2026-12-15)

**DEV 도구 판.** 모바일 가로(780×310·844×390)에서 캐릭터 18종·동작 칩이 가로로 잘려 **오른쪽 끝 항목을 고를 수 없던 문제**를
`[◀] [<select>] [▶]` 구조로 바꿔 없앴다. 손대지 않은 것: v63.9 이동 감속·공격 타이밍·히트스톱, v63.8.1 모바일 비율(`--ui-s`)·`⛶ 전체화면`·`100dvh`,
v63.7 `cave2` 보스방, `js/main.js`(따라서 `window.__v639` 검수 훅도 글자 그대로).

| 항목 | v63.9 | v63.9.1 |
|---|---|---|
| 항목 선택 | 캐릭터·동작을 **가로 칩 나열**(`#tp-chars`·`#tp-anims` + `.tp-scroll`) | **`[◀] [<select>] [▶]`** — 목록은 OS 드롭다운이 그리므로 18번째 시트·마지막 동작까지 **잘림 없이 선택** |
| 순환 | 칩을 직접 찾아 눌러야 함 | **◀/▶ 한 칸씩**, 첫 항목에서 ◀ = 마지막, 마지막에서 ▶ = 첫 항목 |
| 터치 차단 | 전역 `* { touch-action: none; }` + 문서 `touchmove` 가드가 패널 안 스크롤을 막았다 | `#tune-panel`·하위에 **`touch-action: pan-x pan-y`**(드롭다운은 `auto`) + `pointerdown`·`touchstart`·`touchmove` **`stopPropagation()`** (`preventDefault` 없음 — 버튼·드롭다운을 막지 않는다) |
| 패널 위치·크기 | 왼쪽 **아래** 430×(≈193) — 서 있는 캐릭터를 가렸다 | 왼쪽 **위** 320×(193), 낮은 가로에서는 **286×153** — 발밑이 늘 보인다(세로 화면은 아래쪽 전체 폭) |
| 패널이 덮는 HUD | — | 튜닝 중에만 `.zone-badge`·`.left-hud` 를 감춘다(`body.tuning`, 맵 에디터의 `body.editing` 과 같은 방식). 닫으면 그대로 돌아온다 |
| 유지 | — | `scale ±0.01` · `footY ±1px` · `flipX` · 초기화 · `📋 JSON 복사` · DEV 모드가 꺼지면 패널·버튼 없음 |
| 배지·쿼리 | `[v63.9]` · `?v=63.9` | `[v63.9.1]` · `?v=63.9.1` (에셋 쿼리 포함 일괄) |

검수 훅: 새 전역 없음 — `window.__v638.panel()`(`key`·`anim`·`chars:18`·`anims`), `window.__v639`(손맛) 그대로.
새로 생긴 DOM: `#tp-char`·`#tp-anim`(select), `#tp-char-prev/next`·`#tp-anim-prev/next`(button). 없어진 DOM: `#tp-chars`·`#tp-anims`.

---

## 0-6. v63.9 변경 요약 (2026-12-15)

**손맛(조작감) 판.** 걸음을 뗄 때 미끄러지는 짧은 마찰, 공격의 선딜→휘두름 프레임 대비,
적에게 실제로 맞는 순간의 50ms 히트스톱을 넣었다. 좌표·저장 형식·화면 배치·에셋은 손대지 않았고,
v63.7 산적 소굴·v63.8 발바닥/그림자/튜닝 패널/시전 컷인·v63.8.1 모바일 비율/전체화면은 그대로다.

| 항목 | v63.8.1 | v63.9 |
|---|---|---|
| 이동 | 방향을 떼면 **그 프레임에 즉시 정지** | **감속 마찰** — 뗀 순간 속도 기준 감속도(속도 / `MOVE_STOP_TIME`)로 **약 0.09초** 동안 줄어 멈춘다. 걷기 8px · 달리기 9.5px 만큼만 미끄러진다 |
| 이동 구현 | 위치를 직접 더함 (`x += mx × spd × dt`) | `player.moveVx·moveVy`(px/s)로 굴리고, 감속 스텝도 `fieldStepClamp`·x 클램프·`clampWalkY` 를 그대로 탄다 |
| 감속 캔슬 | — | 공격·피격·넘어짐·스킬 시전·회피·히트스톱·점프로 상태가 바뀌면 잔여 속도를 **즉시 0** (미끄러지며 자세가 어긋나지 않는다) |
| 공격 프레임 | 시트 fps 로 **균일 재생** (kc1 = 100/100/100ms) | **선딜 묵직 + 휘두름 빠름** — 공격 진행도 q 를 `attackTimingProgress()` 곡선에 태운다. kc1 = **111/74/98ms**, kc2 = 117/72/94ms |
| 타격 시점 | `PLAYER_HIT_PROGRESS` (모션 진행도) | **그대로** — 곡선이 `hitAt` 을 꼭짓점으로 고정해, 맞는 순간의 컷·시각이 v63.8.1 과 같다 (kc1 41컷·141ms, kc2 49컷·164ms) |
| 히트스톱 길이 | 약타 35ms · 강타 65ms | **약타 45ms · 강타 60ms** (`HITSTOP_LIGHT`/`HITSTOP_HEAVY`) |
| 히트스톱 상한·가드 | 없음(`Math.max` 만) | **`HITSTOP_MAX` 75ms 상한** + **`HITSTOP_GUARD` 55ms 재적용 가드** (`applyHitstop()` 단일 경로) — 다단히트·다수 적 동시 적중에도 더해지지 않는다 |
| 히트스톱 중 오디오·시계 | — | 그대로 — 히트스톱은 `player.attackTimer`·모션만 멈추고 **게임 루프·`state.animTime`·Web Audio 는 계속 흐른다** (`dt` 는 `loop()` 에서 0.05 상한) |
| 배지·쿼리 | `[v63.8.1]` · `?v=63.8.1` | `[v63.9]` · `?v=63.9` (에셋 쿼리 포함 일괄) |

핵심 상수(`js/core.js`): `MOVE_STOP_TIME 0.09` · `MOVE_STOP_SNAP 6` · `ATK_WARP_WINDUP 1.45` · `ATK_WARP_SWING 0.85` ·
`HITSTOP_LIGHT 0.045` · `HITSTOP_HEAVY 0.060` · `HITSTOP_MAX 0.075` · `HITSTOP_GUARD 0.055`.

검수 훅: `window.__v639` = `stopMs` · `moveStop` · `velocity()` · `hitstop()` · `warp(kind,q)` · `warpTable(kind)` · `attackNow()` · `stopDistance(v)`.

---

## 0-7. v63.8.1 변경 요약 (2026-12-15)

**폰을 가로로 눌렀을 때 화면을 가리던 HUD·버튼을 게임 상자 비율에 맞춰 줄이고, 주소창을 걷어낼 `⛶ 전체화면` 버튼을 넣은 판.**
게임 규칙·좌표·저장 형식은 손대지 않았다. `1024×576` 이상(데스크톱·태블릿 가로)은 **v63.8 과 같은 크기·위치**다.

| 항목 | v63.8 | v63.8.1 |
|---|---|---|
| 화면 배율 손잡이 | 없음 (모든 HUD·버튼이 고정 px) | **`--ui-s`** — `js/hud.js` `dhLayout()` 이 `#game-wrap` 실제 크기를 재서 넣는다. `min(W/1024, H/576)` 을 **1 로 상한**, **0.58 로 하한**(손가락보다 작아지지 않게) |
| 미니맵·퀘스트 칸(왼쪽 위) | 226px · 미니맵 76px 고정 | `calc(226px * var(--ui-s))` · `calc(76px * var(--ui-s))` — 780×310 에서 **131px · 44px** |
| 우하단 4버튼 무리 | 258×196 고정 (780×310 게임 상자의 **46.8%×63.2%**) | `transform: scale(var(--ui-s))` — 같은 화면에서 **150×114 (27.2%×36.7%)** |
| 세로 화면(폰 세로) | 미니맵 72px · 무리 0.72배 | **그대로** (세로 규칙이 뒤에 있어 `--ui-s` 를 덮는다) |
| 브라우저 높이 | `100vh` | **`100dvh`** (모르는 브라우저는 `100vh` 폴백) — 주소창이 접히면 게임 상자가 그만큼 커진다 |
| 전체화면 | 없음 | **`☰ 메뉴 → 기타 첫 줄 `⛶ 전체화면`** — `requestFullscreen()` + `screen.orientation.lock('landscape')` 시도(실패·미지원은 조용히 무시), `fullscreenchange` 로 라벨 `⛶ 전체화면`/`⛶ 전체화면 해제` 갱신 |
| 낮은 가로 화면의 ☰ 메뉴 줄 | 5개 항목이 한 줄에 꽉 참 | `@media (max-height:460px) and (orientation:landscape)` — 항목 10.5px·`em` 숨김·세부 패널 190px |
| 배지·쿼리 | `[v63.8]` · `?v=63.8` | `[v63.8.1]` · `?v=63.8.1` (에셋 쿼리 포함 일괄) |

검수 훅: `window.__v6381` = `uiScale()` · `boxes()`(게임 상자 대비 % 점유율) · `fullscreen()` · `toggle()`.

---

## 0-8. v63.8 변경 요약 (2026-12-15)

**그림이 서는 자리(발바닥)와 그림자, 그리고 배율을 만질 수 있는 손잡이**를 정리한 판.
게임 규칙·좌표·저장 형식은 손대지 않았고, v63.7 화면(특히 산적 소굴 두목 하강)은 그대로 보존했다.

| 항목 | v63.7 | v63.8 |
|---|---|---|
| 바닥 그림자 | 플레이어·적·NPC가 **제각각** (알파 0.45/0.45/0.42 · 반지름 규칙도 다름) | **`drawGroundShadow` 하나** — 옅게 번지는 바깥 타원 + 진한 중심 타원 2겹. NPC·플레이어·적 공통 |
| 그림자의 점프 반응 | `max(0.45, 1 - z/260)` 로 크기·진하기 동시 감소(계수 제각각) | z 260 에서 **크기 45% · 진하기 45%** 로 통일 |
| 그림자의 원근 | 플레이어=1회 · 적=1회(그림은 2회) → 어긋남 | **그려지는 그림 크기와 같은 값(edz)** 으로 그림자·HP 바를 맞춤 |
| 적 HP 바 높이 | 굽기 눈금만 반영 · 뒤에 선 적은 바가 머리보다 위에 떠 있음 | **실제 화면 원근(edz = depthQuant(ed)×ed)** 로 머리 위에 정확히 |
| 배율 손잡이 | `HERO_ANIM_SCALE`(동작별)·`HERO_FRAME_SCALE`(프레임 굽기)·`enemySpriteScale` 세 곳에 흩어짐 | 그 위에 **`CHAR_SPRITE_TUNE`(시트×동작 `{scale, footY, flipX}`)** 한 겹. scale 은 **굽는 값 안에서 한 번만** 곱한다 |
| 튜닝 도구 | 없음 | **DEV 🎛️ 스프라이트 튜닝 패널** — 시트/동작 선택 · 배율 ±1% · 발높이 ±1px · 좌우반전 · JSON 복사 |
| 3/4 시전 시트(`kangchan_cast`) | 이기어검 시전 1초 동안 옆모습 전투 컷 사이에 그대로 섞임 | **어두워지는 컷인**(가장자리 비네트)으로 격리 — `.18s` 페이드 인 · 마지막 `.28s` 페이드 아웃 |
| 시전 시트 튜닝 | — | `kangchan_cast` 는 4컷이 idle·castSeal·skill1·skill2 에 겹쳐 있어 **시트 전체 값(`"*"`)** 으로 튜닝 |
| 프레임 감사 | — | 전 시트 26종을 실제 픽셀로 점검(빈칸/어두움/각도). **깨진 프레임 0건** — 목록과 판정은 아래 참고 |
| 배지·쿼리 | `[v63.7]` · `?v=63.7` | `[v63.8]` · `?v=63.8` |

### 프레임 감사 결과 (2026-12-15, 26시트 전 컷)

`assets/sprites/*` 의 모든 컷을 1.4배 아틀라스 rect 그대로 잘라 픽셀 통계(알파 경계·평균 밝기·어두운 픽셀 비율)와
게임 크기(2.06배) 렌더로 눈으로 확인했다.

| 시트 | 컷 | 판정 | 조치 |
|---|---|---|---|
| `kangchan` | 42·43·48·49·50·51·58·64 (공격·피격) | 칼날 궤적의 분홍~금색 그라디언트 — **의도된 잔광**(검은 옷과 대비가 세 1배 화면에서만 튀어 보임) | 그대로 |
| `kangchan_cast` | 0~3 | 정면 3/4 각도 — 옆모습 전투 컷과 **각도가 다름** | 컷인으로 격리 |
| `kc_dodge` | 3 | 설계상 '그림자 돌진' 검은 실루엣 (평균 밝기 33 · 다른 컷 50) | 그대로 |
| `bandit_axe` | 10·11·13·14 | 짧은 자루 도끼 — 자루가 머리·몸 뒤로 가려져 1배에서는 떨어진 것처럼 보임 | 그대로 |
| `geoshin`·`cheonyeo`·`mangja`·`imugi`·`dokkaebi` | 특수 3~4번째 컷 | 몸 없이 이펙트만 있는 **연출 컷** | 그대로 |
| `gumiho`·`bandit_*` | 전 컷 | 발끝이 기준선보다 **+3~+5px 아래**(시트 단위 고정 오차) | 수치만 기록 — 패널로 미세조정 가능(기본값은 v63.7 그대로) |

---

## 0-9. v63.7 변경 요약 (2026-12-15)

전라도 산적 소굴(중간보스방, `cave2`)만 **1024×576 한 화면 고정 방**으로 다시 짓고, 두목 산적이 계단 위에서
작게 대기하다가 암전·대화가 끝난 뒤 계단을 걸어 내려오며 원근으로 커지는 연출을 넣은 판.
**다른 구역의 폭(2600)·원근 배율·경계는 손대지 않았다.**

| 항목 | v63.6 | v63.7 |
|---|---|---|
| 산적 소굴 폭 | 2600 (가로 스크롤) | **1024 고정** — `zoneW()` 가 `cave2` 에서만 1024, `cameraX = 0` |
| 배경 렌더 | 필드 파노라마 1.2695배 확대(가로 스크롤) | **원본 16:9 그대로 1024×576 에 1:1** — 제단·계단·양옆 횃불·아래 마당이 한눈에 |
| 배경 파일 `field_cave2.webp` | 2048×483 세로 크롭 | **1280×720 (16:9 원본 전체)** |
| 걷는 곳 | 돌판·계단 위까지 (y 190~516) | **아래 돌바닥 마당 하나** (x 220~860 · y 340~515) |
| 진입 불가 | 물길·바위 벽 4박스 | **왼쪽 개울·폭포·낭떠러지 + 좌우 바위 벽 + 계단 입구 부러진 돌기둥 9박스** |
| 복귀 포탈 / 시작 자리 | (1000, 430) / (1080, 460) | **(300, 405) / (372, 450)** — 왼쪽 개울 오른쪽 돌바닥 |
| 두목 산적 | (1480, 330) 마당에서 바로 전투 | **(505, 248) 제단 앞 계단 상단 대기 → (548, 348) 마당으로 하강** |
| 하강 시작 조건 | — | **암전 해제(`ZONE_FADE` none) + 대화창 닫힘** 둘 다. 대기 중에는 AI·경계도 멈춤 |
| 하강 연출 | — | `introDescent` 1.25초 · 걷기 모션 · 좌우 이동/공격/피격 유예 · 착지 때 대사 |
| 두목 원근 | `fieldDepth` 그대로 (y 248 → 0.789) | **`cave2` 전용 곡선** — y 248 **0.52** → y 348 **0.89** → y 515 1.06 |
| 두목 HP 바 | 항상 표시 | **하강 중에는 감춤** — 마당에 서면 표시 |

---

## 0-10. v63.6 변경 요약 (2026-12-15)

사용자 지적 3건(동굴에 하늘·달이 보임 / 막 넘어갈 때 배경이 팝 하고 등장 / 첫 로딩이 무김)을 한 판에 고친 판.
게임 규칙·좌표·저장 형식은 손대지 않았다.

| 항목 | v63.5 | v63.6 |
|---|---|---|
| 동굴 판정 | `fieldPanoReady && (key==='cave'\|'cave2')` — 그림 로딩 중면 false | **구역 키로만** 판정 — 로딩과 무관 |
| 동굴 상단 하늘 그라디언트 | 동굴 분기 없이 매 프레임 그림 | 동굴은 칠하지 않고 **암부 단색 `#0b0c12`** 만 |
| 동굴 원경(`drawVistaBand`)·산맥 실루엣·지평선 안개 | 로딩 중 노출 | 동굴에서는 **아예 실행 안 함** (1프레임도 없음) |
| 동굴 바닥 폴백 | 계절 바닥색(야외색) | 파노라마 오기 전에도 **암부 단색** |
| 막 전환 | 암전 없음 — 폴백 바닥·하늘이 그대로 보임(팝인) | **암전 대기** → 배경 준비되면 0.42초 페이드 인 (`ZONE_FADE`) |
| 암전 타임아웃 | — | **2.6초** 폴백(무한 암전 방지), 로드 실패(`error`)면 즉시 해제 |
| 인접 다음 막 배경 | — | 암전이 끝날 때 **다음 막 파노라마 1장만** 선로드(`prefetchNextFieldPano`) |
| `V39_ATLAS`(10.0MB)·`V58_ATLAS`(9.1MB) | 부팅 프리로드 | **지연** — 에디터 진입/저장 배치가 있는 구역에서만 |
| `BUILDING_SPRITES`(3.2MB)·`HANOK_SPRITES`(4.4MB) | 부팅 프리로드 | **지연** (같은 시점) |
| `TILE_ATLAS` tiles·debris·props(7.0MB) | 부팅 프리로드 | **지연** — 마을 파노라마 실패로 옛 지면을 구울 때만 |
| 제목 화면 마을 지면 굽기 | 캔버스 뒤에서 굽기(타일 7MB 요청) | **생략** — 타이틀 그림이 캔버스를 덮는다 |
| 부팅 디코드 이미지 | **51.2MB** | **17.4MB** (−33.8MB) |
| 부팅 전송량(로컬 실측) | 9.28MB / 93요청 | **6.93MB / 74요청** |

---

## 0-11. 이전 판(v63.5) 변경 요약 (2026-12-15)

첫 번째 안전 정리 — 그림을 미리 다 받아 두던 것을 '그 구역에 들어설 때'로 미루고, 파노라마가 이미 덮는
지면·원경 채우기를 건너뛴 판. 게임 규칙·좌표·저장은 손대지 않았다.

| 항목 | v63.4 | v63.5 |
|---|---|---|
| 마을 광장 그림(`plaza.webp`) | 부팅 프리로드 | **지연** — 마을 파노라마가 못 뜰 때(로드 실패)만 받는다 |
| 필드 파노라마 6장 | 부팅 프리로드(1.37MB) | **지연** — `ensureFieldPano(key)` 로 그 막에 들어설 때 한 장 |
| 마을 지면 캔버스(`ensureTownGround`) | 구역마다 굽기 | 파노라마 준비 시 **생략**(폴백만 유지) |
| 지평선 안개(`drawVistaHaze`) | 마을에서도 그림 | 마을 파노라마가 덮으면 **생략** |
| 필드 단색 바닥·원경 산맥 실루엣 | 항상 그림 | 파노라마가 덮으면 **생략** |
| 동굴(`cave`·`cave2`) 밤하늘 원경 | 그림 | **생략** (천장·벽·바닥 한 장이라 불필요) |
| `townPanoBake()` 캔버스 사본 | 2048×683 한 장 더 굽기 | **제거** — `IMG_CACHE.pano.img` 직접 사용 |
| `drawFieldPano` 위쪽 어둠 채우기 | x=0(세계좌표) 고정 | **화면 폭 전체**(`cameraX` 기준) + 카메라Y 변화 반영 |
| `drawTownAsh()` save/restore | 루프 안에서 `restore()` 10번(짝 안 맞음) | **한 쌍**으로 정리 — 카메라 변환이 풀리지 않는다 |

---

## 0. 가장 중요 — 연결 방식 (여기부터 읽는다)

이 저장소는 **ES 모듈이 아니다.**  빌드 도구도 없다.

- `index.html` 이 `<script src="js/….js?v=63.8.1"></script>` 를 **위에서 아래 순서대로** 불러온다.
- 각 파일은 **클래식 스크립트**(classic script)이므로, 파일 안에서 `function`·`const`·`let`·`var` 로 선언한 것은
  **전부 전역 스코프(전역 렉시컬 환경 + window)** 를 공유한다. 다른 js 파일에서 그대로 이름만 쓰면 된다.
- 따라서 **`import` / `export` / `type="module"` 을 절대 쓰지 않는다.**  쓰는 순간 전역 공유가 깨져 게임이 죽는다.
- `export`·`import`·`require`·번들러(webpack·vite·esbuild)·트랜스파일러·프레임워크(React·Vue·PixiJS 등) **도입 금지**.
  기술 스택은 **순수 HTML5 Canvas 2D + Vanilla JS** 로 고정한다.
- 새 파일을 추가할 때는 ① `js/` 에 파일을 만들고 ② `index.html` 의 스크립트 목록에서 **의존 순서에 맞는 자리**에
  `<script src="js/새파일.js?v=63.8.1"></script>` 를 넣는다. ③ 그 파일의 전역 이름이 다른 파일과 겹치면 안 된다.
- **파일 간 함수 호이스팅은 없다.** 원본 단일 HTML에서는 뒤에 정의된 함수를 앞에서 불러도 됐지만,
  파일이 나뉜 지금은 **로드 시점에 즉시 실행되는 코드**가 뒤 파일의 함수를 부르면 `ReferenceError` 가 난다.
  (그래서 아래 3곳은 원본과 호출 위치를 옮겨 두었다 — `js/assets.js` 의 `preloadSpriteSet`,
   `js/editor.js` 끝의 `v39WireEditorUI()`, `window.__v38`/`window.__v45` 의 지연 래퍼.)

---

## 1. 폴더 구조

```
chokgwi-yeon/
├─ index.html          화면 뼈대(DOM) + 스크립트 29개 로드 (약 410줄)
├─ css/style.css       화면 CSS 전체 (원본 <style> 블록을 그대로 옮김)
├─ js/                 역할별 클래식 스크립트 29개 (전역 공유)
├─ assets/             그림·소리 원본 파일 (base64 내장을 전부 꺼낸 것)
│  └─ vfx/             **[v63.10.1]** 수묵·불티 VFX 시트 3장 (slash_kang·slash_sae·hit_impact.webp, 3열×2행·앞 5프레임)
└─ SPEC.md             이 문서
```

- 에셋 경로는 **모두 `assets/…` 상대경로**이며, 뒤에 캐시 무효화용 `?v=63.8.1` 가 붙는다.
- `css/style.css` 안의 `url()` 은 CSS 파일 위치 기준이므로 **`../assets/…`** 로 적는다.
- 파일 이름은 **소문자·스네이크_case**로 통일한다. 대소문자를 틀리면 GitHub Pages(Linux)에서 404 가 난다
  — 윈도우에서는 열리던 파일이 배포 후 깨지는 가장 흔한 원인이다.

---

## 2. 스크립트 로딩 순서 (index.html 기준, 바꾸지 말 것)

| # | 파일 | 역할 | 줄 수 | 전역 수 |
|---:|---|---|---:|---:|
| 1 | `js/audio.js` | 효과음·BGM 엔진 (합성음 + 내장 mp3, 구역별 BGM 크로스페이드) | 443 | 12 |
| 2 | `js/data.js` | 기초 데이터 (조선 10도·마을 이름·스킬 DB·퀘스트·도감 원본) | 565 | 23 |
| 3 | `js/config.js` | 세계 좌표·걷기 경계·진입 불가 박스·캐릭터 배율 상수 | 397 | 37 |
| 4 | `js/core.js` | 캔버스/2D 문맥·전역 상태(state·player)·전투 속도 상수 | 357 | 71 |
| 5 | `js/dialogue.js` | 대화창 큐·초상화 아틀라스(62종)·말풍선 배지 | 134 | 23 |
| 6 | `js/npc.js` | NPC 초상화 배정·마을 주민·필드 주민·구출·필드 이벤트·그림자 전령 | 1321 | 90 |
| 7 | `js/gear.js` | 장비 인벤토리·등급·강화·판매·장비 토스트 | 587 | 54 |
| 8 | `js/save.js` | 저장/이어하기/새 게임 (localStorage hanyang-combo.save.v38) | 231 | 18 |
| 9 | `js/hud.js` | 최상단 듀얼 HUD(강찬·새령)·미니맵·퀘스트 칸·화면 배율(--ui-s)·터치 스크롤 가드 | 642 | 50 |
| 10 | `js/world.js` | 스탯 계산·도/막 진행·구역(enterZone) 생성 | 577 | 20 |
| 11 | `js/enemies.js` | 요괴 정의(산적·귀신·구미호·도깨비)·스폰·드롭 | 285 | 26 |
| 12 | `js/skills.js` | 무공 발동·스킬 연출·콤보 슬롯·커맨드 무공 이기어검 (+[v63.10.2] 연타 시 모션 시계 유지) | 1240 | 63 |
| 13 | `js/ui.js` | 무공창·마을 상점·조선 10도 지도·메뉴 패널 | 415 | 13 |
| 14 | `js/player.js` | 커맨드 무공 판정·키/터치 입력·이동·교대·기본 콤보·차지 (+[v63.10.3] PC 키 개편·`pcUiBlocked`) | 953 | 70 |
| 15 | `js/combat.js` | 타격 판정·피격·적 원거리 공격·적 특수기 (v63.10.1: 근접 별표 시트 제거) | 413 | 9 |
| 16 | `js/update.js` | 게임 상태 갱신 1스텝(update) — 적 AI·충돌·이벤트 진행 (v63.10.3: PC 키 Q/W/E/R/T·Ctrl 점프·F/Enter) | 965 | 2 |
| 17 | `js/background.js` | 계절 팔레트·바닥 타일·원경(파노라마)·지면·마을/필드 파노라마 | 677 | 38 |
| 18 | `js/props.js` | 배경 구조물·포탈·폐가·소품·연기(ash)·월드 배경 조립 | 829 | 10 |
| 19 | `js/render-world.js` | 봉인 호랑이·토템·NPC/주민/드롭 그리기·캐릭터 실루엣 | 544 | 17 |
| 20 | `js/assets.js` | 에셋 레지스트리(스프라이트·배경·아틀라스)·프리로드(preloadSpriteSet)·지연 로드·막 전환 암전·광원 | 1175 | 42 |
| 21 | `js/animation.js` | 모션 키·스킬 연출 정의(SKILL_MOTION/FX)·부드러운 애니 선택 | 214 | 12 |
| 22 | `js/sprites.js` | 고화질(Lanczos) 프레임 굽기·캐릭터 시트 캐시·프레임 그리기 (+[v63.10.2] `sk_` 모션은 공격 곡선 제외) | 623 | 32 |
| 23 | `js/render-player.js` | 원근(depth)·회피 잔상·플레이어 그리기 | 253 | 16 |
| 24 | `js/render-enemy.js` | 적 스프라이트 그리기·적 탄막·검기/베기 이펙트·[v63.10] 적 경련/피격 플래시·[v63.10.1] 말풍선 상한 | 477 | 18 |
| 25 | `js/vfx.js` | 전투 연출 — 수묵 시트 검궤/임팩트·참격선·스파크·충격파 링·카메라 펀치·암전 대비·전진 스텝·잔상 (+[v63.10.2] 평타·무공 검궤 오버레이 OFF) | 795 | 61 |
| 26 | `js/draw.js` | 한 프레임 렌더 순서(draw) — 배경→구조물→캐릭터→HUD→암전 (+[v63.10.3] 머리 위 `[F]` 배지) | 445 | 1 |
| 27 | `js/prologue.js` | 프롤로그 컷신(5장면)·타이틀 화면·이어하기·부팅(bootLoad) | 520 | 46 |
| 28 | `js/editor.js` | DEV 맵 에디터 (상태·조이스틱 + 팔레트·배치·내보내기) — 아래 NOTE 참조 | 1462 | 100 |
| 29 | `js/main.js` | 게임 루프·커스텀맵 로드·에디터 배선·⛶ 전체화면·첫 프레임 시작 | 726 | 3 |

### 왜 이 순서인가 (의존 요약)

- `audio` → `data` → `config` → `core`: 소리·데이터·좌표·캔버스/전역 상태가 먼저 있어야 뒤가 읽는다.
- `dialogue`·`npc`·`gear`·`save`·`hud`·`world`·`enemies`·`skills`·`ui`·`player`·`combat`·`update`:
  전투·UI 계층. 앞 파일의 전역(예: `state`, `player`, `SKILL_DB`)을 그대로 쓴다.
- `background` → `props` → `render-world` → `assets`: 배경·구조물·NPC 그리기와 그 그림 재료.
- `animation` → `sprites` → `render-player` → `render-enemy` → `vfx` → `draw`: 모션·프레임 굽기·최종 렌더.
  (`vfx.js` 는 `render-enemy` 뒤, `draw` 앞 — `draw()` 가 `drawImpactDim/drawSlashArcs/drawImpactFx` 를 부르고,
  `update()` 가 `vfxTick(dt)` 를, `combat.js` 가 `vfxHit()` 를 부른다. 로드 시점에 실행되는 코드는 없다.)
- `prologue` → `editor` → `main`: 프롤로그/타이틀/부팅(`bootLoad`) → DEV 에디터 → 게임 루프 시작
  (`js/main.js` 마지막 줄 `requestAnimationFrame(loop)`).

---

## 3. 파일별 전역 목록 (전부 공유된다)

> 아래 이름들은 **모든 파일에서 그대로 쓸 수 있는 전역**이다. 같은 이름을 다른 파일에서 다시 선언하면
> `SyntaxError: Identifier … has already been declared` 로 게임이 시작되지 않는다.

### `js/audio.js` — 효과음·BGM 엔진 (합성음 + 내장 mp3, 구역별 BGM 크로스페이드)

전역 12개: `SFX`, `SFX_DATA`, `SFX_VOL`, `SKILL_SFX`, `CMD_SFX`, `GHOST_DEATH_KINDS`, `DEMON_DEATH_KINDS`, `BGM_FADE`, `BGM_TRACKS`, `BGM`, `BGM_SYNC_TOGGLE`, `MOB_GROANS`

### `js/data.js` — 기초 데이터 (조선 10도·마을 이름·스킬 DB·퀘스트·도감 원본)

전역 23개: `pickRandom`, `JOSEON_DOS`, `TOWN_QUEST_GIVERS`, `TOWN_SMITH_NAMES`, `TOWN_MEDIC_NAMES`, `TOWN_MASTER_NAMES`, `TOWN_JUMO_NAMES`, `TOWN_KID_NAMES`, `TOWN_GUARD_NAMES`, `townSlot`, `getTownNpcNames`, `currentTownIdx`, `buildFirstTimeScenario`, `SEAL_PASSIVE_POOL`, `SKILL_DB`, `progress`, `getShadowQuestState`, `SHADOW_MISSIONS`, `getShadowMissionSpec`, `questKey`, `getDoQuestState`, `questDefFor`, `getSkillLevel`

### `js/config.js` — 세계 좌표·걷기 경계·진입 불가 박스·캐릭터 배율 상수

전역 37개: `TUNING`, `HORIZON_Y`, `HORIZON_RATIO`, `LANE_TOP`, `LANE_BOTTOM`, `laneY`, `laneRandY`, `fixedCameraY`, `TOWN_W`, `FIELD_LEGACY_W`, `fieldX`, `zoneW`, `TOWN_WALK_TOP`, `TOWN_WALK_BOTTOM`, `bandTop`, `bandBottom`, `FIELD_WALK_BOTTOM`, `FIELD_WALK`, `FIELD_WALK_JEONLA`, `FIELD_BLOCK_BOXES_JEONLA`, `MOB_WALK_TOP_MIN`, `jeonlaFieldWalk`, `jeonlaBlockBoxes`, `inBlockBox`, `pushOutOfBoxes`, `fieldWalkTable`, `fieldMobWalkTable`, `walkTopFromTable`, `fieldWalkTopAt`, `fieldMobWalkTopAt`, `fieldWalkBottomAt`, `zoneWalkTop`, `zoneWalkBottom`, `clampWalkY`, `fieldSpawnAt`, `fieldStepClamp`, `clampEnemyWalkY`

### `js/core.js` — 캔버스/2D 문맥·전역 상태(state·player)·전투 속도 상수

전역 71개: `CHAR_S`, `HERO_MUL`, `HERO_S`, `HERO_ANIM_SCALE`, `ATK_ANIMS`, `heroAnimScale`, `HERO_SHEETS`, `HERO_FRAME_SCALE`, `heroFrameScale`, `heroScaleOf`, `CHAR_SPRITE_TUNE`, `CHAR_TUNE_IDLE`, `charTuneRow`, `charTuneScale`, `charTuneFoot`, `charTuneFlip`, `tuneKeyOf`, `DEPTH_Q`, `depthQuant`, `warmDepthQ`, `HIT_S`, `FX_S`, `canvas`, `ctx`, `state`, `player`, `enemies`, `drops`, `projectiles`, `enemyShots`, `effects`, `props`, `npcs`, `portals`, `CHARGE_THRESHOLD`, `CHARGE_RADIUS`, `CHARGE_CRESCENT_VX`, `CHARGE_CRESCENT_LIFE`, `SPEED_SCALE_V36`, `s36`, `ATTACK_CANCEL_PROGRESS`, `COMBO_BUFFER`, `COMBO_HOLD`, `PLAYER_HIT_PROGRESS`, `ENEMY_TELE_MELEE`, `ENEMY_TELE_RANGED`, `ENEMY_SPECIAL_WINDUP`, `ENEMY_CD_ATTACK`, `HITSTOP_LIGHT`, `HITSTOP_HEAVY`, `HITSTOP_MAX`, `HITSTOP_GUARD`, `MOVE_STOP_TIME`, `MOVE_STOP_SNAP`, `ATK_WARP_WINDUP`, `ATK_WARP_SWING`, `attackTimingProgress`, `PLAYER_WALK_SCALE`, `ENEMY_MOVE_SCALE`, `RUN_MULT`, `RUN_ANIM_MUL`, `RUN_TAP_WINDOW`, `JOY_RUN_PUSH`, `JOY_DEADZONE`, `CMD_WINDOW`, `CMD_ART_CD`, `PARRY_WINDOW`, `PARRY_INVULN`, `PARRY_RADIUS`, `GRAD_CACHE`, `cachedGrad`

### `js/dialogue.js` — 대화창 큐·초상화 아틀라스(62종)·말풍선 배지

전역 23개: `cutsceneEl`, `speakerNameEl`, `routeTagEl`, `dialogueLineEl`, `dialogueQueue`, `startDialogue`, `PORTRAIT_ATLAS_URI`, `PORTRAIT_CELL`, `PORTRAIT_COLS`, `PORTRAIT_ROWS`, `PORTRAIT_KEYS`, `PORTRAIT_INDEX`, `portraitAtlasImg`, `portraitAtlasReady`, `portraitAtlasQueued`, `portraitThumbCanvas`, `initPortraitAtlas`, `portraitIdx`, `portraitPos`, `portraitPosOf`, `setPortraitThumb`, `portraitThumbAtlas`, `drawPortraitBadge`

### `js/npc.js` — NPC 초상화 배정·마을 주민·필드 주민·구출·필드 이벤트·그림자 전령

전역 91개: `DO_CHIEF_PORTRAIT`, `DO_BOSS_PORTRAIT`, `BOSS_INTRO_LINES`, `SHADOW_BOSS_PORTRAIT`, `ELDER_POOL`, `GIVER_KEYWORDS`, `giverPortrait`, `TOWN_FACE_POOLS`, `TOWN_FACE_ROT`, `townPortraits`, `fieldEnemyPortrait`, `RESCUE_PORTRAIT`, `FALLEN_PORTRAIT`, `ENVOY_ATLAS_URI`, `ENVOY_FRAMES`, `envoyAtlasImg`, `envoyAtlasReady`, `envoyIdxFor`, `drawNpcGroundShadow`, `drawGroundShadow`, `drawEnvoyNpc`, `RESIDENT_ATLAS_URI`, `RESIDENT_ATLAS_W`, `RESIDENT_ATLAS_H`, `RESIDENT_FRAMES`, `residentAtlasImg`, `residentAtlasReady`, `residentMeasured`, `resMeasureFrames`, `FALLEN_ATLAS_URI`, `FALLEN_ATLAS_W`, `FALLEN_ATLAS_H`, `FALLEN_FRAMES`, `fallenAtlasImg`, `fallenAtlasReady`, `fallenMeasured`, `fallenMeasureFrames`, `RESCUE_SPRITE`, `FALLEN_SPRITE`, `FALLEN_SPRITE_POOL`, `fallenIdxFor`, `fallenFrameOf`, `drawFallenSprite`, `residentFrameOf`, `drawResidentSprite`, `drawSpeechBubble`, `drawResidentPlate`, `FIELD_FOLK`, `fieldPersonRank`, `enforceSingleFieldNpc`, `addFieldFolk`, `talkToFieldFolk`, `RESCUE_ORDER`, `RESCUE_PERSONAS`, `FIXED_RESCUE_DO`, `FIXED_RESCUE_STAGE`, `rescuePersonaFor`, `rescuePersonaByKey`, `FALLEN_PERSONAS`, `GHOST_EGG`, `addGhostEggNpc`, `handleLostLadyEgg`, `FIELD_EVENTS`, `FIELD_EVENT_KEYS`, `addFieldEventNpcs`, `spawnEventMob`, `pendingEventTalk`, `queueEventTalk`, `tickEventTalk`, `handleFieldEvent`, `rescueRewardText`, `giveRescueReward`, `PORTRAIT_BY_NAME`, `portraitKeyFor`, `npcPortraitById`, `PORTRAIT_URIS`, `portraitWrapEl`, `portraitImgEl`, `portraitCanvas`, `pCtx`, `dialogueNpcEl`, `drawDialoguePortrait`, `showNextDialogueLine`, `handleQuestNpcInteract`, `AMBIENT_LINES`, `talkToAmbient`, `fallenPersonasFor`, `addFallenVillagers`, `handleFallenRandom`, `SHADOW_MIDBOSS_SPRITE`, `handleMessengerInteract`

### `js/gear.js` — 장비 인벤토리·등급·강화·판매·장비 토스트

전역 54개: `GEAR_ICON_ATLAS_SIZE`, `GEAR_MAX_PLUS`, `GEAR_GRADES`, `GEAR_TIERS`, `GEAR_SLOT_INFO`, `GEAR_SLOT_ORDER`, `GEAR_SLOT_LABEL`, `GEAR_STAT_LABEL`, `GEAR_PCT_STATS`, `GEAR_OPT_POOL`, `gearUid`, `gearToasts`, `gearMsg`, `gearUi`, `gearGrade`, `gearRand`, `gearRound`, `gearBaseStats`, `gearIconIndex`, `gearCreate`, `gearPctStats`, `gearItemStats`, `gearByUid`, `gearSlotKeyOf`, `gearEquippedItem`, `gearEquipBonus`, `gearAddExp`, `gearAddItem`, `gearIsEquipped`, `gearSellValue`, `GEAR_DROP`, `gearPickGrade`, `gearPickSlot`, `gearAward`, `gearEnhanceCost`, `GEAR_ENHANCE_RATE`, `gearEnhanceRate`, `gearEnhance`, `gearEquip`, `gearUnequip`, `gearSell`, `gearBulkSell`, `gearToastItem`, `gearToast`, `gearIconStyle`, `gearOpen`, `gearClose`, `gearStatText`, `gearStatRows`, `gearPassiveRows`, `renderEquipRow`, `renderGearList`, `renderGearDetail`, `renderGear`

### `js/save.js` — 저장/이어하기/새 게임 (localStorage hanyang-combo.save.v38)

전역 18개: `SAVE_KEY`, `SAVE_VERSION`, `saveAccum`, `lastSaveAt`, `saveSuppressed`, `gameStarted`, `pendingContinue`, `storageOk`, `saveGame`, `requestSave`, `clearSave`, `loadGame`, `savedPlaceLabel`, `applySaveUi`, `openResetConfirm`, `closeResetConfirm`, `doResetGame`, `resetGame`

### `js/hud.js` — 최상단 듀얼 HUD(강찬·새령)·미니맵·퀘스트 칸·터치 스크롤 가드

전역 50개: `SCROLL_AREA_SELECTOR`, `touchInScrollArea`, `isInsideScrollArea`, `guardTouchStart`, `guardTouchMove`, `HUD_SRC_W`, `HUD_FONT`, `HUD_FRAME_SRC`, `HUD_CELLS`, `HUD_CELL_TOP_W`, `HUD_CELL_BOT_W`, `HUD_HP_Y0`, `HUD_MP_Y0`, `HUD_TRACK_L`, `HUD_PLATE`, `HUD_PILL`, `DHR`, `DH_TIERS`, `dhLevel`, `dhTierFor`, `HUD_SIDES`, `HUD_NAME`, `dhInitFrames`, `dhFrameImg`, `dhCellQuad`, `dhSetupGrads`, `dhFillBar`, `dhPaintPanel`, `dhFit`, `dhPaintPanelText`, `dhPaint`, `dhTick`, `dhPaintTierUi`, `dhSyncTier`, `hudSetActive`, `dhLayout`, `dhBindQuestBox`, `dhBindTagTap`, `orbShown`, `layoutHud`, `orbHeights`, `updateOrbHud`, `mmAccum`, `mmSig`, `mmPlayerPct`, `mmY`, `mmItems`, `mmZoneLabel`, `renderMinimap`, `tickMinimap`

### `js/world.js` — 스탯 계산·도/막 진행·구역(enterZone) 생성

전역 20개: `calcPlayerStats`, `updateHud`, `townLabel`, `getTownListForDo`, `EXTRA_STAGE_DO`, `EXTRA_STAGE_INDEX`, `EXTRA_STAGE_AFTER`, `doHasExtraStage`, `MIDBOSS_STAGE_DO`, `MIDBOSS_STAGE_INDEX`, `doHasMidBossCave`, `isMidBossStage`, `isExtraStage`, `doStageOrder`, `doStageTotal`, `stageActNo`, `stageTierNo`, `doStageClusters`, `getBelongingTownIdx`, `enterZone`

### `js/enemies.js` — 요괴 정의(산적·귀신·구미호·도깨비)·스폰·드롭

전역 26개: `BANDIT_INFO`, `BANDIT_KINDS`, `pickBanditKind`, `GHOST_INFO`, `GHOST_KINDS`, `GHOST_BODY`, `GHOST_FACE`, `BOSS_SPRITE_BY_DO`, `GUMIHO_MIN_DO`, `GUMIHO_STAGES`, `GUMIHO_WAVE_CHANCE`, `GUMIHO_LINES`, `GUMIHO_TAUNT`, `isGumihoStage`, `DOKKAEBI_MIN_DO`, `DOKKAEBI_STAGES`, `DOKKAEBI_LINES`, `isDokkaebiStage`, `OUTSKIRT_STAGES`, `isOutskirtStage`, `pickFieldKind`, `pickBossSprite`, `spawnEnemy`, `setEnemySpeech`, `spawnStageWave`, `dropLootFromEnemy`

### `js/skills.js` — 무공 발동·스킬 연출·콤보 슬롯·커맨드 무공 이기어검

전역 63개: `cutinTimeout`, `triggerSkillCutin`, `spawnSkillVisuals`, `FX_KEY_ALIAS`, `fxResolve`, `spawnSpriteFx`, `spawnSkillFx`, `drawSpriteFx`, `drawSkillShapeFx`, `skillMotionDone` ([v63.10.2] 연타 시 모션 시계 판단), `castActiveSkill`, `castEquippedSkill`, `COMBO_MAX`, `COMBO_SPECIALS`, `COMBO_IDX`, `SK_ICON_POS`, `SK_ICON_OF`, `skIconOf`, `skIconVars`, `skIconHtml`, `skActMapCache`, `skActOf`, `comboActions`, `comboSlots`, `castComboSlot`, `slotsReady`, `skBtnSig`, `updateSkillButtons`, `SK_REFILL`, `skRefillT`, `skMaskSt`, `skFlash`, `dgMaskSt`, `dodgeBtnTick`, `skBtnTick`, `renderComboEditor`, `YIGI`, `yigi`, `YIGI_SPRITES`, `YIGI_CACHE`, `YIGI_SWORD_SRC`, `YIGI_SWORD_ASPECT`, `YIGI_SWORD_LEN`, `yigiEnemyPoint`, `yigiAlive`, `yigiNearEnemies`, `yigiPickTarget`, `castYiGiSword`, `yigiUpdateCast`, `yigiLaunch`, `yigiUpdateFlight`, `yigiDissipate`, `updateYigiSwords`, `YIGI_SWORD_ANGLE_STEPS`, `YIGI_SWORD_PAD`, `YIGI_SWORD_ATLAS`, `yigiSwordAtlas`, `drawSwordSprite`, `drawYigiSword`, `drawYigiCastAura`, `drawKangchanCastSprite`, `yigiBtnSig`, `updateYigiButton`

### `js/ui.js` — 무공창·마을 상점·조선 10도 지도·메뉴 패널

전역 13개: `skillUiChar`, `skillUiType`, `getUpgradeCost`, `canAfford`, `payCost`, `renderSkillModal`, `openNpcShop`, `mapModal`, `mapCanvas`, `mapCtx`, `renderStageList`, `renderMobCodex`, `drawJoseonMap`

### `js/player.js` — 커맨드 무공 판정·키/터치 입력·이동·교대·기본 콤보·차지

전역 70개: `pcUiBlocked` ([v63.10.3] PC 공격·상호작용 입력 가드), `COMMAND_ARTS`, `COMMAND_ORDER`, `COMMAND_LABEL`, `COMMAND_DESC`, `cmdLog`, `lastJoyToken`, `lastTapDir`, `lastCommandArt`, `heldUp`, `heldDown`, `JOY_OCT`, `joyQuantize`, `recordToken`, `clearCommandLog`, `matchDoubleRight`, `matchDownRight`, `matchUpTap`, `matchQuarterCircle`, `matchDoubleUp`, `resolveLightCommand`, `resolveHeavyCommand`, `hitFrontArc`, `runCommandArt`, `startParry`, `startSaeryeongCounter`, `tryParry`, `counterAttack`, `startRunAttack`, `updateRunState`, `spawnRunDust`, `updateRunDust`, `keys`, `justPressed`, `joyVec`, `ATTACK_KEYS`, `DIR_KEYS`, `attackTapPending`, `DODGE_TIME`, `DODGE_SPEED`, `DODGE_IFRAME`, `DODGE_CD`, `DODGE_FRAMES`, `startDodge`, `onAttackPress`, `onAttackRelease`, `PAD_RADIUS`, `padLayer`, `padRing`, `padDot`, `padId`, `padBlocked`, `padShow`, `padTrack`, `padRelease`, `bindBtn`, `interactBtn`, `spawnEffect`, `tagSwitch`, `forceTagToSaeryeong`, `canChainNow`, `pressLightAttack`, `currentHeavyKind`, `pressHeavyOrSpecial`, `startCharge`, `cancelCharge`, `releaseCharge`, `triggerChargeAttack`, `chargeAttackKangchan`, `chargeAttackSaeryeong`

### `js/combat.js` — 타격 판정·피격·적 원거리 공격·적 특수기

전역 9개: `damageEnemy` · `triggerSealPassivesOnHit` · `resolvePlayerAttackHits` · `updateCrescentProjectile` ·
`hurtPlayerFromEnemy` · `fireEnemyArrow` · `fireFoxOrb` · `executeEnemySpecial` · **`applyHitstop`** ([v63.9] 히트스톱 단일 경로)

### `js/update.js` — 게임 상태 갱신 1스텝(update) — 적 AI·충돌·이벤트 진행

전역 2개: `lastTime`, `update`

### `js/background.js` — 계절 팔레트·바닥 타일·원경(파노라마)·지면·마을/필드 파노라마

전역 38개: `DO_SEASON_MAP`, `SEASON_PALETTES`, `TILE_URIS`, `TILE_IMGS`, `TILE_PATTERNS`, `VISTA_URIS`, `VISTA_IMGS`, `VISTA_H`, `VISTA_BLEED`, `VISTA_PARALLAX`, `VISTA_SEASON_TINT`, `VISTA_FADE`, `VISTA_MASKED`, `vistaKeyForZone`, `vistaStrip`, `vistaBake`, `vistaMistStrip`, `vistaTintStrip`, `drawVistaBand`, `drawVistaHaze`, `getCurrentSeason`, `TOWN_GROUND`, `townGroundPlaza`, `townPlazaImg`, `ensureTownGround`, `TOWN_PANO_SRC_H`, `TOWN_PANO_SCALE`, `TOWN_PANO_BOTTOM_Y`, `TOWN_PANO_TOP`, `townPanoImg`, `fieldPanoKeyFor`, `FIELD_PANO_W`, `FIELD_PANO_SCALE`, `FIELD_PANO_SRC_Y`, `FIELD_PANO_BOTTOM_Y`, `fieldPanoEnt`, `drawFieldPano`, `drawTownPano`

### `js/props.js` — 배경 구조물·포탈·폐가·소품·연기(ash)·월드 배경 조립

전역 10개: `drawWorldBackground`, `drawWorldPortals`, `drawRuinHouse`, `buildingGimmickFrame`, `drawBuildingAmbience`, `V52_VECTOR_PROP_KINDS`, `drawProp`, `TOWN_FOG_BLOB`, `townFogBlob`, `drawTownAsh`

### `js/render-world.js` — 봉인 호랑이·토템·NPC/주민/드롭 그리기·캐릭터 실루엣

전역 17개: `TIGER_APPEAR`, `TIGER_GATHER`, `TIGER_INFUSE`, `drawSealTiger`, `TOTEM_BY_DO`, `sealTotemIndex`, `drawSealNode`, `FOLK_H_DEFAULT`, `FOLK_BY_ROLE`, `folkKeyForNpc`, `folkHeight`, `drawFolkNpc`, `drawVillagerNpc`, `npcDrawsOnTop`, `drawNpc`, `drawDrops`, `drawCharacterSilhouette`

### `js/assets.js` — 에셋 레지스트리(스프라이트·배경·아틀라스)·프리로드·지연 로드·막 전환 암전·광원

전역 42개: `EMBEDDED_SPRITES`, `SHEET_FRAMES_PER_ROW`, `spriteCache`, `BUILDING_SPRITES`, `EFFECT_SPRITES`, `BUILDING_CACHE`, `EFFECT_CACHE`, `preloadSpriteSet`, `HANOK_SPRITES`, `HANOK_CACHE`, `spriteWarmDone`, `warmupEnemyTextures`, `TILE_ATLAS`, `TOTEM_SPRITES`, `TOWN_PLAZA`, `TOWN_PANO`, `FIELD_PANO`, `UI_INK`, `IMG_CACHE`, `ensureFieldPano`, `ensureTownPlaza`, `ensureTileAtlas`, `ensureEditorAssets`, `V39_ATLAS_W`, `V39_ATLAS`, `V39_META`, `V58_ATLAS_W`, `V58_ATLAS`, `V58_META`, `V58_LIGHT_COLORS`, `V58_LIGHT_STAMPS`, `v58LightStamp`, `v58LightPhase`, `v58BlitLight`, `drawV58Lights`, `drawV58LightMarkers`, `ZONE_FADE`, `zonePanoReady`, `zoneFadeTo`, `zoneFadeTick`, `drawZoneFade`, `prefetchNextFieldPano`

### `js/animation.js` — 모션 키·스킬 연출 정의(SKILL_MOTION/FX)·부드러운 애니 선택

전역 12개: `motionStartTime`, `lastMotionSignature`, `lastRenderedFrameIdx`, `SKILL_MOTION`, `SKILL_FX`, `SKILL_SPRITE_FX`, `CHARGE_BARRIER_FX`, `AWAKEN_FX`, `JUMP_APEX_BAND`, `jumpPhase`, `comboTauntWord`, `getSmoothAnimKey`

### `js/sprites.js` — 고화질(Lanczos) 프레임 굽기·캐릭터 시트 캐시·프레임 그리기

전역 33개: `CHAR_FRAME_CACHE`, `CHAR_BBOX_CACHE`, `charFrameBoxes`, `HQ_A`, `hqKernel`, `hqWeights`, `HQ_WCACHE`, `__hqTmpBuf`, `hqWeightsCached`, `hqResampleInto`, `__hqTmp`, `drawHQFrame`, `BAKE_HQ`, `CHAR_SHARP_AMOUNT`, `sharpenBakedFrame`, `bakeCharFrame`, `CHAR_SET_LRU`, `CHAR_SET_PER_SHEET`, `CHAR_SET_MAX_HERO`, `CHAR_SET_MAX_FOLK`, `CHAR_SET_MAX_TOTAL`, `charSetDrop`, `charSetCap`, `charSetKeep`, `charSetTouch`, `charFrameSet`, `charBakeFill`, `drawCharSheetFrame`, `CHAR_BAKE_QUEUE`, `charBakeTimer`, `charBakeWarm`, `drawSpriteFrameAt`, `charTuneBust`

### `js/render-player.js` — 원근(depth)·회피 잔상·플레이어 그리기

전역 17개: `townDepth`, `FIELD_DEPTH_TOP`, `FIELD_DEPTH_BOTTOM`, `FIELD_DEPTH_MIN`, `FIELD_DEPTH_MAX`, `FIELD_DEPTH_JEONLA_V`, `FIELD_DEPTH_JEONLA_KNEE`, `FIELD_DEPTH_JEONLA_V2`, `FIELD_DEPTH_JEONLA_KNEE2`, `fieldDepth`, `zoneDepth`, `dodgeFrameIdx`, `DODGE_GHOST_CACHE`, `dodgeGhostFrame`, `drawDodgeGhost`, `drawCastCutinShade`, `drawPlayer`

### `js/render-enemy.js` — 적 스프라이트 그리기·적 탄막·검기/베기 이펙트

전역 19개: `drawSpeechBubble`, `enemySpriteKey`, `enemyStandoff`, `enemyReach`, `enemySpriteScale`, `enemyAnimPick`, `drawEnemySprite`, `drawEnemyShots`, `charHeadTop`, `drawEnemy`, `fxSlashSheet`, `drawSlashCell`, `drawCrescentSlash`, `drawSwordWave`, `drawHairpin`, `RENDER_POOL`, `RENDER_ORDER`, `RK_PROP`, `drawWalkBoundsDebug`

### `js/vfx.js` — **[v63.10.2]** 전투 연출(수묵 시트 검궤·임팩트·참격선·스파크·충격파 링·카메라 펀치·암전 대비·전진 스텝·잔상)

> [v63.10.2] 시트 검궤 오버레이는 **`VFX_ARC_SHEET_ON` 에 있는 동작만** 그린다(지금은 차지·검기 3종).
> 평타·무공은 캐릭터 시트에 이미 검궤가 있어 그리지 않으며, `stat().arcSkipped` 로 센다.

전역 61개: `VFX_CAP_ARC` · `VFX_CAP_LINE` · `VFX_CAP_SPARK` · `VFX_CAP_RING` · `VFX_CAP_DUST` · **`VFX_CAP_IMPACT`** · `VFX_GHOST_MAX` ·
`VFX_KNOCK_HEAVY` · `VFX_DIM_ALPHA` · `VFX_PAL` · `VFX_COL` · `vfxCol` · `VFX_ARC` · `VFX_LINE` · `VFX_SPARK` · `VFX_RING` · `VFX_DUST` · **`VFX_IMPACT`** ·
`VFX_PUNCH` · `VFX_DIM` · `VFX_STAT` · `VFX_HOLD` · `VFX_MOVE` · `VFX_DASH_KINDS` · **`VFX_ARC_SHEET_ON`** · **`VFX_SHEET` · `VFX_SHEET_VER` · `VFX_SHEET_VARY` · `VFX_LUNGE_MAX` · `VFX_POPUP` · `VFX_BUBBLE`** ·
`vfxArcSpec` · `vfxDepthScale` · `spawnSlashArc` · `vfxMarkSwing` · `vfxTrailGhosts` · `vfxHit` · **`vfxImpact`** · `vfxLine` · `vfxSparks` ·
`vfxRing` · `vfxDust` · `vfxDim` · `vfxPunch` · `vfxPunchX` · `vfxPunchY` · `vfxSwingKind` · `vfxSwingDone` · `vfxSwingQ` ·
`vfxSwingTick` · `vfxTick` · `drawImpactDim` · `drawSlashArcs` · `vfxDrawArc` · `drawImpactFx` ·
**`vfxSheetLoad` · `vfxSheetReady` · `vfxDrawSheetFrame` · `vfxFrameOf` · `vfxSheetSpec` · `vfxLunge` · `vfxPopupSlot` · `vfxBubbleSlot`**
(없어진 전역: `VFX_ARC_LAYERS` · `vfxArcBand` — v63.10 벡터 초승달 전용)

### `js/draw.js` — 한 프레임 렌더 순서(draw) — 배경→구조물→캐릭터→HUD

전역 1개: `draw`

### `js/prologue.js` — 프롤로그 컷신(5장면)·타이틀 화면·이어하기·부팅(bootLoad)

전역 46개: `PROLOGUE_LINES`, `prologueStep`, `PROLOGUE_ACT2_LINES`, `activePrologueLines`, `activePrologueCallback`, `finishPrologue`, `advancePrologue`, `startPrologue`, `PF_SCENES`, `PF_BGM_SRC`, `PF_BGM_VOL`, `PF_GAP`, `PF_DIP`, `PF_TITLE_MS`, `PF_CHAPTER_MS`, `pfNarEl`, `pfBgmEl`, `pfOn`, `pfTimer`, `pfDone`, `pfNarUnlocked`, `pfNarActive`, `pfHint`, `pfStartBgm`, `pfStopBgm`, `pfRelockNar`, `pfUnlockNar`, `pfStopNar`, `pfNarBlockedAt`, `pfNarStart`, `pfNarResume`, `pfSetStep`, `pfShowScene`, `pfPlay`, `pfFinishFilm`, `pfClose`, `pfStart`, `pfFilmEl`, `pfMenuBtn`, `continueSavedJourney`, `setTitleOn`, `unlockTitleAudio`, `resetBtn`, `rcOk`, `rcCancel`, `rcWrap`

### `js/editor.js` — DEV 맵 에디터 (상태·조이스틱 + 팔레트·배치·내보내기) — 아래 NOTE 참조

전역 116개: `edJoy`, `ED_JOY_R`, `edJoyEl`, `edJoySyncMode`, `edJoySetMode`, `edJoyTrack`, `edJoyRelease`, `v58EditorTick`, `v58WireEditorJoy`, `customMaps`, `zoneCustom`, `zoneHideDefaults`, `v39Seq`, `editorState`, `TILE_TW`, `PROP_CW`, `TILE_PROP_KEYS`, `TOTEM_KEYS`, `TOTEM_FW`, `CUSTOM_MAPS_KEY`, `V39_CATS`, `V39_LAYER_NAME`, `V39_LAYER_ORDER`, `V39_BUILDING_ITEMS`, `V39_FLOOR_CATS`, `V39_FLOOR_KEYS`, `v39IsFloorKey`, `v39IsFloorDef`, `v39DefaultLayer`, `v39SortY`, `v39ExportText`, `v39ToastTimer`, `v39Def`, `currentZoneKey`, `v39NormZone`, `v39ZoneEntry`, `loadCustomMaps`, `saveCustomMaps`, `refreshZoneCustom`, `drawV39Prop`, `v39Z`, `decorFloor`, `decorSeed`, `decorRand`, `isMountainField`, `DECOR_KEEP_OUT`, `decorBlocked`, `decorTry`, `buildZoneDecor`, `decorBelt`, `DECOR_BELT_H`, `drawDecorSprite`, `bakeDecorBelt`, `drawDecorItem`, `drawDecorBelt`, `drawDecorLayer`, `drawCustomMapLayer`, `v39ClampCam`, `v39HitAt`, `v39Snapshot`, `v39Place`, `v39Delete`, `v39Duplicate`, `v39Undo`, `v39Scale`, `v39CycleLayer`, `v39Order`, `v46RotOf`, `v46FlipOf`, `v39Rotate`, `v39FlipToggle`, `v39SnapXY`, `openEditor`, `closeEditor`, `v39WorldPoint`, `v39PointerDown`, `v39PointerMove`, `v39PointerUp`, `drawEditorOverlay`, `drawEditorSelection`, `v39El`, `v39Toast`, `v39SyncZoneLabel`, `v39SyncHideBtn`, `v39SetHideDefaults`, `v39ToggleHideDefaults`, `v39SyncEditRow`, `v39Chip`, `v39BuildPalette`, `v39Export`, `v39CopyExport`, `v39Reset`, `v39TapBadge`, `v39UnlockDev`, `v39WireEditorUI`,
`TUNE_CHARS`, `TUNE_ANIM_LABEL`, `v638Tune`, `v638TuneAnims`, `v638TuneRaw`, `v638TuneCharIndex`, `v638TuneFillChars`,
`v638TuneFillAnims`, `v638TuneBuild`, `v638TuneCycle`, `v638TunePickKey`, `v638TunePickAnim`,
`v638TuneSync`, `v638TuneSet`, `v638TuneStep`, `v638TuneFlip`, `v638TuneReset`, `v638TuneCopy`, `v638TuneOpen`,
`v638TuneClose`, `v638TuneWire`

### `js/main.js` — 게임 루프·커스텀맵 로드·에디터 배선·첫 프레임 시작

전역 4개: `loop` · `fsApi` · `v6381ToggleFullscreen` · `v6381LabelFullscreen` ([v63.8.1] ☰ 메뉴 `⛶ 전체화면`)

---

## 4. 좌표·원근·충돌 규칙

- **`x, y` 는 언제나 「캐릭터/오브젝트의 발바닥 중앙」** 이다. 그림 상단 좌표가 아니다.
  그래서 모든 스프라이트는 발바닥이 기준선에 오도록 사전에 구워(`bakeCharFrame`) 그린다.
- **[v63.8] 발바닥·그림자·배율을 만질 때 지킬 세 줄**
  - 바닥 그림자는 **`drawGroundShadow(x, y, rx, ry, z, alpha, dy)` 하나만** 쓴다. 새 그림자를 직접 그리지 않는다.
    반지름(rx·ry)은 부르는 쪽이 캐릭터 크기×원근으로 넘기고, 점프 높이 `z` 반응(크기·진하기 45%까지)은 함수 안에 있다.
  - **적 그림자는 v63.7 그대로** — 굽는 배율에 원근 눈금이 들어가고 그리기에서 `ctx.scale(ed, ed)` 가 한 번 더 걸려
    화면상 원근은 `edz = depthQuant(ed) × ed` 다. 그림자·HP 바만 이 `edz` 를 쓴다. `ctx.scale(ed)` 를 지우면
    산적 소굴 두목의 계단 위 크기(0.52)가 두 배로 커져 v63.7 연출이 깨진다.
  - 배율은 **`CHAR_SPRITE_TUNE[시트][동작] = { scale, footY, flipX }`** 로만 만진다.
    `scale` 은 `heroFrameScale`/`enemySpriteScale` 안에서 **한 번만** 곱하고(그리기에서 또 곱하면 이중 리샘플로 뿌옇게 된다),
    `footY`·`flipX` 는 그리기 변환에서만 적용한다. 표를 바꾸면 `charTuneBust(시트키)` 로 그 시트 캐시를 버려야 즉시 반영된다
    (`HERO_FRAME_SCALE` 행 + 구운 캔버스 벌 둘 다).
- 화면 캔버스는 **1024×576 고정**. 지평선 `HORIZON_Y = 215`, 걷는 띠는 `LANE_TOP 330 ~ LANE_BOTTOM 528`.
- 마을 폭 `TOWN_W = 2600`, 필드 폭 `TUNING.worldW`(2600). 옛 3200 기준 좌표는 `fieldX()` 로 변환한다.
- 세로 원근: 마을 `townDepth(y)`, 필드 `fieldDepth(y)`(0.74~1.06), 전라도 전용 `FIELD_DEPTH_JEONLA*`.
  뒤(y 작음)일수록 작게, 앞(y 큼)일수록 크게. 그리기 순서는 `y` 오름차순(RK_* 상수, `RENDER_ORDER`).
- **진입 불가 구역은 네모박스**로 정의한다: `FIELD_BLOCK_BOXES_JEONLA`(전라도 필드), `inBlockBox`, `pushOutOfBoxes`.
  적도 같은 박스를 쓴다(`clampEnemyWalkY`). 새 막을 열 때는 박스 목록과 `FIELD_WALK_JEONLA` 계단 표를 함께 고친다.
- 걷기/회피 한 걸음 보정은 `fieldStepClamp(preX, preY)` 하나만 거친다.
- **[v63.9] 손맛(감속·공격 타이밍·히트스톱)을 만질 때 지킬 네 줄**
  - 이동은 **`player.moveVx · moveVy`(px/s) 한 쌍으로만** 만진다. 위치를 직접 더하는 코드를 새로 넣지 않는다.
    감속 스텝도 `fieldStepClamp` · x 클램프(`70 ~ zoneW()-70`) · `clampWalkY` 를 그대로 타야 절벽·블록 박스로 밀려나지 않는다.
  - 공격 프레임 간격은 **`attackTimingProgress(q, PLAYER_HIT_PROGRESS[attackKind])`** 로만 늘렸다 줄인다.
    곡선이 `hitAt` 을 꼭짓점으로 고정하므로, `PLAYER_HIT_PROGRESS` 를 건드리지 않는 한 맞는 **컷 번호와 시각은 그대로**다.
    공중(`jump…`)·시전(`skill…`) 모션에는 적용하지 않는다(체공·시전 시간과 엮여 있다).
  - 히트스톱은 **`applyHitstop(대상, 초)` 하나만** 쓴다. `x.hitstop = ...` 을 직접 쓰면 **상한(`HITSTOP_MAX`)·가드(`HITSTOP_GUARD`)** 가 빠져
    다단히트에서 화면이 길게 얼어붙는다. 히트스톱 값은 항상 `Math.max` 로만 세우고 더하지 않는다.
  - 히트스톱 동안 `state.animTime` · Web Audio · 쿨다운은 멈추지 않는다. `update()` 첫머리의 `state.hitstop` 얼리기는
    **스킬 연출용 화면 정지** 전용이고 그 값도 대입/`Math.max` 뿐이다(누적 금지).
- **[v63.7] 산적 소굴(`cave2`)은 예외 규칙을 가진 한 화면 방이다** — 고칠 때 이 네 줄을 지킨다.
  - **폭 1024** — `isCave2Room()` 이 참일 때만 `zoneW()` 가 `CAVE2_ROOM_W(1024)` 를 돌려준다. 카메라 X 는 늘 0.
    **9막 동굴(`cave`)과 다른 구역은 2600 그대로** — `zoneW()` 에 다른 분기를 더하지 않는다.
  - **배경은 1:1 16:9** — `drawFieldPano()` 가 `key === "cave2"` 일 때만 원본 비율 그대로 캔버스에 맞춰 깐다.
    필드 파노라마 확대(`FIELD_PANO_SCALE`) 경로는 다른 키에서 그대로 탄다.
  - **걷는 곳은 마당 하나** — `FIELD_WALK_JEONLA.cave2` 는 `[[0,340],[1024,340]]`, 아래끝은 `CAVE2_WALK_BOTTOM(515)`.
    좌우 한계는 `FIELD_BLOCK_BOXES_JEONLA.cave2` 의 좌우 바위 벽 박스(x 220 / 860)가 만든다.
  - **계단 위는 연출 전용** — 두목은 `introDescent` 가 `"done"` 이 되기 전에는 경계(`clampEnemyWalkY`)·AI·피격을
    받지 않는다(`update.js` 의 하강 분기 + `damageEnemy` 가드). 이 가드를 지우면 두목이 즉시 마당으로 스냅된다.

---

- **[v63.10.1] 전투 연출을 만질 때 지킬 네 줄** (연출은 전부 `js/vfx.js` 안에 있다)
  - 검궤는 **`spawnSlashArc(kind)` 하나로만** 낸다. 그리는 쪽(`vfxDrawArc`)은 `VFX_MOVE` 표의
    `[등급, 벌어짐, 반지름, 두께, 기울기, 수명]` 에서 **지름·수명·기울기만** 읽으므로, 세기 조절은 표 값만 만진다(코드 분기 추가 금지).
  - **시트는 `assets/vfx/` 3장(3열×2행)의 앞 5프레임만** 쓴다. `vfxFrameOf(k)` 이 인덱스를 0~4 로 고정하고
    4번 프레임 후반부에 알파를 0 으로 빼므로 **6번 칸(워터마크)을 그릴 경로가 없다** — 이 계산을 우회하는
    분기(직접 `drawImage` 등)를 새로 만들지 않는다. 시트 교체는 **같은 파일 이름·같은 3×2 배치**로만 한다.
  - 매 프레임 새 배열·오프스크린 캔버스를 만들지 않는다. 피격 플래시는 **같은 구운 프레임을 `lighter` 로 한 번 더** 찍고,
    배열은 위 상한(`VFX_CAP_*`) 안에서 **제자리 압축**한다. `ctx.shadowBlur` · `ctx.filter` 는 쓰지 않는다.
  - 카메라 펀치는 **`vfxPunch(dir, amp)`** 로만 건다. 값은 더하지 않고 `Math.max`(센 쪽)만 남기며, 그리기는 `draw()` 의
    바깥 translate 한 곳에서만 더한다(HUD·DOM 은 흔들리지 않는다). 히트스톱·공격 타이밍 수치는 v63.9 그대로다.

- **[v63.10.2] 연타 버그를 다시 만들지 않기 위한 세 줄**
  - 시트 검궤는 **`VFX_ARC_SHEET_ON` 에 있는 동작만** 그린다. 평타·무공(`kc1..kc4`·`sr1..sr4`·`skill`)을 여기에 넣으면
    캐릭터 시트 검궤와 **이중**이 되고, 연타 시 3~4장이 겹쳐 캐릭터가 덮인다. 새 연출이 필요하면 표에 동작을 추가한다.
  - **무공 모션(`sk_…`)은 공격 타이밍 곡선을 타지 않는다.** `castActiveSkill` 이 매 시전마다 `attackTimer` 를
    0.5 로 되돌리므로, 곡선에 걸리면 `elapsed ≈ 0` 이 되어 첫 컷(낮게 웅크린 베기)에 붙는다.
  - 같은 무공을 연타할 때 **`lastMotionSignature` 를 매번 지우지 않는다**(`skillMotionDone()` 으로 모션 길이를
    채운 뒤에만 되돌린다). 스프라이트 배율(`heroFrameScale`)은 건드리지 않는다 — 배율은 컷별 상수이고
    원근(`dq`)만 곱해진다(실측: 0·48·49·50·51 컷 모두 2.0625).

## 5. 전역 상태 — 손대기 전에 읽을 것

| 전역 | 정체 |
|---|---|
| `state` | 게임 전체 상태(모드·구역·카메라·진행·FPS). 거의 모든 파일이 읽는다 |
| `player` | 주인공 현재 상태(위치·속도·모션·무적·차지 등) |
| `progress` | 저장되는 진행도(스킬 레벨·장비·화폐·봉인 패시브·퀘스트) |
| `enemies` / `projectiles` / `enemyShots` / `effects` / `drops` / `npcs` / `props` / `portals` | 월드 배열. 구역을 옮기면 `enterZone` 이 다시 채운다 |
| `keys` / `justPressed` / `joyVec` | 입력 상태 |
| `IMG_CACHE` / `spriteCache` / `CHAR_FRAME_CACHE` | 에셋·프레임 캐시 |
| `SFX` / `BGM` | 소리 엔진 |

- 저장 키는 **`hanyang-combo.save.v38`** 그대로 둔다. 바꾸면 기존 유저의 이어하기가 사라진다.
- `window.__v38`·`__v45`·`__v51`·`__v42`·`menuPanel` 등은 **검수용 디버그 훅**이다. 지우지 말고, 값을 늦게 읽도록
  화살표 래퍼(`tagSwitch: () => tagSwitch()`)를 유지한다. `[v63.6]` 은 `window.__v636`(`fade()`·`caveZone()`·`bootHeavy()`),
  `[v63.7]` 은 `window.__v637`(`room()`·`boss()`·`depthAt()`·`pano()`·`skipDescent()`·`startDescent()`)을,
  `[v63.8]` 은 `window.__v638`(`tune()`·`tuneOf()`·`setTune()`·`clearTune()`·`panel()`·`open()`·`close()`·`step()`·`flip()`·`copy()`·
  `footProbe()`·`shadowProbe()`·`anchorMath()`)를 더했고, `[v63.8.1]` 은 `window.__v6381`(`uiScale()`·`boxes()`·`fullscreen()`·`toggle()`),
  `[v63.9]` 은 `window.__v639`(`stopMs`·`moveStop`·`velocity()`·`hitstop()`·`warp()`·`warpTable()`·`attackNow()`·`stopDistance()`)를 더했다.
  `[v63.10]` 은 `window.__v6310`(`caps()`·`counts()`·`stat()`·`arcs()`·`lines()`·`punch()`·`dim()`·`flash()`·`spec()`·`preview()`·`hold()`·`reset()`)를 더했다.

---

## 6. 에셋

- 그림·소리는 전부 `assets/` 아래 실제 파일이다. base64 `data:` URI 를 코드에 다시 넣지 않는다.
- 코드에서는 `src: "assets/….webp?v=63.9"` 처럼 **상대경로 + 버전 쿼리**로 읽는다.
  (`js/assets.js` 의 `preloadSpriteSet`, `IMG_CACHE`, `px:1.4` 팩 아틀라스·Lanczos 굽기 경로는 원본 그대로다.)
- **그림·소리를 교체하면 파일 이름은 그대로 두고 `?v=` 숫자(= `index.html` 의 스크립트 버전)만 올린다.**
  폰 브라우저가 옛 파일을 캐시로 들고 있으면 “왜 수정이 안 보이지?”가 되기 때문이다.
- **[v63.5] 큰 배경 그림은 부팅 프리로드에 넣지 않는다.** 무거운 그림을 한꺼번에 받으면 첫 화면이 늦고
  디코드 메모리가 그대로 남는다. 아래 둘은 `js/assets.js` 의 지연 로더로 **그 구역에 들어설 때 한 장만** 받는다.
  - `ensureFieldPano(key)` — 필드 파노라마 6장(`out`·`ent`·`mid`·`top`·`cave`·`cave2`). `fieldPanoEnt()` 가 부르고,
    같은 키는 두 번 요청하지 않는다(이미 `IMG_CACHE[key]` 가 있으면 그대로 돌려준다).
  - `ensureTownPlaza()` — 마을 광장 그림. **마을 통 파노라마가 로드 실패했을 때의 폴백 전용**이라
    정상 경로에서는 요청조차 하지 않는다(`townPlazaImg()` 가 `IMG_CACHE.pano.error` 를 보고 부른다).
  - 새 배경을 프리로드에서 빼려면: ① `preloadSpriteSet(...)` 줄을 지우고 ② 위 같은 지연 로더를 만들어
    ③ 그림을 쓰는 함수가 그 로더를 거치게 한다. `IMG_CACHE` 키는 그대로 쓴다.
  - 대가: 그 구역에 **처음** 들어설 때 그림이 뜨기까지 짧게(로컬 수십 ms, 모바일 수백 ms)
    폴백(원경·바닥)이 보인다. 두 번째부터는 브라우저 캐시라 바로 뜨다.
- **[v63.6] 에디터·구건물·바닥 타일은 일반 플레이에서 쓰지 않는다 — 부팅에서 완전 제외.**
  코드로 전수 확인한 결과 `props` 배열은 어느 구역에서든 빈 채(`props = []`)이고,
  `buildZoneDecor()` 는 필드 파노라마가 있는 판에서 즉시 `return` 한다. 그래서 아래 네 벌을 일반 플레이가 쓰는 곳은
  **에디터로 직접 깐 배치(zoneCustom)·폴백 지면** 둘뿐이다.
  - `ensureEditorAssets()` — `V39_ATLAS` + `V58_ATLAS` + `BUILDING_SPRITES` + `HANOK_SPRITES`.
    부르는 곳: ① `openEditor()` (에디터 진입 1회) ② `refreshZoneCustom()` — 그 구역에 저장된 직접 배치가
    **있을 때만**(`zoneCustom.length`). 그래서 유저가 깔아 둔 배치는 일반 플레이에서도 그대로 보인다.
  - `ensureTileAtlas()` — `tiles`·`debris`·`props` 아틀라스. `ensureTownGround()` 가 옛 지면을 구울 때만 부른다
    (마을 통 파노라마 로드 실패 = 폴백 경로). 그림이 아직 오는 중이면 `null` 을 돌려주고 다음 프레임에 다시 굽는다.
  - 제목 화면(`state.mode === "title"`)은 마을 지면을 굽지 않는다 — 타이틀 그림이 캔버스를 덮어서 보이지 않는다.
  - **새 에셋을 부팅에서 빼는 순서**: ① 그 그림을 쓰는 코드를 전수 `grep` 해서 일반 플레이 경로가 있는지 확인
    ② 없으면 `preloadSpriteSet(...)` 줄을 지우고 ③ 그 그림이 실제로 필요해지는 함수에서 `ensure…` 를 부르게 한다
    ④ 캐시 키(`IMG_CACHE.v39`·`BUILDING_CACHE[key]`)는 그대로 둔다.
- **[v63.6] 막 전환 암전(`ZONE_FADE`) 은 배경 지연 로드와 짝이다.** `enterZone()` 이 구역을 바꾸면서
  `zoneFadeTo(key)` 로 화면을 덮고, `zoneFadeTick(dt)`(메인 루프)가 대상 그림의 `onload`+`decode()` 완료를
  기다렸다가 0.42초 동안 걷어 올린다 (`drawZoneFade()` 가 `draw()` 맨 끝). **2.6초 타임아웃**은 무한 암전 방지용이고,
  로드가 실패(`IMG_CACHE[key].error`)하면 바로 해제한다. 암전이 풀릴 때 다음 막 파노라마 1장을 미리 받아 두므로
  (`prefetchNextFieldPano`) 다음 막은 보통 0 대기로 열린다. **전체 맵 일괄 프리로드는 하지 않는다.**
- **[v63.6] 부팅 디코드 이미지 실측: v63.5 51.2MB → v63.6 17.4MB (−33.8MB).** 부팅 전송량은 9.28MB/93요청
  → 6.93MB/74요청. 처음 화면에서 받는 그림은 마을 파노라마(5.3MB)·토템(5.3MB)·이펙트 5장·잉크·이기어검 검 한 자루뿐이다.
- **[v63.7] `assets/bg/field_cave2.webp` 는 16:9(1280×720) 한 장이다.** v63.6 까지는 가로 스크롤용 2048×483 크롭이었지만
  한 화면 방이 되면서 원본 16:9 전체로 바뀌었다. 다른 필드 파노라마 5장은 2048×483 그대로다.
- 프롤로그 컷신: `assets/cutscene/scene1~5.webp` + 나레이션 `assets/audio/cutscene/scene1~5.mp3` + `cutscene_bgm.mp3`.

| 폴더 | 파일 수 | 내용 |
|---|---:|---|
| `assets/atlas/` | 2 | v39_atlas.webp, v58_atlas.webp |
| `assets/audio/bgm/` | 3 | bgm_field.mp3, bgm_mountain.mp3, bgm_town.mp3 |
| `assets/audio/cutscene/` | 6 | cutscene_bgm.mp3, scene1.mp3, scene2.mp3, scene3.mp3, scene4.mp3, scene5.mp3 |
| `assets/audio/sfx/` | 16 | sfx_demon_death.mp3, sfx_dragon_roar.mp3, sfx_flame.mp3, sfx_ghost_death.mp3, sfx_heavy.mp3, sfx_hurt_kangchan.mp3, sfx_hurt_saeryeong.mp3, sfx_ice.mp3, sfx_slash_impact.mp3, sfx_slash_metal.mp3, sfx_sword_impact.mp3, sfx_sword_small.mp3, sfx_thunder.mp3, sfx_tiger_roar.mp3, sfx_whoosh.mp3, sfx_wind.mp3 |
| `assets/bg/` | 11 | field_cave.webp, field_cave2.webp, field_ent.webp, field_mid.webp, field_out.webp, field_top.webp, plaza.webp, tile_town.jpg, totems.webp, town_pano.webp, vista_town.webp |
| `assets/bg/tiles/` | 3 | debris.webp, props.webp, tiles.webp |
| `assets/cutscene/` | 5 | scene1.webp, scene2.webp, scene3.webp, scene4.webp, scene5.webp |
| `assets/npc/` | 3 | envoy_atlas.webp, fallen_atlas.webp, resident_atlas.webp |
| `assets/portraits/` | 3 | kangchan.jpg, portrait_atlas.webp, saeryeong.jpg |
| `assets/sprites/` | 27 | bandit_axe.webp, bandit_boss.webp, bandit_bow.webp, bandit_sword.webp, cheonyeo.webp, dokkaebi.webp, folk_guard1.webp, folk_guard2.webp, folk_jumo.webp, folk_kid.webp, folk_master.webp, folk_medic.webp, folk_quest.webp, folk_smith.webp, geoshin.webp, gumiho.webp, imugi.webp, kangchan.webp, kangchan_cast.webp, kangchan_l.webp, kc_dodge.webp, mangja.webp, saeryeong.webp, saeryeong_l.webp, sanshin_tiger.webp, sr_dodge.webp, yigi_sword.webp |
| `assets/sprites/buildings/` | 8 | blacksmith.webp, clinic.webp, house_derelict.webp, house_thatch.webp, office.webp, shrine.webp, tavern.webp, yangban.webp |
| `assets/sprites/fx/` | 5 | darkQi.webp, impact.webp, sacredSeal.webp, slashArc.webp, spiralBurst.webp |
| `assets/sprites/hanok/` | 6 | hanok_annex.webp, hanok_gate.webp, hanok_l.webp, hanok_main.webp, hanok_thatch.webp, hanok_wallgate.webp |
| `assets/vfx/` | 3 | **slash_kang.webp, slash_sae.webp, hit_impact.webp** — 480×320 투명 WebP(3열×2행, 칸 160×160), 앞 5프레임만 사용. **[v63.10.2] `slash_kang`·`slash_sae` 는 지금 차지·검기에서만 쓰이고, 평타·무공에서는 그리지 않는다**(파일은 삭제 금지 — v63.10.3 용) |
| `assets/ui/` | 7 | gear_atlas.webp, hud_frame_kc.webp, hud_frame_sr.webp, ink.webp, prologue_bg.jpg, sk_atlas.webp, title_anim.webp |

---

## 7. 수정 규칙 (실수 방지)

1. **한 번에 하나씩.** 큰 변경 전에는 저장소 밖에 백업(`index.html`·`js/` 통째)을 남긴다.
2. 좌표·경계를 건드렸으면 **마을↔필드 이동, 계단, 진입 불가 박스**를 반드시 밟아 본다.
3. 새 전역을 만들기 전에 3번 항목의 전역 목록에서 같은 이름이 있는지 먼저 찾는다.
4. 로드 시점에 실행되는 코드(최상위에서 바로 함수를 부르는 줄)를 추가할 때는 그 함수가 **같은 파일 또는 앞 파일**에
   있는지 확인한다. 필요하면 그 줄을 함수 정의가 있는 파일 끝으로 옮긴다.
5. 게임 안 제목 표기는 **`착귀갑사-연`**(捉鬼甲士)이다. 이야기 속 ‘착호갑사(범을 잡는 부대)’는 **다른 말이니 바꾸지 않는다.**
   저장소 URL(`chokgwi-yeon`)과 세이브 키(`hanyang-combo…`)도 그대로 둔다.
6. 무공 수 표기: **무공 21종(강찬 11 · 새령 10) / 패시브 20종(각 10) / 커맨드 무공 강찬 6 · 새령 5**.
   `SKILL_DB`·`COMMAND_ARTS` 를 늘리면 `index.html` 의 메뉴·무공창 표기도 같이 고친다.

---

## 8. 검수 체크리스트 (배포 전 필수)

```bash
python3 -m http.server 8811 --bind 127.0.0.1 --directory .   # 저장소 루트에서
```

- [ ] 헤드리스 Chromium으로 열어 **`pageerror` 0건**
- [ ] **HTTP 404 0건**(그림·소리·CSS·JS 전부). 콘솔에 `Failed to load resource` 가 없어야 한다
- [ ] 타이틀 → `모험 시작` → 프롤로그 5장면 → 마을(강찬·새령·주민·포졸 8명)
- [ ] 마을 → 필드 이동(포탈) · 계단 · 진입 불가 박스
- [ ] 공격(모으기 포함) · 회피 · 교대(HUD 카드 톡) · 무공창 · 장비 · 지도 · 상점
- [ ] 저장 → 새로고침 → `이어하기`
- [ ] DEV 에디터(`v39UnlockDev()` → ☰ 메뉴 → 🛠️ 맵 에디터) 팔레트·배치
- [ ] **[v63.6] 동굴(9막 보스동굴 · 산적 소굴) 진입 첫 프레임부터 하늘·달·구름이 없다**
      — `window.__v636.caveZone()` · 상단 띠 최대 밝기 30 미만 · `drawVistaBand` 호출 0
- [ ] **[v63.6] 막 전환에서 팝인 없음** — `window.__v636.fade()` 가 `hold:1`(암전) → `out` → `none:0`
      2.6초 넘게 암전이 남으면 타임아웃 폴백이 돈 것(그림이 늦게 도착했다는 뜻)
- [ ] **[v63.6] 부팅에 무거운 에셋이 없다** — `window.__v636.bootHeavy()` 가 전부 false
      (에디터를 열거나 저장된 직접 배치 구역에 들어서면 그때 true)
- [ ] **[v63.7] 산적 소굴이 1024×576 한 화면이다** — `window.__v637.room()` 의 `w:1024`·`camX:0`·
      `pano.fit:"16:9"`·`top:8`, 배경에 제단·계단·좌우 횃불·아래 마당이 모두 보인다
- [ ] **[v63.7] 두목이 계단 위에서 대기하다 내려온다** — `window.__v637.boss()` 의 `phase` `wait`(y 248, depth 0.52)
      → `walk` → `done`(y 348, depth 0.89). 암전·대화 중에 미리 내려오지 않는다
- [ ] **[v63.7] 계단 위에서 못 올라간다** — 마당 위끝 y 340 · 좌우 x 220/860 · 왼쪽 개울·폭포·부러진 돌기둥 진입 불가
- [ ] **[v63.7] 다른 구역 회귀** — 1막 필드·9막 보스동굴·마을의 폭·배경 배율·원근이 v63.6 과 같다
- [ ] **[v63.8] 발바닥 정렬** — `window.__v638.footProbe('kangchan',0,420,400,'idle')` 의 `box.footDy` 가 **-3~+2**,
      `cxDy`(발끝 띠 중심) 가 **±3** 안. 강찬·새령·산적·두목 모두 같은 범위
- [ ] **[v63.8] 그림자 반응** — `shadowProbe(50,0)` → `shadowProbe(50,240)` 에서 폭 124→50, 평균 알파 99→70 (작아지고 옅어진다)
- [ ] **[v63.8] 튜닝표 단일 경로** — `setTune('kangchan','idle',{scale:1.10})` → 그 컷 높이가 정확히 **1.10배**
      (227→250). 1.21배가 되면 이중 적용이다
- [ ] **[v63.8] DEV 튜닝 패널** — DEV 모드에서만 `#tune-toggle` 이 보이고, 패널에서 시트/동작 선택 · 배율 ±1% ·
      발높이 ±1px · 반전 · `📋 JSON 복사` 가 모두 동작한다(복사 결과가 `CHAR_SPRITE_TUNE` JSON)
- [ ] **[v63.9.1] 18번째 시트·마지막 동작까지 고를 수 있다** — `780×310` 가로에서 `🎛️ 스프라이트 튜닝` 을 열고
      `#tp-char` 드롭다운에 **18개**(마지막 `산신 호랑이`)가 뜨고, `sanshin_tiger` 선택 후 `#tp-anim` 의 **마지막 동작(`loop`)** 이 고를 수 있다.
      칩 나열(`#tp-chars`·`#tp-anims`·`.tp-scroll`)은 **없어야** 한다
- [ ] **[v63.9.1] ◀▶ 가 끝에서 처음으로 돈다** — 마지막 시트(`sanshin_tiger`)에서 `▶` = `kangchan`, 첫 시트에서 `◀` = `sanshin_tiger`.
      동작도 첫 항목에서 `◀` = 마지막 동작(강찬 `knockdown`)
- [ ] **[v63.9.1] 패널 터치가 캐릭터로 새지 않는다** — 패널의 버튼·드롭다운을 누르는 동안 `player.x`·`player.y` 가 **한 px 도 변하지 않고**,
      `#pad-layer` 가 뜨지 않는다(`joyVec.active` false 유지). `#tune-panel` 의 `touch-action` 은 `pan-x pan-y`
- [ ] **[v63.9.1] 발밑이 가리지 않는다** — 모바일 가로에서 패널이 **왼쪽 위**에 있고(낮은 가로 286×153), 패널 아래 끝이
      캐릭터 발밑 화면 좌표보다 **위**다. 튜닝 중에는 `.zone-badge`·`.left-hud` 가 잠시 숨고, 패널을 닫으면 돌아온다
- [ ] **[v63.9.1] DEV 가 꺼지면 아무것도 안 보인다** — 새로고침 후(DEV 잠금 전) `#tune-toggle`·`#tune-panel` 모두 `display:none`
- [ ] **[v63.8] 3/4 시전 컷인** — 이기어검(R) 시전 1초 동안 화면 가장자리가 어두워지고 `kangchan_cast` 가 그 안에서만 보인다
- [ ] **[v63.8] 적 그림 크기는 v63.7 그대로** — 산적 소굴 두목이 계단 위(y 248)에서 작게(0.52) 대기한다
- [ ] **[v63.8.1] 작은 화면에서 HUD·버튼이 같이 줄어든다** — `780×310` 에서 `window.__v6381.uiScale()` 이
      `0.58`, `boxes().cluster` 가 게임 상자의 **27%×37%** 안(개정 전 47%×63%). `844×390` 은 `0.677`
- [ ] **[v63.8.1] 데스크톱은 v63.8 그대로** — `1024×576` 에서 `uiScale()` 이 `1`, 미니맵 76px · 무리 258×196 ·
      공격 96px · 회피 68px (수치가 하나라도 달라지면 회귀다)
- [ ] **[v63.8.1] 세로 화면도 v63.8 그대로** — 미니맵 72px · 4버튼 무리 0.72배
- [ ] **[v63.8.1] ⛶ 전체화면 버튼** — `☰ 메뉴 → ⚙️ 기타` 첫 줄에 `#fullscreen-toggle` 이 있고, 누르면 전체화면 진입 후
      라벨이 `⛶ 전체화면 해제` 로 바뀐다. 미지원 브라우저(카카오톡 인앱 등)에서는 아무 일도 없고 오류도 없다
- [ ] **[v63.8.1] 버튼이 줄어도 눌린다** — 모바일 가로에서 `#btn-atk`·`#btn-skill1/2`·`#btn-jmp`·`#btn-dodge` 탭이
      전부 먹고(점프는 `player.z` 상승), 왼쪽 필드를 짚으면 이동 패드가 뜬다
- [ ] **[v63.9] 방향을 떼면 약 0.08~0.09초 미끄러진 뒤 선다** — `window.__v639.velocity()` 가 0 이 되고
      미끄러진 거리는 걷기 8px · 달리기 10px 안(`stopDistance(217)` = 9.8). 정지 시간이 0 이면 v63.8.1 그대로인 것이다
- [ ] **[v63.9] 경계에서 밀려나지 않는다** — 오른쪽 끝·위·아래 경계에 붙은 뒤 방향을 떼도 `x ≤ zoneW()-70` ·
      `y` 가 `zoneWalkTop()`~`zoneWalkBottom()` 안 (감속 스텝이 보정을 안 타면 여기서 넘친다)
- [ ] **[v63.9] 선딜은 묵직하고 휘두름은 빠르다** — `window.__v639.warpTable('kc1')` 이 q 0.05 → **0.022**(느림),
      q 0.35 → **0.368**(빠름), q 0.32(=hitAt) → **0.32**(고정). 실제 프레임 머문 시간 kc1 = **111 / 74 / 98ms**
      (v63.8.1 은 100 / 100 / 100ms)
- [ ] **[v63.9] 맞는 순간의 컷은 v63.8.1 과 같다** — kc1 **41컷 141ms** · kc2 **49컷 164ms** · kc3 **57컷 127ms** ·
      kc4 **58컷 250ms** · 박치기→발차기 **49컷 161ms** (새령 sr1 17컷 · sr2 25컷 · sr3 32컷)
- [ ] **[v63.9] 약타 45ms · 강타 60ms 히트스톱** — `window.__v639.hitstop().player` 가 **0.045 / 0.060**,
      어떤 경우에도 `stopMs.max`(0.075) 를 넘지 않는다
- [ ] **[v63.9] 다단히트·다수 적 동시 적중에도 화면이 멈추지 않는다** — 4명 동시 적중 시 히트스톱 정지 **50ms 안**,
      같은 프레임에 `damageEnemy` 를 8번 불러도 값이 더해지지 않는다(0.045 그대로). 히트스톱 동안 `state.animTime` 은 계속 흐른다
- [ ] **[v63.10] 검궤 3등급 차이** — `window.__v6310.spec('kc1')`(반지름 112·폭 30·0.155초) 보다
      `spec('kc4')`(142·44·0.225) · `spec('skill')`(172·56·0.275) 가 확실히 크고 두껍다. 실제 공격에서는
      `window.__v6310.arcs()` 의 `tier` 가 1타~3타 1, 막타·특수 2, 차지·무공 3 으로 뜬다
- [ ] **[v63.10] 휘두름 구간과 검궤가 맞는다** — 공격 중 `attackNow().q` 가 `PLAYER_HIT_PROGRESS - 0.05` 를 넘는 순간
      `arcs()` 가 **한 번만** 늘어난다(한 공격에 검궤 1장). 연타해도 공격마다 1장
      ※ **[v63.10.2] 평타·무공은 오버레이를 그리지 않는다** — 지금 이 항목은 `spawnSlashArc('kc_charge')` 같은
      **차지·검기**에서 확인한다(평타·무공은 `arcs()` 가 늘지 않고 `stat().arcSkipped` 가 는다)
- [ ] **[v63.10] 캐릭터 색 대비** — 강찬 검궤 `pal:"kangchan"`(외곽 주황 + 중심 흰금) · 새령 `pal:"saeryeong"`(외곽 자줏·청색 + 중심 청백)
- [ ] **[v63.10] 적 경련 · 피격 플래시** — `flash()` 의 `flash` 가 약타 0.042 · 막타 0.058, `amp` 3·5.
      히트스톱(`hitstop>0`) 동안 그 적의 픽셀 무게중심이 **좌우 3px 이상** 흔들린다(안 흔들리면 경련이 꺼진 것)
- [ ] **[v63.10] 방향성 카메라 펀치** — `punch()` 의 `x` 가 **facing 방향으로** 약타 2~3px · 막타 5~7px 밀렸다가
      0.15초 안에 0 으로 돌아온다(무작위 `state.shake` 와 별개). HUD·DOM 버튼은 흔들리지 않는다
- [ ] **[v63.10] 참격선 · 스파크 · 링 · 암전** — 막타 적중 순간 `counts()` 의 `line`·`spark`·`ring`·`dust` 가 늘고,
      `dim()` 이 `alpha 0.30`·`t 0.055` 다. 화면 평균 밝기가 그 순간 **0.74배**로 떨어진다
- [ ] **[v63.10] 상한·프레임** — 적 8명을 동시에 강타해도 `counts()` 가 `arc ≤ 12 · line ≤ 12 · spark ≤ 60 ·
      ring ≤ 10 · dust ≤ 24 · ghost ≤ 10`, `stat().peak*` 도 같은 값 이하. 이때 평균 프레임 **16.7ms(60fps)** 유지
- [ ] **[v63.10] 잔상** — 돌진·전진 베기·강스킬에서 `player.afterimages` 가 10장을 넘지 않고 0.2초 안에 사라진다
- [ ] **[v63.10] shadowBlur·filter 0건** — `grep -rn "shadowBlur\|ctx.filter" js/vfx.js` 결과가 **주석 1줄뿐**
- [ ] **[v63.10] 새 파일 로드** — `index.html` 이 `js/render-enemy.js` 다음, `js/draw.js` 앞에서 `js/vfx.js?v=63.10.1` 을 부르고
      `window.__v6310.version` 이 `"v63.10.1"`
- [ ] **[v63.10.1] 시트 3장이 실제로 뜬다** — `window.__v6310.sheets()` 의 `slash_kang`·`slash_sae`·`hit_impact` 가 모두
      `ready:true, error:false, w:960, h:640, cols:3, rows:2, frames:5`. 네트워크에 `assets/vfx/*.webp?v=63.10.1` 3건이 200 으로 뜨고 **404 가 없다**
- [ ] **[v63.10.1] 앞 5프레임만 · 4번 프레임에서 페이드아웃** — `frameOf(0.1/0.3/0.5/0.7/0.9)` 가 `fi 0/1/2/3/4`,
      `frameOf(0.95)` 의 `alpha` 가 **0.5**, `frameOf(1)` 이 **0**. 오래 때려도 `stat().frameMax`·`impactFrameMax` 가 **4**,
      `stat().alphaMin` 이 **0** (6번 칸을 그리는 경로가 없다)
- [ ] **[v63.10.1] 타수 변주** — `arcs()` 의 `rot`·`size` 가 1타(kc1 0.00/1.00) → 2타(kc2 −0.22/0.97) → 막타(kc4 −0.10/1.12)로
      갈라지고, 3등급은 `size` 가 340 안팎(1타 200 안팎의 1.7배)
      ※ **[v63.10.2] 부터** 이 변주는 **차지·검기**(`kc_charge`·`sr_charge`)에서만 보인다 — 평타·무공은 오버레이 0장
- [ ] **[v63.10.1] 방향 반전** — 왼쪽 보기 공격에서 검궤 그림이 좌우 뒤집혀 캐릭터 앞쪽에 붙는다(월드 좌표 기준 `arcs()[i].facing = -1`)
- [ ] **[v63.10.1] 수묵 임팩트** — 근접 적중마다 `counts().impact` 가 늘고 `impactSheet()` 의 좌표가 **피격 적 몸통**(`y − 104`),
      크기 약타 146 / 막타 196 안팎. 옛 뾰족한 별표(`assets/sprites/fx/impact.webp`)가 근접 적중에서 **더 이상 찍히지 않는다**
- [ ] **[v63.10.1] 전진 스텝** — 평타마다 `stat().lunge` 가 늘고 `lastLunge` 가 **1·2타 12 · 3타 14 · 막타 22**(공중 8).
      벽·물가에서는 `lunge(24)` 가 **24px 를 채우지 못하고** `inBlockBox()` 가 **false** 로 남는다
- [ ] **[v63.10.1] 돌진도 경계를 지킨다** — 물·담장 바로 앞에서 박치기(`pressHeavyOrSpecial('headbutt')`)를 해도
      끝나고 `inBlockBox(player.x, player.y, jeonlaBlockBoxes())` 가 **false**, `cave2` 좌우 바위 벽(`CAVE2_WALK_X1/X2`) 밖으로 나가지 않는다
- [ ] **[v63.10.1] 다수 피격 숫자 완화** — 적 8명을 한 번에 강타해도 `popup()` 의 `n`·`peak` 가 **3 이하**,
      `skipped` 가 3 이상이고 같은 기술명은 `textSkipped` 로 걸러진다. 화면에 `-숫자`/기술명이 3줄을 넘지 않는다
- [ ] **[v63.10.1] 다수 피격 말풍선 완화** — `bubbles().peak` 가 **2 이하**(보스 제외), 두 번째 말풍선은 30px 위,
      주인공 몸통과 걸치면 34px 더 올라간다(`lifted`)
- [ ] **[v63.10.1] v63.10 손맛 보존** — 약타 플래시 **0.042** · 막타 **0.058**, 경련 `amp` 3/5, 카메라 펀치 `punch(1,1.7)`→**약 2px** ·
      `punch(1,4.0)`→**약 4.6px**, 막타 암전 `dim().alpha` **0.30** · `t 0.055`, 막타 넉백 ×1.35, 링·흙먼지·참격선·잔상 그대로
- [ ] **[v63.10.1] 상한·프레임** — 적 8명 동시 강타에도 `impact ≤ 10` 포함 모든 `counts()` 가 상한 이하,
      평균 프레임 **60fps**(실측 60.9 / 59.8)
- [ ] **[v63.10.2.1] 스킬 버튼 연타에도 작은 컷이 없다** — 기본 콤보(`comboSlots('kangchan')[0] = ["kc_a1","kc_a5"]`)를
      그대로 두고 `btn-skill1` 을 **500~600ms 간격**으로 10번 누르면 `kc_a1 40·41·42 → kc_a5 48·49·50·51` 만 그려지고
      **43 이 0회**다(44·42 다음에 42 가 유지되다 48 로 넘어간다)
- [ ] **[v63.10.2.1] 작은 하단베기 컷(43번)이 어디서도 나오지 않는다** — 전진+호랑이 연타(막타·복귀 포함) · 평타 4연타 ·
      ↓+특수(다리걸기) · 특수(박치기) · 차지 반달 검기 · 철두박치기(`kc_a1`) · 맹호 돌진(`kc_a8`)을 모두 해 보고,
      `drawSpriteFrameAt` 로그의 `frameIdx` 에 **43 이 한 번도 없다**. 마무리 일격은 **42번**에서 끝난다
- [ ] **[v63.10.2.1] 체급이 갈라지지 않는다** — `__v638.anchorMath('kangchan', f, 1).h` 가 서기(0번) **235.1px** 기준으로
      40·41·42 **200~202px(85~86%)**, 48~51 **191~208px(82~89%)**. 어떤 컷도 **70% 아래로 작아지지 않는다**
- [ ] **[v63.10.2.1] 배율 회귀 없음** — 강찬이 그리는 모든 컷의 `heroFrameScale` 이 **2.0625**(걷기만 2.1017),
      `CHAR_SPRITE_TUNE`·`footDy −1` 앵커·`__v638.footProbe`·DEV 튜닝 패널 `◀▶`/드롭다운 무변경
- [ ] **[v63.10.2.1] 원화 무결성** — `assets/sprites/kangchan.webp` **해시·크기 그대로**(시트를 자르거나 덮어쓰지 않았다),
      `새령` 시트의 40~45번(다른 그림)과 `sr_a2` 시퀀스도 그대로 동작
- [ ] **[v63.10.2] 전진+호랑이 무공 연타에 스프라이트가 작아지지 않는다** — 이동을 누른 채 `castActiveSkill(kc_a5)` 를
      80ms 간격으로 20번 부르면 그려지는 컷이 **48·49·50·51 전부**(48 하나만 나오면 첫 컷 고정 회귀),
      `heroFrameScale('kangchan', cfg, 0/48/49/50/51)` 이 **모두 2.0625**(값이 갈라지면 배율 회귀)
- [ ] **[v63.10.2] 평타·무공에 시트 검궤 오버레이가 없다** — 평타 6회·무공 연타 후 `stat().arc` 가 **0**,
      `stat().arcSkipped` 가 증가. 화면에서 칼이 지나간 자리는 **캐릭터 시트 그림 한 겹**만 보인다
- [ ] **[v63.10.2] 차지·검기 검궤는 살아 있다** — `__v6310.preview('kc_charge')`/`spawnSlashArc('kc_charge')` 뒤
      `arcs().length` 가 **1**(`VFX_ARC_SHEET_ON` 에서 차지·검기만 켜 둔 상태)
- [ ] **[v63.10.2] 나머지 타격감은 v63.10.1 그대로** — `hit_impact`(0~4프레임) · `lunge`(12/14/22·공중 8) ·
      적 경련·피격 플래시·히트스톱·카메라 펀치·참격선·스파크·링·암전·잔상이 전부 이전과 같은 값
- [ ] **[v63.10.2] 발바닥 앵커·그림자·튜닝 패널 회귀 없음** — `__v638.footProbe(...)` 의 `footDy −3~+2`,
      `setTune('kangchan','idle',{scale:1.10})` 이 정확히 1.10배, DEV 패널 `◀▶`·드롭다운이 그대로 동작
- [ ] **[v63.10.3] 이동은 방향키만** — `ArrowLeft/Right/Up/Down` 은 걷고(`moveVx`·`moveVy` 생성),
      `W`·`A`·`S`·`D` 는 **`moveVx`·`moveVy` 0 · `isMoving` false**(`W` 는 스킬2만 발동)
- [ ] **[v63.10.3] `Space` 공격·차지** — 탭 4회 → `kc1→kc2→kc3→kc4`, **0.38초 미만 홀드는 평타**, 0.38초↑ 홀드는 `kc_charge` + 반달 검기 1발
- [ ] **[v63.10.3] `Ctrl` 점프 · `Space` 는 점프하지 않는다** — `Ctrl` 로 `player.z` 상승, `Space` 로는 0 유지,
      `Ctrl+R`·`Ctrl+W`·`Ctrl+T` 같은 브라우저 단축키가 막히지 않는다(점프 키에 `preventDefault` 없음)
- [ ] **[v63.10.3] Q/W/E/R/T** — `Q` 스킬1(`kc_a1`) · `W` 스킬2(특수) · `E` 회피 · `R` 이기어검 · `T` 특수(↓ 다리걸기·↑ 반격·공중 발차기)
- [ ] **[v63.10.3] 상호작용 `F`/`Enter`** — NPC·포탈 앞에서 둘 다 열린다. 대화창에서는 `Space`/`Enter` 가 **대사만** 넘기고,
      대화를 닫은 `Enter` 가 같은 자리에서 상호작용을 **다시 열지 않는다**
- [ ] **[v63.10.3] 입력 가드** — 대화 중 `Space` 홀드로 공격·검기가 나가지 않고, 모달(`.full-modal.open`)·프롤로그·타이틀이 떠 있을 때도 공격 0(`pcUiBlocked()`)
- [ ] **[v63.10.3] 캔버스 `[F]` 배지** — 가까이 가면 주인공 머리 위에 노란 테두리 `[F]` 가 뜨고(픽셀 검사 200개 이상),
      멀어지면 **0개**. DOM `#interact-prompt` 도 그대로 뜨고 같은 순간에 사라진다
- [ ] **[v63.10.3] 모바일 5버튼 유지** — `780×310` 에서 공격·스킬1·스킬2·점프·회피 5개(56·49·49·37·39px), 무리 150×114(27.2%×36.7%),
      `--ui-s 0.58` 그대로. 터치 탭 = 평타, 터치 홀드 = 차지 검기, 플로팅 패드 이동 정상
- [ ] **[v63.10.3] 메뉴 도움말** — `☰ → ⚙️ 기타` 아래에 PC 키 안내 두 줄이 보이고, 낮은 가로 화면에서는 패널 안에서 스크롤된다
- [ ] GitHub Pages(`https://frogkws747.github.io/chokgwi-yeon/`)에서 같은 항목 재확인

