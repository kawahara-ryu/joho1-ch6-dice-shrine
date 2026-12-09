/**
 * 共通テスト実戦演習 ＆ LegoSuite 全マシマシ統合モジュール
 * 対象: （6章体験型）サイコロ神社の豪運猫
 * ポータルID: ch6-shrine（完全同期）
 */
(function initCh6ShrineSuite() {
    if (typeof LegoSuite === 'undefined') return;

    const sound = (typeof LegoSoundEngine !== 'undefined') ? new LegoSoundEngine() : null;
    const APP_ID = 'ch6-shrine';
    const PASSCODE = 'モンテカルロ法で賽銭を1万回投げて円周率に祈る猫';

    let suiteScore = 0;
    const syncStampIfReady = () => {
        if (typeof LegoUI !== 'undefined' && LegoUI.recordStamp) {
            LegoUI.recordStamp(APP_ID, {
                title: 'サイコロ神社の豪運猫',
                chapter: 6,
                charName: '大根巫女＆豪運宮司猫',
                bestScore: Math.max(1800, suiteScore),
                rank: suiteScore >= 2400 ? 'SSS' : 'AAA',
                passcode: PASSCODE
            });
        }
    };

    const suite = LegoSuite.create({
        appId: APP_ID,
        appTitle: 'サイコロ神社の豪運猫',
        chapter: 6,
        unitTitle: 'モデル化・乱数シミュレーション＆モンテカルロ法',
        charName: '白猫宮司＆だいこん巫女',
        mascotSrc: './avatar_guji.jpg',
        mascotQuote: '1万回の試行はコンピュータに任せて、ワシは甘酒を飲んで寝るニャ…',
        passcode: PASSCODE,
        sound,
        getScore: () => suiteScore,
        addScore: (pts) => {
            suiteScore += pts;
            if (suiteScore >= 1200) syncStampIfReady();
        },
        onMiss: () => {},
        jobLadder: [
            { minScore: 0, title: '境内見習い猫' },
            { minScore: 1000, title: '乱数祈祷師' },
            { minScore: 2200, title: 'モンテカルロ権禰宜' },
            { minScore: 3400, title: '豪運大宮司猫' }
        ],
        cramFormulas: [
            { head: '確定的 vs 確率的', body: '数式で一意に決まる＝確定的 ／ 乱数を使い毎回結果が揺れる＝確率的モデル' },
            { head: '大数の法則', body: '試行回数を増やすほど、実験の相対度数は理論上の確率へ限りなく近づく' },
            { head: 'ガチャと余事象', body: '当たる確率pをn回引くとき、1回以上当たる確率 ＝ 1 - (1 - p)^n（p×nではない!）' },
            { head: 'モンテカルロ法 π', body: '単位正方形に乱数点(x,y)を打ち、x²+y²<=1 の割合×4 で円周率 π を推計' }
        ],
        diagnoseMistake: (q) => {
            if (['ア', 'イ', 'ウ', 'エ'].includes(q.label)) {
                return { id: 'model_trace', name: 'モデル化・乱数トレース迷子症', tip: '乱数rの境界条件（r<0.4か以上か）と直前の手持ち枚数を1行ずつ追おう！' };
            }
            if (['オ', 'カ'].includes(q.label)) {
                return { id: 'gacha_trap', name: '確率かけ算ミス症候群', tip: '1%を100回引いても100%ではない！余事象「全部外れる確率 0.99^100」を引く！' };
            }
            return { id: 'mc_pi', name: 'モンテカルロ4倍忘れ病', tip: '四分円は円全体の 1/4 面積なので、最後に必ず ×4 するのを忘れずに！' };
        },
        problemSets: [
            {
                shortName: '類題1（基本）：モデル化 ＆ 乱数おつりトレース（2025共テ型）',
                badge: 'モデル化循環図SVG・乱数状態遷移表（全7空欄）',
                rescueSteps: [
                    { head: 'STEP 1：2025共テ型トレース', body: 'r &lt; 0.40 で千円札（百円玉 <b>-4枚</b>）、r ≧ 0.40 で百円玉6枚（<b>+6枚</b>）！' },
                    { head: 'STEP 2：手元枚数を1行ずつ更新', body: '初期8枚 → 1人目(4枚) → 2人目(4+6=<b>10枚</b>) → 3人目(6枚) → 4人目(6-4=<b>2枚</b>)！' },
                    { head: 'STEP 3：サイコロ乱数式', body: '0≦r&lt;1 を6倍して切捨て <code>INT(r*6)</code> は0〜5！必ず <b>+1</b> して1〜6へ！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        複雑な現実現象から本質的な要素を取り出して単純化した仕組みを <span class="ls-blank-chip" id="ls-chip-0">ア</span> といい、これを用いてコンピュータ上で模擬実験を行うことをシミュレーションという。シミュレーションのうち、物理法則のように初期値から結果が一意に決まるものを <span class="ls-blank-chip" id="ls-chip-1">イ</span> モデル、<strong>表1</strong>のように不確実な要素を乱数で表現するものを <span class="ls-blank-chip" id="ls-chip-2">ウ</span> モデルという。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">⛩️ 図1：モデル化サイクル ＆ 表1：お守り授与所・おつりシミュレーション（初期百円玉＝8枚）</div>
                        <div class="ls-img-figure">
                            <img src="./hero_shrine.jpg" alt="サイコロ神社の豪運猫" class="ls-img-thumb">
                            <svg class="ls-svg-light" viewBox="0 0 340 94" style="flex:1;min-width:210px;" aria-label="モデル化4ステップ">
                                <rect x="6" y="10" width="72" height="32" rx="6" fill="#dbeafe" stroke="#2563eb" stroke-width="1.6"/>
                                <text x="42" y="29" text-anchor="middle" font-size="10" font-weight="800" fill="#1e3a8a">① 現実観察</text>
                                <path d="M80 26 L96 26" stroke="#475569" stroke-width="2"/>
                                <rect x="98" y="10" width="76" height="32" rx="6" fill="#fef3c7" stroke="#d97706" stroke-width="1.6"/>
                                <text x="136" y="29" text-anchor="middle" font-size="10" font-weight="800" fill="#92400e">② ［ア］化</text>
                                <path d="M176 26 L192 26" stroke="#475569" stroke-width="2"/>
                                <rect x="194" y="10" width="138" height="32" rx="6" fill="#dcfce7" stroke="#16a34a" stroke-width="1.6"/>
                                <text x="263" y="29" text-anchor="middle" font-size="10" font-weight="800" fill="#14532d">③ シミュレーション実行</text>
                                <path d="M263 44 L263 58 L42 58 L42 44" fill="none" stroke="#64748b" stroke-width="1.6" stroke-dasharray="4 3"/>
                                <rect x="70" y="62" width="200" height="24" rx="5" fill="#f1f5f9" stroke="#94a3b8"/>
                                <text x="170" y="77" text-anchor="middle" font-size="9.5" font-weight="800" fill="#334155">④ 結果の検証 ＆ 条件を修正して再実行</text>
                            </svg>
                        </div>
                        <table class="ls-table" style="margin-top:8px;">
                            <thead><tr><th>参拝客</th><th>乱数 r</th><th>支払方法 (r&lt;0.40で千円札)</th><th>増減</th><th>手元百円玉</th></tr></thead>
                            <tbody>
                                <tr><td>初期</td><td>-</td><td>準備枚数</td><td>-</td><td>8 枚</td></tr>
                                <tr><td>1人目</td><td>0.25</td><td>千円札（おつり400円）</td><td>-4</td><td>4 枚</td></tr>
                                <tr><td>2人目</td><td>0.68</td><td>百円玉6枚ぴったり</td><td>+6</td><td class="hl-blank">［エ］枚</td></tr>
                                <tr><td>3人目</td><td>0.12</td><td>千円札（おつり400円）</td><td>-4</td><td>6 枚</td></tr>
                                <tr><td>4人目</td><td>0.39</td><td>千円札（おつり400円）</td><td>-4</td><td class="hl-blank">［オ］枚</td></tr>
                            </tbody>
                        </table>
                        <div class="ls-mini-note">💡 お守り1体＝600円。確率40%(r&lt;0.40)で千円札(百円玉-4枚)、確率60%(r≧0.40)で百円玉6枚(+6枚)！</div>
                    </div>

                    <p class="ls-passage-text">
                        <strong>表1</strong>は、600円のお守り授与所でおつり用百円玉（初期8枚）が足りるか検証した1回分の記録である。2人目の支払い直後の手元百円玉は <span class="ls-blank-chip" id="ls-chip-3">エ</span> 枚、4人目の支払い直後は <span class="ls-blank-chip" id="ls-chip-4">オ</span> 枚となる。なお、1〜6のサイコロの目を一様乱数 <code>r</code>（0≦r&lt;1）から生成する式は <span class="ls-blank-chip" id="ls-chip-5">カ</span> であり、おつり不足確率を正確に見積もるにはシミュレーションを <span class="ls-blank-chip" id="ls-chip-6">キ</span> 必要がある。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：現実の複雑な現象を単純化・抽象化した表現（図1②）', opts: ['モデル', 'パケット', 'ドメイン', 'クッキー'], ans: 0, hint: '現実を扱うための「模型」に相当する言葉！', exp: '対象の本質を取り出して数式や図表で表現したものを<strong>モデル</strong>（モデル化）といいます。' },
                    { label: 'イ', title: '空欄［イ］：乱数を使わず初期条件と数式から結果が一意に決まるモデル', opts: ['確定的', '確率的', '散発的', '非可逆'], ans: 0, hint: '同じ入力なら何度計算しても「確定」して同じ結果になるモデル！', exp: '自由落下や単利計算のようにランダム性を含まないモデルを<strong>確定的モデル</strong>といいます。' },
                    { label: 'ウ', title: '空欄［ウ］：表1のように乱数を用いて偶然のばらつきを再現するモデル', opts: ['確率的', '確定的', '静的構造', '線形的'], ans: 0, hint: 'サイコロや客の到着など「確率」を取り込んだモデル！', exp: '乱数で不確実な現象を扱うモデルを<strong>確率的モデル</strong>といいます。' },
                    { label: 'エ', title: '空欄［エ］：表1の2人目（r=0.68）支払い直後の手元百円玉枚数', opts: ['10', '0', '6', '14'], ans: 0, hint: '1人目終了時が4枚。2人目は r=0.68 ≧ 0.40 なので +6枚！', exp: '1人目後の4枚に、2人目のぴったり支払い分 +6枚 を加えて <strong>10枚</strong> です。' },
                    { label: 'オ', title: '空欄［オ］：表1の4人目（r=0.39）支払い直後の手元百円玉枚数', opts: ['2', '4', '8', '12'], ans: 0, hint: '3人目終了時が6枚。4人目は r=0.39 < 0.40 なので -4枚！', exp: '3人目後の6枚から、4人目のおつり 4枚 を渡すため 6 − 4 ＝ <strong>2枚</strong> です。' },
                    { label: 'カ', title: '空欄［カ］：一様乱数 r（0≦r<1）から1〜6の整数を作る式（INTは切捨て）', opts: ['INT(r * 6) + 1', 'INT(r * 6)', 'INT(r * 5) + 1', 'INT(r + 6)'], ans: 0, hint: 'INT(r*6) は 0〜5 の整数 → +1 で 1〜6！', exp: 'INT(r * 6) は 0〜5 を返すため、+1 して <strong>INT(r * 6) + 1</strong> で1〜6を作ります。' },
                    { label: 'キ', title: '空欄［キ］：確率的モデルでおつり不足の危険率を信頼できる精度で調べる方法', opts: ['多数回反復実行し統計をとる', '1回だけ実行して断定する', '乱数を固定して毎回同じにする', '初期枚数を毎回0枚にする'], ans: 0, hint: '1回だけでは運の偏りが大きすぎるよ！', exp: '確率的シミュレーションは1回では偶然に左右されるため、<strong>多数回反復実行し統計をとる</strong>必要があります。' }
                ]
            },
            {
                shortName: '類題2（応用）：大数の法則・ガチャ余事象 ＆ モンテカルロπ',
                badge: '大数の法則グラフSVG・四分円モンテカルロSVG（全6空欄）',
                rescueSteps: [
                    { head: 'STEP 1：大数の法則', body: '図1のように試行回数が増えるほど相対度数は理論確率 1/6 へ収束する！' },
                    { head: 'STEP 2：モンテカルロ法 π', body: '半径1の四分円（面積 π/4）÷ 正方形（面積 1）＝ π/4 → 必ず <b>×4</b> して π を推計！' },
                    { head: 'STEP 3：余事象でガチャ計算', body: '10%を2回引いて1回以上当たる確率 ＝ 1 − (外れ0.9)² ＝ 1 − 0.81 ＝ <b>19%</b>！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        <strong>図1</strong>のように、試行回数を大きくするほど実験で得られた相対度数が理論上の確率に近づく性質を <span class="ls-blank-chip" id="ls-chip-0">ア</span> という。また、<strong>図2</strong>のように乱数を大量に発生させて数値や面積を近似的に求める手法を <span class="ls-blank-chip" id="ls-chip-1">イ</span> 法という。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">🎯 図1：大数の法則の収束グラフ ＆ 図2：モンテカルロ法による円周率 π 推計</div>
                        <div class="ls-fig-grid2">
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">図1：サイコロ「1」が出る割合の推移</div>
                                <svg class="ls-svg-light" viewBox="0 0 250 132" aria-label="大数の法則グラフ">
                                    <line x1="34" y1="16" x2="34" y2="108" stroke="#334155" stroke-width="1.5"/>
                                    <line x1="34" y1="108" x2="236" y2="108" stroke="#334155" stroke-width="1.5"/>
                                    <line x1="34" y1="68" x2="236" y2="68" stroke="#ef4444" stroke-width="1.5" stroke-dasharray="5 3"/>
                                    <text x="142" y="61" font-size="9.5" font-weight="800" fill="#dc2626">理論値 1/6 (約16.7%)</text>
                                    <polyline points="42,32 62,92 84,48 112,78 144,64 176,70 206,67 232,68" fill="none" stroke="#2563eb" stroke-width="2.4"/>
                                    <text x="18" y="72" text-anchor="middle" font-size="8.5" fill="#475569">0.17</text>
                                    <text x="46" y="122" font-size="8.5" fill="#475569">10回</text>
                                    <text x="122" y="122" font-size="8.5" fill="#475569">100回</text>
                                    <text x="196" y="122" font-size="8.5" fill="#475569">10000回</text>
                                </svg>
                            </div>
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">図2：四分円へ乱数点 N=1000 個を投下</div>
                                <svg class="ls-svg-light" viewBox="0 0 250 132" aria-label="モンテカルロ法四分円">
                                    <rect x="20" y="14" width="96" height="96" fill="#f8fafc" stroke="#334155" stroke-width="1.8"/>
                                    <path d="M20 110 L20 14 A96 96 0 0 1 116 110 Z" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
                                    <circle cx="42" cy="86" r="3" fill="#16a34a"/><circle cx="70" cy="64" r="3" fill="#16a34a"/>
                                    <circle cx="92" cy="96" r="3" fill="#16a34a"/><circle cx="54" cy="40" r="3" fill="#16a34a"/>
                                    <circle cx="104" cy="28" r="3" fill="#ef4444"/><circle cx="108" cy="46" r="3" fill="#ef4444"/>
                                    <text x="16" y="124" font-size="9" font-weight="700" fill="#334155">(0,0)</text>
                                    <text x="108" y="124" font-size="9" font-weight="700" fill="#334155">1</text>
                                    <text x="128" y="34" font-size="9.5" font-weight="800" fill="#15803d">● 円内: 785個</text>
                                    <text x="128" y="52" font-size="9.5" font-weight="800" fill="#dc2626">● 円外: 215個</text>
                                    <text x="128" y="74" font-size="9" font-weight="700" fill="#334155">円内条件:</text>
                                    <text x="128" y="90" font-size="10" font-weight="800" fill="#0f172a">x² + y² ≦ ［ウ］</text>
                                    <text x="128" y="108" font-size="9.5" font-weight="800" fill="#2563eb">π ≈ 4 × 785/1000</text>
                                </svg>
                            </div>
                        </div>
                    </div>

                    <p class="ls-passage-text">
                        <strong>図2</strong>では1辺が1の正方形に乱数点 (x, y) を1,000個打ち、原点からの距離が半径1以下、すなわち <code>x² + y² ≦</code> <span class="ls-blank-chip" id="ls-chip-2">ウ</span> を満たす点（785個）を数えている。この実験結果から求められる円周率 π の近似値は <span class="ls-blank-chip" id="ls-chip-3">エ</span> となる。一方、1回の当選確率が10%（0.1）のおみくじガチャを独立に2回引くとき、少なくとも1回当たる確率は、2回とも外れる <span class="ls-blank-chip" id="ls-chip-4">オ</span> を使って <code>1 − 0.9² ＝</code> <span class="ls-blank-chip" id="ls-chip-5">カ</span> %と計算できる。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：試行回数を増やすほど相対度数が理論確率へ近づく法則（図1）', opts: ['大数の法則', '積の法則', 'オームの法則', '交換法則'], ans: 0, hint: '「大きい数」だけ試行すると理論値に落ち着く法則！', exp: '試行回数を増やすほど実験割合が真の確率へ収束する性質を<strong>大数の法則</strong>といいます。' },
                    { label: 'イ', title: '空欄［イ］：大量の乱数点を用いて面積や円周率を近似する計算手法（図2）', opts: ['モンテカルロ', 'ユークリッド', 'バブルソート', 'ハフマン'], ans: 0, hint: 'モナコの地区名に由来する乱数シミュレーション手法！', exp: '乱数を用いた反復試行で近似解を求める手法を<strong>モンテカルロ法</strong>といいます。' },
                    { label: 'ウ', title: '空欄［ウ］：半径1の四分円の内側（境界含む）に入るための不等式右辺', opts: ['1', '0.25', '0.5', '4'], ans: 0, hint: '半径 r = 1 なので r² = 1² だよ！', exp: '原点からの距離の2乗 x² + y² が半径の2乗 <strong>1</strong> 以下であれば四分円内です。' },
                    { label: 'エ', title: '空欄［エ］：図2の結果（1,000個中785個が円内）から求まる π の近似値', opts: ['3.14', '0.785', '1.57', '6.28'], ans: 0, hint: '四分円の面積比 785/1000 = 0.785 を4倍しよう！', exp: 'π ≈ 4 × (785 ÷ 1000) ＝ 4 × 0.785 ＝ <strong>3.14</strong> となります。' },
                    { label: 'オ', title: '空欄［オ］：「少なくとも1回当たる」を求めるために使う反対側の事象', opts: ['余事象', '空事象', '排反比', '因果律'], ans: 0, hint: '全体(1)から「すべて外れる」確率を引く考え方！', exp: '反対の「1回も起こらない（<strong>余事象</strong>）」を1から引くとスマートに計算できます。' },
                    { label: 'カ', title: '空欄［カ］：当選率10%を2回引いて少なくとも1回当たる確率（％）', opts: ['19', '10', '20', '81'], ans: 0, hint: '1 − (0.9 × 0.9) ＝ 1 − 0.81 を％に直そう（20%ではない！）。', exp: '1 − 0.81 ＝ 0.19 ＝ <strong>19%</strong> です。単純に 10%×2＝20% と足してはいけません。' }
                ]
            }
        ],
        redPenCases: [
            {
                id: 'shrine-rp1', tab: '答案1：1%×100連＝確定神話', student: '🐱 課金ギリギリ猫の答案',
                intro: '当選確率1%のガチャを100回引いた確率の計算が大爆発！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '1回あたりの当選確率は 1%（外れる確率は 99%）で毎回独立であるニャ。', isWrong: false },
                    { text: '100回引けば 1% × 100 = 100% なので、絶対に1回以上当たる計算になるニャ！', isWrong: true },
                    { text: '実際には約36.6%の確率で100回すべて外れてしまうニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 余事象を使って現実を突きつけろ！',
                tsukkomiOpts: [
                    '独立試行は単純に100倍できない！余事象 1 - 0.99^100 で約63.4%だ！',
                    '100回引けば確率は 1% の100乗で 0.01^100 になるはずだ！',
                    '99回まで外れたら100回目は大数の法則で必ず100%当たる！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'gacha_trap', name: '確率かけ算ミス症候群', tip: '1回以上当たる確率＝1 − (外れる確率)^回数！' },
                exp: '100回全部外れる確率は 0.99^100 ≈ 0.366。よって1回以上当たる確率は<strong>約63.4%</strong>です。'
            },
            {
                id: 'shrine-rp2', tab: '答案2：π＝0.785事件', student: '🥕 寝ぼけ大根巫女の答案',
                intro: 'モンテカルロ法で円周率πを計算する最後の1手を忘れている！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '1辺1の正方形（面積1）の中に半径1の四分円（面積 π/4）を描いて1000点打ったコン。', isWrong: false },
                    { text: '四分円内に785点入ったので、785 ÷ 1000 = 0.785 をそのまま円周率 π と報告したコン！', isWrong: true },
                    { text: '正方形と四分円の面積比から、最後に4倍すれば 3.14 に近い値が出るコン。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 忘れた掛け算を赤ペンで入れろ！',
                tsukkomiOpts: [
                    '四分円の面積は π/4 なので、円内率に必ず ×4 して π ≈ 3.14 にせよ！',
                    '四分円の面積は 4π なので、円内率を ÷4 して 0.196 にせよ！',
                    '円外の215個を1000で割った 0.215 が円周率の正解だ！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'mc_pi', name: 'モンテカルロ4倍忘れ病', tip: 'π ≈ 4 × (円内点数 ÷ 全点数)！' },
                exp: '四分円の面積は π/4。ゆえに <strong>π ≈ 4 × (円内点数 ÷ 全点数)</strong> です！'
            },
            {
                id: 'shrine-rp3', tab: '答案3：サイコロ乱数0〜5バグ', student: '⛩️ うっかり宮司猫の答案',
                intro: 'サイコロの目（1〜6）を作る乱数式で0の目が出て大パニック！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: 'コンピュータの一様乱数 r は 0 以上 1 未満の小数を返すニャ。', isWrong: false },
                    { text: 'INT(r * 6) と書けば 1〜6 のサイコロの目が均等に出るので採用したニャ！', isWrong: true },
                    { text: '実際に動かしたら6が一生出ず「0」という謎の目が出てしまったニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 1〜6を出す正しい乱数式へ直せ！',
                tsukkomiOpts: [
                    'INT(r * 6) は 0〜5 の整数！必ず +1 を足して INT(r * 6) + 1 にせよ！',
                    'INT(r * 7) にすれば 1〜6 だけが均等に出るから +1 は不要！',
                    'r * 6 を四捨五入すれば 1〜6 がすべて等確率で出る！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'model_trace', name: '乱数オフセット+1忘れ症', tip: '0≦r<1 → INT(r*N) は 0〜(N-1)！1始まりなら必ず +1！' },
                exp: '0≦6r<6 を切り捨てると 0〜5 になるため、<strong>INT(r * 6) + 1</strong> が必須です。'
            }
        ],
        generateSpeedQ: () => {
            const pool = [
                { tag: 'モデル', text: '乱数を使い毎回結果が変動するモデルは？', o: ['確率的モデル', '確定的モデル', '静的モデル', '線形モデル'], a: 0 },
                { tag: '法則', text: '試行回数を増やすほど相対度数が理論確率に近づくのは？', o: ['大数の法則', '積の法則', '最小二乗法', '補数変換'], a: 0 },
                { tag: '乱数式', text: '一様乱数 r(0≦r<1) で 1〜6 のサイコロを作る式は？', o: ['INT(r*6)+1', 'INT(r*6)', 'INT(r*5)+1', 'INT(r+6)'], a: 0 },
                { tag: 'π推計', text: 'モンテカルロ法で四分円内の割合に何を掛けると π？', o: ['4', '2', '8', '0.25'], a: 0 },
                { tag: 'π推計', text: '1000点中780点が四分円内。πの近似値は？', o: ['3.12', '0.78', '1.56', '6.24'], a: 0 },
                { tag: '余事象', text: '表50%のコインを2回投げ少なくとも1回表が出る確率は？', o: ['75%', '100%', '50%', '25%'], a: 0 },
                { tag: '判定式', text: '半径1の四分円の内側に入る座標(x,y)の条件は？', o: ['x²+y²≦1', 'x+y≦1', 'x*y≦1', 'x²+y²≧4'], a: 0 }
            ];
            const p = pool[Math.floor(Math.random() * pool.length)];
            const ansTxt = p.o[p.a];
            const sh = [...p.o].sort(() => Math.random() - 0.5);
            return { tag: p.tag, text: p.text, opts: sh, ans: sh.indexOf(ansTxt) };
        },
        projectorQuestions: [
            { badge: 'LIVE Q1 // モデル分類', q: '乱数を含まず数式で一意に結果が決まるモデルを何という？', choices: ['① 確率的モデル', '② 確定的モデル', '③ モンテカルロモデル', '④ 乱数モデル'], ans: 1, exp: '数式で確定＝確定的モデル、乱数を使う＝確率的モデル！' },
            { badge: 'LIVE Q2 // 大数の法則', q: '試行回数を増やすほど相対度数が理論値へ近づく法則は？', choices: ['① 積の法則', '② 大数の法則', '③ 交換法則', '④ オームの法則'], ans: 1, exp: '10回ではブレても10,000回投げると理論値へ収束する「大数の法則」！' },
            { badge: 'LIVE Q3 // 乱数変換', q: '一様乱数 r (0≦r<1) から 1〜6 のサイコロの目を作る式は？', choices: ['① INT(r * 6)', '② INT(r * 6) + 1', '③ INT(r * 5) + 1', '④ INT(r + 6)'], ans: 1, exp: 'INT(r*6) は 0〜5 を返すので必ず +1！' },
            { badge: 'LIVE Q4 // モンテカルロπ', q: '1000点打って790点が四分円内に入った。πの近似値は？', choices: ['① 0.79', '② 1.58', '③ 3.16', '④ 6.32'], ans: 2, exp: '4 × (790 ÷ 1000) ＝ 3.16！必ず×4を忘れずに！' },
            { badge: 'LIVE Q5 // 余事象', q: '当たり確率20%を2回引いて少なくとも1回当たる確率は？', choices: ['① 20%', '② 36%', '③ 40%', '④ 64%'], ans: 1, exp: '余事象 1 − 0.8² ＝ 1 − 0.64 ＝ 36%（40%ではない！）。' }
        ]
    });

    window.appExamSuite = suite;
    const bindBtns = () => {
        document.getElementById('btn-suite-mock')?.addEventListener('click', () => suite.openMock());
        document.getElementById('btn-suite-hub')?.addEventListener('click', () => suite.openHub());
    };
    if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', bindBtns);
    else bindBtns();
})();
