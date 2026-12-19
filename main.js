// ==========================================
// 1. 定数データ定義
// ==========================================
const KAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const SHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

const KANTO_LIST = [
    '甲子','乙丑','丙寅','丁卯','戊辰','己巳','庚午','辛未','壬申','癸酉',
    '甲戌','乙亥','丙子','丁丑','戊寅','己卯','庚辰','辛巳','壬午','癸未',
    '甲申','乙酉','丙戌','丁亥','戊子','己丑','庚寅','辛卯','壬辰','癸巳',
    '甲午','乙未','丙申','丁酉','戊戌','己亥','庚子','辛丑','壬寅','癸卯',
    '甲辰','乙巳','丙午','丁未','戊申','己酉','庚戌','辛亥','壬子','癸丑',
    '甲寅','乙卯','丙辰','丁巳','戊午','己未','庚申','辛酉','壬戌','癸亥'
];

// 蔵干の全マッピングデータ（複数対応版）
const ZOUKAN_ALL_MAP = {
    '子': ['癸'], '丑': ['癸','辛','己'], '寅': ['戊','丙','甲'], '卯': ['乙'],
    '辰': ['乙','癸','戊'], '巳': ['庚','丙'], '午': ['己','丁'], '未': ['乙','丁','己'],
    '申': ['戊','壬','庚'], '酉': ['辛'], '戌': ['辛','丁','戊'], '亥': ['甲','壬']
};

// --- 1. ヘルパー関数（ファイルのトップレベルや関数の外に置いておくのがおすすめ） ---
    const SETSUKI_NAMES = [
        "小寒", "立春", "啓蟄", "清明", "立夏", "芒種", 
        "小暑", "立秋", "白露", "寒露", "立冬", "大雪"
    ];

// main.js の一番上のほうに書いてください
let sharedData = {
    y: "", m: "", d: "", comment: ""
};

// ローカルストレージのデータを一時的に記憶しておく変数（入れ物）
let tempPartnerData = null;

// --- 履歴リストを保持する大元の変数をグローバルに定義 ---
let historyList = [];

// 現在選択されている履歴のAI結果を一時保持する変数
let currentLoadedHistoryResult = "";

// 相性診断のAI結果を一時的に覚えておく専用の箱
let tempCompatResultText = "";

function updateHistoryUI() {
    const listEl = document.getElementById('history-list');
    listEl.innerHTML = ''; 

    appHistory.forEach((data, index) => {
        const div = document.createElement('div');
        // ラジオボタンに index を持たせる
        div.innerHTML = `
            <input type="radio" name="history-radio" value="${index}" id="h${index}">
            <label for="h${index}">${data.y}年${data.m}月${data.d}日 (${data.gender === 'male' ? '男性' : '女性'})</label>
        `;
        listEl.appendChild(div);
    });
}

// main.js の一番上に配置
const isValidDate = (year, month, day) => {
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === parseInt(year) &&
           date.getMonth() === parseInt(month) - 1 &&
           date.getDate() === parseInt(day);
};

// ==========================================
// 3. 履歴管理モジュール (HistoryModule)
// ==========================================
const HistoryModule = {
    // データを保存して画面更新
    save: (date, comment, result = "") => {
        let history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
        
        // 現在選択されている性別ラジオボタンの値（'male' または 'female'）を取得
        const genderRadio = document.querySelector('input[name="gender"]:checked');
        const currentGender = genderRadio ? genderRadio.value : 'male';
        
        // 履歴オブジェクトに gender を追加して保存する
        history.unshift({ 
            date, 
            comment, 
            result: result,           // 個人鑑定のAI結果
            gender: currentGender,    // ★ここで性別を保存
            timestamp: Date.now() 
        });
        
        history = history.slice(0, 30); // 最大30件
        localStorage.setItem('searchHistory', JSON.stringify(history));
        HistoryModule.render();
    },

    render: () => {
    const list = document.getElementById('history-list');
    if (!list) return; // 最初に存在チェック

    const data = localStorage.getItem('searchHistory');
    const history = data ? JSON.parse(data) : [];

    // 履歴が空の場合の処理
    if (history.length === 0) {
        list.innerHTML = '<div style="color: #666; padding: 5px;">履歴はありません。</div>';
        return;
    }

    // ★ 画面に表示する件数を「最大5件」に絞り込む
    const displayHistory = history.slice(0, 5);

    // ★ displayHistory を使ってHTMLを一気に組み立てる
    const htmlString = displayHistory.map((h, index) => {
        const commentPart = (h.comment && h.comment.trim() !== "") ? ` - ${h.comment}` : "";
        return `
            <div class="history-item" style="display: flex; align-items: center; margin-bottom: 5px; width: 100%;">
                <input type="radio" name="history-radio" value="${index}" id="h${index}">
                <label for="h${index}" style="margin-left: 8px; flex-grow: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer;">
                    <strong>${h.date}</strong>
                    <span style="display: inline-block; max-width: 400px; overflow: hidden; text-overflow: ellipsis; vertical-align: bottom;">
                        ${commentPart}
                    </span>
                </label>
            </div>`;
    }).join('');

    // 画面に反映
    list.innerHTML = htmlString;
},

    // 取込処理 (ボタンから直接呼び出す)
    importSelected: () => {
        const selected = document.querySelector('input[name="history-radio"]:checked');
        if (!selected) {
            alert("履歴を選択してください");
            return;
        }

        const data = localStorage.getItem('searchHistory');
        const history = data ? JSON.parse(data) : [];
        const h = history[selected.value];

        if (!h) {
        console.log("❌ エラー: 指定されたインデックスの履歴データが存在しません。");
        currentLoadedHistoryResult = ""; // 安全のため空にする
        return;
    }

    // ★【ここが超重要！】
    // AI結果があればセットする。なければ「強制的に空文字（""）」にして、古いデータが残らないようにする！
    if (h.result && h.result.trim() !== "") {
        currentLoadedHistoryResult = h.result;
        console.log("この履歴のAI結果をセットしました。文字数:", h.result.length);
    } else {
        currentLoadedHistoryResult = ""; // ←これがないと、前の人の結果が残り続けます！
        console.log("この履歴にはAI結果が保存されていません。");
    }

        // 日付解析＆フォーム反映
        const matches = h.date.match(/(\d+)\/(\d+)\/(\d+)/);
        if (matches) {
            document.getElementById('year-input').value = matches[1];
            document.getElementById('month-input').value = matches[2];
            document.getElementById('day-input').value = matches[3];
            
            const commentInput = document.getElementById('comment-input');
            if (commentInput) {
                commentInput.value = h.comment || "";
            }

            // --- 追加：履歴データから性別を復元してラジオボタンに反映する ---
            const savedGender = h.gender; // ※もし保存時のキー名が違えば h.sex 等に変更してください
            if (savedGender) {
                const gVal = String(savedGender).trim();
                const isFemale = gVal.includes('女') || gVal.toLowerCase().includes('female') || gVal.toLowerCase() === 'f';
                const targetRadio = document.getElementById(isFemale ? 'female' : 'male');
                
                if (targetRadio) {
                    targetRadio.checked = true;
                    // アプリ側が変更を検知できるようにイベントを発火させる
                    targetRadio.dispatchEvent(new Event('change', { bubbles: true }));
                    targetRadio.dispatchEvent(new Event('input', { bubbles: true }));
                }
            }
            // ------------------------------------------------------------------

            if (typeof performCalculation === 'function') {
                performCalculation();
            }
        }

        // ==========================================
        // 個人鑑定のAI結果ボタンの表示・非表示コントロールのみ
        // ==========================================
        const actionArea = document.getElementById('history-action-area'); 

        if (h.result) {
            currentLoadedHistoryResult = h.result;
            if (actionArea) actionArea.style.display = 'block';
            console.log("✅ 個人鑑定のAI結果ボタンを表示しました。");
        } else {
            currentLoadedHistoryResult = "";
            if (actionArea) actionArea.style.display = 'none';
            console.log("🚫 この履歴には個人鑑定のAI結果がありません。");
        }
    }
};

function setEto(elementId, etoText) {
    const container = document.getElementById(elementId);
    if (!container) return;
    
    container.innerHTML = ''; 
    for (let char of etoText) {
        let span = document.createElement('span');
        span.innerText = char;
        container.appendChild(span);
    }
}

// 2支の判定表（位相法1）
const ishou1Map = {
    "子": {
        "丑": "支合", 
        "卯": "旺気刑", 
        "午": "冲動", 
        "未": "害", 
        "酉": "破"
    },
    "丑": {
        "子": "支合", 
        "辰": "破", 
        "午": "害", 
        "未": "冲動・庫気刑", 
        "戌": "庫気刑"
    },
    "寅": {
        "巳": "害・生貴刑", 
        "申": "冲動・生貴刑", 
        "亥": "支合"
    },
    "卯": {
        "子": "旺気刑", 
        "辰": "害", 
        "午": "破", 
        "酉": "冲動", 
        "戌": "支合"
    },
    "辰": {
        "丑": "破", 
        "卯": "害", 
        "辰": "自刑", 
        "酉": "支合", 
        "戌": "冲動"
    },
    "巳": {
        "寅": "害・生貴刑", 
        "申": "支合・生貴刑", 
        "亥": "冲動"
    },
    "午": {
        "子": "冲動", 
        "丑": "害", 
        "卯": "破", 
        "午": "自刑", 
        "未": "支合"
    },
    "未": {
        "子": "害", 
        "丑": "冲動・庫気刑", 
        "午": "支合", 
        "戌": "庫気刑・破"
    },
    "申": {
        "寅": "冲動・生貴刑", 
        "巳": "支合・生貴刑", 
        "亥": "害"
    },
    "酉": {
        "子": "破", 
        "卯": "冲動", 
        "辰": "支合", 
        "酉": "自刑", 
        "戌": "害"
    },
    "戌": {
        "丑": "庫気刑", 
        "卯": "支合", 
        "辰": "冲動", 
        "未": "庫気刑・破", 
        "酉": "害"
    },
    "亥": {
        "寅": "支合", 
        "巳": "冲動", 
        "申": "害", 
        "亥": "自刑"
    }
};

// 2. 位相法グループの定義（位相法2の表を整理） ★これが定義されているか要確認
const ishou2Groups = [
    { name: "申子辰", branches: ["申", "子", "辰"] },
    { name: "巳酉丑", branches: ["巳", "酉", "丑"] },
    { name: "寅午戌", branches: ["寅", "午", "戌"] },
    { name: "亥卯未", branches: ["亥", "卯", "未"] }
];

// ==========================================
// 2. 補助計算関数
// ==========================================
function calcTenchusatsu(index) {
    const group = Math.floor(index / 10);
    if (group === 0) return "戌亥";
    if (group === 1) return "申酉";
    if (group === 2) return "午未";
    if (group === 3) return "辰巳";
    if (group === 4) return "寅卯";
    return "子丑";
}

function getZoukanByDay(shi, day) {
    // 節入り日からの経過日数（day）に基づいた正確なルール
    const rules = {
        '寅': (day <= 7) ? '戊' : (day <= 14) ? '丙' : '甲',
        '卯': '乙',
        '辰': (day <= 9) ? '乙' : (day <= 12) ? '癸' : '戊',
        '巳': (day <= 5) ? '戊' : (day <= 14) ? '庚' : '丙',
        '午': (day <= 19) ? '己' : '丁',
        '未': (day <= 9) ? '丁' : (day <= 12) ? '乙' : '己',
        '申': (day <= 10) ? '戊' : (day <= 13) ? '壬' : '庚',
        '酉': '辛',
        '戌': (day <= 9) ? '辛' : (day <= 12) ? '丁' : '戊',
        '亥': (day <= 12) ? '甲' : '壬',
        '子': '癸',
        '丑': (day <= 9) ? '癸' : (day <= 12) ? '辛' : '己'
    };
    
    return rules[shi] || '甲';
}

function calcMiKyoMiJakuFull(nikkan, nenshi, gesshi, nishi, stars) {
    // --- 1. 星の分類とカウント ---
    const strongStars = ["天禄", "天南", "天将", "天禄星", "天南星", "天将星"];
    const weakStars = ["天報", "天印", "天極", "天馳", "天胡", "天報星", "天印星", "天庫星"];
    
    // stars は主星（3つ）の配列である前提
    const strongStarCount = stars.filter(s => strongStars.includes(s)).length;
    const weakStarCount = stars.filter(s => weakStars.includes(s)).length;

    // --- 2. 優先判定ロジック ---
    // 1. 身強判定（身強星が1つ以上あれば身強、2つ以上で最身強）
    if (strongStarCount >= 2) return "最身強";
    if (strongStarCount >= 1) return "身強";
    
    // 2. 身弱判定（身強星が0個であることが前提）
    // 全てが身弱の星ならば最身弱
    if (weakStarCount === stars.length) return "最身弱";
    // 身弱の星が2つ以上あれば身弱
    if (weakStarCount >= 2) return "身弱";

    // --- 3. 従来のスコア計算（優先判定に該当しなかった場合） ---
    const scoreMap = {
        '甲': {'寅':3, '卯':3, '亥':2, '辰':1, '未':1, '子':1},
        '乙': {'卯':3, '寅':3, '亥':2, '未':1, '辰':1, '子':1},
        '丙': {'巳':3, '午':3, '寅':2, '戌':1, '未':1, '卯':1},
        '丁': {'午':3, '巳':3, '寅':2, '未':1, '戌':1, '卯':1},
        '戊': {'辰':3, '戌':3, '丑':3, '未':3, '巳':2, '午':2},
        '己': {'丑':3, '未':3, '辰':3, '戌':3, '巳':2, '午':2},
        '庚': {'申':3, '酉':3, '巳':2, '丑':1, '辰':1, '戌':1},
        '辛': {'酉':3, '申':3, '巳':2, '丑':1, '辰':1, '戌':1},
        '壬': {'亥':3, '子':3, '申':2, '辰':1, '丑':1, '酉':1},
        '癸': {'子':3, '亥':3, '申':2, '辰':1, '丑':1, '酉':1}
    };
    
    let score = 0;
    if (scoreMap[nikkan]) {
        score += (scoreMap[nikkan][gesshi] || 0) * 2;
        score += (scoreMap[nikkan][nishi] || 0);
        score += (scoreMap[nikkan][nenshi] || 0);
    }

    // --- 4. スコアによる最終判定 ---
    if (score >= 7) return "身強";
    if (score >= 4) return "身中";
    return "身弱";
}

