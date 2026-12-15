/* =========================================================================
 * 착귀갑사-연  js/audio.js
 * 효과음·BGM 엔진 (합성음 + 내장 mp3, 구역별 BGM 크로스페이드)
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (12개) ---
   SFX, SFX_DATA, SFX_VOL, SKILL_SFX, CMD_SFX, GHOST_DEATH_KINDS
   DEMON_DEATH_KINDS, BGM_FADE, BGM_TRACKS, BGM, BGM_SYNC_TOGGLE, MOB_GROANS
   ------------------------------------ */
    const SFX = {
      enabled: true, ctx: null,
      ensure() {
        if (!this.enabled) return null;
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        return this.ctx;
      },
      playSlash(pitch = 420, dur = 0.08) {
        const c = this.ensure(); if (!c) return;
        const osc = c.createOscillator(), gain = c.createGain();
        osc.type = "triangle"; osc.frequency.setValueAtTime(pitch, c.currentTime);
        osc.frequency.exponentialRampToValueAtTime(110, c.currentTime + dur);
        gain.gain.setValueAtTime(0.13, c.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
        osc.connect(gain); gain.connect(c.destination); osc.start(); osc.stop(c.currentTime + dur);
      },
      playThud(freq = 135, dur = 0.14, vol = 0.22) {
        const c = this.ensure(); if (!c) return;
        const osc = c.createOscillator(), gain = c.createGain();
        osc.type = "sine"; osc.frequency.setValueAtTime(freq, c.currentTime);
        osc.frequency.exponentialRampToValueAtTime(36, c.currentTime + dur);
        gain.gain.setValueAtTime(vol, c.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
        osc.connect(gain); gain.connect(c.destination); osc.start(); osc.stop(c.currentTime + dur);
      },
      playCoin() {
        const c = this.ensure(); if (!c) return;
        const osc = c.createOscillator(), gain = c.createGain();
        osc.type = "sine"; osc.frequency.setValueAtTime(1180, c.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1760, c.currentTime + 0.07);
        gain.gain.setValueAtTime(0.11, c.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.08);
        osc.connect(gain); gain.connect(c.destination); osc.start(); osc.stop(c.currentTime + 0.08);
      },
      playSkill() {
        const c = this.ensure(); if (!c) return;
        const osc = c.createOscillator(), gain = c.createGain();
        osc.type = "sawtooth"; osc.frequency.setValueAtTime(520, c.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1320, c.currentTime + 0.16);
        gain.gain.setValueAtTime(0.15, c.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.18);
        osc.connect(gain); gain.connect(c.destination); osc.start(); osc.stop(c.currentTime + 0.18);
      }
    };

    // =========================================================================
    // [v52] 실제 효과음 16종 — 사용자가 보낸 mp3의 앞뒤 무음을 ffmpeg로 잘라 내고
    //   모노 56kbps로 줄여(총 162KB) 이 파일 하나에 base64로 내장했다.
    //   Web Audio 로 메모리에 한 번 디코딩해 두고(지연 0·동시 다발 재생),
    //   AudioContext 가 없는 화면(iPhone 미니앱 등)은 <audio> 엘리먼트 풀로 자동 대체.
    // =========================================================================
    const SFX_DATA = {"slash_metal":"assets/audio/sfx/sfx_slash_metal.mp3?v=63.9.1","slash_impact":"assets/audio/sfx/sfx_slash_impact.mp3?v=63.9.1","sword_small":"assets/audio/sfx/sfx_sword_small.mp3?v=63.9.1","whoosh":"assets/audio/sfx/sfx_whoosh.mp3?v=63.9.1","sword_impact":"assets/audio/sfx/sfx_sword_impact.mp3?v=63.9.1","heavy":"assets/audio/sfx/sfx_heavy.mp3?v=63.9.1","tiger_roar":"assets/audio/sfx/sfx_tiger_roar.mp3?v=63.9.1","wind":"assets/audio/sfx/sfx_wind.mp3?v=63.9.1","flame":"assets/audio/sfx/sfx_flame.mp3?v=63.9.1","thunder":"assets/audio/sfx/sfx_thunder.mp3?v=63.9.1","ice":"assets/audio/sfx/sfx_ice.mp3?v=63.9.1","ghost_death":"assets/audio/sfx/sfx_ghost_death.mp3?v=63.9.1","demon_death":"assets/audio/sfx/sfx_demon_death.mp3?v=63.9.1","dragon_roar":"assets/audio/sfx/sfx_dragon_roar.mp3?v=63.9.1","hurt_kangchan":"assets/audio/sfx/sfx_hurt_kangchan.mp3?v=63.9.1","hurt_saeryeong":"assets/audio/sfx/sfx_hurt_saeryeong.mp3?v=63.9.1"};
    // 소리마다 세기 — 포효·용은 크게, 피격·가벼운 검격은 조금 낮게
    const SFX_VOL = {
      slash_metal: 0.62, slash_impact: 0.72, sword_small: 0.58, whoosh: 0.55,
      sword_impact: 0.85, heavy: 0.82, tiger_roar: 0.78, wind: 0.62,
      flame: 0.72, thunder: 0.66, ice: 0.66, ghost_death: 0.62,
      demon_death: 0.62, dragon_roar: 0.72, hurt_kangchan: 0.72, hurt_saeryeong: 0.72
    };
    // 무공 20종 → 소리 (강찬: 검기·발도·박치기·호랑이 / 새령: 쌍소검·비녀·결계)
    const SKILL_SFX = {
      kc_a1: "heavy", kc_a2: "heavy", kc_a3: "slash_metal", kc_a4: "wind",
      kc_a5: "tiger_roar", kc_a6: "heavy", kc_a7: "thunder", kc_a8: "tiger_roar",
      kc_a9: "flame", kc_a10: "tiger_roar", kc_a11: "whoosh",
      sr_a1: "sword_small", sr_a2: "whoosh", sr_a3: "sword_small", sr_a4: "wind",
      sr_a5: "sword_small", sr_a6: "ice", sr_a7: "sword_small", sr_a8: "sword_small",
      sr_a9: "wind", sr_a10: "flame"
    };
    // 커맨드 무공(→→ 돌진 · ↓→ 검기 · ↑ 올려베기 · →→+스킬 오의 · ↑↑ 반격)
    const CMD_SFX = { dash: "wind", ki: "slash_impact", launch: "slash_metal", ultimate: "flame", parry: "whoosh", yigi: "whoosh" };
    // 처치 소리 — 원귀·처녀귀신은 소멸, 요괴·도깨비는 비명, 이무기·대보스는 용 포효
    const GHOST_DEATH_KINDS = { mangja: 1, cheonyeo: 1, wonhonggwi: 1, cheonyeogwisin: 1, yeokgwi: 1, jeoseungsa: 1, heukjusulsa: 1 };
    const DEMON_DEATH_KINDS = { dokkaebi: 1, eodoksini: 1, dueoksini: 1, gumho: 1, geoshin: 1 };

    Object.assign(SFX, {
      bank: {}, loading: {}, elPool: {}, lastAt: {}, decAll: false,
      // 첫 제스처(타이틀 버튼) 안에서 16종을 한꺼번에 디코딩 — 재생 순간에 끊기지 않는다
      decodeAll() {
        if (this.decAll) return;
        const c = this.ensure();
        if (!c || typeof c.decodeAudioData !== "function" || typeof atob !== "function") return;
        this.decAll = true;
        Object.keys(SFX_DATA).forEach((k) => this.decode(k));
      },
      decode(k) {
        if (this.bank[k] || this.loading[k]) return;
        const s = String(SFX_DATA[k] || "");
        const comma = s.indexOf(",");
        if (comma < 0) return;
        this.loading[k] = true;
        try {
          const bin = atob(s.slice(comma + 1));
          const buf = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
          const c = this.ensure();
          if (!c || typeof c.decodeAudioData !== "function") { this.loading[k] = false; return; }
          c.decodeAudioData(buf.buffer,
            (ab) => { this.bank[k] = ab; this.loading[k] = false; },
            () => { this.loading[k] = false; });
        } catch (e) { this.loading[k] = false; }
      },
      // 실제 재생 — 같은 소리가 한 프레임에 겹칠 때는 gap(ms) 안에서 한 번만
      sample(key, opt) {
        if (!this.enabled || !key || !SFX_DATA[key]) return;
        const o = opt || {};
        const nowMs = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
        const gap = (o.gap == null) ? 45 : o.gap;
        if (this.lastAt[key] && nowMs - this.lastAt[key] < gap) return;
        this.lastAt[key] = nowMs;
        const vol = (o.vol == null) ? (SFX_VOL[key] == null ? 0.8 : SFX_VOL[key]) : o.vol;
        const rate = (o.rate == null) ? (0.94 + Math.random() * 0.12) : o.rate;
        const c = this.ensure();
        const buf = this.bank[key];
        if (c && buf) {
          try {
            const src = c.createBufferSource();
            const g = c.createGain();
            src.buffer = buf;
            src.playbackRate.value = rate;
            g.gain.value = vol;
            src.connect(g); g.connect(c.destination);
            src.start(c.currentTime + (o.delay || 0));
            return;
          } catch (e) {}
        }
        this.decode(key);
        this.sampleEl(key, vol);
      },
      // AudioContext 미지원 화면용 — <audio> 엘리먼트 풀 (한 소리당 3개까지)
      sampleEl(key, vol) {
        if (typeof Audio === "undefined") return;
        const pool = this.elPool[key] || (this.elPool[key] = []);
        let a = null;
        for (let i = 0; i < pool.length; i++) { if (pool[i].paused || pool[i].ended) { a = pool[i]; break; } }
        if (!a && pool.length < 3) {
          try { a = new Audio(SFX_DATA[key]); a.preload = "auto"; pool.push(a); } catch (e) { a = null; }
        }
        if (!a) a = pool[0];
        if (!a) return;
        try { a.currentTime = 0; a.volume = Math.max(0, Math.min(1, vol)); a.play().catch(() => {}); } catch (e) {}
      },
      enemyDeath(key) {
        if (!key) return;
        this.sample(key, { vol: SFX_VOL[key] || 0.7, gap: 120 });
      }
    });

    document.getElementById("sound-toggle").onclick = (e) => {
      SFX.enabled = !SFX.enabled;
      e.target.textContent = SFX.enabled ? "소리 ON" : "소리 OFF";
      if (SFX.enabled) { SFX.ensure(); if (typeof BGM_SYNC_TOGGLE === "function") BGM_SYNC_TOGGLE(); }
      else if (typeof BGM_SYNC_TOGGLE === "function") BGM_SYNC_TOGGLE();   // [v55] 배경음악도 함께
      if (typeof requestSave === "function") requestSave();   // [v38] 소리 설정도 저장
    };

    // =========================================================================
    // [v56] 구역 BGM — 마을과 필드가 비슷하게 들린다는 지적에 세 곡의 구간을 다시 골랐다.
    //   (모노 48kbps · 62~68초 루프, 이음매는 1초 등출력 크로스페이드 · 피크 0.89 정리)
    //   · 마을(거점·마을 안)       : dawn_in_the_imperial_capital  앞 4~66초 — 차분한 새벽 현악
    //   · 일반 외곽·산초입(1~2막)  : crossing_the_frozen_ridge     106~174초 — 북·현이 살아나는 중반부
    //   · 깊은 산속·봉인·보스(3막~): iron_gate_at_twilight         100~166초 — 관악·타악이 몰아치는 후반부
    //   구간은 2초 창 RMS·스펙트럼 플럭스로 골랐다(마을 -16.5dB/플럭스 0.16, 필드 -15.3/0.25, 산속 -14.8/0.27).
    //   ⚙️ 기타 → 소리 ON/OFF 와 연결. 첫 사용자 조작(타이틀 버튼) 안에서 잠금을 풀고,
    //   Web Audio 가 없는 화면(iPhone 미니앱 등)은 <audio loop> 로 자동 대체한다.
    // =========================================================================
    const BGM_FADE = 0.9;          // 곡이 바뀔 때 겹쳐 넘기는 시간(초)
    const BGM_TRACKS = {
      town: { vol: 0.22, label: "도성의 새벽", dur: 62.0,
        src: "assets/audio/bgm/bgm_town.mp3?v=63.9.1" },
      field: { vol: 0.3, label: "얼어붙은 고갯길", dur: 68.0,
        src: "assets/audio/bgm/bgm_field.mp3?v=63.9.1" },
      mountain: { vol: 0.33, label: "황혼의 철문", dur: 66.0,
        src: "assets/audio/bgm/bgm_mountain.mp3?v=63.9.1" }
    };
    const BGM = {
      key: null, want: null, ctx: null, master: null,
      buf: {}, loading: {}, els: {}, cur: null, elT: null,
      primed: false, noCtx: false, cut: false, vol: 0, lastAt: 0,

      now() { return (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now(); },

      ctxOf() {
        if (this.ctx) {
          if (this.ctx.state === "suspended") { try { this.ctx.resume().catch(() => {}); } catch (e) {} }
          return this.ctx;
        }
        if (this.noCtx) return null;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { this.noCtx = true; return null; }
        try {
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = 1;
          this.master.connect(this.ctx.destination);
        } catch (e) { this.noCtx = true; this.ctx = null; this.master = null; }
        return this.ctx;
      },

      // mp3 를 한 번만 메모리에 디코딩한다 (구역이 바뀔 때만)
      decode(key, cb) {
        const t = BGM_TRACKS[key];
        if (!t) return false;
        if (this.buf[key]) { if (cb) cb(null); return true; }
        if (this.loading[key]) return true;
        const c = this.ctxOf();
        if (!c || typeof c.decodeAudioData !== "function" || typeof atob !== "function") return false;
        this.loading[key] = true;
        try {
          const s = String(t.src), comma = s.indexOf(",");
          const bin = atob(s.slice(comma + 1));
          const u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          c.decodeAudioData(u8.buffer, (ab) => {
            this.loading[key] = false;
            this.buf[key] = ab;
            if (cb) cb(null);
          }, () => {
            this.loading[key] = false;
            if (cb) cb("decode");
          });
        } catch (e) { this.loading[key] = false; return false; }
        return true;
      },

      // 지금 곡을 0으로 줄이며 멈춘다 (곡마다 자기 gain/volume 으로 사라져 새 곡과 겹치지 않는다)
      fadeOutCur(sec) {
        const s = Math.max(0.02, sec == null ? 0.55 : sec);
        const cur = this.cur;
        this.cur = null;
        if (!cur) return;
        const c = this.ctx;
        if (c && cur.g && cur.src) {
          try {
            const g = cur.g.gain, at = c.currentTime;
            g.cancelScheduledValues(at);
            g.setValueAtTime(Math.max(0.0001, g.value), at);
            g.linearRampToValueAtTime(0.0001, at + s);
          } catch (e) {}
          const src = cur.src;
          setTimeout(() => { try { src.stop(); } catch (e) {} }, Math.round(s * 1000) + 60);
        }
        const a = cur.el;
        if (a) {
          if (this.elT) { clearInterval(this.elT); this.elT = null; }
          const from = (typeof a.volume === "number") ? a.volume : 0;
          const steps = Math.max(1, Math.round((s * 1000) / 60));
          const d = -from / steps;
          let i = 0;
          this.elT = setInterval(() => {
            i++;
            try { a.volume = Math.max(0, from + d * i); } catch (e) {}
            if (i >= steps) { clearInterval(this.elT); this.elT = null; try { a.pause(); } catch (e) {} }
          }, 60);
        }
      },

      startBuf(key) {
        const c = this.ctxOf();
        const t = BGM_TRACKS[key];
        if (!c || !t || !this.buf[key]) return false;
        this.fadeOutCur(0.6);
        let src = null, g = null;
        try {
          src = c.createBufferSource();
          src.buffer = this.buf[key];
          src.loop = true;                 // 샘플 단위 루프 — 이음매에 무음이 없다
          g = c.createGain();
          g.gain.value = 0.0001;
          src.connect(g);
          g.connect(this.master);
          src.start(0);
        } catch (e) { return false; }
        try {
          const at = c.currentTime;
          g.gain.setValueAtTime(0.0001, at);
          g.gain.linearRampToValueAtTime(Math.max(0.0001, t.vol), at + BGM_FADE);
        } catch (e) {}
        this.cur = { src: src, g: g, el: null, key: key };
        this.key = key;
        this.vol = t.vol;
        this.lastAt = this.now();
        return true;
      },

      // Web Audio 가 없는 화면 — <audio loop> 로 대체
      elFor(key) {
        const t = BGM_TRACKS[key];
        if (!t) return null;
        if (!this.els[key]) {
          try {
            const a = new Audio(t.src);
            a.preload = "auto";
            a.loop = true;
            a.volume = 0;
            try { a.setAttribute("playsinline", ""); } catch (e) {}
            this.els[key] = a;
          } catch (e) { return null; }
        }
        return this.els[key];
      },
      startEl(key) {
        const t = BGM_TRACKS[key];
        const a = this.elFor(key);
        if (!a || !t) return false;
        this.fadeOutCur(0.35);
        try { a.currentTime = 0; a.volume = 0; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { return false; }
        if (this.elT) { clearInterval(this.elT); this.elT = null; }
        const steps = Math.max(1, Math.round((BGM_FADE * 1000) / 60));
        const d = t.vol / steps;
        let i = 0;
        this.elT = setInterval(() => {
          i++;
          try { a.volume = Math.max(0, Math.min(1, d * i)); } catch (e) {}
          if (i >= steps) { clearInterval(this.elT); this.elT = null; }
        }, 60);
        this.cur = { src: null, g: null, el: a, key: key };
        this.key = key;
        this.vol = t.vol;
        this.lastAt = this.now();
        return true;
      },

      // 지금 구역의 곡 — 마을 / 외곽·산초입(1~2막) / 깊은 산속·봉인·보스(3막~)
      keyForZone() {
        if (state.zoneType === "town") return "town";
        return (state.stageIndex | 0) <= 1 ? "field" : "mountain";
      },

      play(key) {
        if (!key || !BGM_TRACKS[key]) return false;
        this.want = key;
        if (!SFX.enabled) { this.stop(0.3); return false; }
        if (this.key === key && this.cur) {
          if (this.cur.src) return true;
          if (this.cur.el && !this.cur.el.paused) return true;
        }
        const c = this.ctxOf();
        if (c && this.buf[key]) return this.startBuf(key);
        if (c) {
          const queued = this.decode(key, (err) => {
            if (this.want !== key || !SFX.enabled) return;
            if (!err && this.buf[key]) { if (!this.startBuf(key)) this.startEl(key); }
            else this.startEl(key);
          });
          if (queued) {
            // 디코딩하는 동안 이전 곡을 서서히 줄여 둔다
            if (this.cur) this.fadeOutCur(0.45);
            return true;
          }
        }
        return this.startEl(key);
      },

      stop(sec) {
        this.fadeOutCur(sec == null ? 0.5 : sec);
        this.key = null;
        this.vol = 0;
      },

      // ⚙️ 기타 → 소리 ON/OFF 와 연동
      setEnabled(on) {
        if (!on) { this.stop(0.35); return false; }
        if (this.want) return this.play(this.want);
        return false;
      },

      // 구역을 옮겼을 때 — enterZone 끝에서 부른다
      enterZone() {
        if (this.cut) return false;
        if (state.mode === "title") return false;
        return this.play(this.keyForZone());
      },
      pauseForCutscene() { this.cut = true; this.stop(0.6); },
      resumeAfterCutscene() {
        this.cut = false;
        if (state.mode === "title") return false;
        return this.play(this.keyForZone());
      },

      // 첫 사용자 조작(타이틀 버튼) 안에서 호출 — 재생 잠금 해제 + 다음 곡 미리 디코딩
      prime() {
        this.primed = true;
        const c = this.ctxOf();
        if (c) {
          try { if (c.state === "suspended") c.resume().catch(() => {}); } catch (e) {}
          this.decode(this.want || "town");
          return true;
        }
        // AudioContext 가 없는 화면 — 무음으로 한 번 재생해 엘리먼트 잠금을 풀어 둔다
        const a = this.elFor("town");
        if (a) {
          try {
            a.muted = true;
            const p = a.play();
            if (p && p.then) p.then(() => { try { a.pause(); } catch (e) {} a.muted = false; },
                                   () => { a.muted = false; });
            else { try { a.pause(); } catch (e) {} a.muted = false; }
          } catch (e) { a.muted = false; }
        }
        return false;
      },

      // 검수용 상태
      state() {
        const o = {};
        Object.keys(this.buf).forEach((k) => { o[k] = +this.buf[k].duration.toFixed(2); });
        const cur = this.cur;
        return {
          key: this.key, want: this.want, enabled: !!SFX.enabled, cut: this.cut,
          ctx: !!this.ctx, decoded: Object.keys(this.buf), loading: Object.keys(this.loading),
          node: !!(cur && cur.src), el: (cur && cur.el) ? String(cur.el.__src || cur.el.src || "").length : 0,
          playing: !!(cur && (cur.src || (cur.el && !cur.el.paused))),
          muted: !!(cur && cur.el && cur.el.muted),
          vol: +this.vol.toFixed(3), durations: o
        };
      }
    };
    // ⚙️ 소리 토글 = 효과음 + BGM
    const BGM_SYNC_TOGGLE = () => { if (typeof BGM !== "undefined" && BGM) BGM.setEnabled(!!SFX.enabled); };

    // =========================================================================
    // [몹 신음 / 비명 말풍선 대사 풀]
    // =========================================================================
    const MOB_GROANS = {
      knockdown: ["끄억! 허리가...!", "크흑, 뼈가 부러졌어!", "으악! 바닥이 빙빙 돈다!", "커헉! 다리에 힘이...!", "억! 무슨 박치기가 돌덩이 같아!", "아이고, 내 정강이...!"],
      critical: ["크아악! 급소를 찔렸다!", "커억... 피, 피가 멈추질 않아!", "으아악! 저 놈들 눈빛이 미쳤어!", "히익! 그림자가 목을 스쳤어!", "크흑... 주술의 힘이 새어 나간다!"],
      death: ["크으윽... 산신님의 원한이...!", "으아악! 도, 도망쳐라...!", "커헉... 다음 고을엔 더 무서운 놈이...", "끄악... 제, 제발 목숨만은...", "으으... 연기가 되어 흩어진다..."],
      bossHurt: ["크르르... 네놈들, 감히 이 산의 결계를 건드려?!", "커헉! 꽤 날카로운 칼끝이로구나!", "으으윽... 삼국의 탁기(濁氣)가 내 혈맥을 태운다!"]
    };

