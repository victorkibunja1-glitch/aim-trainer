const DEV_MODE = true;
const SETTINGS_KEY ="aimTrainer_settings";

const devSection=document.getElementById("dev-controls");
if(devSection)  {
    devSection.hidden =!DEV_MODE;
}

function saveSettings() {
    const settings= {
        username: document.getElementById("username-input").value.trim() ||"Player 1",
        mode: document.getElementById("mode-select").value,
        difficulty: document.getElementById("difficulty-select").value
    };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function loadSettings() {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return;

    const settings = JSON.parse(raw);
    if(settings.username) document.getElementById("username-input").value=settings.username;
    if(settings.mode) document.getElementById("mode-select").value=settings.mode;
    if(settings.difficulty) document.getElementById("difficulty-select").value=settings.difficulty;
}

document.getElementById("save-settings-btn").addEventListener("click", saveSettings);
window.addEventListener("DOMContentLoaded", loadSettings);

const HISTORY_KEY ="aimTrainer_history";
const LEADERBOARD_KEY ="aimTrainer_leaderboard";

function readArray(key)  {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    try{
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    }
    catch{
        return [];
    }
}

function writeArray(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function renderAllStats(latestSession, history = readArray(HISTORY_KEY), leaderboard = readArray(LEADERBOARD_KEY)) {
  const summaryEl = document.getElementById("results-summary");
  const bestEl = document.getElementById("personal-best-box");
  const lbEl = document.getElementById("leaderboard-list");
  const historyEl = document.getElementById("session-history-list");

  if (latestSession && summaryEl) {
    summaryEl.textContent = `${latestSession.username} (${latestSession.mode} / ${latestSession.difficulty}) — Score: ${latestSession.score ?? 0}, Acc: ${latestSession.accuracy ?? 0}%`;
  }

  if (bestEl) {
    bestEl.innerHTML = leaderboard.length
      ? `<div class="stat-row">Top Score: ${leaderboard[0].username} — ${leaderboard[0].score} pts (${leaderboard[0].accuracy}% acc)</div>`
      : `<div>No personal best recorded yet.</div>`;
  }

  if (lbEl) {
    lbEl.innerHTML = leaderboard.length
      ? leaderboard.map((entry, idx) => `<div class="stat-row">#${idx + 1} ${entry.username} — ${entry.score} pts (${entry.accuracy}% acc)</div>`).join("")
      : `<div>No scores yet.</div>`;
  }

  if (historyEl) {
    historyEl.innerHTML = history.length
      ? history.map((item) => `<div class="stat-row">${item.username}: ${item.score ?? 0} pts, ${item.accuracy ?? 0}% acc, ${item.mode} (${item.difficulty})</div>`).join("")
      : `<div>No session history yet.</div>`;
  }
}
function triggerMissFlash() {
    const flashTarget = document.getElementById("game-arena") || document.body;
    flashTarget.classList.remove("miss-flash");
    void flashTarget.offsetWidth;
    flashTarget.classList.add("miss-flash");

    setTimeout(() => {
        flashTarget.classList.remove("miss-flash");
    }, 250);
}
function recordSession(session) {
  const history = readArray(HISTORY_KEY);
  history.unshift(session);
  const trimmedHistory = history.slice(0, 20);
  writeArray(HISTORY_KEY, trimmedHistory);

  const leaderboard = readArray(LEADERBOARD_KEY);
  const previousBest = leaderboard.length > 0 ? (leaderboard[0].score ?? 0) : 0;
  const sessionScore = session.score ?? 0;

  leaderboard.push({ ...session, score: sessionScore });
  leaderboard.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const topLeaderboard = leaderboard.slice(0, 10);
  writeArray(LEADERBOARD_KEY, topLeaderboard);

  if (typeof AudioFX !== "undefined" && sessionScore > previousBest && sessionScore > 0) {
    AudioFX.playPersonalBest();
  }

  renderAllStats(session, trimmedHistory, topLeaderboard);
}
if (DEV_MODE) {
    const testHitBtn=document.getElementById("test-hit-btn");
    if (testHitBtn) {
        testHitBtn.addEventListener("click", () => {
            AudioFX.playHit();
        });
    }
    const testMissBtn = document.getElementById("test-miss-btn");
    if (testMissBtn) {
        testMissBtn.addEventListener("click", () => {
            AudioFX.playMiss();
            triggerMissFlash();
        });
    }
    const simBtn=document.getElementById("sim-session-btn");
    if (simBtn) {
        simBtn.addEventListener("click", () => {
            const username =document.getElementById("username-input")?.value.trim() || "Player 1";
            const mode =document.getElementById("mode-select")?. value || "takeout";
            const difficulty =document.getElementById("difficulty-select")?.valu || "normal";
            const hits = Math.floor(Math.random() * 20) + 10; 
        const misses = Math.floor(Math.random() * 6);   
        const durationSec = 15;

            const sample = createSessionRecord({
                username,
                mode,
                difficulty,
                hits: Math.floor(Math.random() * 20) + 10,
                misses: Math.floor(Math.random() * 6),
                durationSec: 15
            });
            recordSession(sample);
        });
    }
}

    const clearBtn =document.getElementById("clear-data-btn");
    if (clearBtn) {
        clearBtn.addEventListener("click", () => {
            localStorage.removeItem(SETTINGS_KEY);
             localStorage.removeItem(HISTORY_KEY);
              localStorage.removeItem(LEADERBOARD_KEY);
              const usernameInput = document.getElementById("username-input");
              const modeSelect = document.getElementById("mode-select");
              const difficultySelect = document.getElementById("difficulty-select");

              if (usernameInput) usernameInput.value = "";
              if (modeSelect && modeSelect.options.length > 0) modeSelect.selectedIndex = 0;
              if (difficultySelect && difficultySelect.options.length > 0) difficultySelect.selectedIndex = 0;
              renderAllStats(null, [], []);

              const summaryEl=document.getElementById("results-summary");
              if (summaryEl) {
                summaryEl.textContent="No session recorded yet.";
              }
            });
        }
    window.addEventListener("DOMContentLoaded", () => {
    loadSettings();
    renderAllStats(null);
});
const RECORDS_KEY = "aimTrainer_personalBests";

function createSessionRecord({
  username,
  mode,
  difficulty,
  hits = 0,
  misses = 0,
  completionTime = 0,
  durationSec = null,
  accuracy = null,
  avgTimePerTarget = null,
}) {
  const safeHits = Math.max(0, Number(hits) || 0);
  const safeMisses = Math.max(0, Number(misses) || 0);
  const totalShots = safeHits + safeMisses;
  const timeSec = Math.max(0, Number(completionTime ?? durationSec ?? 0) || 0);

  const computedAccuracy =
    accuracy !== null && accuracy !== undefined
      ? Number(Number(accuracy).toFixed(1))
      : totalShots > 0
      ? Number(((safeHits / totalShots) * 100).toFixed(1))
      : 0;

  const computedAvgTime =
    avgTimePerTarget !== null && avgTimePerTarget !== undefined
      ? Number(Number(avgTimePerTarget).toFixed(3))
      : safeHits > 0
      ? Number((timeSec / safeHits).toFixed(3))
      : 0;

  const currentSettings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
  const cleanUsername =
    (username && String(username).trim()) ||
    document.getElementById("username-input")?.value.trim() ||
    currentSettings.username ||
    "Player 1";
    const score = Math.round(safeHits * 100 * (computedAccuracy / 100));

return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    username: cleanUsername,
    mode: mode || document.getElementById("mode-select")?.value || "takeout",
    difficulty:
      difficulty || document.getElementById("difficulty-select")?.value || "normal",
    hits: safeHits,
    misses: safeMisses,
    accuracy: computedAccuracy,
    score,
    completionTime: Number(timeSec.toFixed(2)),
    avgTimePerTarget: computedAvgTime,
    timestamp: Date.now(),
  };
}

function readRecords() {
  const raw = localStorage.getItem(RECORDS_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeRecords(records) {
  localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
}

function isBetterRecord(candidate, currentBest) {
  if (!currentBest) return true;

  if (candidate.mode === "takeout" || candidate.mode === "take-out") {
    if (candidate.completionTime !== currentBest.completionTime) {
      return candidate.completionTime < currentBest.completionTime;
    }
    return candidate.accuracy > currentBest.accuracy;
  }

  if (candidate.hits !== currentBest.hits) {
    return candidate.hits > currentBest.hits;
  }
  return candidate.accuracy > currentBest.accuracy;
}

function updatePersonalBest(record) {
  const records = readRecords();
  const key = `${record.mode}_${record.difficulty}`;
  const existing = records[key] || null;
  const isNewBest = isBetterRecord(record, existing);

  if (isNewBest) {
    records[key] = {
      username: record.username,
      mode: record.mode,
      difficulty: record.difficulty,
      hits: record.hits,
      misses: record.misses,
      accuracy: record.accuracy,
      completionTime: record.completionTime,
      avgTimePerTarget: record.avgTimePerTarget,
      timestamp: record.timestamp,
    };
    writeRecords(records);
  }

  return { isNewBest, best: records[key] };
}

function sortLeaderboard(entries) {
  return [...entries].sort((a, b) => {
    const aIsTakeOut = a.mode === "takeout" || a.mode === "take-out";
    const bIsTakeOut = b.mode === "takeout" || b.mode === "take-out";

    if (aIsTakeOut && bIsTakeOut) {
      if (a.completionTime !== b.completionTime) return a.completionTime - b.completionTime;
      return b.accuracy - a.accuracy;
    }
    if (b.hits !== a.hits) return b.hits - a.hits;
});
}



const AudioFX = (() => {
    let ctx = null;

    function getContext() {
        if (!ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                ctx = new AudioCtx();
            }
        }
        if (ctx && ctx.state === "suspended") {
            ctx.resume().catch(() => {});
        }
        return ctx;
    }

    function isSoundEnabled() {
        try {
            const raw = localStorage.getItem("aim_trainer_settings");
            if (!raw) return true;
            const parsed = JSON.parse(raw);
            return parsed.soundEnabled !== false;
        } catch {
            return true;
        }
    }

    function playTone({ freq = 440, endFreq = null, duration = 0.08, type = "sine", gainPeak = 0.15 }) {
        if (!isSoundEnabled()) return;
        const audioCtx = getContext();
        if (!audioCtx) return;

        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    return {
        playHit() {
            playTone({ freq: 620, endFreq: 940, duration: 0.07, type: "triangle", gainPeak: 0.16 });
        },
        playMiss() {
            playTone({ freq: 210, endFreq: 110, duration: 0.12, type: "sawtooth", gainPeak: 0.10 });
        },
        playPersonalBest() {
            playTone({ freq: 523.25, duration: 0.10, type: "triangle", gainPeak: 0.16 });
            setTimeout(() => playTone({ freq: 659.25, duration: 0.10, type: "triangle", gainPeak: 0.16 }), 90);
            setTimeout(() => playTone({ freq: 783.99, duration: 0.18, type: "triangle", gainPeak: 0.18 }), 180);
        }
    };
})();