function renderDaiunTable(startAge, baseEto, isForward, nikkan, currentAge) {
    const tableBody = document.getElementById('daiun-table-body');
    if (!tableBody) return;

    // 1. 変数を用意して空文字で初期化
    let newRows = '';
    let currentIndex = KANTO_LIST.indexOf(baseEto);

    // 2. ループ処理（ここで1回だけ回す）
    for (let i = 0; i < 10; i++) {
        const rowStart = startAge + (i * 10);
        const rowEnd = rowStart + 9;
        const ageRange = `${rowStart}歳〜${rowEnd}歳`;
        const eto = KANTO_LIST[currentIndex];
        
        // --- 判定ロジック ---
        const isCurrent = (currentAge >= rowStart && currentAge <= rowEnd);
        const findJudai = (target) => window.JUDAI_IMAGE_TABLE?.find(r => r[nikkan] === target)?.star || "--";
        const findJuni = (target) => window.JUNI_IMAGE_TABLE?.find(r => r[nikkan] === target)?.star || "--";
        
        // クラスの判定
        const rowClass = isCurrent ? 'current-age-row' : '';
        
        // 3. 文字列として変数に追加
        newRows += `
            <tr class="${rowClass}">
                <td>${ageRange}</td>
                <td style="font-size:22px; font-weight:bold;">${eto}</td>
                <td style="font-size:20px;">${findJudai(eto[0])}</td>
                <td style="font-size:20px;">${findJuni(eto[1])}</td>
            </tr>`;
        
        currentIndex = (currentIndex + (isForward ? 1 : -1) + 60) % 60;
    }
    
    // 4. ループが終わった後に、一回だけ代入する
    tableBody.innerHTML = newRows;
}
// ==========================================
// 3. メイン計算ロジック（中央揃え・複数蔵干出力版）
// ==========================================
function performCalculation() {
    // 【ステップ①】いまローカルストレージに残っている「直前のデータ」を一時変数に回収！
    const oldData = localStorage.getItem('sanmeigaku_previous_meishiki');
    if (oldData) {
        try {
            tempPartnerData = JSON.parse(oldData);
        } catch (e) {
            console.error("退避データのパースに失敗しました:", e);
        }
    }

// AI鑑定結果を消去：
const aiBox = document.getElementById('ai-chat-messages');
if (aiBox) {
    aiBox.innerText = '';
    aiBox.innerHTML = '';
}
typeof currentLoadedHistoryResult !== 'undefined' && (currentLoadedHistoryResult = '');

    const y = parseInt(document.getElementById('year-input').value, 10);
    const m = parseInt(document.getElementById('month-input').value, 10);
    const d = parseInt(document.getElementById('day-input').value, 10);
    const commentInput = document.getElementById('comment-input').value;

    if (!isValidDate(y, m, d)) {
        alert("存在しない日付です。正しい日付を入力してください。");
        return; // 計算処理を中断
    }
    
    const targetDate = new Date(y, m - 1, d, 12, 0, 0);
    const baseDate = new Date(2026, 5, 2, 12, 0, 0);
    const diffDays = Math.round((targetDate.getTime() - baseDate.getTime()) / (1000 * 60 * 60 * 24));
    
    let dayIndex = (diffDays + 43) % 60;
    if (dayIndex < 0) dayIndex += 60;
    const dayEto = KANTO_LIST[dayIndex];

    // --- 年齢計算の修正版 ---
    const today = new Date(); // これだけで「今日の日付」が自動取得されます
    let age = today.getFullYear() - y;
    const mDiff = (today.getMonth() + 1) - m;
    if (mDiff < 0 || (mDiff === 0 && today.getDate() < d)) {
        age--;
    }
    
   
    // 1. まず節入り日のリストと、現在の月の節入り日を取得
    const setsuiriDays = (window.SETSUIRI_DATA && window.SETSUIRI_DATA[y]) ? window.SETSUIRI_DATA[y] : [5,4,5,5,5,6,7,7,8,8,7,7];
    const currentSetsuiri = setsuiriDays[m - 1]; // ここで定義！

    // 2. 定義した currentSetsuiri を使って判定する
    let sanmeiMonth = (d < currentSetsuiri) ? ((m === 1) ? 12 : m - 1) : m;
    let sanmeiYear = (m === 1 || (m === 2 && d < currentSetsuiri)) ? y - 1 : y;
    const yOff = (sanmeiYear - 4) % 60;
    const trueYearEto = KAN[yOff % 10] + SHI[yOff % 12];
    const mOff = (((sanmeiYear - 4) % 10 % 5) * 2 + 2 + (sanmeiMonth + 10) % 12) % 10;
    const mShi = (2 + (sanmeiMonth + 10) % 12) % 12;
    const trueMonthEto = KAN[mOff] + SHI[mShi];

        // 年干天中の計算
    const yearIndex = KANTO_LIST.indexOf(trueYearEto);
    const nenkanTenchuText = (yearIndex !== -1) ? calcTenchusatsu(yearIndex) : "--";

    // --- ここで全ての表示をまとめて更新 ---
    setEto('day-eto', dayEto);
    setEto('month-eto', trueMonthEto);
    setEto('year-eto', trueYearEto);
    setEto('tenchusatsu-text', calcTenchusatsu(dayIndex));
    setEto('nenkan-tenchu-text', nenkanTenchuText);
    
    // 基礎データの抽出は表示更新の後に行う
    const nikkan = dayEto[0], nishi = dayEto[1];
    const gesshi = trueMonthEto[1], nenshi = trueYearEto[1];
    const nenkan = trueYearEto[0], gekkan = trueMonthEto[0];

    // --- 【修正】蔵干計算のための正確な経過日数(dayDiff)の算出 ---
    let baseSetsuiriYear = y;
    let baseSetsuiriMonth = m;
    
    if (d < currentSetsuiri) {
        baseSetsuiriMonth = m - 1;
        if (baseSetsuiriMonth === 0) {
            baseSetsuiriMonth = 12;
            baseSetsuiriYear = y - 1;
        }
    }
    
    const baseSetsuiriDays = (window.SETSUIRI_DATA && window.SETSUIRI_DATA[baseSetsuiriYear]) 
        ? window.SETSUIRI_DATA[baseSetsuiriYear] 
        : [5,4,5,5,5,6,7,7,8,8,7,7];
    const baseSetsuiriDay = baseSetsuiriDays[baseSetsuiriMonth - 1];
    
    const baseSetsuiriDate = new Date(baseSetsuiriYear, baseSetsuiriMonth - 1, baseSetsuiriDay, 12, 0, 0);
    const birthDate = new Date(y, m - 1, d, 12, 0, 0);
    const dayDiff = Math.round((birthDate.getTime() - baseSetsuiriDate.getTime()) / (1000 * 60 * 60 * 24));

    const bValue = getZoukanByDay(nishi, dayDiff);
    const fValue = getZoukanByDay(nenshi, dayDiff);
    const iValue = getZoukanByDay(gesshi, dayDiff);

    // ----------------------------------------------------

    const findJuni = (target) => window.JUNI_IMAGE_TABLE?.find(r => r[nikkan] === target)?.star || "--";
    const findJudai = (target) => window.JUDAI_IMAGE_TABLE?.find(r => r[nikkan] === target)?.star || "--";


// --- 修正後 ---
// 星のリスト（例: [星1, 星2, 星3]）を定義している変数が既にあるはずです。
// それを fifth 引数として渡します。
const myStars = [findJuni(nenshi), findJuni(gesshi), findJuni(nishi)]; // ※お使いの変数名に合わせて調整してください

// --- 修正案: 確実に表示させるための出力処理 ---
const map = {
    'pos-a': calcMiKyoMiJakuFull(nikkan, nenshi, gesshi, nishi, myStars), // myStarsを忘れずに
    'pos-h': findJudai(nenkan), 
    'pos-g': findJuni(nenshi),
    'pos-b': findJudai(bValue), 
    'pos-c': findJuni(nishi),
    'pos-d': findJudai(gekkan), 
    'pos-e': findJuni(gesshi),
    'pos-f': findJudai(fValue), 
    'pos-i': findJudai(iValue)
};

for (const [id, val] of Object.entries(map)) {
    const el = document.getElementById(id);
    if (el) { 
        el.innerText = val; 
        // スタイルを上書きして見出しにならないようにする
        el.style.fontSize = "18px";
        el.style.fontWeight = "normal"; // 見出しにならないよう太字を解除
        el.style.whiteSpace = "nowrap";
        el.style.display = "inline-block"; // 要素として正しく表示
    }
}

    // 蔵干表示
    document.getElementById('day-zoukan').innerHTML = (ZOUKAN_ALL_MAP[nishi] || []).join('<br>');
    document.getElementById('month-zoukan').innerHTML = (ZOUKAN_ALL_MAP[gesshi] || []).join('<br>');
    document.getElementById('year-zoukan').innerHTML = (ZOUKAN_ALL_MAP[nenshi] || []).join('<br>');
    // 年齢を画面に表示
    document.getElementById('age-display').innerText = age + "歳";

    // 守護神判定ロジック
const shugoshinArea = document.getElementById('shugoshin-result');
const shugoshinContent = document.getElementById('shugoshin-content');
const shugoInfo = window.SHUGOSHIN_MASTER?.[nikkan]?.[gesshi];

if (shugoshinArea && shugoshinContent && shugoInfo) {
    const allCandidates = [nenkan, gekkan, nikkan, ...ZOUKAN_ALL_MAP[nenshi], ...ZOUKAN_ALL_MAP[gesshi], ...ZOUKAN_ALL_MAP[nishi]];
    
    const evaluate = (target) => {
        if (!target) return { match: false };
        const gogyoMap = { '木':'甲乙寅卯', '火':'丙丁午巳', '土':'戊己辰戌丑未', '金':'庚辛申酉', '水':'壬癸亥子' };
        const getG = (c) => { for(let k in gogyoMap) if(gogyoMap[k].includes(c)) return k; return null; };
        
        // 1. 完全一致
        if (allCandidates.includes(target)) return { match: true, type: 'direct', found: target };
        
        // 2. 五行一致（同じ五行を持つ命式内の干を探す）
        const targetG = (['木','火','土','金','水'].includes(target)) ? target : getG(target);
        const found = allCandidates.find(c => getG(c) === targetG);
        if (targetG && found) return { match: true, type: 'gogyo', found: found };
        
        return { match: false };
    };

    const formatShugoList = (list) => list.filter(Boolean).map((c, i) => `${c}(第${i+1})`).join('、');
    
    const check = (list, isShugo, rankOffset) => list.filter(Boolean).map((c, idx) => {
        const res = evaluate(c);
        if (!res.match) return null;
        
        const displayGod = res.found; 
        const isDiff = (c !== res.found); // 本来と違う干が見つかったか
        
        // 守護神は干(displayGod)、忌神は元の文字(c)を表示
        const text = isShugo ? displayGod : c;
        return `${text}${(isShugo && isDiff) ? '※' : ''}`;
    }).filter(Boolean);

    // 呼び出し
    // 1. 守護神・忌神の計算
    const sResults = check([shugoInfo.p1, shugoInfo.p2, shugoInfo.p3], true, 0);
    const iResults = check([shugoInfo.i1, shugoInfo.i2], false, 0);

// ==========================================
    // 1. 新機能：要調和 ＆ 偏りの判定
    // ==========================================
    const gogyoMap = { '木':'甲乙寅卯', '火':'丙丁午巳', '土':'戊己辰戌丑未', '金':'庚辛申酉', '水':'壬癸亥子' };
    const getG = (c) => { for(let k in gogyoMap) if(gogyoMap[k].includes(c)) return k; return null; };

    let yochouwaMsg = "";
    const safeNikkanForGogyo = typeof nikkan !== 'undefined' ? nikkan : (typeof dayEto !== 'undefined' ? dayEto : "");
    const safeGetsujiForGogyo = typeof gesshi !== 'undefined' ? gesshi : "";
    
    const nikkanGogyo = getG(safeNikkanForGogyo);
    const getsujiGogyo = getG(safeGetsujiForGogyo);

    if (nikkanGogyo && getsujiGogyo) {
        if (nikkanGogyo === "火" && getsujiGogyo === "火") {
            yochouwaMsg = "火性要調和";
        } else if (nikkanGogyo === "水" && getsujiGogyo === "水") {
            yochouwaMsg = "水性要調和";
        }
    }

    let katayoriMsg = "";
    const targetChars = [
        typeof nenkan !== 'undefined' ? nenkan : null,
        typeof gekkan !== 'undefined' ? gekkan : null,
        safeNikkanForGogyo,
        typeof nenshi !== 'undefined' ? nenshi : null,
        safeGetsujiForGogyo,
        typeof nishi !== 'undefined' ? nishi : null
    ].filter(Boolean);

    const gogyoCounts = { "木": 0, "火": 0, "土": 0, "金": 0, "水": 0 };
    targetChars.forEach(char => {
        const g = getG(char);
        if (g && gogyoCounts[g] !== undefined) {
            gogyoCounts[g]++;
        }
    });

    let katayoriList = [];
    for (const [gogyo, count] of Object.entries(gogyoCounts)) {
        if (count >= 3) {
            katayoriList.push(`${gogyo}性偏り`);
        }
    }
    if (katayoriList.length > 0) {
        katayoriMsg = katayoriList.join(" / ");
    }

    let extraGogyoHtml = "";
    if (yochouwaMsg || katayoriMsg) {
        extraGogyoHtml = `<div style="margin-top: 6px; font-size: 0.9em; font-family: '游ゴシック', 'Yu Gothic', sans-serif; font-weight: 600; color: #333;">`;
        if (yochouwaMsg) extraGogyoHtml += `<div>${yochouwaMsg}</div>`;
        if (katayoriMsg) extraGogyoHtml += `<div>${katayoriMsg}</div>`;
        extraGogyoHtml += `</div>`;
    }

    // ==========================================
    // 2. 干合の配列作成
    // ==========================================
    const safeNikkan = safeNikkanForGogyo;
    const nenkanChar = typeof nenkan === 'string' && nenkan.length > 0 ? nenkan.charAt(0) : "";
    const gekkanChar = typeof gekkan === 'string' && gekkan.length > 0 ? gekkan.charAt(0) : "";
    const nikkanChar = typeof safeNikkan === 'string' && safeNikkan.length > 0 ? safeNikkan.charAt(0) : "";
    
    let kangoResultMsgs = [];
    if (typeof checkAllKango === 'function') {
        const kangoResults = checkAllKango(nenkan, gekkan, nikkan);
        kangoResults.forEach(item => {
            kangoResultMsgs.push(`${item.pairName}（${item.between}）`);
        });
    }

    // ==========================================
    // 3. 守護神・忌神の帝王・透干 厳密判定（切り分け・フォールバック版）
    // ==========================================
    let shugoTeiou = false;
    let kijiTeiou = false;
    let shugoToukan = false;
    let kijiToukan = false;

    if (shugoInfo) {
        const gogyoAllMap = {
    '甲': '木', '乙': '木', '寅': '木', '卯': '木', '木': '木',
    '丙': '火', '丁': '火', '巳': '火', '午': '火', '火': '火',
    '戊': '土', '己': '土', '辰': '土', '戌': '土', '丑': '土', '未': '土', '土': '土',
    '庚': '金', '辛': '金', '申': '金', '酉': '金', '金': '金',
    '壬': '水', '癸': '水', '亥': '水', '子': '水', '水': '水'
};

const getGogyoSafe = (char) => {
    if (!char) return null;
    return gogyoAllMap[char] || null;
};

        const safeYearEto = typeof trueYearEto === 'string' ? trueYearEto : '';
        const safeMonthEto = typeof trueMonthEto === 'string' ? trueMonthEto : '';
        const safeDayEto = typeof dayEto === 'string' ? dayEto : '';

        const pillarData = [
            {
                key: '年',
                kan: safeYearEto.charAt(0) || nenkanChar || '',
                shi: safeYearEto.slice(-1) || (typeof nenshi !== 'undefined' ? nenshi : '')
            },
            {
                key: '月',
                kan: safeMonthEto.charAt(0) || gekkanChar || '',
                shi: safeMonthEto.slice(-1) || (typeof gesshi !== 'undefined' ? gesshi : '')
            },
            {
                key: '日',
                kan: safeDayEto.charAt(0) || nikkanChar || '',
                shi: safeDayEto.slice(-1) || (typeof nishi !== 'undefined' ? nishi : '')
            }
        ];

        const matchesGod = (pillarKan, targetGod) => {
            if (!pillarKan || !targetGod) return false;
            if (pillarKan === targetGod) return true;
            const kanG = getGogyoSafe(pillarKan);
            const targetG = getGogyoSafe(targetGod) || targetGod;
            return Boolean(kanG && targetG && kanG === targetG);
        };

        const evaluateGodAllPillars = (targetGods, isKiji = false) => {
            const gods = (Array.isArray(targetGods) ? targetGods : [targetGods]).filter(Boolean);
            let hasToukan = false;
            let hasTeiou = false;
            const details = [];

            // 五行ごとの帝旺支（木=卯、火=午、金=酉、水=子 ※土は流派・別ルールで扱うため除外）
            const teiouBranchByGogyo = {
                '木': '卯',
                '火': '午',
                '金': '酉',
                '水': '子'
            };
            const allBranches = pillarData.map(p => p.shi).filter(Boolean);

            for (const targetGod of gods) {
                const targetGogyo = getGogyoSafe(targetGod) || targetGod;
                const requiredTeiouBranch = teiouBranchByGogyo[targetGogyo] || null;

                for (const p of pillarData) {
                    if (!matchesGod(p.kan, targetGod)) continue;

                    hasToukan = true;

                    const kanGogyo = getGogyoSafe(p.kan);
                    const shiGogyo = getGogyoSafe(p.shi);
                    const hasMatchingTeiouBranch = Boolean(
                        requiredTeiouBranch && allBranches.includes(requiredTeiouBranch)
                    );
                    const isBogo = isKiji && (p.kan === '戊' && p.shi === '午');

                    details.push({
                        targetGod,
                        targetGogyo,
                        requiredTeiouBranch,
                        pillar: p.key,
                        kan: p.kan,
                        shi: p.shi,
                        kanGogyo,
                        shiGogyo,
                        hasMatchingTeiouBranch,
                        isBogo
                    });

                    // 透干している状態で、該当五行の帝旺支が地支にある（または忌神の戊午）なら帝王
                    if (hasMatchingTeiouBranch || isBogo) {
                        hasTeiou = true;
                    }
                }
            }

            return { toukan: hasToukan, teiou: hasTeiou, details };
        };

        const i1Eval = evaluateGodAllPillars(shugoInfo.i1, true);
        const i2Eval = evaluateGodAllPillars(shugoInfo.i2, true);
        const p1Eval = evaluateGodAllPillars(shugoInfo.p1, false);

console.log('【柱の中身】', JSON.stringify(pillarData), 'i1Details:', JSON.stringify(i1Eval.details));

        console.log('【帝王/透干デバッグ詳細】', {
            pillarData,
            i1Eval,
            i2Eval,
            p1Eval
        });

        // --- 忌神側の判定（最優先） ---
        if (i1Eval.teiou || i2Eval.teiou) {
            kijiTeiou = true;
        } else if (i1Eval.toukan || i2Eval.toukan) {
            kijiToukan = true;
        }

        // --- 守護神側の判定 ---
        if (!kijiTeiou && !kijiToukan) {
            if (p1Eval.teiou) {
                shugoTeiou = true;
            } else if (p1Eval.toukan) {
                shugoToukan = true;
            }
        }
    }

    // ==========================================
    // 4. 中殺データの取得 ＆ 異常干支の判定リスト
    // ==========================================
    // グローバル（window）にも保持させて、後天運など他の処理からも参照できるようにする
    window.chusatsuData = typeof getKanseiData === 'function' ? getKanseiData(trueYearEto, trueMonthEto, dayEto) : {};
    const chusatsuData = window.chusatsuData;
    
    let chusatsuMsgs = [];
    if (chusatsuData.isNenChu) chusatsuMsgs.push("生年中殺");
    if (chusatsuData.isGetsuChu) chusatsuMsgs.push("生月中殺");
    if (chusatsuData.isNichiChu) chusatsuMsgs.push("生日中殺");
    if (chusatsuData.isNishu) chusatsuMsgs.push("宿命二中殺");
    if (chusatsuData.isGokan) chusatsuMsgs.push("互換中殺");
    if (chusatsuData.isNichiza) chusatsuMsgs.push("日座中殺");
    if (chusatsuData.isZen) chusatsuMsgs.push("全中殺");

        const currentIjoList = ['甲午', '丁亥', '戊子', '己亥', '辛巳', '壬午', '癸巳'];

    const safeYearEto = typeof trueYearEto !== 'undefined' ? trueYearEto : (typeof nenkan !== 'undefined' ? nenkan : "");
    const safeMonthEto = typeof trueMonthEto !== 'undefined' ? trueMonthEto : (typeof gekkan !== 'undefined' ? gekkan : "");
    const safeDayEto = typeof dayEto !== 'undefined' ? dayEto : "";

    let matchedIjoPillars = [];
    if (safeYearEto && currentIjoList.includes(safeYearEto)) matchedIjoPillars.push('年');
    if (safeMonthEto && currentIjoList.includes(safeMonthEto)) matchedIjoPillars.push('月');
    if (safeDayEto && currentIjoList.includes(safeDayEto)) matchedIjoPillars.push('日');

    if (chusatsuData.ijoCount > 0 || matchedIjoPillars.length > 0) {
        const pillarsToDisplay = (chusatsuData.matchedPillars && chusatsuData.matchedPillars.length > 0) 
            ? chusatsuData.matchedPillars 
            : matchedIjoPillars;

        if (pillarsToDisplay.length > 0) {
            chusatsuMsgs.push(`異常干支（${pillarsToDisplay.join('・')}）`);
        } else {
            const count = chusatsuData.ijoCount || matchedIjoPillars.length;
            chusatsuMsgs.push(`異常干支(${count}個)`);
        }
    }

    if (chusatsuMsgs.length === 0) {
        if (typeof isGetsuChu !== 'undefined' && isGetsuChu) chusatsuMsgs.push("生月中殺");
        if (typeof isNenChu !== 'undefined' && isNenChu) chusatsuMsgs.push("生年中殺");
        if (typeof isNichiChu !== 'undefined' && isNichiChu) chusatsuMsgs.push("生日中殺");
    }

    // ==========================================
    // 5. 位法（破［巳と申］を完璧に統合・整形）
    // ==========================================
    let ishouhouArr = [];
    if (typeof calculateIshouhou === 'function') {
        const base = calculateIshouhou(trueYearEto, trueMonthEto, dayEto);
        if (Array.isArray(base)) ishouhouArr = [...base];
    }

    const getShiChar = (val) => {
        if (!val || typeof val !== 'string') return '';
        return val.charAt(val.length - 1);
    };

    const sNen = getShiChar(typeof nenshi !== 'undefined' ? nenshi : safeYearEto);
    const sGetsu = getShiChar(typeof gesshi !== 'undefined' ? gesshi : safeMonthEto);
    const sNichi = getShiChar(typeof nishi !== 'undefined' ? nishi : safeDayEto);

    const pairsToCheck = [
        { name: '（年・月）', s1: sNen, s2: sGetsu },
        { name: '（月・日）', s1: sGetsu, s2: sNichi },
        { name: '（年・日）', s1: sNen, s2: sNichi }
    ];

    if (typeof ishou1Map !== 'undefined') {
        pairsToCheck.forEach(pair => {
            if (pair.s1 && pair.s2) {
                let relationStr = ishou1Map[pair.s1]?.[pair.s2] || "";
                
                // 巳と申の場合は「破」を確実に付与
                const isMiAndShin = (pair.s1 === '巳' && pair.s2 === '申') || (pair.s1 === '申' && pair.s2 === '巳');
                if (isMiAndShin) {
                    if (!relationStr.includes('破')) {
                        relationStr = relationStr ? `${relationStr}・破` : '破';
                    }
                }

                if (relationStr) {
                    // すでに同じ括弧（例: （月・日））の要素がishouhouArrにあれば、そこに「・破」などを綺麗に結合して上書きする
                    const targetIndex = ishouhouArr.findIndex(i => i.includes(pair.name));
                    if (targetIndex !== -1) {
                        // 既存の要素から関係性部分（例: 支合・生貴刑）と括弧部分を分解、あるいはrelationStrで置き換え/マージ
                        if (!ishouhouArr[targetIndex].includes(relationStr)) {
                            // もし既存の文字列に破がなくて relationStr にある場合は relationStr に更新
                            ishouhouArr[targetIndex] = `${relationStr}${pair.name}`;
                        }
                    } else {
                        ishouhouArr.push(`${relationStr}${pair.name}`);
                    }
                }
            }
        });
    }

    // ==========================================
    // 6. 表示の更新
    // ==========================================
    shugoshinContent.innerHTML = `
    <div style="font-size: 18px; font-family: '游明朝', 'Yu Mincho', serif;">
        <span style="font-family: '游明朝', 'Yu Mincho', serif;">守護神：</span>
        <span style="font-family: '游ゴシック', 'Yu Gothic', sans-serif; font-weight: 600;">${formatShugoList([shugoInfo.p1, shugoInfo.p2, shugoInfo.p3])}</span><br>
        
        <span style="font-family: '游明朝', 'Yu Mincho', serif;">忌神：</span>
        <span style="font-family: '游ゴシック', 'Yu Gothic', sans-serif; font-weight: 600;">${formatShugoList([shugoInfo.i1, shugoInfo.i2])}</span>
        
        ${extraGogyoHtml}
        
        <hr style="width: 80%; margin: 10px auto 10px 0; border: 0; border-top: 1px solid #ccc;">
        
        <span style="font-family: '游明朝', 'Yu Mincho', serif;">命式内守護神：</span>
        <span style="font-family: '游ゴシック', 'Yu Gothic', sans-serif; font-weight: 600;">${sResults.length > 0 ? sResults.join('、') : 'なし'}</span><br>
        
        <span style="font-family: '游明朝', 'Yu Mincho', serif;">命式内忌神：</span>
        <span style="font-family: '游ゴシック', 'Yu Gothic', sans-serif; font-weight: 600;">${iResults.length > 0 ? iResults.join('、') : 'なし'}</span>
        
        <div style="margin-top: 6px; font-size: 0.9em; font-family: '游ゴシック', 'Yu Gothic', sans-serif; font-weight: 600; color: #333;">
            ${shugoTeiou ? '<div>守護神帝王</div>' : ''}
            ${kijiTeiou ? '<div>忌神帝王</div>' : ''}
            ${shugoToukan ? '<div>守護神透干</div>' : ''}
            ${kijiToukan ? '<div>忌神透干</div>' : ''}
        </div>
        
        <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #ccc;">
            <span style="font-family: '游明朝', 'Yu Mincho', serif;">中殺：</span>
            <span style="font-family: '游ゴシック', 'Yu Gothic', sans-serif; font-weight: 600;">${chusatsuMsgs.length > 0 ? chusatsuMsgs.join('、') : 'なし'}</span><br>
            
            <span style="font-family: '游明朝', 'Yu Mincho', serif;">干合：</span>
            <span style="font-family: '游ゴシック', 'Yu Gothic', sans-serif; font-weight: 600;">${kangoResultMsgs.length > 0 ? kangoResultMsgs.join('、') : 'なし'}</span><br>
            
            <span style="font-family: '游明朝', 'Yu Mincho', serif;">位相法：</span><br>
            <span style="font-family: '游ゴシック', 'Yu Gothic', sans-serif; font-weight: 600;">&nbsp;&nbsp;${ishouhouArr.length > 0 ? ishouhouArr.join('<br>&nbsp;&nbsp;') : 'なし'}</span>
        </div>
    </div>`;
    shugoshinArea.style.display = 'block';
    

    // 大運計算
    function getAccurateSetsuiriDateFromMaster(year, month) {
        if (year >= 1800 && typeof SEKKI_MASTER !== 'undefined' && SEKKI_MASTER[year]) {
            const setsukiName = SETSUKI_NAMES[(month - 1 + 12) % 12];
            const dateStr = SEKKI_MASTER[year][setsukiName];
            if (dateStr) {
                return new Date(dateStr);
            }
        }
        return null;
    }

    // --- 2. 大運計算のメイン処理 ---
    const isMale = document.getElementById('male')?.checked || false;
    const isForward = (isMale === (yearIndex % 2 === 0));
    const daiunBirthDate = new Date(y, m - 1, d, 12, 0, 0);

    // お手元と同じように let で宣言
    let targetSetsuiriDate;

    // ① まず 1800年以降であれば SEKKI_MASTER からの取得を試みる
    if (isForward) {
        if (d < currentSetsuiri) {
            targetSetsuiriDate = getAccurateSetsuiriDateFromMaster(y, m);
        } else {
            let nextY = y, nextM = m;
            if (nextM === 12) { nextY += 1; nextM = 1; } else { nextM += 1; }
            targetSetsuiriDate = getAccurateSetsuiriDateFromMaster(nextY, nextM);
        }
    } else {
        if (d >= currentSetsuiri) {
            targetSetsuiriDate = getAccurateSetsuiriDateFromMaster(y, m);
        } else {
            let prevY = y, prevM = m;
            if (prevM === 1) { prevY -= 1; prevM = 12; } else { prevM -= 1; }
            targetSetsuiriDate = getAccurateSetsuiriDateFromMaster(prevY, prevM);
        }
    }

    // ② もしマスターから取得できなかった場合（1800年未満、またはデータがない場合）は、従来の計算を入れる
    if (!targetSetsuiriDate) {
        if (isForward) {
            if (d < currentSetsuiri) {
                targetSetsuiriDate = new Date(y, m - 1, currentSetsuiri, 12, 0, 0);
            } else {
                let nextY = y, nextM = m;
                if (nextM === 12) { nextY += 1; nextM = 1; } else { nextM += 1; }
                const nextSetsuiriDay = setsuiriDays[(nextM - 1) % 12];
                targetSetsuiriDate = new Date(nextY, nextM - 1, nextSetsuiriDay, 12, 0, 0);
            }
        } else {
            if (d >= currentSetsuiri) {
                targetSetsuiriDate = new Date(y, m - 1, currentSetsuiri, 12, 0, 0);
            } else {
                let prevY = y, prevM = m;
                if (prevM === 1) { prevY -= 1; prevM = 12; } else { prevM -= 1; }
                const prevSetsuiriDay = setsuiriDays[(prevM - 1) % 12];
                targetSetsuiriDate = new Date(prevY, prevM - 1, prevSetsuiriDay, 12, 0, 0);
            }
        }
    }

    // --- 3. 日数・歳運数の算出 ---
    const diffTime = Math.abs(targetSetsuiriDate - daiunBirthDate);
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    const kiunDays = diffDays;
    const daiunNen = Math.max(0, Math.ceil(kiunDays / 3));


    // --- 4. 結果の出力 ---
    renderDaiunTable(daiunNen, KANTO_LIST[(KANTO_LIST.indexOf(trueMonthEto) + (isForward ? 1 : -1) + 60) % 60], isForward, nikkan, age);
    document.getElementById('result-area').style.display = 'block';

    showDiagnosis(map);

    // --- 4. 結果の出力 ---
    renderDaiunTable(daiunNen, KANTO_LIST[(KANTO_LIST.indexOf(trueMonthEto) + (isForward ? 1 : -1) + 60) % 60], isForward, nikkan, age);
    
    // ★【追加】後天運の計算でも正確に使えるようにグローバル変数に保存しておく
    window.currentDaiunNen = daiunNen;
    window.currentIsForward = isForward;
    window.currentBaseMonthEto = trueMonthEto; // または月干支の情報

    document.getElementById('result-area').style.display = 'block';

    // 【ステップ②】今回新しく計算された最新データを、ローカルストレージに新しく書き込む
    const newData = collectCurrentMeishikiData();
    if (newData && newData.birthDate) {
        localStorage.setItem('sanmeigaku_previous_meishiki', JSON.stringify(newData));
    }
}

// === 計算・描画完了後に命式の位置までスクロールする ===
    // 命式エリア（例: 'result-area'）または、その少し上の要素を取得
    const targetElement = document.getElementById('result-area') || document.querySelector('.result-section');
    
    if (targetElement) {
        // 要素の位置を計算し、少し上に余裕（パディング）を持たせてスクロール
        const elementRect = targetElement.getBoundingClientRect();
        const absoluteElementTop = elementRect.top + window.pageYOffset;
        const offset = 20; // 履歴取込ボタンとの間に少し隙間を空ける調整値（px）

        window.scrollTo({
            top: absoluteElementTop - offset,
            behavior: 'smooth' // スムーズにスクロールさせたい場合は 'smooth'、一瞬で移動させたい場合は 'auto'
        });
    }
}

