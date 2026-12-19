/* ============================================================================
   サイコロ神社の豪運猫 (main.js)
   情報I 第6章：乱数・配列集計・サイコロ2個の和と大数の法則・ガチャ確率の罠・モンテカルロ法円周率
   ============================================================================ */

(() => {
    'use strict';

    const $id = (id) => document.getElementById(id);
    const setText = (id, text) => { const el = $id(id); if (el) el.textContent = text; };
    const setHtml = (id, html) => { const el = $id(id); if (el) el.innerHTML = html; };

    function showFeedback(id, html, isOk) {
        const el = $id(id);
        if (!el) return;
        el.innerHTML = html;
        el.className = `feedback-box show ${isOk ? 'ok' : 'ng'}`;
    }

    function hideFeedback(id) {
        const el = $id(id);
        if (!el) return;
        el.className = 'feedback-box';
        el.innerHTML = '';
    }

    /* ===== 選択肢シャッフル ＆ 昇進試験・均等分散バランス配置 ===== */
    function shuffleArray(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function buildBalancedSlots(count, optionCount = 4) {
        const slots = [];
        const fullSets = Math.floor(count / optionCount);
        const rem = count % optionCount;
        for (let s = 0; s < fullSets; s++) {
            for (let k = 0; k < optionCount; k++) slots.push(k);
        }
        if (rem > 0) {
            const extra = shuffleArray(Array.from({ length: optionCount }, (_, k) => k)).slice(0, rem);
            slots.push(...extra);
        }
        return shuffleArray(slots);
    }

    function buildBalancedExamOptions(q, targetSlot) {
        const correctText = q.opts[q.ans];
        const distractors = shuffleArray(q.opts.filter((_, idx) => idx !== q.ans));
        const ordered = distractors.slice();
        ordered.splice(targetSlot, 0, correctText);
        return { ordered, ansIdx: targetSlot };
    }

    /* ===== 単一パス DNCL シンタックスハイライター ===== */
    function highlightDNCL(raw, activeLineIdx = -1) {
        if (!raw) return '';
        const lines = raw.split('\n');
        return lines.map((line, idx) => {
            let escaped = line
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
            escaped = escaped.replace(/【\s*([ア-ンA-Z0-9]+)\s*】/g, '___BLANK_$1___');
            const tok = /(整数|実数|配列|もし|ならば|そうでなければ|すべて|を繰り返す|増やしながら|表示する|乱数)|(&lt;=|&gt;=|==|!=|←|\+|-|\*|\/|%)|(\b\d+(?:\.\d+)?\b)/g;
            escaped = escaped.replace(tok, (m, kw, op, num) => {
                if (kw) return `<span class="dncl-kw">${kw}</span>`;
                if (op) return `<span class="dncl-op">${op}</span>`;
                if (num) return `<span class="dncl-num">${num}</span>`;
                return m;
            });
            escaped = escaped.replace(/___BLANK_([ア-ンA-Z0-9]+)___/g, '<span class="dncl-blank">【 $1 】</span>');
            if (idx === activeLineIdx) {
                return `<span class="dncl-line-active">${escaped}</span>`;
            }
            return escaped;
        }).join('\n');
    }

    /* ===== オーディオエンジン（魔王魂BGM初期OFF / 和風神楽Web Audio SE独立ON） ===== */
    class ShrineAudio {
        constructor() {
            this.ctx = null;
            this.bgmEnabled = false; // デフォルトOFF厳守
            this.seEnabled = true;
            this.currentTrack = null;
            this.bgmTitle = this._makeAudio('./bgm_title.mp3', 0.24);
            this.bgmMain = this._makeAudio('./bgm_main.mp3', 0.22);
        }

        _makeAudio(src, vol) {
            try {
                const a = new Audio(src);
                a.preload = 'none';
                a.loop = true;
                a.volume = vol;
                return a;
            } catch (e) {
                return null;
            }
        }

        ensureCtx() {
            if (!this.ctx) {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (Ctx) this.ctx = new Ctx();
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        }

        tone(freq, dur = 0.11, type = 'triangle', gainVal = 0.13, delay = 0) {
            if (!this.seEnabled) return;
            const ctx = this.ensureCtx();
            if (!ctx) return;
            try {
                const t = ctx.currentTime + delay;
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, t);
                g.gain.setValueAtTime(gainVal, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + dur);
                osc.connect(g);
                g.connect(ctx.destination);
                osc.start(t);
                osc.stop(t + dur);
            } catch (e) {}
        }

        syncBgm(scene) {
            const target = scene === 'title' ? this.bgmTitle : this.bgmMain;
            if (!this.bgmEnabled) {
                this.stopAllBgm();
                return;
            }
            if (!target) return;
            if (this.currentTrack === target && !target.paused) return;
            this.stopAllBgm();
            this.currentTrack = target;
            target.play().catch(() => {});
        }

        stopAllBgm() {
            [this.bgmTitle, this.bgmMain].forEach(a => {
                if (a && !a.paused) a.pause();
            });
        }

        toggleBgm(btn, scene) {
            this.bgmEnabled = !this.bgmEnabled;
            if (btn) {
                btn.textContent = this.bgmEnabled ? '🎵 BGM: ON' : '🎵 BGM: OFF';
                btn.classList.toggle('is-on', this.bgmEnabled);
                btn.setAttribute('aria-pressed', String(this.bgmEnabled));
            }
            this.syncBgm(scene);
        }

        toggleSe(btn) {
            this.seEnabled = !this.seEnabled;
            if (btn) {
                btn.textContent = this.seEnabled ? '🔊 SE: ON' : '🔇 SE: OFF';
                btn.classList.toggle('is-on', this.seEnabled);
                btn.setAttribute('aria-pressed', String(this.seEnabled));
            }
            if (this.seEnabled) this.playBell();
        }

        playDice() {
            this.tone(720, 0.04, 'triangle', 0.12, 0);
            this.tone(940, 0.05, 'triangle', 0.1, 0.04);
        }

        playBell() {
            [2093, 2637, 3135].forEach((f, i) => this.tone(f, 0.24, 'sine', 0.07, i * 0.025));
        }

        playStamp() {
            // 拍子木（カッ！）＋ 和太鼓（ドン！）＋ 太刀の一閃（シュパッ！）
            this.tone(1850, 0.045, 'square', 0.14, 0);
            this.tone(110, 0.22, 'triangle', 0.28, 0.03);
            this.tone(1180, 0.11, 'sawtooth', 0.09, 0.05);
            this.playBell();
        }

        playSlash() {
            this.tone(1420, 0.05, 'square', 0.12, 0);
            this.tone(920, 0.12, 'sawtooth', 0.09, 0.03);
        }

        playSuccess() {
            [587.33, 739.99, 880, 1174.66].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.16, i * 0.065));
        }

        playWrong() {
            this.tone(190, 0.14, 'sawtooth', 0.14, 0);
            this.tone(140, 0.22, 'sawtooth', 0.14, 0.11);
        }

        playFanfare() {
            [
                { f: 587.33, t: 0.00, d: 0.13 },
                { f: 739.99, t: 0.12, d: 0.13 },
                { f: 880.00, t: 0.24, d: 0.13 },
                { f: 1174.66, t: 0.37, d: 0.44 }
            ].forEach(n => this.tone(n.f, n.d, 'triangle', 0.18, n.t));
        }
    }

    const audio = new ShrineAudio();

    /* ===== 筆文字カットイン＆サムスピ「豪運（怒り）ゲージ」 ===== */
    let stampTimer = null;
    function flashStamp(label = '一閃！祈祷成就', sub = '奥義発動') {
        const ov = $id('goshuin-overlay');
        if (!ov) return;
        setText('goshuin-label', label);
        setText('goshuin-sub', sub);
        audio.playStamp();
        ov.classList.add('show');
        if (stampTimer) clearTimeout(stampTimer);
        stampTimer = setTimeout(() => ov.classList.remove('show'), 980);
    }

    function hideStamp() {
        const ov = $id('goshuin-overlay');
        if (ov) ov.classList.remove('show');
        if (stampTimer) {
            clearTimeout(stampTimer);
            stampTimer = null;
        }
    }

    /* ===== 全体状態 ===== */
    const state = {
        currentScreen: 'title',
        unlocked: { shrine1: true, shrine2: false, shrine3: false, shrine4: false, shrine5: false },
        completed: { shrine1: false, shrine2: false, shrine3: false, shrine4: false, shrine5: false },
        examPerfect: false,
        rage: 0,
        combo: 0
    };

    function updateRageHud(delta = 0, comboAction = 'keep') {
        state.rage = Math.max(0, Math.min(100, state.rage + delta));
        if (comboAction === 'inc') state.combo++;
        else if (comboAction === 'reset') state.combo = 0;

        const isMax = state.rage >= 100;
        const fill = $id('rage-fill');
        const lbl = $id('rage-label');
        if (fill) {
            fill.style.width = `${state.rage}%`;
            fill.classList.toggle('max', isMax);
        }
        if (lbl) {
            lbl.textContent = isMax ? '🔥 豪運極致 MAX!!' : '🔥 豪運（怒）';
            lbl.classList.toggle('max', isMax);
        }
        setText('rage-pct', `${state.rage}%`);
        setText('duel-combo-chip', `連撃 ${state.combo}`);

        const doneCnt = Object.values(state.completed).filter(Boolean).length;
        const ranks = ['見習い猫', '初段・乱数斬', '二段・大数眼', '三段・余事象', '師範・円周率', '豪運宮司 皆伝'];
        setText('duel-rank-chip', `位：${ranks[Math.min(doneCnt, ranks.length - 1)]}`);
    }

    function updateStepper() {
        document.querySelectorAll('#shrine-stepper .step-pill').forEach(pill => {
            const key = pill.dataset.step;
            pill.disabled = !state.unlocked[key];
            pill.classList.toggle('active', state.currentScreen === key);
            pill.classList.toggle('done', !!state.completed[key] && state.currentScreen !== key);
        });
    }

    function showScreen(name) {
        hideStamp();
        state.currentScreen = name;
        document.querySelectorAll('.screen').forEach(sec => {
            sec.classList.toggle('active', sec.id === `screen-${name}`);
        });
        updateStepper();
        audio.syncBgm(name);
        window.scrollTo({ top: 0, behavior: 'smooth' });

        if (name === 'shrine2') drawShrine2Hist();
        if (name === 'shrine3') drawShrine3Gacha();
        if (name === 'shrine4') {
            drawShrine4BoardFull();
            drawShrine4Conv();
        }
    }

    /* ===== 虎の巻モーダル（LegoUI活用） ===== */
    const TORA_TABS = [
        {
            label: '🎲 乱数・配列',
            html: `
                <div class="tora-card">
                    <h4>乱数生成の書き方（DNCL ＆ 表計算）</h4>
                    <ul>
                        <li><strong>DNCL</strong>：<span class="tora-formula">乱数(1, 6)</span> は 1 以上 6 以下の整数を等確率で返す。0〜5 の乱数なら <span class="tora-formula">乱数(0, 5) + 1</span> で 1〜6 へシフト！</li>
                        <li><strong>表計算</strong>：<code>RAND()</code>（0以上1未満の実数）から1〜6を作る式は <span class="tora-formula">=INT(RAND()*6)+1</span> または <span class="tora-formula">=RANDBETWEEN(1, 6)</span>。</li>
                    </ul>
                </div>
                <div class="tora-card">
                    <h4>出目カウンター配列の定番テクニック</h4>
                    <p>配列の添字は <code>0</code> から始まるため、1〜6 の出目をそのまま <code>度数[1]〜度数[6]</code> に記録したいときは<strong>要素数 7</strong>（<code>[0,0,0,0,0,0,0]</code>）を用意して添字 0 を空け、<span class="tora-formula">度数[出目] ← 度数[出目] + 1</span> で集計する！</p>
                </div>
            `
        },
        {
            label: '📊 和・大数の法則',
            html: `
                <div class="tora-card">
                    <h4>サイコロ2個の和の確率分布（教科書p.180 例題4）</h4>
                    <ul>
                        <li>2個の和は <strong>2〜12</strong>（1や0は絶対に出ない）。全 <code>6 × 6 = 36</code> 通り。</li>
                        <li>最も出やすい和は <strong>7</strong>：<code>(1,6),(2,5),(3,4),(4,3),(5,2),(6,1)</code> の <strong>6通り（6/36 ≒ 16.7%）</strong>。</li>
                        <li>両端の 2 や 12 は各1通り（約2.8%）のため、ヒストグラムは 7 を頂点とする<strong>ピラミッド型</strong>になる。</li>
                    </ul>
                </div>
                <div class="tora-card">
                    <h4>大数の法則（試行回数と相対度数）</h4>
                    <p>試行回数 <code>N</code> を増やすほど、実験で得られる<strong>相対度数（出現割合）</strong>は理論上の確率へ限りなく近づく（※ただし、差が完全に 0 になるとは限らない）。</p>
                </div>
            `
        },
        {
            label: '🎁 ガチャの罠',
            html: `
                <div class="tora-card">
                    <h4>余事象で考えるアイテムくじ（教科書p.181 例題5）</h4>
                    <ul>
                        <li>当選確率 <code>p</code> のガチャを <code>n</code> 回引くとき、<strong>「1回以上当たる確率」＝ 1 −（n回連続で外れる確率）</strong>。</li>
                        <li>式：<span class="tora-formula">1 - (1 - p)ⁿ</span>（単純に <code>p × n</code> を掛けてはいけない！）。</li>
                        <li><strong>1% × 100連</strong>：<code>1 - 0.99¹⁰⁰ ≒ 63.4%</code>（約37%の人が1回も当たらず爆死！）</li>
                        <li><strong>5% × 10連</strong>：<code>1 - 0.95¹⁰ ≒ 40.1%</code>（約60%の人が1回も当たらない！）</li>
                    </ul>
                </div>
                <div class="tora-card">
                    <h4>確率 5% の判定条件式</h4>
                    <p>1〜100 の整数乱数 <code>くじ</code> を使う場合、5% は <code>1, 2, 3, 4, 5</code> の5通りなので <span class="tora-formula">くじ &lt;= 5</span>。<code>くじ == 5</code> だと 1% になってしまう！</p>
                </div>
            `
        },
        {
            label: '🎯 モンテカルロ法',
            html: `
                <div class="tora-card">
                    <h4>モンテカルロ法による円周率 π の推計（教科書p.182〜183 例題6）</h4>
                    <ul>
                        <li>一辺 <code>1</code> の正方形（面積 <code>1</code>）内に、0以上1未満の乱数ペア <code>(x, y)</code> を <code>N</code> 個打つ。</li>
                        <li>原点からの距離が 1 以下（半径1の1/4円内）の判定条件：<span class="tora-formula">x * x + y * y &lt;= 1.0</span>（または <code>√(x²+y²) &lt;= 1</code>）。</li>
                        <li>1/4円の面積は <code>π / 4</code> なので、円内点数 <code>cnt</code> の割合は <code>cnt / N ≒ π / 4</code>。</li>
                        <li>両辺を4倍して <span class="tora-formula">π ≒ 4 × cnt ÷ N</span>。点の総数 <code>N</code> を増やすほど真値 <code>3.14159...</code> に近づく！</li>
                    </ul>
                </div>
            `
        }
    ];

    let toraModal = null;
    if (window.LegoUI) {
        toraModal = window.LegoUI.createToraModal({
            modalId: 'shrine-tora-modal',
            title: '📘 電脳サイコロ神社 豪運の虎の巻（情報I 第6章 確率的シミュレーション）',
            tabs: TORA_TABS
        });
    }

    /* ========================================================================
       祈祷①：乱数変換 ＆ 配列カウンター実験（DNCL基礎）
       ======================================================================== */
    const DICE_GLYPHS = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    const S1_CODE_TEMPLATE = `配列 度数 ← [0, 0, 0, 0, 0, 0, 0]
出目 ← 乱数(1, 6)
度数[出目] ← 度数[出目] + 1`;

    const s1 = {
        counts: [0, 0, 0, 0, 0, 0, 0],
        total: 0,
        lastVal: 0,
        quizUnlocked: false,
        qIdx: 0,
        done: false
    };

    const S1_QUIZZES = [
        {
            prompt: '📝 <strong>祈祷確認 Q1/2：</strong>0〜5 の整数を等確率で返す関数 <code>乱数(0, 5)</code> だけを使って、サイコロの出目（1〜6 の整数）を作る正しい式はどれ？',
            opts: [
                { text: '乱数(0, 5) + 1（0〜5 に 1 を足して 1〜6 へシフトする）', ok: true },
                { text: '乱数(0, 5) * 6（0, 6, 12, 18, 24, 30 になってしまう）', ok: false },
                { text: '乱数(0, 5) + 6（6〜11 になってしまう）', ok: false }
            ],
            okMsg: '✅ <strong>大吉！</strong> 最小値をずらすには <code>+ 1</code> でシフト！表計算でも <code>=INT(RAND()*6) + 1</code> で 0〜5 を 1〜6 にずらします！'
        },
        {
            prompt: '📝 <strong>祈祷確認 Q2/2：</strong>配列の添字が 0 から始まるとき、出目 1〜6 をそのまま <code>度数[出目]</code> に記録するための正しい配列初期化と加算処理の組み合わせは？',
            opts: [
                { text: '要素数 7（添字 0 は未使用・1〜6 を使用）で初期化し、度数[出目] ← 度数[出目] + 1 と書く', ok: true },
                { text: '要素数 6（添字 0〜5）で初期化し、度数[出目] ← 度数[出目] + 1 と書く（出目6で範囲外エラー！）', ok: false },
                { text: '要素数 7 で初期化し、度数[出目] ← 出目 と上書きする', ok: false }
            ],
            okMsg: '✅ <strong>祈祷① 成就！</strong> 要素数7で添字0を空けて <code>度数[出目] ← 度数[出目] + 1</code> と加算する手法は、共通テストDNCLの超頻出パターンだニャ！'
        }
    ];

    function renderShrine1() {
        setText('s1-dice-face', s1.lastVal ? DICE_GLYPHS[s1.lastVal] : '🎲');
        setText('s1-dice-val', s1.lastVal ? String(s1.lastVal) : '-');
        setText('s1-total-rolls', String(s1.total));
        setHtml('s1-dncl-code', highlightDNCL(S1_CODE_TEMPLATE, s1.lastVal ? 2 : -1));

        const grid = $id('s1-array-grid');
        if (grid) {
            const maxC = Math.max(1, ...s1.counts.slice(1));
            grid.innerHTML = '';
            for (let i = 0; i <= 6; i++) {
                const col = document.createElement('div');
                const isUnused = i === 0;
                const isHit = !isUnused && i === s1.lastVal;
                col.className = `arr-col ${isUnused ? 'is-unused' : ''} ${isHit ? 'is-hit' : ''}`;
                const hPct = isUnused ? 0 : (s1.counts[i] > 0 ? Math.max(10, Math.round((s1.counts[i] / maxC) * 100)) : 0);
                col.innerHTML = `
                    <div class="arr-count">${isUnused ? '空' : s1.counts[i]}</div>
                    <div class="arr-track"><div class="arr-fill" style="height:${hPct}%;"></div></div>
                    <div class="arr-idx">${isUnused ? '[0]空' : `[${i}]`}</div>
                `;
                grid.appendChild(col);
            }
        }
    }

    function rollShrine1(times) {
        let last = 1;
        for (let t = 0; t < times; t++) {
            last = Math.floor(Math.random() * 6) + 1;
            s1.counts[last]++;
            s1.total++;
        }
        s1.lastVal = last;
        audio.playDice();
        updateRageHud(times >= 10 ? 6 : 2, 'keep');
        renderShrine1();

        const before = s1.counts[last] - 1;
        setText('s1-trace-log', times === 1
            ? `▶ 出目 ← ${last} ／ 度数[${last}] ← ${before} + 1 ＝ ${s1.counts[last]} に更新！`
            : `▶ ${times}回一括実行！最後の出目は ${last}（累計 ${s1.total} 回、度数[${last}] ＝ ${s1.counts[last]}）`
        );

        if (s1.total >= 10 && !s1.quizUnlocked) {
            s1.quizUnlocked = true;
            audio.playBell();
            const b1 = $id('btn-s1-roll1');
            if (b1) b1.classList.remove('pulse-cta');
            const hint = $id('s1-mission-hint');
            if (hint) hint.style.display = 'none';
            setText('s1-sub-badge', 'STEP 2/2：乱数＆配列 確認クイズ');
            const qw = $id('s1-quiz-wrap');
            if (qw) qw.style.display = 'block';
            renderShrine1Quiz();
        }
    }

    function renderShrine1Quiz() {
        const q = S1_QUIZZES[s1.qIdx];
        if (!q) return;
        setHtml('s1-quiz-prompt', q.prompt);
        const wrap = $id('s1-quiz-opts');
        if (!wrap) return;
        wrap.innerHTML = '';

        shuffleArray(q.opts).forEach(o => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (o.ok) {
                    audio.playSlash();
                    updateRageHud(14, 'inc');
                    b.classList.add('correct');
                    wrap.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('s1-feedback', q.okMsg, true);
                    s1.qIdx++;
                    if (s1.qIdx < S1_QUIZZES.length) {
                        const nxt = document.createElement('button');
                        nxt.type = 'button';
                        nxt.className = 'btn-indigo';
                        nxt.style.marginTop = '8px';
                        nxt.textContent = '確認 Q2/2 へ進む →';
                        nxt.addEventListener('click', () => {
                            audio.playDice();
                            hideFeedback('s1-feedback');
                            renderShrine1Quiz();
                        });
                        wrap.appendChild(nxt);
                    } else {
                        s1.done = true;
                        flashStamp('一閃！乱数配列斬り', '壱ノ奥義');
                        state.completed.shrine1 = true;
                        state.unlocked.shrine2 = true;
                        updateRageHud(15, 'keep');
                        updateStepper();
                        const nr = $id('s1-next-row');
                        if (nr) nr.style.display = 'flex';
                    }
                } else {
                    audio.playWrong();
                    updateRageHud(-10, 'reset');
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('s1-feedback', '❌ 左のDNCLコードと右の配列 <code>[0]空 〜 [6]</code> の添字をよく確認しよう！', false);
                }
            });
            wrap.appendChild(b);
        });
    }

    function initShrine1() {
        const b1 = $id('btn-s1-roll1');
        const b10 = $id('btn-s1-roll10');
        const b100 = $id('btn-s1-roll100');
        const bR = $id('btn-s1-reset');
        if (b1) b1.addEventListener('click', () => rollShrine1(1));
        if (b10) b10.addEventListener('click', () => rollShrine1(10));
        if (b100) b100.addEventListener('click', () => rollShrine1(100));
        if (bR) bR.addEventListener('click', () => {
            s1.counts = [0, 0, 0, 0, 0, 0, 0];
            s1.total = 0;
            s1.lastVal = 0;
            audio.playDice();
            setText('s1-trace-log', '▶ リセット完了！サイコロを振ってみよう！');
            renderShrine1();
        });
        renderShrine1();
    }

    /* ========================================================================
       祈祷②：サイコロ2個の和 ＆ 大数の法則ラボ（教科書p.180 例題4）
       ======================================================================== */
    const THEORY_2DICE = [0, 0, 1/36, 2/36, 3/36, 4/36, 5/36, 6/36, 5/36, 4/36, 3/36, 2/36, 1/36];
    const s2 = {
        counts: new Array(13).fill(0),
        total: 0,
        quizUnlocked: false,
        qIdx: 0,
        done: false
    };

    const S2_QUIZZES = [
        {
            prompt: '📝 <strong>祈祷確認 Q1/2（教科書例題4）：</strong>サイコロ2個を振った出目の和（2〜12）の中で、最も組み合わせが多く出やすい値とその理論確率は？',
            opts: [
                { text: '和が 7（全36通りのうち6通り＝1/6≒16.7%）', ok: true },
                { text: '和が 6（すべての和が完全に同じ確率で出るため同じ）', ok: false },
                { text: '和が 12（最大値なので組み合わせが最も多く出やすい）', ok: false }
            ],
            okMsg: '✅ <strong>大正解！</strong> 2個の和は 2〜12 で、中央の 7 が 6通り/36通り（16.7%）と最多のピラミッド分布になります！'
        },
        {
            prompt: '📝 <strong>祈祷確認 Q2/2（大数の法則）：</strong>サイコロ2個を振る試行回数 N を 10回 → 1,000回 → 10,000回と大きく増やしていくと、各和の相対度数（出現割合）はどうなる？',
            opts: [
                { text: 'バラツキが減り各和の相対度数が理論確率に限りなく近づく', ok: true },
                { text: '試行回数を増やすほどすべての和の回数が完全に一致し差が0になる', ok: false },
                { text: '試行回数を増やすほど偶然の偏りが蓄積し理論確率から離れていく', ok: false }
            ],
            okMsg: '✅ <strong>祈祷② 成就！</strong> 相対度数が理論確率に近づく性質が<strong>大数の法則</strong>！（※「完全に差が0になる」は定番の引っかけなので要注意！）'
        }
    ];

    function drawShrine2Hist() {
        const canvas = $id('canvas-s2-hist');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width, H = canvas.height;
        const padL = 46, padR = 20, padT = 34, padB = 42;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        setText('s2-n', `${s2.total.toLocaleString()} 回`);
        if (s2.total > 0) {
            const p7 = (s2.counts[7] / s2.total) * 100;
            let maxErr = 0;
            for (let v = 2; v <= 12; v++) {
                const diff = Math.abs((s2.counts[v] / s2.total) - THEORY_2DICE[v]) * 100;
                if (diff > maxErr) maxErr = diff;
            }
            setText('s2-p7', `${p7.toFixed(1)}%`);
            setText('s2-err', `±${maxErr.toFixed(2)}%`);
        } else {
            setText('s2-p7', '-');
            setText('s2-err', '-');
        }

        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fffdf9';
        ctx.fillRect(0, 0, W, H);

        const maxY = 0.24; // 24%上限
        const yOf = (p) => padT + plotH - (Math.min(maxY, p) / maxY) * plotH;

        // 凡例
        ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
        ctx.fillStyle = 'rgba(200, 30, 30, 0.78)';
        ctx.fillRect(padL, 8, 12, 12);
        ctx.fillStyle = '#111827';
        ctx.textAlign = 'left';
        ctx.fillText('実測の相対度数（%）', padL + 16, 18);

        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(padL + 160, 14);
        ctx.lineTo(padL + 184, 14);
        ctx.stroke();
        ctx.fillStyle = '#92400e';
        ctx.fillText('理論確率ピラミッド（1/36〜6/36）', padL + 190, 18);

        // グリッド
        for (let pct = 0; pct <= 24; pct += 6) {
            const y = yOf(pct / 100);
            ctx.strokeStyle = '#e5e7eb';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padL, y);
            ctx.lineTo(W - padR, y);
            ctx.stroke();
            ctx.fillStyle = '#4b5563';
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`${pct}%`, padL - 6, y + 3.5);
        }

        const stepX = plotW / 11;
        // 実測バー
        for (let v = 2; v <= 12; v++) {
            const i = v - 2;
            const cx = padL + stepX * i + stepX / 2;
            const rel = s2.total > 0 ? s2.counts[v] / s2.total : 0;
            const bh = (Math.min(maxY, rel) / maxY) * plotH;
            const bw = stepX * 0.62;
            if (bh > 0) {
                ctx.fillStyle = v === 7 ? 'rgba(200, 30, 30, 0.85)' : 'rgba(30, 58, 138, 0.72)';
                ctx.fillRect(cx - bw / 2, padT + plotH - bh, bw, bh);
                ctx.strokeStyle = '#111827';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(cx - bw / 2, padT + plotH - bh, bw, bh);
            }
            ctx.fillStyle = '#111827';
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(String(v), cx, H - padB + 16);
        }

        // 理論値折れ線（金色）
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let v = 2; v <= 12; v++) {
            const i = v - 2;
            const cx = padL + stepX * i + stepX / 2;
            const y = yOf(THEORY_2DICE[v]);
            if (v === 2) ctx.moveTo(cx, y);
            else ctx.lineTo(cx, y);
        }
        ctx.stroke();

        for (let v = 2; v <= 12; v++) {
            const i = v - 2;
            const cx = padL + stepX * i + stepX / 2;
            const y = yOf(THEORY_2DICE[v]);
            ctx.beginPath();
            ctx.arc(cx, y, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = '#fbbf24';
            ctx.fill();
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 1.8;
            ctx.stroke();
        }

        // 軸
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, padT + plotH);
        ctx.lineTo(W - padR, padT + plotH);
        ctx.stroke();

        ctx.fillStyle = '#111827';
        ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('サイコロ2個の出目の和（2〜12）', padL + plotW / 2, H - 8);
    }

    function addShrine2Rolls(n) {
        for (let i = 0; i < n; i++) {
            const sum = (Math.floor(Math.random() * 6) + 1) + (Math.floor(Math.random() * 6) + 1);
            s2.counts[sum]++;
            s2.total++;
        }
        audio.playDice();
        updateRageHud(n >= 1000 ? 10 : 4, 'keep');
        drawShrine2Hist();

        if (s2.total >= 1000 && !s2.quizUnlocked) {
            s2.quizUnlocked = true;
            audio.playBell();
            const b = $id('btn-s2-add1000');
            if (b) b.classList.remove('pulse-cta');
            const hint = $id('s2-mission-hint');
            if (hint) hint.style.display = 'none';
            const qw = $id('s2-quiz-wrap');
            if (qw) qw.style.display = 'block';
            renderShrine2Quiz();
        }
    }

    function renderShrine2Quiz() {
        const q = S2_QUIZZES[s2.qIdx];
        if (!q) return;
        setHtml('s2-quiz-prompt', q.prompt);
        const wrap = $id('s2-quiz-opts');
        if (!wrap) return;
        wrap.innerHTML = '';

        shuffleArray(q.opts).forEach(o => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (o.ok) {
                    audio.playSlash();
                    updateRageHud(14, 'inc');
                    b.classList.add('correct');
                    wrap.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('s2-feedback', q.okMsg, true);
                    s2.qIdx++;
                    if (s2.qIdx < S2_QUIZZES.length) {
                        const nxt = document.createElement('button');
                        nxt.type = 'button';
                        nxt.className = 'btn-indigo';
                        nxt.style.marginTop = '8px';
                        nxt.textContent = '確認 Q2/2（大数の法則）へ →';
                        nxt.addEventListener('click', () => {
                            audio.playDice();
                            hideFeedback('s2-feedback');
                            renderShrine2Quiz();
                        });
                        wrap.appendChild(nxt);
                    } else {
                        s2.done = true;
                        flashStamp('奥義！大数の法則', '弐ノ奥義');
                        state.completed.shrine2 = true;
                        state.unlocked.shrine3 = true;
                        updateRageHud(15, 'keep');
                        updateStepper();
                        const nr = $id('s2-next-row');
                        if (nr) nr.style.display = 'flex';
                    }
                } else {
                    audio.playWrong();
                    updateRageHud(-10, 'reset');
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('s2-feedback', '❌ ヒストグラムの金色ピラミッドの頂点と、回数が増えたときのズレの変化を見てみよう！', false);
                }
            });
            wrap.appendChild(b);
        });
    }

    function initShrine2() {
        const map = [
            ['btn-s2-add10', 10],
            ['btn-s2-add100', 100],
            ['btn-s2-add1000', 1000],
            ['btn-s2-add10000', 10000]
        ];
        map.forEach(([id, n]) => {
            const b = $id(id);
            if (b) b.addEventListener('click', () => addShrine2Rolls(n));
        });
        const rBtn = $id('btn-s2-reset');
        if (rBtn) rBtn.addEventListener('click', () => {
            s2.counts = new Array(13).fill(0);
            s2.total = 0;
            audio.playDice();
            drawShrine2Hist();
        });
        drawShrine2Hist();
    }

    /* ========================================================================
       祈祷③：ガチャ確率の罠ラボ（教科書p.181 例題5）
       ======================================================================== */
    const s3 = {
        prob: 0.01,
        pulls: 100,
        buckets: [0, 0, 0, 0], // 0回, 1回, 2回, 3回以上
        hasRun: false,
        runsCount: 0,
        qIdx: 0,
        done: false
    };

    const S3_QUIZZES = [
        {
            prompt: '📝 <strong>祈祷確認 Q1/2：</strong>1〜100 の整数を等確率で返す <code>くじ ← 乱数(1, 100)</code> を使って、当選確率 <strong>5%</strong> を判定する正しい条件式はどれ？',
            opts: [
                { text: 'くじ <= 5（1, 2, 3, 4, 5 の5通り＝5/100＝5%）', ok: true },
                { text: 'くじ == 5（5の1通りだけ＝1/100＝1%になってしまう！）', ok: false },
                { text: 'くじ >= 5（5〜100 の96通り＝96%になってしまう！）', ok: false }
            ],
            okMsg: '✅ <strong>大正解！</strong> <code>== 5</code> は1%の罠！1〜5の5通りを表す <code>くじ &lt;= 5</code> が5%判定の鉄則です！'
        },
        {
            prompt: '📝 <strong>祈祷確認 Q2/2（教科書例題5）：</strong>「1% のレアを 100連（または 5% を 10連）」しても全員が当たるわけではない理由と正しい求め方は？',
            opts: [
                { text: '毎回独立のため 1 − (1−p)ⁿ で求め、1%×100連でも約63.4%になる', ok: true },
                { text: '「1% × 100回 ＝ 100%」と足し算できるため、式が正しければ必ず全員当たる', ok: false },
                { text: '1回外れるごとに次の確率が自動で0%に下がってしまうため、二度と当たらない', ok: false }
            ],
            okMsg: '✅ <strong>祈祷③ 成就！</strong> 余事象 <code>1 - (1 - p)ⁿ</code> は教科書p.181＆共通テストの超重要テーマ！いよいよ最終実験「モンテカルロ法・円周率π」へ！'
        }
    ];

    function runShrine3Gacha() {
        const users = 1000;
        const b = [0, 0, 0, 0];
        for (let u = 0; u < users; u++) {
            let hits = 0;
            for (let k = 0; k < s3.pulls; k++) {
                if (Math.random() < s3.prob) hits++;
            }
            if (hits >= 3) b[3]++;
            else b[hits]++;
        }
        s3.buckets = b;
        s3.hasRun = true;
        s3.runsCount++;
        audio.playBell();
        updateRageHud(10, 'keep');

        const runBtn = $id('btn-s3-run');
        if (runBtn) runBtn.classList.remove('pulse-cta');

        drawShrine3Gacha();

        const qw = $id('s3-quiz-wrap');
        if (qw && qw.style.display === 'none') {
            qw.style.display = 'block';
            renderShrine3Quiz();
        }
    }

    function drawShrine3Gacha() {
        const theory = (1 - Math.pow(1 - s3.prob, s3.pulls)) * 100;
        setText('s3-cond', `${Math.round(s3.prob * 100)}% × ${s3.pulls}連`);
        setText('s3-theory', `${theory.toFixed(1)}%`);

        if (s3.hasRun) {
            const zero = s3.buckets[0];
            const hit = 1000 - zero;
            setText('s3-hit', `${(hit / 10).toFixed(1)}% (${hit}人)`);
            setText('s3-zero', `${(zero / 10).toFixed(1)}% (${zero}人)`);
        } else {
            setText('s3-hit', '-');
            setText('s3-zero', '-');
        }

        const canvas = $id('canvas-s3-gacha');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width, H = canvas.height;
        const padL = 50, padR = 24, padT = 34, padB = 42;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fffdf9';
        ctx.fillRect(0, 0, W, H);

        const labels = ['0回（爆死😢）', '1回当選', '2回当選', '3回以上当選'];
        const colors = ['#c81e1e', '#15803d', '#0891b2', '#d97706'];
        const maxVal = Math.max(450, ...s3.buckets) * 1.12;

        // グリッド
        for (let v = 0; v <= 600; v += 150) {
            if (v > maxVal) break;
            const y = padT + plotH - (v / maxVal) * plotH;
            ctx.strokeStyle = '#e5e7eb';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padL, y);
            ctx.lineTo(W - padR, y);
            ctx.stroke();
            ctx.fillStyle = '#4b5563';
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`${v}人`, padL - 6, y + 3.5);
        }

        const stepX = plotW / 4;
        const bw = stepX * 0.56;
        s3.buckets.forEach((cnt, i) => {
            const cx = padL + stepX * i + stepX / 2;
            const bh = (cnt / maxVal) * plotH;
            if (bh > 0) {
                ctx.fillStyle = colors[i];
                ctx.globalAlpha = 0.85;
                ctx.fillRect(cx - bw / 2, padT + plotH - bh, bw, bh);
                ctx.globalAlpha = 1;
                ctx.strokeStyle = '#111827';
                ctx.lineWidth = 2;
                ctx.strokeRect(cx - bw / 2, padT + plotH - bh, bw, bh);

                ctx.fillStyle = '#111827';
                ctx.font = 'bold 12px "JetBrains Mono", monospace';
                ctx.textAlign = 'center';
                ctx.fillText(`${cnt}人 (${(cnt / 10).toFixed(1)}%)`, cx, padT + plotH - bh - 7);
            }
            ctx.fillStyle = i === 0 ? '#991b1b' : '#111827';
            ctx.font = 'bold 12px "M PLUS Rounded 1c", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(labels[i], cx, H - padB + 18);
        });

        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, padT + plotH);
        ctx.lineTo(W - padR, padT + plotH);
        ctx.stroke();

        ctx.fillStyle = '#172554';
        ctx.font = 'bold 12px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(s3.hasRun
            ? `参拝客 1,000人の実験結果（${Math.round(s3.prob * 100)}% × ${s3.pulls}連）`
            : '「1,000人で一斉ガチャ実験！」を押して真実を確かめよう！',
            W / 2, 18
        );
    }

    function renderShrine3Quiz() {
        const q = S3_QUIZZES[s3.qIdx];
        if (!q) return;
        setHtml('s3-quiz-prompt', q.prompt);
        const wrap = $id('s3-quiz-opts');
        if (!wrap) return;
        wrap.innerHTML = '';

        shuffleArray(q.opts).forEach(o => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (o.ok) {
                    audio.playSlash();
                    updateRageHud(14, 'inc');
                    b.classList.add('correct');
                    wrap.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('s3-feedback', q.okMsg, true);
                    s3.qIdx++;
                    if (s3.qIdx < S3_QUIZZES.length) {
                        const nxt = document.createElement('button');
                        nxt.type = 'button';
                        nxt.className = 'btn-indigo';
                        nxt.style.marginTop = '8px';
                        nxt.textContent = '確認 Q2/2（余事象の真実）へ →';
                        nxt.addEventListener('click', () => {
                            audio.playDice();
                            hideFeedback('s3-feedback');
                            renderShrine3Quiz();
                        });
                        wrap.appendChild(nxt);
                    } else {
                        s3.done = true;
                        flashStamp('見切り！余事象論破', '参ノ奥義');
                        state.completed.shrine3 = true;
                        state.unlocked.shrine4 = true;
                        updateRageHud(15, 'keep');
                        updateStepper();
                        const nr = $id('s3-next-row');
                        if (nr) nr.style.display = 'flex';
                    }
                } else {
                    audio.playWrong();
                    updateRageHud(-10, 'reset');
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('s3-feedback', '❌ 上の1,000人ガチャ実験の赤い棒（0回＝爆死人数）と余事象の式 <code>1 - (1 - p)ⁿ</code> を確認しよう！', false);
                }
            });
            wrap.appendChild(b);
        });
    }

    function initShrine3() {
        document.querySelectorAll('#s3-preset-group .seg-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                s3.prob = parseFloat(btn.dataset.p);
                s3.pulls = parseInt(btn.dataset.n, 10);
                document.querySelectorAll('#s3-preset-group .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
                audio.playDice();
                if (s3.hasRun) runShrine3Gacha();
                else drawShrine3Gacha();
            });
        });
        const runBtn = $id('btn-s3-run');
        if (runBtn) runBtn.addEventListener('click', runShrine3Gacha);
        drawShrine3Gacha();
    }

    /* ========================================================================
       祈祷④：モンテカルロ法・円周率 π 推計ラボ（教科書p.182〜183 例題6）
       ======================================================================== */
    const s4 = {
        total: 0,
        inside: 0,
        points: [], // 最大描画保存 (描画用)
        history: [], // { n, pi }
        lastPt: null,
        quizUnlocked: false,
        qIdx: 0,
        done: false
    };

    const S4_QUIZZES = [
        {
            prompt: '📝 <strong>祈祷確認 Q1/2（DNCL・教科書p.182）：</strong>0以上1未満のランダム点 <code>(x, y)</code> が原点中心・半径 1 の 1/4円内にあるか判定する【 ア 】の条件式は？',
            code: `もし 【 ア 】 ならば
    cnt ← cnt + 1
すべて`,
            opts: [
                { text: 'x * x + y * y <= 1.0（距離の2乗が1以下）', ok: true },
                { text: 'x + y <= 1.0（斜め直線下の三角形領域になる）', ok: false },
                { text: 'x * x + y * y >= 1.0（1/4円の外側を数えてしまう）', ok: false }
            ],
            okMsg: '✅ <strong>完璧！</strong> 三平方の定理より原点からの距離は <code>√(x² + y²)</code>。両辺を2乗した <code>x * x + y * y &lt;= 1.0</code> が円内判定の決定版です！'
        },
        {
            prompt: '📝 <strong>祈祷確認 Q2/2（円周率推計式）：</strong>総点数 <code>N</code>、円内に入った点数 <code>cnt</code> から、円周率 π の近似値を求める【 ア 】の計算式は？',
            code: `// 1/4円の面積 (π / 4) ÷ 正方形の面積 (1) ≒ cnt / N
推計パイ ← 【 ア 】`,
            opts: [
                { text: '4.0 * cnt / N（円内割合 cnt / N を 4倍 する）', ok: true },
                { text: 'cnt / (4.0 * N)（4で割ると π / 16 になってしまう）', ok: false },
                { text: 'N / (4.0 * cnt)（逆数になってしまう）', ok: false }
            ],
            okMsg: '🏆 <strong>祈祷④ モンテカルロ法 完全制覇！</strong> <code>cnt / N ≒ π / 4</code> の両辺を 4倍して <code>π ≒ 4 × cnt ÷ N</code>！いよいよ最終・豪運宮司昇進試験8問へ！'
        }
    ];

    function drawShrine4BoardFrame(ctx, W, H) {
        const pad = 24;
        const size = W - pad * 2;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fffdf9';
        ctx.fillRect(0, 0, W, H);

        // 1/4円塗りつぶし薄色
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pad, pad + size);
        ctx.arc(pad, pad + size, size, -Math.PI / 2, 0, false);
        ctx.closePath();
        ctx.fillStyle = 'rgba(200, 30, 30, 0.08)';
        ctx.fill();
        ctx.restore();

        // 正方形枠
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2;
        ctx.strokeRect(pad, pad, size, size);

        // 1/4円弧
        ctx.strokeStyle = '#c81e1e';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pad, pad + size, size, -Math.PI / 2, 0, false);
        ctx.stroke();

        // 軸ラベル
        ctx.fillStyle = '#374151';
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('(0,0)', pad, pad + size + 14);
        ctx.fillText('(1,0)', pad + size, pad + size + 14);
        ctx.fillText('(0,1)', pad, pad - 7);
        ctx.fillText('r=1', pad + size * 0.72, pad + size * 0.24);
    }

    function drawShrine4BoardFull() {
        const canvas = $id('canvas-s4-board');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width, H = canvas.height;
        const pad = 24;
        const size = W - pad * 2;

        drawShrine4BoardFrame(ctx, W, H);
        s4.points.forEach(pt => {
            const px = pad + pt.x * size;
            const py = pad + (1 - pt.y) * size;
            ctx.fillStyle = pt.in ? 'rgba(200, 30, 30, 0.72)' : 'rgba(23, 37, 84, 0.45)';
            ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
        });
    }

    function drawShrine4Conv() {
        const canvas = $id('canvas-s4-conv');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width, H = canvas.height;
        const padL = 48, padR = 18, padT = 24, padB = 34;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fffdf9';
        ctx.fillRect(0, 0, W, H);

        const yMin = 2.4, yMax = 3.8;
        const yOf = (v) => padT + plotH - ((Math.max(yMin, Math.min(yMax, v)) - yMin) / (yMax - yMin)) * plotH;

        // グリッド
        [2.5, 2.8, 3.14, 3.5, 3.8].forEach(val => {
            const y = yOf(val);
            ctx.strokeStyle = val === 3.14 ? '#d97706' : '#e5e7eb';
            ctx.lineWidth = val === 3.14 ? 2.2 : 1;
            if (val === 3.14) ctx.setLineDash([6, 4]);
            else ctx.setLineDash([]);
            ctx.beginPath();
            ctx.moveTo(padL, y);
            ctx.lineTo(W - padR, y);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = val === 3.14 ? '#b45309' : '#4b5563';
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'right';
            ctx.fillText(val === 3.14 ? 'π=3.14' : val.toFixed(1), padL - 6, y + 3.5);
        });

        // 履歴折れ線
        if (s4.history.length >= 1) {
            ctx.strokeStyle = '#c81e1e';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            const maxIdx = Math.max(1, s4.history.length - 1);
            s4.history.forEach((h, idx) => {
                const x = padL + (idx / maxIdx) * plotW;
                const y = yOf(h.pi);
                if (idx === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            });
            ctx.stroke();

            const last = s4.history[s4.history.length - 1];
            const lx = padL + plotW;
            const ly = yOf(last.pi);
            ctx.beginPath();
            ctx.arc(lx, ly, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#c81e1e';
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        // 軸
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, padT + plotH);
        ctx.lineTo(W - padR, padT + plotH);
        ctx.stroke();

        ctx.fillStyle = '#111827';
        ctx.font = 'bold 10px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`試行推移（現在 N = ${s4.total.toLocaleString()} 点）`, padL + plotW / 2, H - 10);
    }

    function addShrine4Points(count) {
        const canvas = $id('canvas-s4-board');
        const ctx = canvas ? canvas.getContext('2d') : null;
        const pad = 24;
        const size = canvas ? canvas.width - pad * 2 : 272;
        const sampleEvery = Math.max(1, Math.floor(count / 20));

        for (let i = 0; i < count; i++) {
            const x = Math.random();
            const y = Math.random();
            const d2 = x * x + y * y;
            const isIn = d2 <= 1.0;
            s4.total++;
            if (isIn) s4.inside++;
            s4.lastPt = { x, y, d2, isIn };

            // 表示用配列は最大12,000点まで保持（メモリ＆再描画高速維持）
            if (s4.points.length < 12000) {
                s4.points.push({ x, y, in: isIn });
            }
            if (ctx) {
                const px = pad + x * size;
                const py = pad + (1 - y) * size;
                ctx.fillStyle = isIn ? 'rgba(200, 30, 30, 0.72)' : 'rgba(23, 37, 84, 0.45)';
                ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
            }
            if (i % sampleEvery === 0 || i === count - 1) {
                s4.history.push({ n: s4.total, pi: 4.0 * s4.inside / s4.total });
                if (s4.history.length > 260) s4.history.shift();
            }
        }

        audio.playDice();
        updateRageHud(count >= 1000 ? 10 : 4, 'keep');
        const estPi = 4.0 * s4.inside / s4.total;
        const diff = Math.abs(estPi - Math.PI);
        setText('s4-total', s4.total.toLocaleString());
        setText('s4-inside', s4.inside.toLocaleString());
        setText('s4-pi', estPi.toFixed(4));
        setText('s4-diff', `±${diff.toFixed(4)}`);

        if (s4.lastPt) {
            const lp = s4.lastPt;
            setText('s4-last-pt', `最新点 (${lp.x.toFixed(2)}, ${lp.y.toFixed(2)}) → x²+y²=${lp.d2.toFixed(2)} ${lp.isIn ? '<= 1 【円内!】' : '> 1 【円外】'}`);
        }
        drawShrine4Conv();

        if (s4.total >= 1000 && !s4.quizUnlocked) {
            s4.quizUnlocked = true;
            audio.playBell();
            const b = $id('btn-s4-add1000');
            if (b) b.classList.remove('pulse-cta');
            const hint = $id('s4-mission-hint');
            if (hint) hint.style.display = 'none';
            const qw = $id('s4-quiz-wrap');
            if (qw) qw.style.display = 'block';
            renderShrine4Quiz();
        }
    }

    function renderShrine4Quiz() {
        const q = S4_QUIZZES[s4.qIdx];
        if (!q) return;
        setHtml('s4-quiz-prompt', q.prompt);
        const cw = $id('s4-quiz-code-wrap');
        if (cw) {
            if (q.code) {
                cw.style.display = 'block';
                setHtml('s4-quiz-code', highlightDNCL(q.code));
            } else {
                cw.style.display = 'none';
            }
        }
        const wrap = $id('s4-quiz-opts');
        if (!wrap) return;
        wrap.innerHTML = '';

        shuffleArray(q.opts).forEach(o => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (o.ok) {
                    audio.playSlash();
                    updateRageHud(14, 'inc');
                    b.classList.add('correct');
                    wrap.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('s4-feedback', q.okMsg, true);
                    s4.qIdx++;
                    if (s4.qIdx < S4_QUIZZES.length) {
                        const nxt = document.createElement('button');
                        nxt.type = 'button';
                        nxt.className = 'btn-indigo';
                        nxt.style.marginTop = '8px';
                        nxt.textContent = '確認 Q2/2（円周率推計式）へ →';
                        nxt.addEventListener('click', () => {
                            audio.playDice();
                            hideFeedback('s4-feedback');
                            renderShrine4Quiz();
                        });
                        wrap.appendChild(nxt);
                    } else {
                        s4.done = true;
                        flashStamp('極意！モンテカルロπ', '肆ノ奥義');
                        state.completed.shrine4 = true;
                        state.unlocked.shrine5 = true;
                        updateRageHud(20, 'keep');
                        updateStepper();
                        const nr = $id('s4-next-row');
                        if (nr) nr.style.display = 'flex';
                    }
                } else {
                    audio.playWrong();
                    updateRageHud(-10, 'reset');
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('s4-feedback', '❌ 三平方の定理（<code>x² + y² &lt;= 1</code>）と面積比（<code>cnt / N ≒ π / 4</code>）をもう一度確認しよう！', false);
                }
            });
            wrap.appendChild(b);
        });
    }

    function initShrine4() {
        [
            ['btn-s4-add10', 10],
            ['btn-s4-add100', 100],
            ['btn-s4-add1000', 1000],
            ['btn-s4-add5000', 5000]
        ].forEach(([id, n]) => {
            const b = $id(id);
            if (b) b.addEventListener('click', () => addShrine4Points(n));
        });
        const rBtn = $id('btn-s4-reset');
        if (rBtn) rBtn.addEventListener('click', () => {
            s4.total = 0;
            s4.inside = 0;
            s4.points = [];
            s4.history = [];
            s4.lastPt = null;
            audio.playDice();
            setText('s4-total', '0');
            setText('s4-inside', '0');
            setText('s4-pi', '-');
            setText('s4-diff', '-');
            setText('s4-last-pt', '最新点：ボタンを押して点を散布しよう！');
            drawShrine4BoardFull();
            drawShrine4Conv();
        });
        drawShrine4BoardFull();
        drawShrine4Conv();
    }

    /* ========================================================================
       祈祷⑤：共通テスト実戦・豪運宮司 昇進試験（全8問・均等分散シャッフル＋誤答再特訓）
       ※すべての記号・関数定義を各設問の文中で完結明記！
       ======================================================================== */
    const EXAM_QUESTIONS = [
        {
            tag: '乱数変換（DNCL・表計算）',
            text: '0以上5以下の整数を等確率で返す関数 乱数(0, 5) だけを用いて、サイコロの出目（1以上6以下の整数）を等確率で生成したい。【 ア 】に入る正しい式はどれか。',
            code: `整数 出目\n出目 ← 【 ア 】`,
            opts: [
                '乱数(0, 5) + 1',
                '乱数(0, 5) * 6',
                '乱数(0, 5) + 6',
                '乱数(0, 5) % 6'
            ],
            ans: 0,
            exp: '0〜5 の各整数に 1 を足すと 1〜6 の整数へぴったりシフトします！表計算の =INT(RAND()*6)+1 も同じ原理です。'
        },
        {
            tag: '度数集計配列（DNCL定番）',
            text: 'サイコロを100回振り、出目 1〜6 の出現回数を配列 度数 の添字 1〜6 にそのまま記録するプログラムを作った（※配列の添字は 0 から始まるものとする）。初期化と加算処理【 ア 】【 イ 】の正しい組み合わせはどれか。',
            code: `配列 度数 ← 【 ア 】\ni を 1 から 100 まで 1 ずつ増やしながら繰り返す:\n    出目 ← 乱数(1, 6)\n    【 イ 】`,
            opts: [
                'ア：[0,0,0,0,0,0,0]（要素数7） ／ イ：度数[出目] ← 度数[出目] + 1',
                'ア：[0,0,0,0,0,0]（要素数6・添字0〜5） ／ イ：度数[出目] ← 度数[出目] + 1',
                'ア：[0,0,0,0,0,0,0]（要素数7） ／ イ：度数[i] ← 度数[i] + 1',
                'ア：[1,2,3,4,5,6]（要素数6） ／ イ：度数[出目] ← 出目'
            ],
            ans: 0,
            exp: '添字は0始まりのため要素数7を用意して添字0を空け、出た目を添字にして「度数[出目] ← 度数[出目] + 1」と1ずつ加算するのが鉄則です！'
        },
        {
            tag: 'サイコロ2個の和（教科書例題4）',
            text: '1〜6 の目が等確率で出るサイコロ2個を同時に振って出目の合計（和）を求めるとき、取りうる値の範囲と最も出やすい和の組み合わせとして正しいものはどれか。',
            opts: [
                '範囲は 2〜12 で、最も出やすい和は 7（6/36）',
                '範囲は 1〜12 で、すべての和が完全に同じ確率で出る',
                '範囲は 2〜12 で、最も大きい和 12 が最も出やすい',
                '範囲は 2〜36 で、中央の和 18 が最も出やすい'
            ],
            ans: 0,
            exp: '最小は 1+1=2、最大は 6+6=12。和が 7 になる組み合わせは (1,6)〜(6,1) の6通り（6/36＝約16.7%）で最多のピラミッド分布になります！'
        },
        {
            tag: '大数の法則（試行回数と相対度数）',
            text: 'サイコロを振る試行回数 N を 10回から 10,000回へと大幅に増やしたとき、各出目の相対度数（出現回数 ÷ N）の振る舞いとして正しいものはどれか。',
            opts: [
                '試行回数を増やすほど、相対度数は理論確率 1/6 に近づく。',
                '試行回数を十分に増やせば、1〜6 の出現回数の差は厳密に 0 回になる。',
                '試行回数を増やすほど偶然の偏りが積み重なり、1/6 からどんどん離れていく。',
                '試行回数を増やしても、10回振ったときとバラツキの大きさはまったく変わらない。'
            ],
            ans: 0,
            exp: '試行回数を増やすほど相対度数が理論確率に近づく性質が「大数の法則」です！「出現回数の差が厳密に0になる」という定番引っかけに注意！'
        },
        {
            tag: '確率判定の条件式（DNCL）',
            text: '1以上100以下の整数を等確率で返す 乱数(1, 100) を用いて、当選確率が「5%」のおみくじガチャを再現したい。【 ア 】に入る正しい条件式はどれか（※ % は剰余・余りを求める演算子とする）。',
            code: `くじ ← 乱数(1, 100)\nもし 【 ア 】 ならば\n    表示する("大当たり！")`,
            opts: [
                'くじ <= 5',
                'くじ == 5',
                'くじ >= 5',
                'くじ % 5 == 0'
            ],
            ans: 0,
            exp: '1〜100 のうち 5% は 5通り（1, 2, 3, 4, 5）なので「くじ <= 5」が正解！なお「くじ == 5」は 1%、「くじ % 5 == 0」（5の倍数）は 20個あるので 20% になってしまいます！'
        },
        {
            tag: 'ガチャと余事象（教科書例題5）',
            text: '1回あたり当選確率 1% のアイテムくじを 100回引くとき、「少なくとも1回は当選する確率」の求め方と結果として最も適切なものはどれか（※毎回独立に抽選され、0.99 の 100乗 ≒ 0.366 とする）。',
            opts: [
                '余事象で 1 − 0.99¹⁰⁰ ≒ 63.4% となる。',
                '1% × 100回 ＝ 100% なので確実に1回以上当たる。',
                '100回引いても独立なので当たる確率は 1% のままである。',
                '1 − 0.01¹⁰⁰ を計算し、ほぼ 100% の確率で当たる。'
            ],
            ans: 0,
            exp: '教科書p.181 例題5そのもの！「少なくとも1回当たる＝1 − 全回ハズレ」の余事象で 1 − 0.99¹⁰⁰ ≒ 63.4%。足し算（1%×100=100%）の罠に引っかからないようにしよう！'
        },
        {
            tag: 'モンテカルロ法・円周率（教科書例題6）',
            text: '一辺1の正方形内（0 ≦ x < 1, 0 ≦ y < 1）にランダムな点を N 個打ち、原点中心・半径1の1/4円内に入った点数 cnt を数えて円周率 π を推計する。円内判定条件【 ア 】と円周率の推計式【 イ 】の正しい組み合わせはどれか。',
            code: `もし 【 ア 】 ならば\n    cnt ← cnt + 1\n推計パイ ← 【 イ 】`,
            opts: [
                'ア：x * x + y * y <= 1.0 ／ イ：4.0 * cnt / N',
                'ア：x + y <= 1.0 ／ イ：4.0 * cnt / N',
                'ア：x * x + y * y <= 1.0 ／ イ：cnt / (4.0 * N)',
                'ア：x * x + y * y >= 1.0 ／ イ：4.0 * N / cnt'
            ],
            ans: 0,
            exp: '三平方の定理で円内判定は x*x + y*y <= 1.0。面積比 cnt / N ≒ (π/4) / 1 より、推計式は 4.0 * cnt / N になります！'
        },
        {
            tag: 'モデル化と確率的シミュレーション（進研模試型）',
            text: 'サイコロを使うスゴロクやモンテカルロ法などの「確率的モデル」を作成してシミュレーションを行う際の考え方として、最も適切な記述はどれか。',
            opts: [
                '目的に応じて必要な要素だけを抽出して単純化し、試行回数を多くして結果の分布や傾向を分析する。',
                'シミュレーションに無関係な細部（天気や駒の色など）も、現実と100%一致するまで必ずすべて組み込む。',
                '確率的モデルでは1回だけ実行した結果が常に真の値と完全一致するため、複数回試す必要はない。',
                '一度作ったモデルは途中で見直したり改良したりしてはいけない。'
            ],
            ans: 0,
            exp: '2024進研模試スゴロク大問の超本質！モデル化では目的に応じた抽象化（単純化）と反復改良を行い、確率的モデルは多数回試行で分布・傾向を読み取ります！'
        }
    ];

    const exam = {
        queue: [],
        ansSlots: [],
        pos: 0,
        wrongSet: new Set(),
        correctInRun: 0,
        locked: false
    };

    function startExam(retryOnly = false) {
        exam.queue = retryOnly
            ? Array.from(exam.wrongSet).sort((a, b) => a - b)
            : EXAM_QUESTIONS.map((_, i) => i);
        exam.ansSlots = buildBalancedSlots(exam.queue.length, 4);
        exam.pos = 0;
        exam.correctInRun = 0;
        if (!retryOnly) exam.wrongSet.clear();

        setText('s5-mode-badge', retryOnly ? `🔁 誤答のみ再特訓（${exam.queue.length}問）` : '全8問・通常試験');
        const qA = $id('exam-question-area');
        const sA = $id('exam-summary-area');
        if (qA) qA.style.display = 'block';
        if (sA) sA.style.display = 'none';
        renderExamQ();
    }

    function buildExamVisual(qIdx) {
        if (qIdx === 0) {
            return `<svg viewBox="0 0 540 94" role="img" aria-label="乱数0から5をサイコロ1から6へ変換する図">
                <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">乱数(0, 5) の6マスをシフトして 1〜6 にする</text>
                <rect x="20" y="28" width="210" height="24" rx="5" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/><text x="125" y="44" font-size="11" font-weight="900" fill="#7DD3FC" text-anchor="middle">0   1   2   3   4   5</text>
                <text x="270" y="44" font-size="11.5" font-weight="900" fill="#FEF08A" text-anchor="middle">→ +? →</text>
                <rect x="310" y="28" width="210" height="24" rx="5" fill="#064E3B" stroke="#22C55E" stroke-width="1.6"/><text x="415" y="44" font-size="11" font-weight="900" fill="#86EFAC" text-anchor="middle">1   2   3   4   5   6</text>
                <text x="270" y="76" font-size="10.5" fill="#CBD5E1" text-anchor="middle">最小値(0→1)・最大値(5→6)が一致する式はどれ？</text>
            </svg>`;
        }
        if (qIdx === 1) {
            return `<svg viewBox="0 0 540 92" role="img" aria-label="度数集計配列の添字メモリ図">
                <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">配列 度数（要素数7：添字 0〜6）</text>
                <rect x="22" y="30" width="64" height="36" fill="#334155" stroke="#64748B"/><text x="54" y="52" font-size="10" fill="#94A3B8" text-anchor="middle">未使用</text><text x="54" y="80" font-size="10" fill="#94A3B8" text-anchor="middle">[0]</text>
                <rect x="92" y="30" width="64" height="36" fill="#1E3A8A" stroke="#38BDF8"/><text x="124" y="52" font-size="10.5" font-weight="800" fill="#FFF" text-anchor="middle">1の目</text><text x="124" y="80" font-size="10" fill="#7DD3FC" text-anchor="middle">[1]</text>
                <rect x="162" y="30" width="64" height="36" fill="#1E3A8A" stroke="#38BDF8"/><text x="194" y="52" font-size="10.5" font-weight="800" fill="#FFF" text-anchor="middle">2の目</text><text x="194" y="80" font-size="10" fill="#7DD3FC" text-anchor="middle">[2]</text>
                <rect x="232" y="30" width="64" height="36" fill="#1E3A8A" stroke="#38BDF8"/><text x="264" y="52" font-size="10.5" font-weight="800" fill="#FFF" text-anchor="middle">3の目</text><text x="264" y="80" font-size="10" fill="#7DD3FC" text-anchor="middle">[3]</text>
                <rect x="302" y="30" width="64" height="36" fill="#1E3A8A" stroke="#38BDF8"/><text x="334" y="52" font-size="10.5" font-weight="800" fill="#FFF" text-anchor="middle">4の目</text><text x="334" y="80" font-size="10" fill="#7DD3FC" text-anchor="middle">[4]</text>
                <rect x="372" y="30" width="64" height="36" fill="#1E3A8A" stroke="#38BDF8"/><text x="404" y="52" font-size="10.5" font-weight="800" fill="#FFF" text-anchor="middle">5の目</text><text x="404" y="80" font-size="10" fill="#7DD3FC" text-anchor="middle">[5]</text>
                <rect x="442" y="30" width="64" height="36" fill="#1E3A8A" stroke="#38BDF8"/><text x="474" y="52" font-size="10.5" font-weight="800" fill="#FFF" text-anchor="middle">6の目</text><text x="474" y="80" font-size="10" fill="#7DD3FC" text-anchor="middle">[6]</text>
            </svg>`;
        }
        if (qIdx === 2) {
            return `<svg viewBox="0 0 540 100" role="img" aria-label="サイコロ2個の和の度数分布グラフ">
                <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">サイコロ2個の和（36通り）三角形分布</text>
                <line x1="28" y1="80" x2="512" y2="80" stroke="#64748B" stroke-width="1.5"/>
                <rect x="38" y="70" width="32" height="10" fill="#38BDF8"/><rect x="80" y="60" width="32" height="20" fill="#38BDF8"/><rect x="122" y="50" width="32" height="30" fill="#38BDF8"/>
                <rect x="164" y="40" width="32" height="40" fill="#38BDF8"/><rect x="206" y="30" width="32" height="50" fill="#38BDF8"/><rect x="248" y="20" width="32" height="60" fill="#FACC15"/>
                <rect x="290" y="30" width="32" height="50" fill="#38BDF8"/><rect x="332" y="40" width="32" height="40" fill="#38BDF8"/><rect x="374" y="50" width="32" height="30" fill="#38BDF8"/>
                <rect x="416" y="60" width="32" height="20" fill="#38BDF8"/><rect x="458" y="70" width="32" height="10" fill="#38BDF8"/>
                <text x="54" y="93" font-size="9.5" fill="#CBD5E1" text-anchor="middle">2</text><text x="264" y="93" font-size="10" font-weight="900" fill="#FEF08A" text-anchor="middle">?</text><text x="474" y="93" font-size="9.5" fill="#CBD5E1" text-anchor="middle">12</text>
            </svg>`;
        }
        if (qIdx === 3) {
            return `<svg viewBox="0 0 540 94" role="img" aria-label="大数の法則による相対度数の収束グラフ">
                <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">試行回数 N が増えたときの相対度数の推移</text>
                <line x1="30" y1="50" x2="514" y2="50" stroke="#FACC15" stroke-width="1.8" stroke-dasharray="5 3"/>
                <text x="488" y="44" font-size="10" font-weight="900" fill="#FEF08A" text-anchor="middle">理論値 1/6</text>
                <polyline points="36,24 68,78 100,32 140,68 186,40 240,58 300,47 370,51 440,50 510,50" fill="none" stroke="#22D3EE" stroke-width="2.5"/>
                <text x="64" y="88" font-size="9.5" fill="#94A3B8" text-anchor="middle">N=10</text>
                <text x="260" y="88" font-size="9.5" fill="#94A3B8" text-anchor="middle">N=500</text>
                <text x="470" y="88" font-size="9.5" fill="#86EFAC" text-anchor="middle">N=10,000</text>
            </svg>`;
        }
        if (qIdx === 4) {
            return `<svg viewBox="0 0 540 84" role="img" aria-label="乱数1から100で当選確率5%を表すバー図">
                <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">乱数(1, 100) 全体100マスの区間分け</text>
                <rect x="20" y="30" width="52" height="28" fill="#16A34A" stroke="#FFF" stroke-width="1.5"/><text x="46" y="48" font-size="10" font-weight="900" fill="#FFF" text-anchor="middle">5%</text>
                <rect x="72" y="30" width="448" height="28" fill="#334155" stroke="#FFF" stroke-width="1.5"/><text x="296" y="48" font-size="10.5" font-weight="900" fill="#E2E8F0" text-anchor="middle">ハズレ 95%</text>
                <text x="20" y="73" font-size="10" fill="#FACC15">1</text><text x="72" y="73" font-size="10" font-weight="900" fill="#86EFAC" text-anchor="middle">5</text><text x="514" y="73" font-size="10" fill="#CBD5E1" text-anchor="end">100</text>
            </svg>`;
        }
        if (qIdx === 5) {
            return `<svg viewBox="0 0 540 86" role="img" aria-label="ガチャ100回の余事象バー図">
                <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">確率1%のくじを100回引く（全体確率 = 1）</text>
                <rect x="20" y="30" width="318" height="28" fill="#22C55E" stroke="#FFF" stroke-width="1.5"/><text x="179" y="48" font-size="11" font-weight="900" fill="#03060C" text-anchor="middle">少なくとも1回当選（余事象）</text>
                <rect x="338" y="30" width="182" height="28" fill="#EF4444" stroke="#FFF" stroke-width="1.5"/><text x="429" y="48" font-size="10.5" font-weight="900" fill="#FFF" text-anchor="middle">100回全部ハズレ (0.99)^100</text>
                <text x="270" y="75" font-size="10" fill="#FEF08A" text-anchor="middle">1 − (全部ハズレ確率) ＝ ？</text>
            </svg>`;
        }
        if (qIdx === 6) {
            return `<svg viewBox="0 0 540 112" role="img" aria-label="モンテカルロ法1/4円プロット図">
                <rect x="32" y="12" width="88" height="88" fill="#1E293B" stroke="#FFFFFF" stroke-width="1.8"/>
                <path d="M 32 100 L 120 100 A 88 88 0 0 0 32 12 Z" fill="#0284C7" fill-opacity="0.5" stroke="#22D3EE" stroke-width="2"/>
                <circle cx="52" cy="82" r="3" fill="#86EFAC"/><circle cx="70" cy="60" r="3" fill="#86EFAC"/><circle cx="48" cy="40" r="3" fill="#86EFAC"/>
                <circle cx="102" cy="28" r="3" fill="#FCA5A5"/><circle cx="110" cy="44" r="3" fill="#FCA5A5"/>
                <rect x="148" y="18" width="370" height="76" rx="8" fill="#0A145A" stroke="#FACC15" stroke-width="1.6"/>
                <text x="333" y="44" font-size="11.5" font-weight="900" fill="#FEF08A" text-anchor="middle">1×1の正方形面積＝1 / 1/4円の面積＝π÷4</text>
                <text x="333" y="70" font-size="11" font-weight="800" fill="#BAE6FD" text-anchor="middle">cnt ÷ N ≒ π ÷ 4  →  π ≒ ？</text>
            </svg>`;
        }
        return `<svg viewBox="0 0 540 88" role="img" aria-label="確定的モデルと確率的モデルの比較図">
            <rect x="14" y="14" width="246" height="60" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/>
            <text x="137" y="37" font-size="11.5" font-weight="900" fill="#7DD3FC" text-anchor="middle">確定的モデル</text><text x="137" y="57" font-size="10" fill="#CBD5E1" text-anchor="middle">毎回同じ結果（数式で確定）</text>
            <rect x="280" y="14" width="246" height="60" rx="8" fill="#1E293B" stroke="#FACC15" stroke-width="1.6"/>
            <text x="403" y="37" font-size="11.5" font-weight="900" fill="#FEF08A" text-anchor="middle">確率的モデル</text><text x="403" y="57" font-size="10" fill="#CBD5E1" text-anchor="middle">乱数でブレる→多数回試行が重要</text>
        </svg>`;
    }

    function renderExamQ() {
        const qIdx = exam.queue[exam.pos];
        const q = EXAM_QUESTIONS[qIdx];
        if (!q) return;
        exam.locked = false;

        setText('exam-progress-text', `第 ${exam.pos + 1} 問 / 全 ${exam.queue.length} 問`);
        setText('exam-score-text', `今回正解：${exam.correctInRun} / ${exam.queue.length}`);
        setText('exam-q-tag', `Q${qIdx + 1}：${q.tag}`);
        setText('exam-q-text', q.text);
        const qTextEl = $id('exam-q-text');
        if (qTextEl && qTextEl.parentNode) {
            let visEl = document.getElementById('exam-q-visual');
            if (!visEl) {
                visEl = document.createElement('div');
                visEl.id = 'exam-q-visual';
                visEl.className = 'exam-q-visual';
                qTextEl.insertAdjacentElement('afterend', visEl);
            }
            visEl.innerHTML = buildExamVisual(qIdx);
        }
        hideFeedback('exam-q-feedback');

        const cw = $id('exam-q-code-wrap');
        if (cw) {
            if (q.code) {
                cw.style.display = 'block';
                setHtml('exam-q-code', highlightDNCL(q.code));
            } else {
                cw.style.display = 'none';
            }
        }

        const nr = $id('exam-next-row');
        if (nr) nr.style.display = 'none';

        const optsEl = $id('exam-q-opts');
        if (!optsEl) return;
        optsEl.innerHTML = '';

        const targetSlot = exam.ansSlots[exam.pos] ?? Math.floor(Math.random() * q.opts.length);
        const { ordered, ansIdx } = buildBalancedExamOptions(q, targetSlot);

        ordered.forEach((txt, oIdx) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = `${oIdx + 1}. ${txt}`;
            b.addEventListener('click', () => {
                if (exam.locked) return;
                exam.locked = true;
                const isOk = oIdx === ansIdx;
                optsEl.querySelectorAll('button').forEach((x, i) => {
                    x.disabled = true;
                    if (i === ansIdx) x.classList.add('correct');
                    else if (i === oIdx && !isOk) x.classList.add('wrong');
                });

                if (isOk) {
                    exam.correctInRun++;
                    exam.wrongSet.delete(qIdx);
                    audio.playSlash();
                    updateRageHud(10, 'inc');
                    showFeedback('exam-q-feedback', `✅ <strong>見切り一閃！正解！</strong> ${q.exp}`, true);
                } else {
                    exam.wrongSet.add(qIdx);
                    audio.playWrong();
                    updateRageHud(-12, 'reset');
                    showFeedback('exam-q-feedback', `❌ <strong>不正解！</strong> ${q.exp}`, false);
                }

                setText('exam-score-text', `今回正解：${exam.correctInRun} / ${exam.queue.length}`);
                const nxt = $id('btn-exam-next');
                if (nxt) nxt.textContent = exam.pos < exam.queue.length - 1 ? '次の問題へ →' : '採点結果を見る →';
                if (nr) nr.style.display = 'flex';
            });
            optsEl.appendChild(b);
        });
    }

    function finishExamRun() {
        const qA = $id('exam-question-area');
        const sA = $id('exam-summary-area');
        if (qA) qA.style.display = 'none';
        if (sA) sA.style.display = 'block';

        state.completed.shrine5 = true;
        updateStepper();

        const remain = exam.wrongSet.size;
        const btns = $id('exam-summary-btns');
        if (!btns) return;
        btns.innerHTML = '';

        if (remain === 0) {
            state.examPerfect = true;
            audio.playFanfare();
            setText('exam-summary-title', '🎉 全8問完全制覇！豪運宮司 昇進決定！');
            setText('exam-summary-desc', '乱数・大数の法則・余事象ガチャ・モンテカルロ法を完璧に攻略したニャ！御朱印認定証とあいことばを受け取ろう！');
            const goClear = document.createElement('button');
            goClear.type = 'button';
            goClear.className = 'btn-primary pulse-cta';
            goClear.textContent = '🏆 御朱印認定証＆あいことばを見る →';
            goClear.addEventListener('click', () => openClearScreen());
            btns.appendChild(goClear);
        } else {
            audio.playBell();
            setText('exam-summary-title', `📊 結果：今回 ${exam.correctInRun} / ${exam.queue.length} 問正解（残り要復習 ${remain} 問）`);
            setText('exam-summary-desc', `間違えた ${remain} 問だけを再特訓して全8問制覇しよう！（そのまま認定証へ進むこともできます）`);

            const retryBtn = document.createElement('button');
            retryBtn.type = 'button';
            retryBtn.className = 'btn-primary pulse-cta';
            retryBtn.textContent = `🔥 間違えた ${remain} 問だけ再特訓する！`;
            retryBtn.addEventListener('click', () => {
                audio.playDice();
                startExam(true);
            });
            btns.appendChild(retryBtn);

            const skipBtn = document.createElement('button');
            skipBtn.type = 'button';
            skipBtn.className = 'btn-secondary';
            skipBtn.textContent = 'このまま御朱印認定証＆あいことばへ →';
            skipBtn.addEventListener('click', () => openClearScreen());
            btns.appendChild(skipBtn);
        }
    }

    function openClearScreen() {
        showScreen('clear');
        updateRageHud(100, 'keep');
        flashStamp('勝負あり！豪運宮司', '免許皆伝');
        audio.playFanfare();

        if (s2.total > 0) {
            const p7 = ((s2.counts[7] / s2.total) * 100).toFixed(1);
            setText('clear-s2-stat', `累計 ${s2.total.toLocaleString()} 回試行！和=7 の実測 ${p7}%（理論 16.7%）へ収束立証`);
        }
        if (s3.hasRun) {
            const hitPct = ((1000 - s3.buckets[0]) / 10).toFixed(1);
            setText('clear-s3-stat', `1,000人実験（${Math.round(s3.prob * 100)}%×${s3.pulls}連）：実測当選 ${hitPct}%・爆死 ${(s3.buckets[0] / 10).toFixed(1)}%`);
        }
        if (s4.total > 0) {
            const est = (4.0 * s4.inside / s4.total).toFixed(4);
            setText('clear-s4-stat', `総点数 ${s4.total.toLocaleString()} 点（円内 ${s4.inside.toLocaleString()} 点）→ 推計 π ＝ ${est}`);
        }
        setText('clear-exam-stat', state.examPerfect
            ? '全8問コンプリート（満点昇進！）'
            : `8問中 ${8 - exam.wrongSet.size} 問クリア`
        );
    }

    /* ===== コピー＆ナビゲーション初期化 ===== */
    function initEvents() {
        const bgmBtn = $id('btn-bgm');
        const seBtn = $id('btn-se');
        if (bgmBtn) bgmBtn.addEventListener('click', () => audio.toggleBgm(bgmBtn, state.currentScreen));
        if (seBtn) seBtn.addEventListener('click', () => audio.toggleSe(seBtn));

        const openTora = () => {
            audio.playBell();
            if (toraModal) toraModal.open();
        };
        const t1 = $id('btn-tora');
        const t2 = $id('btn-title-tora');
        if (t1) t1.addEventListener('click', openTora);
        if (t2) t2.addEventListener('click', openTora);

        const homeBtn = $id('btn-home');
        if (homeBtn) homeBtn.addEventListener('click', () => { audio.playDice(); showScreen('title'); });

        document.querySelectorAll('#shrine-stepper .step-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                const key = pill.dataset.step;
                if (!state.unlocked[key]) return;
                audio.playDice();
                showScreen(key);
                if (key === 'shrine5') startExam(false);
            });
        });

        const startBtn = $id('btn-start-game');
        if (startBtn) startBtn.addEventListener('click', () => { audio.playBell(); showScreen('shrine1'); });

        const to2 = $id('btn-to-shrine2');
        if (to2) to2.addEventListener('click', () => { audio.playBell(); showScreen('shrine2'); });

        const to3 = $id('btn-to-shrine3');
        if (to3) to3.addEventListener('click', () => { audio.playBell(); showScreen('shrine3'); });

        const to4 = $id('btn-to-shrine4');
        if (to4) to4.addEventListener('click', () => { audio.playBell(); showScreen('shrine4'); });

        const to5 = $id('btn-to-shrine5');
        if (to5) to5.addEventListener('click', () => { audio.playBell(); showScreen('shrine5'); startExam(false); });

        const examNext = $id('btn-exam-next');
        if (examNext) {
            examNext.addEventListener('click', () => {
                audio.playDice();
                exam.pos++;
                if (exam.pos < exam.queue.length) renderExamQ();
                else finishExamRun();
            });
        }

        const replayExam = $id('btn-replay-exam');
        if (replayExam) replayExam.addEventListener('click', () => { audio.playBell(); showScreen('shrine5'); startExam(false); });

        const backTitle = $id('btn-back-title');
        if (backTitle) backTitle.addEventListener('click', () => { audio.playDice(); showScreen('title'); });

        const copyBtn = $id('btn-copy-keyword');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                const kw = $id('keyword-val') ? $id('keyword-val').textContent.trim() : '';
                if (!kw) return;
                const onCopied = () => {
                    audio.playSuccess();
                    copyBtn.classList.add('copied');
                    copyBtn.textContent = '✅ コピー完了！';
                    setText('copy-toast', 'あいことばをクリップボードにコピーしました！Google Classroomへ貼り付けてね！');
                    setTimeout(() => {
                        copyBtn.classList.remove('copied');
                        copyBtn.textContent = '📋 コピーする';
                    }, 2200);
                };
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(kw).then(onCopied).catch(() => {
                        fallbackCopy(kw);
                        onCopied();
                    });
                } else {
                    fallbackCopy(kw);
                    onCopied();
                }
            });
        }
    }

    function fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
    }

    initShrine1();
    initShrine2();
    initShrine3();
    initShrine4();
    initEvents();
    updateStepper();
    updateRageHud(0, 'keep');
})();
