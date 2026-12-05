const DEV_MODE = true;//Flip to false before final merge/submission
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

function createSessionRecord({username, mode, difficulty, hits, misses, durationSec}) {
    const totalShots = hits + misses;
    const accuracy = totalShots > 0 ? Number(((hits / totalShots) * 100) .toFixed (1)) : 0;
    const avgReactionMs = hits > 0 ? Math.round((durationSec * 1000) / hits) : 0;
    const score = Math.round( hits * 100 *(accuracy / 100));

    return {
        id: Date.now(),
        username: username || "Player 1",
        mode,
        difficulty,
        hits,
        misses,
        accuracy,
        avgReactionMs,
        score,
        playedAt: new Date(). toLocaleString()
    };
}

function recordSession(session) {
    const history = readArray(HISTORY_KEY);
    history.unshift(session);
    writeArray(HISTORY_KEY, history.slice(0 , 20)); // keep latest 20 sessions

    const leaderboard = readArray(LEADERBOARD_KEY);
    leaderboard.push(session);
    leaderboard.sort((a, b) => b.score-a.score);
    writeArray(LEADERBOARD_KEY, leaderboard.slice(0, 10)); // Top 10 scores

    renderAllStats(session, history, leaderboard);
}
function renderAllStats(latestSession, history =readArray(HISTORY_KEY), leaderboard =readArray(LEADERBOARD_KEY)) {
    const summaryEl =document.getElementById("results-summary");
    const bestEl =document.getElementById("personal-best-box");
    const lbEl =document.getElementById("leaderboard-list");
    const historyEl =document.getElementById("session-history-list");

    if(latestSession && summaryEl)  {
        summaryEl.textContent = '${latestSession.username} (${latestSession.mode} / ${latestSession.difficulty})-Score: ${latestSession.score} | Accuracy: ${latestSession.accuracy}% | Avg Time/Hit: ${latestSession.avgReactionMs} ms';
    }
    
    if(bestEl) {
        lbEl.innerHTML =leaderboard.length
        ? leaderboard.map((entry, idx) => `<div>#${entry.username}-${entry.score} pts (${entry.accuracy}%)</div>`).join("")
        : "<div>No scores yet.</div>";
    }
    if (historyEl) {
        historyEl.innerHTML = history.length
        ? history.map((item) => `<div>${item.username}: ${item.score} pts. ${item.accuracy}% acc. ${item.mode} (${ item.difficulty})</div>`).join("")
        :`<div>No session history yet.</div>`;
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
    const previousBest = leaderboard.length > 0 ? leaderboard[0].score : 0;

    leaderboard.push(session);
    leaderboard.sort((a, b) => b.score - a.score);
    const topLeaderboard = leaderboard.slice(0, 10);
    writeArray(LEADERBOARD_KEY, topLeaderboard);

    if (typeof AudioFX !== "undefined" && session.score > previousBest && session.score > 0) {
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
            const hits = Math.floor(Math.random() * 20) + 10; // 10–29 hits
        const misses = Math.floor(Math.random() * 6);   // 0–5 misses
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

// js/audio.js - Lightweight Web Audio API synthesizer for Aim Trainer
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