const shareBtn = document.getElementById('share-or-copy-btn');

if (shareBtn) {
    shareBtn.style.display = 'inline-block';

    shareBtn.onclick = async () => {
        try {
            // 1. 各パーツを取得
            const meishikiArea = document.getElementById('result-area'); 
            const daiunArea = document.getElementById('daiun-table-body')?.closest('table') || document.getElementById('daiun-container'); 
            
            // --- AI結果の取得 ---
            let aiResultContainer = document.getElementById('ai-chat-messages');
            let aiTextContent = "";

            if (aiResultContainer && aiResultContainer.innerText.trim() !== "") {
                aiTextContent = aiResultContainer.innerText.trim();
            } else if (typeof currentLoadedHistoryResult !== 'undefined' && currentLoadedHistoryResult) {
                aiTextContent = currentLoadedHistoryResult;
                if (aiResultContainer) {
                    aiResultContainer.innerText = aiTextContent;
                }
            }

            if (!meishikiArea) {
                alert("保存するデータが見つかりません。");
                return;
            }

            // ★シンプル＆確実：テキストさえあれば有りとみなす
            const hasAiResult = (aiTextContent.trim() !== "");

            // --- 2. キャプチャ専用の一時的な親ボックス作成（幅を厳格に 590px に固定） ---
            const wrapper = document.createElement('div');
            wrapper.style.position = 'absolute';
            wrapper.style.left = '-9999px';
            wrapper.style.top = '0';
            wrapper.style.width = '590px';
            wrapper.style.maxWidth = '590px';
            wrapper.style.boxSizing = 'border-box';
            wrapper.style.backgroundColor = '#fcfbf9';
            wrapper.style.padding = '20px';
            wrapper.style.fontFamily = window.getComputedStyle(meishikiArea).fontFamily;
            wrapper.style.overflow = 'hidden'; // はみ出し防止

            // --- 年齢・日付・性別・コメントの安全取得 ---
            const cYear = document.getElementById('year-input')?.value || "xxxx";
            const cMonth = document.getElementById('month-input')?.value || "xx";
            const cDay = document.getElementById('day-input')?.value || "xx";
            
            // ★年齢の自動算出（または既存変数からのフォールバック）
            let cAge = "";
            if (typeof age !== 'undefined' && age) {
                cAge = age;
            } else if (cYear !== "xxxx") {
                const birthY = parseInt(cYear, 10);
                const birthM = parseInt(cMonth, 10) || 1;
                const birthD = parseInt(cDay, 10) || 1;
                const today = new Date();
                let calcAge = today.getFullYear() - birthY;
                const mDiff = today.getMonth() + 1 - birthM;
                if (mDiff < 0 || (mDiff === 0 && today.getDate() < birthD)) {
                    calcAge--;
                }
                cAge = calcAge >= 0 ? calcAge : "";
            }

            const cCommentEl = document.getElementById('comment-input');
            const cComment = cCommentEl ? cCommentEl.value : "";
            
            const rawGender = document.querySelector('input[name="gender"]:checked')?.value || "";
            const displayGender = (rawGender === 'female' || rawGender.includes('女') || rawGender === 'f') ? '女性' : '男性';

            // --- ヘッダー作成 ---
            const infoHeader = document.createElement('div');
            infoHeader.style.cssText = "margin-bottom:20px; border-bottom:2px solid #333; padding-bottom:10px; box-sizing:border-box; width:100%;";
            infoHeader.innerHTML = `
                <div style="font-weight:bold; font-size:20px; margin-bottom:8px; word-break:break-all;">
                    ${cYear}/${cMonth}/${cDay}生${cComment ? `（${cComment}）` : ''}
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; font-size:15px; font-weight:bold;">
                    <div>性別:${displayGender}${cAge !== "" ? ' / 年齢:' + cAge + '歳' : ''}</div>
                    <div style="font-size:13px; color:#555;">作成日:${new Date().toLocaleDateString()}</div>
                </div>
            `;
            wrapper.appendChild(infoHeader);

            // --- パーツ追加（幅が親を突き破らないよう調整） ---
            const cloneMeishiki = meishikiArea.cloneNode(true);
            cloneMeishiki.style.width = '100%';
            cloneMeishiki.style.boxSizing = 'border-box';
            wrapper.appendChild(cloneMeishiki);
            
            if (daiunArea) {
                const cloneDaiun = daiunArea.cloneNode(true);
                cloneDaiun.style.marginTop = '15px';
                cloneDaiun.style.width = '100%';
                cloneDaiun.style.boxSizing = 'border-box';
                wrapper.appendChild(cloneDaiun);
            }

            if (hasAiResult) {
                let cloneAi;
                if (aiResultContainer && aiResultContainer.innerHTML.trim() !== "") {
                    cloneAi = aiResultContainer.cloneNode(true);
                } else {
                    cloneAi = document.createElement('div');
                    cloneAi.innerText = aiTextContent;
                }
                
                cloneAi.style.marginTop = '15px';
                cloneAi.style.width = '100%';
                cloneAi.style.boxSizing = 'border-box';
                cloneAi.style.display = 'block';
                cloneAi.style.visibility = 'visible';
                cloneAi.style.opacity = '1';
                cloneAi.style.whiteSpace = 'pre-wrap';
                cloneAi.style.fontSize = '18px';
                cloneAi.style.lineHeight = '1.7';
                cloneAi.style.color = '#333';
                cloneAi.style.backgroundColor = '#fff';
                cloneAi.style.padding = '12px';
                cloneAi.style.borderRadius = '6px';
                cloneAi.style.border = '1px solid #ddd';

                wrapper.appendChild(cloneAi);
            }

            document.body.appendChild(wrapper);

            // --- 4. html2canvas で画像化（完全固定幅） ---
            const canvas = await html2canvas(wrapper, {
                scale: 2,
                useCORS: true,
                backgroundColor: "#fcfbf9",
                width: 590,
                windowWidth: 590
            });

            document.body.removeChild(wrapper);

            // --- 5. ファイル名生成 & ダウンロード ---
            const imageURL = canvas.toDataURL('image/jpeg', 0.95);
            const link = document.createElement('a');
            
            const fileDateStr = `${cYear}_${cMonth}_${cDay}`;
            let fileName = "";
            if (cComment && cComment.trim().length > 0) {
                const cleanComment = cComment.replace(/[\/\-\:\*\?\"\<\>\|]/g, '_');
                fileName = `鑑定_${fileDateStr}_${cleanComment.substring(0, 10)}.jpg`;
            } else {
                fileName = `鑑定_${fileDateStr}.jpg`;
            }

            link.href = imageURL;
            link.download = fileName;
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

        } catch (error) {
            console.error("画像の保存に失敗しました:", error);
            alert("画像の保存に失敗しました。");
        }
    };
}

// ==========================================
// 4. 初期化イベント (全てここに統合)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    
    // --- 0. 初回読み込み時の表示 ---
    if (typeof HistoryModule !== 'undefined' && HistoryModule.render) {
        HistoryModule.render();
    }

    // --- 1. 計算ボタンのイベント設定 ---
    const calcBtn = document.getElementById('calc-btn');
    if (calcBtn) {
        const newCalcBtn = calcBtn.cloneNode(true);
        calcBtn.parentNode.replaceChild(newCalcBtn, calcBtn);

        newCalcBtn.addEventListener('click', () => {
            if (typeof currentLoadedHistoryResult !== 'undefined') {
                currentLoadedHistoryResult = ""; 
            }
            if (typeof performCalculation === 'function') {
                performCalculation(); // 計算実行
            }

            const y = document.getElementById('year-input')?.value || "";
            const m = document.getElementById('month-input')?.value || "";
            const d = document.getElementById('day-input')?.value || "";
            const comment = document.getElementById('comment-input')?.value || "";
            const title = (comment && comment.trim() !== "") ? comment.trim() : "";

            if (y && m && d) {
                const genderRadio = document.querySelector('input[name="gender"]:checked');
                const currentGender = genderRadio ? genderRadio.value : 'male';
                const aiResultToSave = "";
                
                if (typeof HistoryModule !== 'undefined' && HistoryModule.save) {
                    HistoryModule.save(`${y}/${m}/${d}`, title, aiResultToSave, currentGender);
                    HistoryModule.render();
                }
            }
        });
    }

    // --- 2. 後天運算出ボタンとモーダルの設定 ---
    const calcKoutenBtn = document.getElementById('calc-kouten-btn');
    const koutenModal = document.getElementById('kouten-modal');
    const koutenCloseBtn = document.getElementById('kouten-close-btn');

    const kanshiList = [
        "甲子","乙丑","丙寅","丁卯","戊辰","己巳","庚午","辛未","壬申","癸酉",
        "甲戌","乙亥","丙子","丁丑","戊寅","己卯","庚辰","辛巳","壬午","癸未",
        "甲申","乙酉","丙戌","丁亥","戊子","己丑","庚寅","辛卯","壬辰","癸巳",
        "甲午","乙未","丙申","丁酉","戊戌","己亥","庚子","辛丑","壬寅","癸卯",
        "甲辰","乙巳","丙午","丁未","戊申","己酉","庚戌","辛亥","壬子","癸丑",
        "甲寅","乙卯","丙辰","丁巳","戊午","己未","庚申","辛酉","壬戌","癸亥"
    ];

    function getYearKanshi(targetYear) {
        const baseYear = 2026;
        const baseIndex = 42; 
        let diff = targetYear - baseYear;
        let index = (baseIndex + (diff % 60)) % 60;
        if (index < 0) index += 60;
        return kanshiList[index];
    }

    if (calcKoutenBtn) {
        calcKoutenBtn.onclick = () => {
            const ageInput = document.getElementById('kouten-age-input').value;
            const isManAge = document.getElementById('kouten-man-checkbox').checked;

            if (!ageInput || isNaN(ageInput)) {
                alert("年齢を入力してください。");
                return;
            }
            const targetAge = parseInt(ageInput, 10);

            const birthY = parseInt(document.getElementById('year-input')?.value, 10);
            if (!birthY) {
                alert("先に基本の生年月日を入力してください。");
                return;
            }

            // 1. 正しい西暦の算出（満年齢オフなら +1）
            let targetYear = birthY + targetAge;
            if (!isManAge) {
                targetYear += 1; 
            }

            const targetNenun = getYearKanshi(targetYear);

            // 2. performCalculationで保存した正確な起運数（daiunNen）と順逆行をグローバルから取得
            const daiunStartAge = typeof window.currentDaiunNen !== 'undefined' ? window.currentDaiunNen : 1; 
            const isForward = typeof window.currentIsForward !== 'undefined' ? window.currentIsForward : true;
            
            const safeMonthEto = typeof trueMonthEto !== 'undefined' ? trueMonthEto : (window.currentBaseMonthEto || "甲子");
            const firstDaiunEto = KANTO_LIST[(KANTO_LIST.indexOf(safeMonthEto) + (isForward ? 1 : -1) + 60) % 60];
            
            let currentIndex = KANTO_LIST.indexOf(firstDaiunEto);
            let targetDaiun = firstDaiunEto; // 初期値

            for (let i = 0; i < 15; i++) {
                const rowStart = daiunStartAge + (i * 10);
                const rowEnd = rowStart + 9;
                
                if (targetAge >= rowStart && targetAge <= rowEnd) {
                    targetDaiun = KANTO_LIST[currentIndex];
                    break;
                }
                
                currentIndex = (currentIndex + (isForward ? 1 : -1) + 60) % 60;
            }

            // --- ★ ここに配置するのが最も安全で確実です！ ---

            // 1. 年・月・日の支を安全に取得
            const yearText = document.getElementById('year-eto')?.textContent || "";
            const monthText = document.getElementById('month-eto')?.textContent || "";
            const dayText = document.getElementById('day-eto')?.textContent || "";

            const nenshi = yearText.slice(-1);
            const gesshi = monthText.slice(-1);
            const nishi = dayText.slice(-1);
            // 2. 大運・年運の「支」を安全に抽出する
            const dShi = targetDaiun ? targetDaiun.charAt(1) : "";
            const nShi = typeof targetNenun !== 'undefined' && targetNenun ? targetNenun.charAt(1) : "";

            // 3. 後天運の位相法をここで計算
            const koutenIshouhouList = calculateKoutenIshouhou(
                nenshi,    // 年の支
                gesshi,    // 月の支
                nishi,     // 日の支
                dShi,      // 大運の支
                nShi       // 年運の支
            );

            // --- 中殺・干合判定 ---
            const safeNikkan = typeof nikkan !== 'undefined' ? nikkan : (typeof dayEto !== 'undefined' ? dayEto : "");
            const safeYearEto = typeof nenkan !== 'undefined' ? nenkan : (typeof yearEto !== 'undefined' ? yearEto : "");

            const Data = (typeof getKanseiData === 'function' && safeYearEto && safeMonthEto) 
                ? getKanseiData(safeYearEto, safeMonthEto, safeNikkan) 
                : {};
            
            let msgs = getChusatsuAndIjoMsgs(chusatsuData);

            const tsGroup = (typeof getTenchusatsuByDayKanshi === 'function' && safeNikkan) 
                ? getTenchusatsuByDayKanshi(safeNikkan) 
                : [];
            if (tsGroup.includes(targetDaiun.slice(-1))) msgs.push("大運天中殺");
            if (tsGroup.includes(targetNenun.slice(-1))) msgs.push("年運天中殺");

            const nenkanChar = typeof nenkan === 'string' ? nenkan.charAt(0) : "";
            const gekkanChar = typeof gekkan === 'string' ? gekkan.charAt(0) : "";
            const nikkanChar = typeof safeNikkan === 'string' ? safeNikkan.charAt(0) : "";
            
            const pillarsForKango = [
                { name: '年干', kan: nenkanChar },
                { name: '月干', kan: gekkanChar },
                { name: '日干', kan: nikkanChar },
                { name: '大運', kan: targetDaiun.charAt(0) },
                { name: '年運', kan: targetNenun.charAt(0) }
            ];

            for (let i = 0; i < pillarsForKango.length; i++) {
                for (let j = i + 1; j < pillarsForKango.length; j++) {
                    const p1 = pillarsForKango[i];
                    const p2 = pillarsForKango[j];
                    if (!p1.kan || !p2.kan) continue;
                    const kangoInfo = typeof getKangoInfo === 'function' ? getKangoInfo(p1.kan, p2.kan) : null;
                    if (kangoInfo) {
                        msgs.push(`干合：${kangoInfo.pairName}（${p1.name}・${p2.name}）`);
                    }
                }
            }

            const modalTitle = document.getElementById('kouten-modal-title');
            const modalBody = document.getElementById('kouten-modal-body');

            modalTitle.innerText = `後天運命式（${targetAge}歳 / ${targetYear}年：大運=${targetDaiun} / 年運=${targetNenun}）`;
            modalBody.innerHTML = '';


            // 4. モーダルに表示するエリアの組み立て
            const baseResultArea = document.getElementById('result-area');
            if (baseResultArea) {
                const cloneArea = baseResultArea.cloneNode(true);

                // ① クローンの中にある #shugoshin-content を取得
                const clonedShugoContent = cloneArea.querySelector('#shugoshin-content');
                if (clonedShugoContent) {
                    
                    // --- A. 位相法のテキスト作成 ---
                    const ishouhouHtmlText = koutenIshouhouList.length > 0 
                        ? koutenIshouhouList.join('、') 
                        : 'なし';

                    // --- B. 中殺・干合のテキスト作成（ここで msgs をまとめます） ---
                    let koutenExtraHtml = "";
                    if (msgs.length > 0) {
                        koutenExtraHtml += `<br><strong style="color: #d9534f;">【後天運の中殺・干合等】</strong> ${msgs.join('、')}`;
                    }

                    // --- C. #shugoshin-content にまとめて追記 ---
                    clonedShugoContent.innerHTML += `<br><strong style="color: #d9534f;">【後天運の位相法】</strong> ${ishouhouHtmlText}${koutenExtraHtml}`;
                }

                // ② 天中殺要素を探して、大運・年運の列を挿入する
                const tenchusatsuElem = cloneArea.querySelector('#tenchusatsu-text');
                if (tenchusatsuElem) {
                    const tenchusatsuTd = tenchusatsuElem.closest('td') || tenchusatsuElem.parentElement;
                    if (tenchusatsuTd) {
                        const tenchusatsuRow = tenchusatsuTd.parentElement;
                        const extractedTenchuTd = tenchusatsuTd.cloneNode(true);
                        tenchusatsuTd.remove();

                        const daiunTd = document.createElement('td');
                        daiunTd.innerHTML = `<div class="pillar-label">大運</div><div class="eto-grid eto-small" style="writing-mode: vertical-rl; text-orientation: upright;">${targetDaiun}</div>`;
                        
                        const nenunTd = document.createElement('td');
                        nenunTd.innerHTML = `<div class="pillar-label">年運</div><div class="eto-grid eto-small" style="writing-mode: vertical-rl; text-orientation: upright;">${targetNenun}</div>`;

                        if (tenchusatsuRow) {
                            tenchusatsuRow.insertBefore(extractedTenchuTd, tenchusatsuRow.firstElementChild);
                        }

                        const referenceNode = tenchusatsuRow.children[1] || tenchusatsuRow.lastElementChild;
                        if (referenceNode) {
                            referenceNode.before(nenunTd);
                            referenceNode.before(daiunTd);
                        }
                    }
                }

                // ③ 最後に加工し終わったクローンをモーダル本体に表示
                modalBody.appendChild(cloneArea);
            }

            koutenModal.style.display = 'flex';
        };
    }

    if (koutenCloseBtn) {
        koutenCloseBtn.onclick = () => {
            koutenModal.style.display = 'none';
        };
    }
});


