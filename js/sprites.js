/* =========================================================================
 * 착귀갑사-연  js/sprites.js
 * 고화질(Lanczos) 프레임 굽기·캐릭터 시트 캐시·프레임 그리기
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (32개) ---
   CHAR_FRAME_CACHE, CHAR_BBOX_CACHE, charFrameBoxes, HQ_A, hqKernel, hqWeights
   HQ_WCACHE, __hqTmpBuf, hqWeightsCached, hqResampleInto, __hqTmp, drawHQFrame
   BAKE_HQ, CHAR_SHARP_AMOUNT, sharpenBakedFrame, bakeCharFrame, CHAR_SET_LRU, CHAR_SET_PER_SHEET
   CHAR_SET_MAX_HERO, CHAR_SET_MAX_FOLK, CHAR_SET_MAX_TOTAL, charSetDrop, charSetCap, charSetKeep
   charSetTouch, charFrameSet, charBakeFill, drawCharSheetFrame, CHAR_BAKE_QUEUE, charBakeTimer
   charBakeWarm, drawSpriteFrameAt, charTuneBust
   ------------------------------------ */
    const CHAR_FRAME_CACHE = new Map();     // "시트키@배율" → { scale, w, h, frames: [canvas|null] }
    const CHAR_BBOX_CACHE = new Map();      // 시트키 → [{x,y,w,h}|null] (칸 안 그림 경계)

    function charFrameBoxes(key, cfg, entry) {
      if (CHAR_BBOX_CACHE.has(key)) return CHAR_BBOX_CACHE.get(key);
      const cols = cfg.cols || 1, rows = cfg.rows || 1;
      const fw = cfg.frameW, fh = cfg.frameH;
      const boxes = [];
      CHAR_BBOX_CACHE.set(key, boxes);      // 같은 시트를 동시에 여러 번 재지 않게 먼저 등록
      if (typeof document === "undefined" || !entry || !entry.img) return boxes;
      // 하네스/더미 캔버스 환경에서는 재지 않는다 (그리기 기록을 흐리지 않게)
      try {
        const probe = document.createElement("canvas");
        if (typeof HTMLCanvasElement === "undefined" || !(probe instanceof HTMLCanvasElement)) return boxes;
      } catch (_) { return boxes; }
      // [v63.4] 📦 팩 아틀라스 — 프레임별 rect 표를 그대로 쓴다(칸 픽셀을 훑지 않는다).
      //   하네스(더미 캔버스)는 위에서 이미 빈 표로 빠지므로, 예전과 같은 '칸 전체 그리기' 경로를 탄다.
      if (cfg.rects) {
        const out = [];
        for (let i = 0; i < cfg.rects.length; i++) {
          const r = cfg.rects[i];
          out.push(r ? { x: r[2], y: r[3], w: r[4], h: r[5], sx: r[0], sy: r[1] } : null);
        }
        CHAR_BBOX_CACHE.set(key, out);
        return out;
      }
      try {
        const cv = document.createElement("canvas");
        cv.width = cols * fw; cv.height = rows * fh;
        const c = cv.getContext("2d", { willReadFrequently: true });
        if (!c) return boxes;
        c.imageSmoothingEnabled = false;
        c.drawImage(entry.img, 0, 0);
        const data = c.getImageData(0, 0, cv.width, cv.height).data;
        if (!data || data.length < cv.width * 4 * 2) return boxes;   // 더미 캔버스(하네스) — 베이크하지 않는다
        const W = cv.width;
        for (let i = 0; i < cols * rows; i++) {
          const ox = (i % cols) * fw, oy = Math.floor(i / cols) * fh;
          let x0 = fw, y0 = fh, x1 = -1, y1 = -1;
          for (let y = 0; y < fh; y++) {
            const row = (oy + y) * W + ox;
            for (let x = 0; x < fw; x++) {
              if (data[(row + x) * 4 + 3] > 6) {
                if (x < x0) x0 = x;
                if (x > x1) x1 = x;
                if (y < y0) y0 = y;
                if (y > y1) y1 = y;
              }
            }
          }
          if (x1 < 0) { boxes[i] = null; continue; }
          // 가장자리 1px 은 안티에일리어스가 남아 있으니 여유를 둔다
          boxes[i] = {
            x: Math.max(0, x0 - 1), y: Math.max(0, y0 - 1),
            w: Math.min(fw, x1 + 2) - Math.max(0, x0 - 1),
            h: Math.min(fh, y1 + 2) - Math.max(0, y0 - 1)
          };
        }
      } catch (_) { /* 베이크 불가 → 원본 시트 경로 */ }
      return boxes;
    }


    // ═══════════════════════════════════════════════════════════════════════
    // [v63.4] 🔬 굽기 리샘플러 — 브라우저 바이리니어(2픽셀 번짐) 대신 Lanczos3 로 한 번만 늘린다.
    //   1.4배 팩 아틀라스를 최종 크기로 옮기는 단 한 번의 보간이라, 여기서만 고품질이면 된다(그 뒤는 1:1).
    //   알파를 곱한(프리멀티플라이) 상태로 보간해 테두리에 검은·흰 줄이 끼지 않는다.
    // ═══════════════════════════════════════════════════════════════════════
    const HQ_A = 3;                                    // Lanczos3
    function hqKernel(x, a) {
      if (x === 0) return 1;
      const ax = x < 0 ? -x : x;
      if (ax >= a) return 0;
      const px = Math.PI * x;
      return (a * Math.sin(px) * Math.sin(px / a)) / (px * px);
    }
    function hqWeights(srcN, dstN) {
      const k = (dstN >= srcN) ? HQ_A : Math.max(1, HQ_A * (dstN / srcN));   // 줄일 땐 커널을 넓혀 계단 방지
      const taps = Math.ceil(k) * 2 + 1;
      const scale = srcN / dstN;
      const idx = new Int32Array(dstN * taps);
      const wgt = new Float32Array(dstN * taps);
      for (let i = 0; i < dstN; i++) {
        const center = (i + 0.5) * scale - 0.5;
        const first = Math.floor(center) - Math.floor(k) + 1;
        let sum = 0;
        for (let t = 0; t < taps; t++) {
          const tap = first + t;
          const w = (tap >= 0 && tap < srcN) ? hqKernel(center - tap, k) : 0;
          idx[i * taps + t] = tap < 0 ? 0 : (tap >= srcN ? srcN - 1 : tap);
          wgt[i * taps + t] = w;
          sum += w;
        }
        if (sum) for (let t = 0; t < taps; t++) wgt[i * taps + t] /= sum;
      }
      return { idx: idx, wgt: wgt, taps: taps };
    }
    // src(sw×sh RGBA) → (dw×dh) 로 Lanczos3 보간해 ctx 에 바로 putImageData
    // 가중치·중간버퍼 캐시 — 원근 눈금이 바뀌어도 (sw,dw,sh,dh) 조합은 몇 가지뿐이다
    const HQ_WCACHE = new Map();
    let __hqTmpBuf = null;
    function hqWeightsCached(sw, dw, sh, dh) {
      const ck = sw + "|" + dw + "|" + sh + "|" + dh;
      let w = HQ_WCACHE.get(ck);
      if (w) { HQ_WCACHE.delete(ck); HQ_WCACHE.set(ck, w); return w; }
      w = { wx: hqWeights(sw, dw), wy: hqWeights(sh, dh) };
      HQ_WCACHE.set(ck, w);
      while (HQ_WCACHE.size > 12) HQ_WCACHE.delete(HQ_WCACHE.keys().next().value);
      return w;
    }
    function hqResampleInto(src, sw, sh, dw, dh, ctx2) {
      const w = hqWeightsCached(sw, dw, sh, dh);
      const wx = w.wx, wy = w.wy;
      const sd = src.data;
      const need = dw * sh * 4;
      let tmp = __hqTmpBuf;
      if (!tmp || tmp.length < need) { tmp = new Float32Array(need); __hqTmpBuf = tmp; }
      // 가로 — 알파를 곱해 누적(프리멀티플라이)
      for (let y = 0; y < sh; y++) {
        const srow = y * sw * 4;
        for (let x = 0; x < dw; x++) {
          let r = 0, g = 0, b2 = 0, a = 0;
          const base = x * wx.taps;
          for (let t = 0; t < wx.taps; t++) {
            const si = srow + wx.idx[base + t] * 4;
            const w = wx.wgt[base + t];
            const al = sd[si + 3] * w;
            r += sd[si] * al; g += sd[si + 1] * al; b2 += sd[si + 2] * al; a += al;
          }
          const o = (y * dw + x) * 4;
          tmp[o] = r; tmp[o + 1] = g; tmp[o + 2] = b2; tmp[o + 3] = a;
        }
      }
      const out = ctx2.createImageData(dw, dh);
      const od = out.data;
      // 세로 + 되돌리기(unpremultiply)
      for (let y = 0; y < dh; y++) {
        const base = y * wy.taps;
        for (let x = 0; x < dw; x++) {
          let r = 0, g = 0, b2 = 0, a = 0;
          for (let t = 0; t < wy.taps; t++) {
            const si = (wy.idx[base + t] * dw + x) * 4;
            const w = wy.wgt[base + t];
            r += tmp[si] * w; g += tmp[si + 1] * w; b2 += tmp[si + 2] * w; a += tmp[si + 3] * w;
          }
          const o = (y * dw + x) * 4;
          if (a > 1e-3) {
            const inv = 1 / a;
            od[o] = r * inv < 0 ? 0 : (r * inv > 255 ? 255 : r * inv);
            od[o + 1] = g * inv < 0 ? 0 : (g * inv > 255 ? 255 : g * inv);
            od[o + 2] = b2 * inv < 0 ? 0 : (b2 * inv > 255 ? 255 : b2 * inv);
            od[o + 3] = a < 0 ? 0 : (a > 255 ? 255 : a);
          } else { od[o] = 0; od[o + 1] = 0; od[o + 2] = 0; od[o + 3] = 0; }
        }
      }
      ctx2.putImageData(out, 0, 0);
    }
    let __hqTmp = null;
    // 시트에서 (sx,sy,sw,sh) 를 떠서 cv 크기로 Lanczos 보간. 실패하면 false → 호출부가 종전 경로로.
    function drawHQFrame(cv, c, img, sx, sy, sw, sh) {
      if (typeof document === "undefined" || !img || sw < 1 || sh < 1) return false;
      try {
        if (!__hqTmp) __hqTmp = document.createElement("canvas");
        const t = __hqTmp;
        if (t.width < sw) t.width = sw;
        if (t.height < sh) t.height = sh;
        const tc = t.getContext("2d", { willReadFrequently: true });
        if (!tc) return false;
        tc.clearRect(0, 0, sw, sh);
        tc.imageSmoothingEnabled = false;
        tc.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        const src = tc.getImageData(0, 0, sw, sh);
        // 하네스(더미 캔버스)에서는 폭·높이·버퍼가 없다 → 종전 drawImage 경로로 되돌린다
        if (!src || src.width !== sw || src.height !== sh || !src.data || src.data.length < sw * sh * 4) return false;
        hqResampleInto(src, sw, sh, cv.width, cv.height, c);
        return true;
      } catch (_) { return false; }
    }
    const BAKE_HQ = !!((typeof window === "undefined") || window.__bakeHQ === undefined || window.__bakeHQ);

    // [v61.2] 🔪 굽기 샤프닝 — 2배 확대는 바이리니어 보간 때문에 경계가 1~2px 번진다(뿌연 주인공의 주범).
    //   굽자마자 1-2-1 흐림과의 차이(unsharp mask)를 되돌려 넣어 선화·도트를 칼같이 살린다.
    //   비용은 프레임당 3ms(2.06배 300×250 기준) — 시트를 구울 때 한 번만 치르고 인게임 비용은 0.
    //   alpha 가 옅은 테두리 픽셀에는 RGB 를 덜 세게 걸어 흰·검은 테두리(프린지)가 끼지 않게 한다.
    const CHAR_SHARP_AMOUNT = 1.15;
    function sharpenBakedFrame(cv, amount) {
      if (!cv || !cv.width || !cv.height) return;
      const w = cv.width, h = cv.height;
      let c = null;
      try { c = cv.getContext("2d", { willReadFrequently: true }); } catch (_) { return; }
      if (!c || typeof c.getImageData !== "function") return;
      let img = null;
      try { img = c.getImageData(0, 0, w, h); } catch (_) { return; }
      const d = img && img.data;
      if (!d || d.length < 4) return;
      const k = (typeof amount === "number") ? amount : CHAR_SHARP_AMOUNT;
      const rowLen = w * 4;
      let tmp;
      try { tmp = new Float32Array(d.length); } catch (_) { return; }
      // 가로 1-2-1
      for (let y = 0; y < h; y++) {
        const off = y * rowLen;
        for (let x = 0; x < w; x++) {
          const i = off + x * 4;
          const im = off + (x > 0 ? x - 1 : 0) * 4;
          const ip = off + (x < w - 1 ? x + 1 : w - 1) * 4;
          tmp[i] = (d[im] + 2 * d[i] + d[ip]) * 0.25;
          tmp[i + 1] = (d[im + 1] + 2 * d[i + 1] + d[ip + 1]) * 0.25;
          tmp[i + 2] = (d[im + 2] + 2 * d[i + 2] + d[ip + 2]) * 0.25;
          tmp[i + 3] = (d[im + 3] + 2 * d[i + 3] + d[ip + 3]) * 0.25;
        }
      }
      // 세로 1-2-1 + 결합
      for (let y = 0; y < h; y++) {
        const off = y * rowLen;
        const up = (y > 0 ? y - 1 : 0) * rowLen;
        const dn = (y < h - 1 ? y + 1 : h - 1) * rowLen;
        for (let x = 0; x < w; x++) {
          const i = off + x * 4;
          const a = up + x * 4, b = dn + x * 4;
          const alpha = d[i + 3];
          const wgt = alpha / 255;
          for (let q = 0; q < 3; q++) {
            const src = d[i + q];
            const blur = (tmp[a + q] + 2 * tmp[i + q] + tmp[b + q]) * 0.25;
            let v = src + (src - blur) * k * wgt;
            d[i + q] = v < 0 ? 0 : (v > 255 ? 255 : v);
          }
          const ablur = (tmp[a + 3] + 2 * tmp[i + 3] + tmp[b + 3]) * 0.25;
          let av = alpha + (alpha - ablur) * k * 0.85;
          d[i + 3] = av < 0 ? 0 : (av > 255 ? 255 : av);
        }
      }
      try { c.putImageData(img, 0, 0); } catch (_) {}
    }

    // [v61.2] 프레임 한 장만 굽는다 — 시트를 통째로 구우면 100ms 넘게 멈춘다.
    //   예열은 몇 장씩 나눠 굽고(12ms 간격), 처음 그리는 프레임은 그 자리에서 한 장(3ms)만 굽는다.
    function bakeCharFrame(set, key, cfg, entry, i) {
      const boxes = set.boxes || (set.boxes = charFrameBoxes(key, cfg, entry));
      const b = boxes[i];
      if (!b) { set.frames[i] = null; return null; }
      const cols = cfg.cols || 1;
      if (set.dropped) return null;             // [v63.3] 이미 버린 벌 — 굽지 않는다
      // [v63.3] 프레임별 배율 × 원근 눈금 — 그릴 때 다시 늘리지 않으므로 1:1 blit 이 된다
      const s = (set.hero ? ((set.scaleOf && set.scaleOf(i)) || set.scale) : set.scale) * (set.dq || 1);
      try {
        const cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(b.w * s));
        cv.height = Math.max(1, Math.round(b.h * s));
        let c = null;
        try { c = cv.getContext("2d", { willReadFrequently: true }); } catch (_) { c = cv.getContext("2d"); }
        if (!c) { set.frames[i] = null; return null; }
        // 확대는 한 번만, 고품질로 — 이후에는 1:1 blit 이라 매 프레임 비용이 없다
        c.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in c) c.imageSmoothingQuality = "high";
        // [v63.4] 팩 아틀라스는 rect 위치에서, 밀도(px)만큼 넓게 잘라 온다 — 구운 캔버스 크기는 그대로
        const px = cfg.px || 1;
        const srcX = (b.sx != null) ? b.sx * px : (i % cols) * cfg.frameW + b.x;
        const srcY = (b.sy != null) ? b.sy * px : Math.floor(i / cols) * cfg.frameH + b.y;
        if (!(set.hq && BAKE_HQ && drawHQFrame(cv, c, entry.img, srcX, srcY,
          Math.max(1, Math.round(b.w * px)), Math.max(1, Math.round(b.h * px))))) {
          c.drawImage(entry.img,
            srcX, srcY, b.w * px, b.h * px,
            0, 0, cv.width, cv.height);
        }
        // [v61.2] 확대하며 번진 경계를 되살린다 — [v63.3] 몹·정령 시트도 같은 경로로
        if (set.hero || set.sharp) sharpenBakedFrame(cv);
        cv.__bx = b.x;
        cv.__by = b.y;
        cv.__sc = s;                                // [v61.2] 이 프레임을 구운 배율
        set.frames[i] = cv;
        return cv;
      } catch (_) { set.frames[i] = null; return null; }
    }

    // [v63.3] 🧺 벌(set) 캐시 — 원근 눈금까지 키에 넣는다.
    //   걸어 다니면 눈금이 바뀌는데, 시트마다 최근 2벌만 들고 있으면 메모리가 무한히 늘지 않는다.
    //   (오래된 벌은 캔버스 참조를 끊어 GC 가 즉시 회수하게 한다)
    const CHAR_SET_LRU = new Map();          // ck → true (최근 사용 순)
    const CHAR_SET_PER_SHEET = new Map();    // 시트키 → [ck, ...] (최근 사용 순)
    // 주인공 시트는 한 벌이 6MB 라 최근 2벌만, 몹·주민 시트는 한 벌이 작아 6벌까지.
    //   (몹은 같은 시트를 쓰는 개체가 여러 마리라 depth 눈금이 서로 다르다 — 2벌이면 매 프레임
    //    서로 밀어내며 다시 굽는 '캐시 떨림'이 생긴다)
    const CHAR_SET_MAX_HERO = 2;
    const CHAR_SET_MAX_FOLK = 6;
    const CHAR_SET_MAX_TOTAL = 56;
    function charSetDrop(ck) {
      const s2 = CHAR_FRAME_CACHE.get(ck);
      CHAR_SET_LRU.delete(ck);
      if (!s2) return;
      CHAR_FRAME_CACHE.delete(ck);
      const list = CHAR_SET_PER_SHEET.get(s2.key);
      if (list) { const at = list.indexOf(ck); if (at >= 0) list.splice(at, 1); }
      if (s2.entry) {
        if (s2.entry.__heroSet === s2) { s2.entry.__heroSet = null; s2.entry.__heroSetKey = null; }
        if (s2.entry.__set === s2) { s2.entry.__set = null; s2.entry.__setKey = null; }
      }
      s2.dropped = true;
      if (s2.frames) s2.frames.length = 0;   // 캔버스 참조를 끊는다
    }
    function charSetCap(key) { return HERO_SHEETS[key] ? CHAR_SET_MAX_HERO : CHAR_SET_MAX_FOLK; }
    function charSetKeep(key, ck, set, entry) {
      set.ck = ck; set.key = key; set.entry = entry || null;
      CHAR_FRAME_CACHE.set(ck, set);
      CHAR_SET_LRU.delete(ck); CHAR_SET_LRU.set(ck, true);
      let list = CHAR_SET_PER_SHEET.get(key);
      if (!list) { list = []; CHAR_SET_PER_SHEET.set(key, list); }
      const at = list.indexOf(ck);
      if (at >= 0) list.splice(at, 1);
      list.push(ck);
      const cap = charSetCap(key);
      while (list.length > cap) charSetDrop(list[0]);
      while (CHAR_SET_LRU.size > CHAR_SET_MAX_TOTAL) {
        const oldest = CHAR_SET_LRU.keys().next().value;
        if (oldest === undefined) break;
        charSetDrop(oldest);
      }
    }
    function charSetTouch(ck) {
      if (CHAR_SET_LRU.has(ck)) { CHAR_SET_LRU.delete(ck); CHAR_SET_LRU.set(ck, true); }
    }
    // [v63.8] 🎛️ 튜닝표를 고치면 그 시트로 구운 벌을 **전부 버린다**.
    //   주인공 시트의 캐시 키는 "시트@hero@d0.89" 라 배율이 바뀌어도 키가 그대로다 →
    //   옛 배율로 구운 캐시가 남는다. 그래서 바꾼 시트만 골라 버리고 다음 프레임에 다시 굽는다.
    //   (적 시트는 키에 배율이 들어가 자동으로 새로 구우므로 필요 없다 — 그래도 같이 버려 준다)
    function charTuneBust(key) {
      try {
        // ① 프레임별 '굽는 배율표'(HERO_FRAME_SCALE)를 먼저 버린다 — 이 표는 시트당 한 번만 만들어져서
        //    표를 안 지우면 배율을 바꿔도 예전 배율이 그대로 쓰인다.
        if (key) HERO_FRAME_SCALE.delete(key); else HERO_FRAME_SCALE.clear();
        // ② 그 시트로 구운 캔버스 벌을 버린다
        if (key) {
          const list = CHAR_SET_PER_SHEET.get(key);
          if (list) list.slice().forEach((ck) => charSetDrop(ck));
        } else {
          CHAR_SET_PER_SHEET.forEach((list) => list.slice().forEach((ck) => charSetDrop(ck)));
        }
      } catch (_) {}
    }

    function charFrameSet(key, cfg, entry, scale, scaleOf, defer, sharp) {
      // [v61.2] scaleOf(프레임번호) 를 주면 프레임마다 다른 배율로 굽는다(주인공 시트 전용).
      const hero = typeof scaleOf === "function";
      // [v63.3] 원근 눈금 — 주인공은 scaleOf.dq, 몹은 배율 자체에 이미 곱해져 있다
      const dq = hero ? (scaleOf.dq || 1) : null;
      const ck = key + "@" + (hero ? "hero" : scale.toFixed(3)) + (hero && dq !== 1 ? "@d" + dq.toFixed(2) : "");
      // 빠른 길 — 같은 스프라이트를 같은 벌로 다시 그릴 때는 문자열 키조차 만들지 않는다
      if (entry) {
        if (hero && entry.__heroSet && entry.__heroSetKey === ck) return entry.__heroSet;
        if (!hero && entry.__set && entry.__setKey === ck) return entry.__set;
      }
      const hit = CHAR_FRAME_CACHE.get(ck);
      if (hit) {
        charSetTouch(ck);
        if (entry) {
          if (hero) { entry.__heroSet = hit; entry.__heroSetKey = ck; }
          else { entry.__setScale = scale; entry.__set = hit; entry.__setKey = ck; }
        }
        return hit;
      }
      const set = { scale, w: cfg.drawW * scale, h: cfg.drawH * scale, frames: [], hero: hero,
        dq: dq || 1, scaleOf: hero ? scaleOf : null, defer: !!defer, sharp: !!sharp, boxes: null,
        hq: !!(cfg.rects && HERO_SHEETS[key]) };   // [v63.4] 팩 아틀라스는 Lanczos 로 굽는다
      charSetKeep(key, ck, set, entry);
      if (entry) {
        if (hero) { entry.__heroSet = set; entry.__heroSetKey = ck; }
        else { entry.__setScale = scale; entry.__set = set; entry.__setKey = ck; }
      }
      const boxes = charFrameBoxes(key, cfg, entry);
      set.boxes = boxes;
      if (!boxes.length || typeof document === "undefined") return set;
      try {
        const probe = document.createElement("canvas");
        if (typeof HTMLCanvasElement === "undefined" || !(probe instanceof HTMLCanvasElement)) return set;
      } catch (_) { return set; }
      if (defer) return set;                 // 예열 단계 — 예열 큐와 '그릴 때'가 한 장씩 채운다
      for (let i = 0; i < boxes.length; i++) bakeCharFrame(set, key, cfg, entry, i);
      return set;
    }

    // [v61.2] 예열 큐 — 아직 안 구운 프레임을 count 장까지 굽고 남은 장수를 돌려준다
    function charBakeFill(set, key, cfg, entry, count) {
      const boxes = set.boxes || (set.boxes = charFrameBoxes(key, cfg, entry));
      let done = 0;
      for (let i = 0; i < boxes.length && done < count; i++) {
        if (set.frames[i] !== undefined) continue;
        bakeCharFrame(set, key, cfg, entry, i);
        done++;
      }
      let left = 0;
      for (let i = 0; i < boxes.length; i++) if (set.frames[i] === undefined) left++;
      return left;
    }

    // [v59.0] 시트 프레임을 1.5배·알파 크롭으로 찍는다. 베이크가 없으면 원본 시트에서 직접.
    //   반환: 그렸으면 true
    function drawCharSheetFrame(key, cfg, entry, frameIdx, alpha, scale, smooth, scaleOf) {
      if (!cfg || !entry || !entry.ready || !entry.img) return false;
      const sc = scale || CHAR_S;                       // [v60.0] 주인공은 HERO_S 계열로 굽는다
      // [v63.3] defer — 여기서 세트를 새로 만들 때 시트를 통째로 굽지 않는다(아래에서 한 장만)
      const set = charFrameSet(key, cfg, entry, sc, scaleOf, true);
      let baked = set.frames[frameIdx];
      if (baked === undefined && set.defer) baked = bakeCharFrame(set, key, cfg, entry, frameIdx);   // [v61.2] 처음 그리는 프레임만 그 자리에서 굽는다
      if (baked) {
        // [v61.2] 구운 배율(baked.__sc) 그대로 1:1 로 찍는다 — 여기서 또 늘리고 줄이면
        //   두 번째 리샘플링이 걸려 방금 되살린 경계가 다시 뭉개진다.
        //   (마을 원근처럼 정말로 다시 줄여야 할 때만 부드럽게 샘플링)
        const bs = (typeof baked.__sc === "number") ? baked.__sc : sc;
        ctx.imageSmoothingEnabled = !!smooth;
        ctx.drawImage(baked,
          Math.round(-cfg.drawW * bs / 2 + baked.__bx * bs),
          Math.round(-cfg.drawH * bs + cfg.offsetY * bs + baked.__by * bs),
          baked.width, baked.height);
      } else {
        const col = frameIdx % cfg.cols;
        const row = Math.floor(frameIdx / cfg.cols);
        // [v61.2] 캔버스를 못 쓰는 환경(하네스)에서도 '이 프레임의 배율'로 그린다
        const fw2 = cfg.drawW * sc, fh2 = cfg.drawH * sc;
        ctx.imageSmoothingEnabled = true;
        // [v63.4] 팩 아틀라스 — 프레임 rect 를 칸 안 위치로 되돌려 찍는다
        const fbx = cfg.rects ? charFrameBoxes(key, cfg, entry)[frameIdx] : null;
        if (fbx && fbx.sx != null) {
          const px2 = cfg.px || 1;
          ctx.drawImage(entry.img, fbx.sx * px2, fbx.sy * px2, fbx.w * px2, fbx.h * px2,
            -fw2 / 2 + fbx.x * sc, -fh2 + cfg.offsetY * sc + fbx.y * sc, fbx.w * sc, fbx.h * sc);
        } else {
          ctx.drawImage(entry.img, col * cfg.frameW, row * cfg.frameH, cfg.frameW, cfg.frameH,
            -fw2 / 2, -fh2 + cfg.offsetY * sc, fw2, fh2);
        }
      }
      return true;
    }

    // [v59.0] ⚡ 프레임 베이크 예열 — 시트 한 장을 굽는 데 10~37ms 가 걸린다.
    //   첫 등장 순간에 그 비용을 치르면 눈에 띄게 끊기므로, 로드 직후·구역 진입 때
    //   12ms 간격으로 한 장씩 미리 구워 둔다(플레이 중 첫 조우에서 끊김이 없다).
    const CHAR_BAKE_QUEUE = [];
    let charBakeTimer = 0;
    function charBakeWarm(keys) {
      if (!keys || !keys.length) return;
      for (let i = 0; i < keys.length; i++) if (CHAR_BAKE_QUEUE.indexOf(keys[i]) < 0) CHAR_BAKE_QUEUE.push(keys[i]);
      if (charBakeTimer || typeof setTimeout === "undefined") return;
      const step = () => {
        charBakeTimer = 0;
        const k = CHAR_BAKE_QUEUE.shift();
        if (!k) return;
        const cfg = EMBEDDED_SPRITES[k], ent = spriteCache[k];
        const bs = (k === "kangchan" || k === "saeryeong" || k === "kangchan_l" || k === "saeryeong_l"
          || k === "kangchan_cast" || k === "kc_dodge" || k === "sr_dodge") ? HERO_S : CHAR_S;   // [v63.1] 회피 시트 포함
        if (cfg && ent && ent.ready && ent.img) {
          try {
            if (HERO_SHEETS[k]) {
              // [v61.2] 주인공 시트는 한 번에 다 굽지 않는다 — 6장씩 굽고 다시 줄을 선다(로딩 멈춤 없음)
              const set = charFrameSet(k, cfg, ent, bs, heroScaleOf(k, cfg, warmDepthQ()), true);   // [v63.3] 지금 눈금
              // [v63.4] Lanczos 로 굽는 시트는 한 번에 3장씩 — 한 틱이 20ms 를 넘지 않게
              const left = charBakeFill(set, k, cfg, ent, set.hq ? 3 : 6);
              if (left > 0 && CHAR_BAKE_QUEUE.indexOf(k) < 0) CHAR_BAKE_QUEUE.push(k);
            } else charFrameSet(k, cfg, ent, bs);
          } catch (_) {}
        }
        if (CHAR_BAKE_QUEUE.length) charBakeTimer = setTimeout(step, 12);
      };
      charBakeTimer = setTimeout(step, 12);
    }
    if (typeof setTimeout !== "undefined") {
      // [v61.0] 마을 주민은 실사풍 8종 — 첫 진입에 끊기지 않게 미리 굽는다
      setTimeout(() => charBakeWarm(["kangchan", "kangchan_l", "kangchan_cast", "saeryeong", "saeryeong_l",
        "kc_dodge", "sr_dodge", "folk_jumo", "folk_medic", "folk_kid", "folk_smith", "folk_guard2", "folk_master", "folk_quest", "folk_guard1"]), 900);
    }

    // [v63.8] animOverride — 검수·튜닝 패널용. 컷을 고정해 그릴 때도 '어느 동작의 컷인지' 알려 주면
    //   CHAR_SPRITE_TUNE 의 footY·flipX 가 그대로 적용된다(게임 플레이 경로에서는 항상 null).
    function drawSpriteFrameAt(charKey, x, y, z, facing, isMoving, isAttacking, isSkillActive, skillColor, alpha = 1.0, attackKind = null, skillId = null, fixedFrameIdx = null, isDown = false, isHurt = false, scaleMul = 1, animOverride = null) {
      let cfg = EMBEDDED_SPRITES[charKey];
      let entry = spriteCache[charKey];
      let sheetKeyUsed = charKey;      // [v59.0] 실제로 쓰는 시트(좌우·주문 시트 포함) — 베이크 캐시 키
      if (!cfg || !entry || !entry.ready || !entry.img) return false;

      let frameIdx = fixedFrameIdx;
      let drawFacing = facing;
      let animKeyUsed = animOverride || null;          // [v63.8] 튜닝표(시트×동작) 조회용
      let animFix = 1;                                 // [v61.1] 시트·동작별 보정 배율
      if (frameIdx === null || frameIdx === undefined) {
        const animKey = getSmoothAnimKey(charKey, z, isMoving, attackKind, skillId, isAttacking, isSkillActive, isDown, isHurt);
        animKeyUsed = animKey;
        // [v58.5] 강찬 — 왼쪽 대기·걷기·달리기는 왼쪽 전용 시트, 스킬 시전은 주문 시트를 쓴다
        let sheetKey = charKey;
        if (charKey === "kangchan") {
          if (facing < 0 && (animKey === "idle" || animKey === "walk" || animKey === "run")) sheetKey = "kangchan_l";
          else if (animKey === "skill1" || animKey === "skill2") sheetKey = "kangchan_cast";
        } else if (charKey === "saeryeong") {
          // [v58.9] 새령도 왼쪽 전용 시트 — 대기·걷기·달리기만(나머지는 뒤집어 쓴다)
          if (facing < 0 && (animKey === "idle" || animKey === "walk" || animKey === "run")) sheetKey = "saeryeong_l";
        }
        // [v63.1] 🌀 회피 시트 — 두 사람 모두 오른쪽 보기라 facing 으로 뒤집어 쓴다
        if (animKey === "dodge" && (charKey === "kangchan" || charKey === "saeryeong")) {
          sheetKey = (charKey === "kangchan") ? "kc_dodge" : "sr_dodge";
        }
        if (sheetKey !== charKey) {
          const sc2 = EMBEDDED_SPRITES[sheetKey], se2 = spriteCache[sheetKey];
          if (sc2 && se2 && se2.ready && se2.img) {
            cfg = sc2; entry = se2; sheetKeyUsed = sheetKey;
            if (sheetKey === "kangchan_l" || sheetKey === "saeryeong_l") drawFacing = 1;   // 왼쪽 전용 그림은 뒤집지 않는다
          }
        }
        animFix = heroAnimScale(sheetKeyUsed, animKey);  // [v61.1] 시트·동작(서기/걷기/달리기)별 보정
        let anim = cfg.anims[animKey] || cfg.anims.idle;
        if (animKey.indexOf("sk_") === 0) {
          const m = SKILL_MOTION[animKey.slice(3)];
          if (m) anim = { indices: m.frames, fps: m.fps, loop: false };
        }

        // 공격·점프·스킬 모션이 시작될 때 0번 프레임부터 부드럽게 재생
        const sig = `${charKey}_${animKey}_${attackKind || ""}_${skillId || ""}`;
        if (!anim.loop && sig !== lastMotionSignature && (isAttacking || isSkillActive || z > 0 || isDown || isHurt)) {
          lastMotionSignature = sig;
          motionStartTime = state.animTime;
        } else if (anim.loop) {
          lastMotionSignature = "";
        }

        let elapsed = anim.loop ? state.animTime : Math.max(0, state.animTime - motionStartTime);
        // [v63.9] 🗡️ 선딜→휘두름 프레임 타이밍 대비 — 플레이어의 지상 근접 공격만.
        //   공격 진행도(attackTimer)를 곡선에 태워 "선딜 구간은 천천히, 타격 뒤는 빠르게" 컷을 넘긴다.
        //   두 곡선의 꼭짓점이 바로 타격 시점(PLAYER_HIT_PROGRESS)이라, 판정이 터지는 순간의 컷은 v63.8 과 같다.
        //   공중(jump…·skill…) 모션은 v63.8 그대로 둔다 — 체공·시전 시간과 엮여 있어 따로 다룬다.
        // [v63.10.2] 🐯 무공 모션 키는 `sk_kc_a5` 라 위 `skill` 검사에 걸리지 않아, 이 곡선이
        //   무공 모션까지 덮어썼다. castActiveSkill 이 매 시전마다 attackTimer 를 0.5 로 되돌리므로
        //   q 는 늘 0 근처 → elapsed ≈ 0 → **첫 컷(낮게 웅크린 베기 컷 48)** 만 계속 그려졌다.
        //   (호랑이 무공 연타 시 '캐릭터가 작아진' 것처럼 보인 직접 원인)
        //   무공(sk_) 모션은 자기 시계(SKILL_MOTION fps)를 쓰게 되돌린다.
        const isSkillMotion = animKey.indexOf("skill") === 0 || animKey.indexOf("sk_") === 0;
        if (!anim.loop && isAttacking && attackKind && player && player.attackKind === attackKind &&
            player.attackMaxTimer > 0 && (charKey === "kangchan" || charKey === "saeryeong") &&
            PLAYER_HIT_PROGRESS[attackKind] !== undefined &&
            animKey.indexOf("jump") !== 0 && !isSkillMotion) {
          const q = 1 - Math.max(0, Math.min(1, player.attackTimer / player.attackMaxTimer));
          elapsed = attackTimingProgress(q, PLAYER_HIT_PROGRESS[attackKind]) * player.attackMaxTimer;
        }
        // [v36] 이동 속도에 보폭을 맞춘다 — 걷기는 조금 느리게, 달리기는 빠르게,
        //   적도 이동이 0.82배가 된 만큼 걷는 발놀림을 조금 늦춘다 (미끄러지는 느낌 방지)
        let walkMul = 1;
        if (animKey === "walk") {
          const isHero = charKey === "kangchan" || charKey === "saeryeong";
          // [v45] 달리기 다리 속도를 25% 늦춰 보폭과 맞춘다(발 미끄러짐 방지)
          // [v58.5] 강찬은 달리기 전용 시트(run)를 따로 쓰므로 걷기만 0.9배로 둔다
          // [v60.0] 사용자: "발이 너무 빨라" — 걷기 다리 속도를 절반으로 (달리기는 그대로)
          walkMul = isHero ? (charKey === "kangchan" ? 0.45 : (player.isRunning ? RUN_ANIM_MUL : 0.45)) : 0.86;
        } else if (animKey === "run") {
          walkMul = 0.92;
        }
        const rawStep = Math.floor(elapsed * anim.fps * walkMul);
        const listIdx = anim.loop ? (rawStep % anim.indices.length) : Math.min(anim.indices.length - 1, rawStep);
        frameIdx = anim.indices[listIdx] || 0;
        lastRenderedFrameIdx = frameIdx;
      }

      const col = frameIdx % cfg.cols;
      const row = Math.floor(frameIdx / cfg.cols);
      const sx = col * cfg.frameW;
      const sy = row * cfg.frameH;
      const py = y - z;

      // [v63.8] 🎛️ 튜닝표 — 발높이(footY)·좌우반전(flipX)은 **그리기 단계에서만** 적용한다.
      //   배율(scale)은 이미 굽는 값 안에 들어가 있다(heroFrameScale·enemyScale) — 여기서 또 곱하지 않는다.
      const tuneFoot = animKeyUsed ? charTuneFoot(sheetKeyUsed, animKeyUsed) : 0;
      const tuneFlip = animKeyUsed ? charTuneFlip(sheetKeyUsed, animKeyUsed) : false;

      ctx.save();
      ctx.globalAlpha = alpha;
      // [v59.0] 정수 픽셀 스냅 — 소수점 좌표는 캔버스를 서브픽셀 샘플링(느린 경로)으로 만든다
      ctx.translate(Math.round(x), Math.round(py + tuneFoot));
      // [v61.2] 시트·동작별 보정은 '굽기'에서 이미 끝났다 — 여기서는 마을 Y축 원근만 곱한다.
      //   (v61.1 은 여기서 한 번 더 늘리고 줄여 이중 리샘플링 블러가 생겼다)
      const sm = (scaleMul || 1);
      // [v63.3] 크기(원근)는 굽는 배율로 옮겼다 — 여기서 다시 곱하면 두 번째 리샘플로 뭉개진다.
      //   변환에는 좌우 반전만 남긴다.
      const dq = depthQuant(sm);
      ctx.scale(drawFacing * (tuneFlip ? -1 : 1), 1);

      if (isSkillActive) {
        // [v30] 몸을 감싸는 큰 링은 이펙트를 가려서 옅은 발밑 광휘로만 남긴다
        const pulse = 1 + Math.sin(state.animTime * 28) * 0.08;
        const prevA = ctx.globalAlpha;
        ctx.globalAlpha = prevA * 0.22;
        ctx.strokeStyle = skillColor || "#fbbf24";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -8 * HERO_S * dq, 30 * HERO_S * dq * pulse, 11 * HERO_S * dq * pulse, 0, 0, Math.PI * 2);   // [v63.3] 원근
        ctx.stroke();
        ctx.globalAlpha = prevA;
      }

      // [v59.0] 1.5배 + 알파 경계 크롭 프레임 (없으면 원본 시트에서 확대)
      // [v61.2] 이 프레임을 구운 배율로 1:1 — 원근(scaleMul)이 1 이 아니면 그때만 부드럽게
      // [v63.3] 원근 눈금을 굽는 배율에 넣는다 → 그릴 때는 1:1(리샘플 0) = v61.2 수준의 또렷함
      const heroOf = HERO_SHEETS[sheetKeyUsed] ? heroScaleOf(sheetKeyUsed, cfg, dq) : null;
      const frameSc = (heroOf ? heroFrameScale(sheetKeyUsed, cfg, frameIdx) : HERO_S) * dq;
      drawCharSheetFrame(sheetKeyUsed, cfg, entry, frameIdx, alpha, frameSc, false, heroOf);
      ctx.restore();
      return true;
    }

    // [v60.0] 🏘️ 마을 한정 Y축 원근 — 위(walkTop)로 갈수록 작게(0.84배),
    //   아래(walkBottom)로 올수록 크게(1.04배). 전투 필드(stage)는 늘 1.0 고정.