// --- saveResultHandler 関数はここより下（DOMContentLoadedの外）に定義してください ---
async function saveResultHandler() {
    const originalArea = document.getElementById('result-area');
    if (!originalArea) return;

    // 1. 隠しコンテナ (幅580px固定)
    const container = document.createElement('div');
    container.style.cssText = "position:absolute; left:-9999px; top:0; width:800px; background:#fcfbf9; padding:20px; display:block; box-sizing:border-box;";
    document.body.appendChild(container);

    // 2. 入力欄から直接、誕生日とコメントを取得する
    const y = document.getElementById('year-input').value;
    const m = document.getElementById('month-input').value;
    const d = document.getElementById('day-input').value;
    const comment = document.getElementById('comment-input').value;

    // 誕生日をフォーマット（例: 1988/6/3生）
    let displayTitle = `${y}/${m}/${d}生`;
    
    // コメントがある場合はタイトルに付け加える（適宜調整してください）
    if (comment && comment.trim() !== "") {
        displayTitle += ` (${comment})`;
    }
    
    // 3. データ取得
    const genderVal = document.querySelector('input[name="gender"]:checked')?.value;
    const gender = genderVal === 'male' ? '男性' : (genderVal === 'female' ? '女性' : '不明');
    const age = document.getElementById('age-display')?.innerText || "0歳";
    
    // 4. ヘッダー組み立て（誕生日行を廃止し、2行に集約）
    const infoHeader = document.createElement('div');
    infoHeader.style.cssText = "margin-bottom:20px; border-bottom:2px solid #333; padding-bottom:10px;";
    infoHeader.innerHTML = `
        <div style="font-weight:bold; font-size:22px; margin-bottom:10px;">${displayTitle}</div>
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:15px; font-weight:bold;">
            <div style="flex-grow:1;">性別: ${gender} / 年齢: ${age}</div>
            <div style="white-space:nowrap; flex-shrink:0; margin-left:10px; font-size:13px;">作成日: ${new Date().toLocaleDateString()}</div>
        </div>
    `;
    container.appendChild(infoHeader);

    // ==========================================
    // 1. まず「aiPartElement」をここで作成する
    // ==========================================
    let aiHtmlContent = "";
    const chatContainer = document.getElementById('ai-chat-messages');
    
    if (chatContainer) {
    chatContainer.innerHTML = ""; // ◀️ これで画面上に残っていた「前の人の残骸」を完全に消し去る！
}

// 同時に、グローバル変数もその履歴のもの（なければ空）に更新する
currentLoadedHistoryResult = h.result || "";
    
    if (chatContainer && chatContainer.innerText.trim() !== "") {
        aiHtmlContent = chatContainer.innerHTML;
    } else if (typeof currentLoadedHistoryResult !== 'undefined' && currentLoadedHistoryResult) {
        aiHtmlContent = currentLoadedHistoryResult.replace(/\n/g, '<br>');
    }

    let aiPartElement = null;
    if (aiHtmlContent) {
        aiPartElement = document.createElement('div');
        aiPartElement.style.cssText = `
            position: relative;
            /* ★ 枠線の幅を少し狭くする (550px ➔ 530px) */
            width: 530px; 
            /* ★ 枠線を右に寄せ、画像の左端との間に適度な隙間を作る (マイナスをプラスや0にする) */
            margin-left: 10px; 
            margin-top: 20px; 
            margin-bottom: 20px; 
            /* ★ 左側の広すぎた隙間を狭くする（上 右 下 左：15px 15px 15px 15px） */
            padding: 15px; 
            background: #ffffff; 
            border: 1px solid #d1d5db; 
            border-radius: 8px; 
            font-size: 12pt; 
            line-height: 1.6; 
            color: #1f2937;
            box-sizing: border-box;
            word-break: break-all;
        `;
        aiPartElement.innerHTML = `
            <div style="font-weight: bold; font-size: 13pt; margin-bottom: 10px; border-bottom: 2px solid #e5e7eb; padding-bottom: 5px; color: #374151;">
                【AI鑑定結果】
            </div>
            <div>${aiHtmlContent}</div>
        `;
    }

    // 5. 各パーツの追加
    const parts = [
        originalArea.querySelector('.main-area'),
        document.getElementById('shugoshin-result'),
        document.getElementById('body-map'),
        document.querySelector('.side-area'),
        aiPartElement // ここで先ほど作ったパーツを無事に参照できる！
    ];

    parts.forEach(part => {
        if (part) {
            // 要素が既存のDOMノードか、新規作成したDIVかによって処理を分岐
            const clone = (part instanceof HTMLElement && part.parentNode) ? part.cloneNode(true) : part;
            
            const titleEl = clone.querySelector ? clone.querySelector('#display-title') : null;
            if (titleEl) titleEl.style.display = 'none'; // 重複タイトルを隠す
            
            clone.style.display = 'block';
            clone.style.marginBottom = '20px';
            container.appendChild(clone);
        }
    });

    // 6. 画像生成 (JPEG形式でダウンロード)
    try {
        const canvas = await html2canvas(container, {
            scale: 2,
            width: 590,
            backgroundColor: "#fcfbf9"
        });

        canvas.toBlob(blob => {
            if (!blob) return;


            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${fileName}.jpg`; // ここにファイル名を指定
            
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            //alert(`${fileName}.jpg をダウンロードしました！`);
        }, "image/jpeg", 0.9);

    } catch (e) {
        console.error("生成失敗:", e);
    } finally {
        document.body.removeChild(container);
    }
} // ← ★ 1. saveResultHandler 関数を閉じる括弧


// 後天運（大運・年運）を含めて位相法を計算する専用関数（完全双方向対応版）
function calculateKoutenIshouhou(y, m, d, daiunShi, nenunShi) {
    let results = [];
    const getBranch = (str) => {
        if (!str) return "";
        const s = String(str).trim();
        return s.length > 0 ? s.slice(-1) : "";
    };
    
    const bY = getBranch(y);
    const bM = getBranch(m);
    const bD = getBranch(d);
    const bDaiun = getBranch(daiunShi);
    const bNenun = getBranch(nenunShi);

    console.log("【デバッグ】抽出された支:", { bY, bM, bD, bDaiun, bNenun });

    // 宿命(3つ) ＋ 大運 ＋ 年運 をまとめた配列（グループ判定用）
    const allBranches = [bY, bM, bD, bDaiun, bNenun].filter(Boolean);

    // (1) 2支の判定（位相法1：宿命同士、大運・年運との組み合わせすべて）
    const pairs = [
        ["年", bY, "月", bM], ["月", bM, "日", bD], ["年", bY, "日", bD], // 宿命同士
        ["大運", bDaiun, "年", bY], ["大運", bDaiun, "月", bM], ["大運", bDaiun, "日", bD], // 大運と宿命
        ["年運", bNenun, "年", bY], ["年運", bNenun, "月", bM], ["年運", bNenun, "日", bD], // 年運と宿命
        ["大運", bDaiun, "年運", bNenun] // 大運と年運
    ];

    pairs.forEach(([label1, b1, label2, b2]) => {
        if (!b1 || !b2) return;
        
        let resultStr = null;
        
        // ★完全な双方向チェック（どちらの順番であってもマップから確実に引っ張る）
        if (ishou1Map[b1] && ishou1Map[b1][b2]) {
            resultStr = ishou1Map[b1][b2];
        } else if (ishou1Map[b2] && ishou1Map[b2][b1]) {
            resultStr = ishou1Map[b2][b1];
        }

        if (resultStr) {
            // 例: "支合（大運・年）" のようなテキストを作る
            const text = `${resultStr}（${label1}・${label2}）`;
            // 重複して同じ表示が入らないようにガード
            if (!results.includes(text)) {
                results.push(text);
            }
        }
    });

    // (2) 3支/2支のグループ判定（位相法2：三合会局・半会）
    if (typeof ishou2Groups !== 'undefined') {
        ishou2Groups.forEach(g => {
            // allBranches から、このグループに含まれる支を抽出し、元の順番を保つかユニークにする
            const matches = allBranches.filter(b => g.branches.includes(b));
            const uniqueMatches = [...new Set(matches)];

            if (uniqueMatches.length === 3) {
                const text = `三合会局（${g.name}）`;
                if (!results.includes(text)) results.push(text);
            } else if (uniqueMatches.length === 2) {
                // どの支が揃っているかをシンプルに表示する（例: 半会（戌・寅））
                const matchStr = uniqueMatches.join('・');
                const text = `半会（${matchStr}）`;
                if (!results.includes(text)) results.push(text);
            }
        });
    }

    return results;
}

    // 2. 位相法算出関数（完全双方向対応版）
function calculateIshouhou(y, m, d) {
    let results = [];
    const getBranch = (str) => str.slice(-1);
    const bY = getBranch(y), bM = getBranch(m), bD = getBranch(d);
    const branches = [bY, bM, bD];

    // (1) 2支の判定（位相法1：完全な双方向チェック）
    const pairs = [["年", bY, "月", bM], ["月", bM, "日", bD], ["年", bY, "日", bD]];
    pairs.forEach(([label1, b1, label2, b2]) => {
        let resultStr = null;
        
        // パターンA: b1 から b2 を引く
        if (ishou1Map[b1] && ishou1Map[b1][b2]) {
            resultStr = ishou1Map[b1][b2];
        } 
        // パターンB: 逆向き（b2 から b1）に引く
        else if (ishou1Map[b2] && ishou1Map[b2][b1]) {
            resultStr = ishou1Map[b2][b1];
        }

        if (resultStr) {
            const text = `${resultStr}（${label1}・${label2}）`;
            // 重複して同じ内容がプッシュされないようにガードする
            if (!results.includes(text)) {
                results.push(text);
            }
        }
    });

    // (2) 3支/2支のグループ判定（位相法2：三合会局・半会）
    ishou2Groups.forEach(g => {
        const matches = branches.filter(b => g.branches.includes(b));
        const uniqueMatches = [...new Set(matches)]; // 重複を除去

        if (uniqueMatches.length === 3) {
            const text = `三合会局（${g.name}）`;
            if (!results.includes(text)) results.push(text);
        } else if (uniqueMatches.length === 2) {
            const matchStr = uniqueMatches.join('・');
            const text = `半会（${matchStr}）`;
            if (!results.includes(text)) results.push(text);
        }
    });

    return results;
}


    const getKanseiData = (yEto, mEto, dEto) => {
    // 支（2文字目）を取り出す
    const yShi = yEto[1];
    const mShi = mEto[1];
    const dShi = dEto[1];

    // 日干支から天中殺グループを判定（インデックスが不明なので、日干支そのものから判定）
    // 既存の calcTenchusatsu がインデックスを受け取るものなら、indexを逆算するか、
    // ここで直接「日干支の支」から判定ロジックを書く必要があります。
    // 今回は最も確実な「日干支の支」による判定に変更します
    
    // 【重要】既存の calcTenchusatsu が index 依存なら、以下の簡易判定を使ってください
    // ここでは天中殺の「2文字」が取得できればOKです
    const tsGroup = getTenchusatsuByDayKanshi(dEto); 

    const isNenChu = tsGroup.includes(yShi);
    const isGetsuChu = tsGroup.includes(mShi);
    const isNichiChu = tsGroup.includes(dShi);

    const isNishu = isNenChu && isGetsuChu;
    const isNichiza = ['甲戌', '乙亥'].includes(dEto);
    const isGokan = (tsGroup.includes(yShi) && tsGroup.includes(dShi)) && (yShi !== dShi);
    const isZen = isNichiza && isGetsuChu && isNenChu;

const ijoList = [
    '壬午', '癸巳', '甲戌', '乙亥', '丙戌', '戊戌', '庚子', '辛亥', '丁巳'
];

// ★ここで msgs の箱を用意する
    let msgs = [];
    // どの柱が異常干支に該当するかをチェック
    let matchedPillars = [];
    if (yEto && ijoList.includes(yEto)) matchedPillars.push('年');
    if (mEto && ijoList.includes(mEto)) matchedPillars.push('月');
    if (dEto && ijoList.includes(dEto)) matchedPillars.push('日');

    // 該当する柱があれば「異常干支(月)」のように表示
    if (matchedPillars.length > 0) {
        msgs.push(`異常干支（${matchedPillars.join('・')}）`);
    }

    // ★必要に応じて ijoCount も定義しておく（もし元々使っていれば）
    const ijoCount = matchedPillars.length;

    // ★return に msgs も含める
    return { isNenChu, isGetsuChu, isNichiChu, isNishu, isGokan, isNichiza, isZen, ijoCount, matchedPillars };
};

// 補助関数：日干支から天中殺の支を取得
function getTenchusatsuByDayKanshi(dEto) {
    // 60干支のリストから位置を特定して天中殺を返す
    const idx = KANTO_LIST.indexOf(dEto);
    const group = Math.floor(idx / 10);
    const table = ["戌亥", "申酉", "午未", "辰巳", "寅卯", "子丑"];
    const str = table[group];
    return [str[0], str[1]];
}

function getKangoInfo(kan1, kan2) {
    // 変化する対象の干を定義
    const kangoTable = [
        { pair: ['甲', '己'], name: '甲己', result: '甲' }, 
        { pair: ['乙', '庚'], name: '乙庚', result: '乙' },
        { pair: ['丙', '辛'], name: '丙辛', result: '丙' },
        { pair: ['丁', '壬'], name: '丁壬', result: '丁' },
        { pair: ['戊', '癸'], name: '戊癸', result: '戊' }
    ];

    const match = kangoTable.find(item => 
        (item.pair[0] === kan1 && item.pair[1] === kan2) || 
        (item.pair[0] === kan2 && item.pair[1] === kan1)
    );
    
    return match ? { pairName: match.name, result: match.result } : null;
}

function checkAllKango(yearKan, monthKan, dayKan) {
    // 比較するペアのリスト
    const pairs = [
        { target: '年干・月干', kan1: yearKan, kan2: monthKan },
        { target: '月干・日干', kan1: monthKan, kan2: dayKan },
        { target: '年干・日干', kan1: yearKan, kan2: dayKan }
    ];

    const results = [];

    pairs.forEach(p => {
        // 先頭1文字（十干）だけにする安全策を組み込む場合
        const k1 = typeof p.kan1 === 'string' ? p.kan1.charAt(0) : p.kan1;
        const k2 = typeof p.kan2 === 'string' ? p.kan2.charAt(0) : p.kan2;

        const info = getKangoInfo(k1, k2);
        if (info) {
            results.push({
                between: p.target,
                pairName: info.pairName,
                result: info.result
            });
        }
    });

    console.log("デバッグ確認:", { yearKan, monthKan, dayKan });

    return results; // 干合しているペアのリストを返す
}

// 戦国武将を表示する関数
function displaySengoku() {
    // データが読み込まれているかチェック
    if (typeof window.SENGOKU_FIGURES_PART1 === 'undefined' || typeof window.SENGOKU_FIGURES_PART2 === 'undefined') {
        alert("戦国武将のデータがまだ読み込めていません。");
        return;
    }
    const part1 = window.SENGOKU_FIGURES_PART1 || [];
    const part2 = window.SENGOKU_FIGURES_PART2 || [];
    renderList(data);
}

// 江戸文化人を表示する関数
function displayEdo() {
    // データが読み込まれているかチェック
    if (typeof window.EDO_CULTURE_FIGURES === 'undefined') {
        alert("江戸文化人のデータがまだ読み込めていません。");
        return;
    }
    renderList(window.EDO_CULTURE_FIGURES);
}

// リストを表示する共通関数
function renderList(figures) {
    const area = document.getElementById('figures-display-area');
    if (!area) return;
    
    area.innerHTML = '';

    const ul = document.createElement('ul');
    sorted.forEach(p => {
        const li = document.createElement('li');
        li.textContent = `${p.name}（生年: ${p.birth || '不明'}）`;
        ul.appendChild(li);
    });
    area.appendChild(ul);
}

// ==========================================
// 5. 武将・文化人リスト表示機能
// ==========================================
function showList(type) {
    const displayArea = document.getElementById('figure-display-area');
    if (!displayArea) return;
    
    // 共通関数でデータを取得
    const data = getFigureData(type);
    
    if (!data) {
        displayArea.innerHTML = "データが読み込めていません。";
        return;
    }
    
    let html = `<ul style="list-style: none; padding: 0;">`;
    data.forEach(item => {
    // --- 1. 見出しや空行の判定 ---
    // もし name に "---" が含まれていたら見出しとして表示
    if (item.name.includes("---")) {
        html += `<li style="padding: 10px 0; font-weight: bold; color: #555; border-bottom: 2px solid #ddd;">${item.name}</li>`;
        return; // 次のデータへスキップ
    }
    // もし name が空白だけなら空行として表示
    if (item.name.trim() === "") {
        html += `<li style="height: 20px;"></li>`;
        return;
    }

    // --- 2. 通常の人物データ表示（既存の処理） ---
    let deathText = "";
    // (以下、既存の没年齢計算の処理...)
    const deathYear = new Date(item.death).getFullYear();
    if (item.birth && item.death && deathYear < 9999) {
        const b = new Date(item.birth);
        const d = new Date(item.death);
        const ageAtDeath = d.getFullYear() - b.getFullYear();
        deathText = `<div style="font-size:12px; color:#333; text-align: right; margin-top: 2px;">${deathYear}年 ${ageAtDeath}歳で没。</div>`;
    }

    html += `
        <li style="margin-bottom:10px; border-bottom:1px solid #ccc; padding:5px;">
            <div style="font-weight:bold; cursor:pointer; color:blue;" 
                 onclick="reflectData('${item.name}', '${type}')">
                ${item.name}
            </div>
            <div style="font-size:14px; margin-top:5px;">
                ${item.description || "説明なし"}
            </div>
            ${deathText}
        </li>`;
});
    html += `</ul>`;
    displayArea.innerHTML = html;

    // 枠内リストを先頭へ戻す
    const area = document.getElementById('figure-display-area');
    if (area) {
        area.scrollTop = 0;
    }

    // エリア自体を画面上側へ移動（描画後に1回実行）
    const section = document.querySelector('.bottom-category-area');
    if (section) {
        requestAnimationFrame(() => {
            setTimeout(() => {
                if (area) area.scrollTop = 0;
                section.scrollIntoView({ block: 'start', behavior: 'auto' });
            }, 50);
        });
    }
}

function reflectData(name, type) {
    // 共通関数でデータを取得
    const data = getFigureData(type);
    const item = data ? data.find(i => i.name === name) : null;

    if (!item || !item.birth) return;

    // ① 退避（入力・計算の前に今のスクロール位置を控える）
    const area = document.getElementById('figure-display-area');
    const savedScrollTop = area ? area.scrollTop : 0;

    const parts = item.birth.split('-');
    document.getElementById('year-input').value = parts[0];
    document.getElementById('month-input').value = parseInt(parts[1], 10);
    document.getElementById('day-input').value = parseInt(parts[2], 10);
    document.getElementById('comment-input').value = item.name;

    // ② 計算・描画
    if (typeof performCalculation === 'function') {
        performCalculation();
    }

    // ③ 復元（描画が終わったあとにメモした位置へ戻す）＋ 命式エリアへ移動
    const meishikiArea =
        document.getElementById('result-area') ||
        document.getElementById('meishiki-area') ||
        document.querySelector('.result-area');

    requestAnimationFrame(() => {
        if (area) area.scrollTop = savedScrollTop;

        setTimeout(() => {
            if (area) area.scrollTop = savedScrollTop;

            if (meishikiArea) {
                meishikiArea.scrollIntoView({ block: 'start', behavior: 'smooth' });
            } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        }, 50);
    });
}

// 過去履歴ボタンから呼び出される関数

function showHistoryList() {
    const data = localStorage.getItem('searchHistory');
    const history = data ? JSON.parse(data) : []; // ← ここは全データ（最大30件）を取得

    const displayArea = document.getElementById('figure-display-area');
    if (!displayArea) return;

    if (history.length === 0) {
        displayArea.innerHTML = "履歴はありません。";
        return;
    }

    // （全データをそのままループさせる）
    let html = `<ul style="list-style: none; padding: 0;">`;
    history.forEach((h, index) => {
        const titleText = h.comment || '個人鑑定';

        html += `
            <li style="margin-bottom:10px; border-bottom:1px solid #ccc; padding:8px; cursor:pointer; background:#fff; border-radius:4px;" 
                onclick='reflectHistory(${index})' 
                onmouseover="this.style.background='#f7fafc'" 
                onmouseout="this.style.background='#fff'">
                <div style="font-size:0.85em; color:#666;">${h.date}</div>
                <div style="font-weight:bold; color:#2d3748;">${titleText}</div>
            </li>`;
    });
    html += `</ul>`;
    displayArea.innerHTML = html;

const area = document.getElementById('figure-display-area');
const savedScrollTop = area ? area.scrollTop : 0;

if (typeof performCalculation === 'function') {
    performCalculation();
}

requestAnimationFrame(() => {
    if (area) area.scrollTop = savedScrollTop;

    setTimeout(() => {
        if (area) area.scrollTop = savedScrollTop;

        const meishikiArea =
            document.getElementById('result-area') ||
            document.getElementById('meishiki-area') ||
            document.querySelector('.result-area');

        if (meishikiArea) {
            meishikiArea.scrollIntoView({ block: 'start', behavior: 'smooth' });
        } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, 50);
});

}

function scrollFigureAreaToTop() {
    const area = document.getElementById('figure-display-area');
    const section = document.querySelector('.bottom-category-area');

    // 1. 枠内リストのスクロールを先頭へ
    if (area) {
        area.scrollTop = 0;
    }

    // 2. 描画確定後にページ／親コンテナを先頭付近へ移動
    requestAnimationFrame(() => {
        setTimeout(() => {
            if (area) area.scrollTop = 0;

            if (section) {
                const rect = section.getBoundingClientRect();
                const scrollMargin = 16; // 固定ヘッダーがある場合はその高さ＋余白に

                // ウィンドウ全体のスクロールを動かす
                window.scrollTo({
                    top: Math.max(0, window.scrollY + rect.top - scrollMargin),
                    behavior: 'auto' // まずは確実に動く 'auto' で確認
                });

                // 念のため scrollIntoView もフォールバック
                section.scrollIntoView({ behavior: 'auto', block: 'start' });
            }
        }, 50);
    });
}

// 6. 下半ペインを閉じて元の命式だけの画面に戻す関数
function closeBottomPane() {
    const bottomPane = document.getElementById('bottom-pane');
    const topPane = document.getElementById('top-pane');
    
    if (bottomPane) bottomPane.style.display = 'none';
    if (topPane) {
        topPane.style.maxHeight = 'none'; 
        topPane.style.overflowY = 'visible';
    }
}

// 1. 履歴をクリックしたときの処理
// 履歴の項目をクリックしたときの処理（localStorageから直接結果をログ出力）
function reflectHistory(index) {
    console.log("=== 【デバッグ】履歴クリック（取込）開始 index:", index, " ===");

// 1. ローカルストレージから履歴一覧を取得
    const data = localStorage.getItem('searchHistory');
    const history = data ? JSON.parse(data) : [];
    const h = history[index];

    // ★【修正】まず最初に「そのデータの存在確認」を確実に行う！
    if (!h) {
        console.log("❌ エラー: 指定されたインデックスの履歴データが存在しません。");
        currentLoadedHistoryResult = ""; // データがない場合は変数も空にする
        return;
    }

    // ★【修正】存在が確認できてから、この履歴専用のAI結果を変数に安全にセットする
    currentLoadedHistoryResult = h.result || "";

    // --- ★追加：クリックされたら画面の上部へスムーズにスクロールする ---
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });

    // 2. ★ここでローカルストレージ（または履歴データ内）のAI鑑定結果を強制的にコンソールに出力
    if (h.result) {
        console.log("✨ 【大成功】この履歴に保存されているAI鑑定結果のテキスト:", h.result);
    } else {
        console.log("⚠️ 【注意】この履歴データの中には 'result'（AI鑑定結果）が含まれていません。空っぽ、または保存されていない可能性があります。");
    }

    // 3. 既存の日付復元などの処理
    const parts = h.date.split('/');
    if (parts.length >= 3) {
        const yearInput = document.getElementById('year-input');
        const monthInput = document.getElementById('month-input');
        const dayInput = document.getElementById('day-input');
        if (yearInput) yearInput.value = parts[0];
        if (monthInput) monthInput.value = parseInt(parts[1], 10);
        if (dayInput) dayInput.value = parseInt(parts[2], 10);
    }
    
    const commentInput = document.getElementById('comment-input');
    if (commentInput) {
        commentInput.value = h.comment || "";
    }

    // --- ★ここから追加：履歴データから性別を復元する処理 ---
    const savedGender = h.gender || h.sex; // 保存されている性別を取得
    if (savedGender) {
        const gVal = String(savedGender).trim();
        // 'female', '女', 'f' などの文字が含まれていれば女性、それ以外は男性と判定
        const isFemale = gVal.includes('女') || gVal.toLowerCase().includes('female') || gVal.toLowerCase() === 'f';
        const targetRadio = document.getElementById(isFemale ? 'female' : 'male');
        
        if (targetRadio) {
            targetRadio.checked = true;
            targetRadio.dispatchEvent(new Event('change', { bubbles: true })); // 必要に応じて変更イベントを発火
        }
    }
    // ----------------------------------------------------

    if (typeof performCalculation === 'function') {
        performCalculation();
    }

    // 4. ボタンの表示・非表示の切り替え
    const actionArea = document.getElementById('history-action-area');
    if (h.result) {
        currentLoadedHistoryResult = h.result;
        if (actionArea) actionArea.style.display = 'block';
        console.log("✅ AI結果ボタンを表示しました。");
    } else {
        currentLoadedHistoryResult = "";
        if (actionArea) actionArea.style.display = 'none';
        console.log("🚫 AI結果ボタンを非表示にしました。");
    }
}

// 2. 「AI鑑定結果」ボタンが押されたときの処理
function showAiResultFromHistory() {
    console.log("--- AI結果ボタンが押されました (ステップ1) ---");

    try {
        
        let targetResult = "";
        
        // もし現在選択中の履歴オブジェクトや変数があればそこから取得する
        if (typeof currentLoadedHistoryResult !== 'undefined' && currentLoadedHistoryResult) {
            targetResult = currentLoadedHistoryResult;
        }

        console.log("表示するテキストの文字数:", targetResult ? targetResult.length : 0);

        if (!targetResult) {
            alert('この履歴には保存されたAI鑑定結果がありません。');
            return;
        }

        console.log("UIの切り替えを開始します (ステップ3)");

        // 2. UIを上下分割モードに切り替え
        const topPane = document.getElementById('top-pane');
        const bottomPane = document.getElementById('bottom-pane');
        
        if (bottomPane) bottomPane.style.display = 'flex';
        if (topPane) {
            topPane.style.maxHeight = '40vh'; 
            topPane.style.overflowY = 'auto';
        }

        console.log("チャットコンテナを探します (ステップ4)");

        // 3. 下半ペインのチャットエリアに結果を描画
        const chatContainer = document.getElementById('ai-chat-messages');
        if (chatContainer) {
            chatContainer.innerHTML = `
                <div style="background: #f9f9f9; padding: 15px; border-radius: 8px; border: 1px solid #ddd; font-size: 0.95em; line-height: 1.6;">
                    <div style="font-size: 0.8em; color: #666; margin-bottom: 8px; border-bottom: 1px dashed #ccc; padding-bottom: 4px; display: flex; justify-content: space-between; align-items: center;">
                        <span>【過去のAI鑑定結果の控え】</span>
                        <button onclick="closeBottomPane()" style="background:none; border:none; color:#e53e3e; cursor:pointer; font-weight:bold; font-size: 1.1em;">✖ 閉じる</button>
                    </div>
                    ${targetResult.replace(/\n/g, '<br>')}
                </div>
            `;
            console.log("【大成功】下半ペインにAI鑑定結果を描画しました！");
        } else {
            console.error("エラー: #ai-chat-messages がHTML上に存在しません！");
        }

    } catch (err) {
        console.error("❌ 予期せぬエラーが発生しました:", err);
    }
}


// 1. 性格診断を表示する関数
function showDiagnosis(map) {
    const diagnosisArea = document.getElementById('diagnosis-area');
    if (!diagnosisArea) return;

    // mapから各場所の星を取得
    const 胸 = map['pos-i'];
    const 右手 = map['pos-b'];
    const 左手 = map['pos-f'];

    // 1. 基本メッセージ（本質）
    let message = `
        <div style="margin-top: 20px; padding: 15px; border: 1px solid #ddd; border-radius: 8px; background: #f9f9f9; font-size: 14px;">
            <h3 style="margin-top:0; font-size: 16px;">性格診断メッセージ</h3>
            <p><strong>本質（胸）：</strong> ${胸}のあなたは、${window.STAR_DESCRIPTIONS[胸] || "独特の個性を持っています。"}</p>
            <p><strong>外面（右手）：</strong> 対外的な顔は${右手}の性質が強く、周囲には活動的で頼れる存在として映っているようです。</p>
            <p><strong>内面（左手）：</strong> 一方で内面には${左手}を秘めており、自分の中では着実さやこだわりを大切にする一面があります。</p>
    `;

    // 2. 組み合わせ診断（個別 → グループ → その他）
    const key = `${右手}_${左手}`; // 個別キー
    const groupKey = `グループ_${window.STAR_GROUPS[右手]}_${window.STAR_GROUPS[左手]}`; // グループキー
    
    let extraMessage = "";

    // 【優先順位1：個別データが存在するか】
    if (window.COMBINATION_DESCRIPTIONS[key]) {
        extraMessage = window.COMBINATION_DESCRIPTIONS[key];
    } 
    // 【優先順位2：グループデータが存在するか】
    else if (window.COMBINATION_DESCRIPTIONS[groupKey]) {
        extraMessage = window.COMBINATION_DESCRIPTIONS[groupKey];
    } 
    // 【優先順位3：どちらでもない場合（念のための補完）】
    else if (右手 === 左手) {
        extraMessage = "外面と内面が同じ星で、裏表のない一貫した誠実さが魅力です。";
    } else {
        extraMessage = "外面と内面で異なる魅力を持っており、周囲を飽きさせない不思議なオーラをお持ちです。";
    }

    // 3. 表示の組み立て
    diagnosisArea.innerHTML = message + `<p><strong>【深掘り分析】</strong>${extraMessage}</p></div>`;
}

// カテゴリ判定の共通関数
function getFigureData(type) {
    switch(type) {
        case 'pickup':          return window.PICKUP_FIGURES;
        case 'sengoku':    return window.SENGOKU_FIGURES;
        case 'edo':        return window.EDO_CULTURE_FIGURES;
        case 'entertainer': return window.ENTERTAINER_FIGURES;
        case 'contributor': return window.CONTRIBUTOR_FIGURES;
        case 'shocking':    return window.SHOCKING_FIGURES;
        case 'royal_figures':    return window.ROYAL_FIGURES;
        case 'prime_ministers':    return window.PRIME_MINISTERS;
        case 'textbook_figures':    return window.TEXTBOOK_FIGURES;
        default:           return null;
    }
}

function openHelp() {
    let modal = document.getElementById('help-modal');
    if (modal) modal.remove();

    modal = document.createElement('div');
    modal.id = 'help-modal';
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.5); display: flex; justify-content: center;
        align-items: center; z-index: 1000;
    `;

    modal.innerHTML = `
        <div style="background: white; padding: 20px; border-radius: 8px; width: 80%; max-width: 500px; max-height: 80vh; overflow-y: auto; position: relative;">
            <h3>使い方</h3>
            <div id="help-content">
                <p>・1800-2050年の範囲で算出できます</p>
                <p>・履歴取込ボタンから直近５件の内容を確認できます</p>
                <p>・算出ボタンを押すと検索履歴に反映されます</p>
                <p>・最下部のリスト一覧から、該当項目の命式が確認できます</p>
                <p>・歴史上の人物については、史書等で生年月日が確認できる人に限定しています</p>
                <p>・結果を保存ボタンから、内容の画像がダウンロードできます</p>
                <p>・相性診断は表示中の命式を二人目（お相手）、その前に表示していた命式を一人目（ご相談者）とします</p>
            </div>
            <button onclick="document.getElementById('help-modal').remove()" style="margin-top: 20px;">閉じる</button>
        </div>
    `;

    document.body.appendChild(modal);
}

function checkInput(current, nextId, maxLength) {
    // 1. 数字以外を削除
    current.value = current.value.replace(/[^0-9]/g, '');

    // 2. 指定桁数に達したら次へ移動
    if (current.value.length >= maxLength) {
        // スマホでの誤作動を防ぐため、100ミリ秒後に移動させる
        setTimeout(function() {
            const nextField = document.getElementById(nextId);
            if (nextField) {
                nextField.focus();
            }
        }, 100);
    }
}

// 1. AIメニューの選択肢に応じた入力欄の切り替え
function toggleAiInput() {
    const select = document.getElementById('ai-menu-select');
    const compArea = document.getElementById('compatibility-input-area');
    const freeArea = document.getElementById('free-input-area');

    // 要素が存在する場合のみ display を変更する
    if (compArea) {
        compArea.style.display = 'none';
    }
    if (freeArea) {
        freeArea.style.display = 'none';
    }

    // 選択された項目に応じて表示（select や要素が存在する場合のみ実行）
    if (select) {
        if (select.value === 'compatibility' && compArea) {
            compArea.style.display = 'block';
        } else if (select.value === 'free' && freeArea) {
            freeArea.style.display = 'block';
        }
    }
}

// --- AIへ渡すための命式データを収集する関数 ---
function collectCurrentMeishikiData() {
    // 入力値の取得
    const y = document.getElementById('year-input')?.value || "";
    const m = document.getElementById('month-input')?.value || "";
    const d = document.getElementById('day-input')?.value || "";
    const genderVal = document.querySelector('input[name="gender"]:checked')?.value;
    const gender = genderVal === 'male' ? '男性' : (genderVal === 'female' ? '女性' : '不明');
    const age = document.getElementById('age-display')?.innerText || "";
    const comment = document.getElementById('comment-input')?.value || "";

    // 画面に表示されている結果要素からテキストを安全に取得するヘルパー
    const getText = (id) => document.getElementById(id)?.innerText || "";

    return {
        birthDate: `${y}年${m}月${d}日`,
        gender: gender,
        age: age,
        comment: comment,
        // 各種干支
        eto: {
            day: getText('day-eto'),
            month: getText('month-eto'),
            year: getText('year-eto')
        },
        // 天中殺
        tenchusatsu: {
            nichi: getText('tenchusatsu-text'),
            nen: getText('nenkan-tenchu-text')
        },
        // 人体図・性格診断等の主要な位置の星
        jintaizu: {
            posA: getText('pos-a'), // 主気・全体傾向
            posB: getText('pos-b'),
            posC: getText('pos-c'), // 晩年
            posD: getText('pos-d'), // 腹（主星など）
            posE: getText('pos-e'), // 中年
            posF: getText('pos-f'),
            posG: getText('pos-g'),
            posH: getText('pos-h'),
            posI: getText('pos-i')
        },
        // 守護神・中殺・位相法などの詳細テキスト
        shugoshinAndDetails: getText('shugoshin-content'),

        // ★【ここを追加】テーブルから逆引きした現在の大運データを同梱する！
        currentDaiun: getSelectedDaiunFromTable()
    };
}

// 画面のテーブルから「現在の大運データ」を自動で読み取る関数
function getSelectedDaiunFromTable() {
    // 現在の年齢行（ハイライトされている行）を探す
    const currentRow = document.querySelector('#daiun-table-body tr.current-age-row');
    
    if (!currentRow) {
        return { ageRange: "不明", eto: "不明", judai: "不明", juni: "不明" };
    }

    // 行の中にあるセル（TD）からテキストをそれぞれ抜き出す
    const cells = currentRow.querySelectorAll('td');
    return {
        ageRange: cells[0] ? cells[0].innerText.trim() : "", // 年齢範囲 (例: 35歳〜44歳)
        eto: cells[1] ? cells[1].innerText.trim() : "",      // 干支 (例: 甲子)
        judai: cells[2] ? cells[2].innerText.trim() : "",    // 十大主星
        juni: cells[3] ? cells[3].innerText.trim() : ""      // 十二従星
    };
}

// 2. 「AIに鑑定を依頼する」ボタンが押されたときの処理
async function requestAiConsultation() {
    const menuType = document.getElementById('ai-menu-select').value;
    
    // --- ★ここで事前に meishikiData を宣言しておく ---
    let meishikiData = null; 
    let partnerMeishikiData = null; 
    let compatibilityTitle = ""; // ★ 相性診断用のタイトル保持用

    // --- 1人目（自分・相談者）の計算結果を取得 ---
    let selfMeishikiData = collectCurrentMeishikiData(); 

    if (!selfMeishikiData) {
        alert('まずは命式を算出してください。');
        return;
    }

    let additionalInfo = {};

    // --- 相性診断の場合の処理 ---
    if (menuType && menuType.includes('compatibility')) {
        
        // 1. お相手（2人目）のデータとして、いま画面に入力されている最新のデータを取得する
        partnerMeishikiData = collectCurrentMeishikiData();

        // 2. 1人目（自分）のデータは、事前に退避させておいた「tempPartnerData」またはローカルストレージから復元する
        let originalSelfData = null;
        if (typeof tempPartnerData !== 'undefined' && tempPartnerData) {
            originalSelfData = tempPartnerData; 
        } else {
            const savedData = localStorage.getItem('sanmeigaku_previous_meishiki');
            if (savedData) {
                try {
                    originalSelfData = JSON.parse(savedData);
                } catch (e) {
                    console.error("保存データのパースに失敗しました:", e);
                }
            }
        }

        if (!originalSelfData || !partnerMeishikiData) {
            alert('お相手または1人目の命式データが見つかりません。お手数ですが、別の方の生年月日を入力して算出してしてから再度お試しください。');
            return;
        }

        // --- タイトルを作成 ---
        const selfComment = (originalSelfData.comment && originalSelfData.comment.trim() !== "") 
            ? originalSelfData.comment.trim() 
            : `${originalSelfData.year || ''}/${originalSelfData.month || ''}/${originalSelfData.day || ''}`;
        
        const partnerCommentInput = document.getElementById('comment-input')?.value || "";
        const partnerComment = (partnerCommentInput.trim() !== "") 
            ? partnerCommentInput.trim() 
            : "お相手";

        compatibilityTitle = `相性診断書・${selfComment} + ${partnerComment}`;

        // 変数を正しい形で入れ替える
        meishikiData = originalSelfData; // ★ここで相性診断用の1人目をセット

        // 一時保存
        window.tempCompatSelfData = meishikiData;
        window.tempCompatPartnerData = partnerMeishikiData;

    } else {
        // --- ★通常の単体鑑定や自由記述の場合 ---
        meishikiData = selfMeishikiData; // ★通常の1人目データをセット
        
        if (menuType === 'free') {
            additionalInfo.freeQuestion = document.getElementById('ai-free-question')?.value || '';
            if (!additionalInfo.freeQuestion) {
                alert('質問内容を入力してください。');
                return;
            }
        }
    }

    // --- 実際にAIに送るためのデータをまとめているオブジェクト ---
    const aiPayload = {
        menuType: menuType,
        selfData: meishikiData,          // 1人目のデータ
        partnerData: partnerMeishikiData,// 2人目のデータ
        customTitle: compatibilityTitle  // タイトル
    };

    // ★ ここでコンソールに詳細を出力する
    console.log("========================================");
    console.log("【AI送信データ デバッグログ】");
    console.log("送信メニュー:", menuType);
    console.log("1人目 (selfData):", meishikiData);
    console.log("2人目 (partnerData):", partnerMeishikiData);
    console.log("送信オブジェクトまるごと:", aiPayload);
    console.log("========================================");

    // --- ★【復活】UIを上下分割モードに切り替え ---
    const topPane = document.getElementById('top-pane');
    const bottomPane = document.getElementById('bottom-pane');
    
    if (bottomPane) bottomPane.style.display = 'flex';
    if (topPane) {
        topPane.style.maxHeight = '40vh'; 
        topPane.style.overflowY = 'auto';
    }

    // --- ★【復活】チャットエリアに「鑑定中...」のメッセージを表示 ---
    const chatContainer = document.getElementById('ai-chat-messages');
    if (chatContainer) {
        chatContainer.innerHTML = `<div style="background: #fff; padding: 10px; border-radius: 8px; border: 1px solid #ddd; font-size: 0.9em;">🔮 朱学院流ベテラン占い師が命式を読み解いています...少々お待ちください。</div>`;
    }


    try {
        const response = await fetch('https://sanmeigaku-02ci.onrender.com/api/kantei', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                menuType: menuType,
                meishikiData: meishikiData,
                partnerMeishikiData: partnerMeishikiData,
                additionalInfo: additionalInfo,
                history: typeof chatHistory !== 'undefined' ? chatHistory : []
            })
        });

        const data = await response.json();
        console.log("鑑定結果受信:", data);

        const resultText = data.result || data.message || "鑑定結果を取得しました。";
        
        if (!response.ok) {
    // サーバーから返ってきたエラーメッセージ（またはデフォルトのメッセージ）を表示
    const errorMessage = data.error || "エラーが発生しました。";
    appendChatMessage('ai', errorMessage); // または alert(errorMessage); など
    return;
}

        // ==========================================
        // ★ 修正：menuType が相性診断かどうかで処理を分岐する！
        // ==========================================
        if (menuType && menuType.includes('compatibility')) {
            // 【相性診断の場合】
            // 1. 個人鑑定の履歴は絶対に上書きせず、相性専用の変数に結果を退避する
            window.tempCompatResultText = resultText; 
            console.log("【相性診断】専用変数にAI結果を保持しました。");

            // 2. 相性診断結果の画像保存ボタンを出現させる
            const compatActionArea = document.getElementById('compat-image-action-area');
            if (compatActionArea) {
                compatActionArea.style.display = 'block';
            }

        } else {
            // 【通常の個人鑑定の場合】
            // 従来の通り、最新の履歴（先頭）にAI結果をドッキングする
            const rawData = localStorage.getItem('searchHistory');
            let historyArray = rawData ? JSON.parse(rawData) : [];

            if (historyArray.length > 0) {
                historyArray[0].result = resultText;
                localStorage.setItem('searchHistory', JSON.stringify(historyArray));
                console.log("【保存成功】最新の履歴にAI鑑定結果をドッキングしました！", historyArray[0]);
            }
        }
        // ==========================================

        // --- サーバーからの結果をチャットエリアに描画する（共通） ---
        if (chatContainer) {
            chatContainer.innerHTML = `
                <div style="background: #f9f9f9; padding: 15px; border-radius: 8px; border: 1px solid #ddd; font-size: 0.95em; line-height: 1.6;">
                    ${resultText.replace(/\n/g, '<br>')}
                </div>
            `;
        }

    } catch (e) {
        console.error("通信エラー:", e);
        if (chatContainer) {
            chatContainer.innerHTML = `<div style="color: red; padding: 10px;">通信エラーが発生しました。時間をおいて再度お試しください。</div>`;
        }
    }
}

// 閉じるボタンの処理
function closeAIChat() {
    const topPane = document.getElementById('top-pane');
    document.getElementById('bottom-pane').style.display = 'none';
    
    // 制限を解除して元のフル画面に戻す
    topPane.style.maxHeight = 'none';
    topPane.style.overflowY = 'visible';
}

// 4. 追い質問（追加チャット）の送信処理
async function sendFollowUpMessage() {
    const inputEl = document.getElementById('ai-followup-input');
    const question = inputEl.value.trim();
    if (!question) return;

    // 画面に自分の質問をまず追加表示する
    appendChatMessage('user', question);
    inputEl.value = '';

    // 現在の命式データを取得
    const meishikiData = collectCurrentMeishikiData();

    // 画面上のチャット履歴（これまでのやり取り）を収集する
    const chatElements = document.querySelectorAll('#ai-result-view .chat-message, #chat-container .chat-message'); 
    let conversationHistory = [];
    
    chatElements.forEach(el => {
        const isUser = el.classList.contains('user'); 
        let text = el.innerText.replace(/^(【追加のご質問】|【AIからの回答】|あなた|AI):\s*/, '');
        conversationHistory.push({
            role: isUser ? 'user' : 'assistant',
            content: text
        });
    });

    try {
        const response = await fetch('https://sanmeigaku-02ci.onrender.com/api/kantei', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                menuType: 'followup',
                message: question,
                meishikiData: meishikiData,
                history: conversationHistory
            })
        });

        const data = await response.json();
        console.log("追加質問の結果受信:", data);

        const resultText = data.result || data.reply || data.message || "回答を取得しました。";
        
        // AIからの回答を画面（結果エリアの末尾）に追記する
        appendChatMessage('ai', resultText);

        if (!response.ok) {
    // サーバーから返ってきたエラーメッセージ（またはデフォルトのメッセージ）を表示
    const errorMessage = data.error || "エラーが発生しました。";
    appendChatMessage('ai', errorMessage); // または alert(errorMessage); など
    return;
}

        // ==========================================================
        // ★【修正ここから】ローカルストレージの正しい履歴データを更新する
        // ==========================================================
        const rawData = localStorage.getItem('searchHistory');
        let historyArray = rawData ? JSON.parse(rawData) : [];
        
        // グローバル変数や現在選択されているインデックス（例: selected.value など）を使って、
        // 「今開いている履歴の番号」を特定して取得する（※もし変数名が違う場合はプロジェクトに合わせてください）
        const currentIndex = (typeof selected !== 'undefined' && selected.value !== undefined) ? selected.value : 0;

        if (historyArray.length > 0 && historyArray[currentIndex]) {
            // ① 既存の result を取得する（なければ空）
            let existingResult = historyArray[currentIndex].result || "";

            // ② 今回の追加質問とAIの回答を見やすい形式で末尾に結合（追記）する
            let updatedResult = existingResult + "\n\n【ご質問】\n" + question + "\n\n【AIからの回答】\n" + resultText;

            // ③ 結合した完全なテキストを、この履歴専用の result に代入する
            historyArray[currentIndex].result = updatedResult;

            // ④ 一時保持用の変数（currentLoadedHistoryResult）も最新の状態に同期しておく
            if (typeof currentLoadedHistoryResult !== 'undefined') {
                currentLoadedHistoryResult = updatedResult;
            }

            // ⑤ ローカルストレージ全体を保存し直す
            localStorage.setItem('searchHistory', JSON.stringify(historyArray));
            console.log("✅ 追加質問の結果を現在の履歴の末尾に追記・保存しました。");
        }

    } catch (e) {
        console.error("追加質問の通信エラー:", e);
        appendChatMessage('ai', '通信エラーが発生しました。時間をおいて再度お試しください。');
    }
}

/**
 * 鑑定結果をローカルストレージに保存する共通関数
 * @param {string} type - 鑑定の種類 ('personal' または 'compatibility')
 * @param {Object} primaryData - 1人目のデータ（または個人鑑定のデータ）
 * @param {string} resultText - AIからの鑑定結果テキスト
 * @param {Object|null} partnerData - 2人目のデータ（相性診断の場合のみ）
 */
function saveKanteiHistory(type, primaryData, resultText, partnerData = null) {
    // 共通の保存先キー（あるいは type によってキーを分けることも可能）
    const STORAGE_KEY = 'sanmeigaku_all_history'; 
    
    let historyList = [];
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) historyList = JSON.parse(saved);
    } catch (e) {
        console.error("履歴の読み込みに失敗しました", e);
    }

    // 保存するデータの形を統一
    const newEntry = {
        id: Date.now(),
        date: new Date().toLocaleDateString('ja-JP'),
        type: type, // 'personal' または 'compatibility'
        primaryData: primaryData, // 1人目（または個人）
        partnerData: partnerData, // 2人目（相性診断でなければ null）
        result: resultText
    };

    // リストの先頭に追加（最大20件まで保持）
    historyList.unshift(newEntry);
    if (historyList.length > 20) {
        historyList = historyList.slice(0, 20);
    }

    // 保存
    localStorage.setItem(STORAGE_KEY, JSON.stringify(historyList));
}

async function downloadCompatImage() {
    console.log("【相性画像出力】処理を開始します...");

    // 1. 現在の画面に入力されている値を控えておく（後で元に戻すため）
    const originalYear = document.getElementById('year-input')?.value;
    const originalMonth = document.getElementById('month-input')?.value;
    const originalDay = document.getElementById('day-input')?.value;
    const originalGender = document.querySelector('input[name="gender"]:checked')?.value;
    const originalComment = document.getElementById('comment-input')?.value;

    // 2. 文字列から「年・月・日」を安全に抽出するヘルパー関数
    function parseBirthDate(birthDateStr) {
        if (!birthDateStr) return { year: '', month: '', day: '' };
        const match = birthDateStr.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
        if (match) {
            return { year: match[1], month: match[2], day: match[3] };
        }
        return { year: '', month: '', day: '' };
    }

    // 3. 隠しコンテナ (幅820px)
    const container = document.createElement('div');
    container.style.cssText = "position:absolute; left:-9999px; top:0; width:820px; background:#fcfbf9; padding:20px; display:block; box-sizing:border-box; font-family: sans-serif;";
    document.body.appendChild(container);

    // --- メモ（コメント）の取得と優先順位の判定 ---
    // 1人目と2人目のデータを安全に取得（'name' プロパティも候補に追加）
    const selfData = window.tempCompatSelfData || {};
    const partnerData = window.tempCompatPartnerData || {};

    // 1人目のメモ候補（comment, name, memo などのプロパティがあればそれを拾う）
    const selfComment = (selfData.comment || selfData.name || selfData.memo || "").trim();

    // 1人目の基本情報
    const selfBirth = selfData.birthDate || ""; 
    const selfGender = selfData.gender || ""; 

    // 1人目の表示名：メモがあればメモを優先、なければ「生年月日 (性別)」にする
    let label1 = "";
    if (selfComment) {
        label1 = selfComment; // 一人目にメモがあればそれを採用！
    } else if (selfBirth) {
        label1 = selfGender ? `${selfBirth} (${selfGender})` : selfBirth;
    } else {
        label1 = "1人目";
    }

    // 2人目のメモ（いま画面に入力されているコメント欄）
    const partnerCommentInput = document.getElementById('comment-input')?.value || "";
    const partnerComment = (partnerData.comment || partnerData.name || partnerData.memo || partnerCommentInput).trim();
    
    const label2 = partnerComment !== "" ? partnerComment : "お相手";

    // 結合してタイトルを作成
    const combinedMemo = `${label1} + ${label2}`;

    let displayHeaderTitle = `相性診断書・${combinedMemo}`;
    let fileBaseName = `相性診断書・${combinedMemo}`;


    // 4. ヘッダーの組み立て（メモがあれば先頭・大きく表示）
    const infoHeader = document.createElement('div');
    infoHeader.style.cssText = "margin-bottom:20px; border-bottom:2px solid #333; padding-bottom:10px; text-align:center;";
    infoHeader.innerHTML = `
        <div style="font-weight:bold; font-size:20px; color:#1f2937; margin-bottom:5px;">${displayHeaderTitle}</div>
        <div style="font-size:13px; color:#6b7280;">作成日: ${new Date().toLocaleDateString()}</div>
    `;
    container.appendChild(infoHeader);

    // 5. 左右並びの親レイアウトを作成
    const flexWrapper = document.createElement('div');
    flexWrapper.style.cssText = "display:flex; justify-content:space-between; gap:15px; margin-bottom:20px; width:100%; box-sizing:border-box;";

    // --- 画面上の現在の算命学パーツをごっそり取得するヘルパー関数 ---
    function captureCurrentParts(titleText) {
        let finalTitle = titleText;

    if (titleText.includes('1人目') && window.tempCompatSelfData) {
        const comment = window.tempCompatSelfData.comment ? window.tempCompatSelfData.comment.trim() : "";
        const birth = window.tempCompatSelfData.birthDate || "";
        // メモがあれば「メモ（生年月日）」、なければ生年月日やデフォルト名にする
        finalTitle = comment ? `${comment}（${birth}）` : (birth ? `1人目（${birth}）` : titleText);
    } else if (titleText.includes('2人目') && window.tempCompatPartnerData) {
        const comment = window.tempCompatPartnerData.comment ? window.tempCompatPartnerData.comment.trim() : "";
        const birth = window.tempCompatPartnerData.birthDate || "";
        finalTitle = comment ? `${comment}（${birth}）` : (birth ? `2人目（${birth}）` : titleText);
    }

        const personCol = document.createElement('div');
        personCol.style.cssText = "width:48%; background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:12px; box-sizing:border-box;";

        const colTitle = document.createElement('div');
        colTitle.style.cssText = "font-weight:bold; font-size:15px; color:#1e3a8a; border-bottom:2px solid #3b82f6; padding-bottom:6px; margin-bottom:12px; text-align:center;";
        colTitle.textContent = finalTitle; // ★ 書き換えたタイトルをセット！
        personCol.appendChild(colTitle);

        const parts = [
            document.querySelector('.main-area'),
            document.getElementById('shugoshin-result'),
            document.getElementById('body-map'),
            document.querySelector('.side-area')
        ];

        parts.forEach(part => {
            if (part) {
                const clone = part.cloneNode(true);
                const titleEl = clone.querySelector ? clone.querySelector('#display-title') : null;
                if (titleEl) titleEl.style.display = 'none';
                
                clone.style.display = 'block';
                clone.style.marginBottom = '12px';
                personCol.appendChild(clone);
            }
        });
        return personCol;
    }

    try {
        // --- 【A】1人目（ご本人）のデータを画面に反映して計算・キャプチャ ---
        if (window.tempCompatSelfData && window.tempCompatSelfData.birthDate) {
            const p1 = parseBirthDate(window.tempCompatSelfData.birthDate);
            if (p1.year) document.getElementById('year-input').value = p1.year;
            if (p1.month) document.getElementById('month-input').value = p1.month;
            if (p1.day) document.getElementById('day-input').value = p1.day;

            if (window.tempCompatSelfData.gender) {
                const gRadio = document.querySelector(`input[name="gender"][value="${window.tempCompatSelfData.gender === '男性' ? 'male' : 'female'}"]`) ||
                               document.querySelector(`input[name="gender"][value="${window.tempCompatSelfData.gender}"]`);
                if (gRadio) gRadio.checked = true;
            }
            if (typeof performCalculation === 'function') performCalculation();
        }
        const col1 = captureCurrentParts('1人目（ご本人）');

        // --- 【B】2人目（お相手）のデータを画面に反映して計算・キャプチャ ---
        if (window.tempCompatPartnerData && window.tempCompatPartnerData.birthDate) {
            const p2 = parseBirthDate(window.tempCompatPartnerData.birthDate);
            if (p2.year) document.getElementById('year-input').value = p2.year;
            if (p2.month) document.getElementById('month-input').value = p2.month;
            if (p2.day) document.getElementById('day-input').value = p2.day;

            if (window.tempCompatPartnerData.gender) {
                const gRadio = document.querySelector(`input[name="gender"][value="${window.tempCompatPartnerData.gender === '男性' ? 'male' : 'female'}"]`) ||
                               document.querySelector(`input[name="gender"][value="${window.tempCompatPartnerData.gender}"]`);
                if (gRadio) gRadio.checked = true;
            }
            if (typeof performCalculation === 'function') performCalculation();
        }
        const col2 = captureCurrentParts('2人目（お相手）');

        flexWrapper.appendChild(col1);
        flexWrapper.appendChild(col2);
        container.appendChild(flexWrapper);

    } finally {
        // --- 【C】画面の入力値と表示をもとの状態に必ず復元する ---
        if (originalYear) document.getElementById('year-input').value = originalYear;
        if (originalMonth) document.getElementById('month-input').value = originalMonth;
        if (originalDay) document.getElementById('day-input').value = originalDay;
        if (originalGender) {
            const gRadio = document.querySelector(`input[name="gender"][value="${originalGender}"]`);
            if (gRadio) gRadio.checked = true;
        }
        if (originalComment) document.getElementById('comment-input').value = originalComment;
        if (typeof performCalculation === 'function') performCalculation();
    }

    // 6. 相性診断のAI結果パーツの追加
    let aiHtmlContent = typeof window.tempCompatResultText !== 'undefined' ? window.tempCompatResultText : "";

    if (aiHtmlContent) {
        const aiPartElement = document.createElement('div');
        aiPartElement.style.cssText = `
            width: 100%;
            margin-top: 10px;
            margin-bottom: 20px;
            padding: 15px;
            background: #ffffff; 
            border: 1px solid #bbf7d0; 
            border-radius: 8px; 
            font-size: 12pt; 
            line-height: 1.6; 
            color: #1f2937;
            box-sizing: border-box;
            word-break: break-all;
        `;
        aiPartElement.innerHTML = `
            <div style="font-weight: bold; font-size: 13pt; margin-bottom: 10px; border-bottom: 2px solid #bbf7d0; padding-bottom: 5px; color: #166534;">
                【相性診断AI結果】
            </div>
            <div>${aiHtmlContent.replace(/\n/g, '<br>')}</div>
        `;
        container.appendChild(aiPartElement);
    }

    // 7. html2canvas で画像化してファイル名を調整してダウンロード
    try {
        const canvas = await html2canvas(container, {
            scale: 2,
            width: 820,
            backgroundColor: "#fcfbf9"
        });

        canvas.toBlob(blob => {
            if (!blob) return;
            
            // ファイル名に使えない特殊文字を安全な記号に置換
            const safeFileName = fileBaseName.replace(/[\/\-\:\*\?\"\<\>\|]/g, '_');

            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${safeFileName}.jpg`;
            
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            console.log("【相性画像出力】ダウンロード完了:", `${safeFileName}.jpg`);
        }, "image/jpeg", 0.9);

    } catch (e) {
        console.error("相性画像生成失敗:", e);
        alert("相性診断画像の生成に失敗しました。");
    } finally {
        document.body.removeChild(container);
    }
}

// チャット結果（追加のやり取り）を既存の鑑定結果欄の末尾に直接追加する関数
function appendChatMessage(sender, text) {
    // ★ 最初にAI鑑定結果が表示されるエリアのIDを指定してください
    const resultArea = document.getElementById('ai-chat-messages'); 
    if (!resultArea) {
        console.error("エラー: 鑑定結果を表示するエリアが見つかりません！");
        return;
    }

    // 追加するメッセージ用の wrapper を作成
    const messageDiv = document.createElement('div');
    messageDiv.style.marginTop = "20px";
    messageDiv.style.padding = "15px";
    messageDiv.style.borderRadius = "8px";
    
    if (sender === 'user') {
        // 自分の質問のスタイル
        messageDiv.style.background = "#f0f4f8";
        messageDiv.style.borderLeft = "4px solid #3182ce";
        messageDiv.innerHTML = `<strong>【追加のご質問】</strong><br>${text.replace(/\n/g, '<br>')}`;
    } else {
        // AIの返答のスタイル
        messageDiv.style.background = "#fffaf0";
        messageDiv.style.borderLeft = "4px solid #dd6b20";
        messageDiv.innerHTML = `<strong>【AIからの回答】</strong><br>${text.replace(/\n/g, '<br>')}`;
    }

    // 既存の鑑定結果の「いちばん下（末尾）」に追加する
    resultArea.appendChild(messageDiv);

    // 追加した場所までスムーズにスクロール
    messageDiv.scrollIntoView({ behavior: 'smooth', block: 'end' });
}

function getChusatsuAndIjoMsgs(chusatsuData) {
    let msgs = [];
    if (chusatsuData.isNenChu) msgs.push("生年中殺");
    if (chusatsuData.isGetsuChu) msgs.push("生月中殺");
    if (chusatsuData.isNichiChu) msgs.push("生日中殺");
    if (chusatsuData.isNishu) msgs.push("宿命二中殺");
    if (chusatsuData.isGokan) msgs.push("互換中殺");
    if (chusatsuData.isNichiza) msgs.push("日座中殺");
    if (chusatsuData.isZen) msgs.push("全中殺");
    
    // 異常干支の表示をここで新しい形式に統一
    if (chusatsuData.ijoCount > 0) {
        const pillarsText = chusatsuData.matchedPillars ? chusatsuData.matchedPillars.join('・') : `${chusatsuData.ijoCount}個`;
        msgs.push(`異常干支（${pillarsText}）`);
    }
    return msgs;
}