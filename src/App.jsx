import { useState, useEffect, useRef } from "react";
import {
  LineChart, Line, BarChart, Bar, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ReferenceLine, ResponsiveContainer, Area, AreaChart,
} from "recharts";

// ─── DATA ───────────────────────────────────────────────────────────────────
const PASSING_GRADES = {
  umum: { TWK: 65, TIU: 80, TKP: 166, label: "Formasi Umum" },
  cumlaude: { TWK: null, TIU: 85, TKP: null, kumulatif: 311, label: "Cumlaude / Diaspora" },
  disabilitas: { TWK: null, TIU: 60, TKP: null, kumulatif: 286, label: "Disabilitas / Papua / Daerah Tertinggal" },
};

const MAX_SCORES = { TWK: 150, TIU: 175, TKP: 225, total: 550 };
const MAX_SOAL = { TWK: 30, TIU: 35, TKP: 45 };

const SCORE_PER_CORRECT = { TWK: 5, TIU: 5, TKP: null };

const STORAGE_KEY = "cpns_tracker_v2";

function loadData() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}
function saveData(d) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function getStatus(scores, formasi = "umum") {
  const pg = PASSING_GRADES[formasi];
  const total = (scores.TWK || 0) + (scores.TIU || 0) + (scores.TKP || 0);
  if (formasi === "umum") {
    const twkOk = (scores.TWK || 0) >= pg.TWK;
    const tiuOk = (scores.TIU || 0) >= pg.TIU;
    const tkpOk = (scores.TKP || 0) >= pg.TKP;
    const allPass = twkOk && tiuOk && tkpOk;
    return {
      overall: allPass ? "LULUS" : "TIDAK LULUS",
      color: allPass ? "green" : "red",
      TWK: twkOk ? "aman" : "kurang",
      TIU: tiuOk ? "aman" : "kurang",
      TKP: tkpOk ? "aman" : "kurang",
      total,
    };
  } else {
    const tiuOk = pg.TIU ? (scores.TIU || 0) >= pg.TIU : true;
    const kumOk = total >= (pg.kumulatif || 0);
    return {
      overall: tiuOk && kumOk ? "LULUS" : "TIDAK LULUS",
      color: tiuOk && kumOk ? "green" : "red",
      total,
    };
  }
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function formatDuration(ms) {
  if (ms <= 0) return "00:00:00";
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

function ScoreBar({ label, value, max, passing, status }) {
  const pct = Math.min((value / max) * 100, 100);
  const passingPct = (passing / max) * 100;
  const colors = {
    aman: "#22c55e",
    kurang: "#ef4444",
    default: "#60a5fa",
  };
  const barColor = status ? colors[status] || colors.default : colors.default;

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "#94a3b8", letterSpacing: 0.5 }}>
          {label}
        </span>
        <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 13, color: barColor, fontWeight: 700 }}>
          {value ?? 0} / {max}
        </span>
      </div>
      <div style={{ height: 10, background: "#1e293b", borderRadius: 5, position: "relative", overflow: "visible" }}>
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            background: barColor,
            borderRadius: 4,
            transition: "width 0.5s cubic-bezier(.4,0,.2,1)",
          }}
        />
        {/* Passing line */}
        <div
          style={{
            position: "absolute",
            left: `${passingPct}%`,
            top: -4,
            bottom: -4,
            width: 2,
            background: "#f59e0b",
            borderRadius: 2,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: `${passingPct}%`,
            top: -18,
            transform: "translateX(-50%)",
            fontSize: 9,
            color: "#f59e0b",
            fontFamily: "'Space Mono', monospace",
            whiteSpace: "nowrap",
          }}
        >
          min {passing}
        </div>
      </div>
    </div>
  );
}

function CountdownTimer({ testTime, onReset }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!testTime) return null;
  const target = new Date(testTime).getTime();
  const diff = target - now;
  const started = diff <= 0;

  return (
    <div
      style={{
        background: started ? "rgba(239,68,68,0.1)" : "rgba(251,191,36,0.08)",
        border: `1px solid ${started ? "#ef4444" : "#f59e0b"}`,
        borderRadius: 12,
        padding: "14px 18px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        marginBottom: 18,
      }}
    >
      <div>
        <div style={{ fontSize: 11, color: "#94a3b8", fontFamily: "'Space Mono', monospace", letterSpacing: 1 }}>
          {started ? "⚡ TES SEDANG BERLANGSUNG" : "⏳ HITUNG MUNDUR TES"}
        </div>
        <div
          style={{
            fontFamily: "'Space Mono', monospace",
            fontSize: 28,
            fontWeight: 700,
            color: started ? "#ef4444" : "#f59e0b",
            letterSpacing: 2,
            marginTop: 2,
          }}
        >
          {started ? "MULAI!" : formatDuration(diff)}
        </div>
        <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
          {new Date(testTime).toLocaleString("id-ID", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      </div>
      <button
        onClick={onReset}
        style={{
          background: "rgba(255,255,255,0.05)",
          border: "1px solid #334155",
          color: "#94a3b8",
          borderRadius: 8,
          padding: "6px 12px",
          cursor: "pointer",
          fontFamily: "'Space Mono', monospace",
          fontSize: 11,
        }}
      >
        Reset
      </button>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [data, setData] = useState(() => {
    const d = loadData();
    return {
      profiles: d.profiles || [],
      activeProfile: d.activeProfile || null,
      testTime: d.testTime || null,
    };
  });

  const [page, setPage] = useState("dashboard");
  const [modal, setModal] = useState(null); // 'addProfile' | 'editScore' | 'setTime' | 'info'
  const [editScoreData, setEditScoreData] = useState({});
  const [newProfileName, setNewProfileName] = useState("");
  const [newProfileFormasi, setNewProfileFormasi] = useState("umum");
  const [newTestTime, setNewTestTime] = useState("");
  const [toast, setToast] = useState(null);

  const persist = (next) => {
    setData(next);
    saveData(next);
  };

  const showToast = (msg, type = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  };

  const activeProfile = data.profiles.find((p) => p.id === data.activeProfile);

  // ── Profile ops
  const addProfile = () => {
    if (!newProfileName.trim()) return showToast("Nama profil wajib diisi", "err");
    if (data.profiles.length >= 3) return showToast("Maksimal 3 profil", "err");
    const p = {
      id: Date.now().toString(),
      name: newProfileName.trim(),
      formasi: newProfileFormasi,
      sessions: [],
    };
    const next = {
      ...data,
      profiles: [...data.profiles, p],
      activeProfile: data.activeProfile || p.id,
    };
    persist(next);
    setNewProfileName("");
    setModal(null);
    showToast(`Profil "${p.name}" dibuat!`);
  };

  const deleteProfile = (id) => {
    const next = {
      ...data,
      profiles: data.profiles.filter((p) => p.id !== id),
      activeProfile: data.activeProfile === id ? (data.profiles.find((p) => p.id !== id)?.id || null) : data.activeProfile,
    };
    persist(next);
    showToast("Profil dihapus");
  };

  // ── Score ops
  const saveScore = () => {
    const { TWK, TIU, TKP, date, note } = editScoreData;
    if (!TWK && !TIU && !TKP) return showToast("Isi minimal satu nilai", "err");
    const session = {
      id: Date.now().toString(),
      date: date || new Date().toISOString().slice(0, 10),
      note: note || "",
      TWK: Number(TWK) || 0,
      TIU: Number(TIU) || 0,
      TKP: Number(TKP) || 0,
    };
    const next = {
      ...data,
      profiles: data.profiles.map((p) =>
        p.id === data.activeProfile ? { ...p, sessions: [session, ...p.sessions] } : p
      ),
    };
    persist(next);
    setModal(null);
    setEditScoreData({});
    showToast("Nilai disimpan!");
  };

  const deleteSession = (sid) => {
    const next = {
      ...data,
      profiles: data.profiles.map((p) =>
        p.id === data.activeProfile ? { ...p, sessions: p.sessions.filter((s) => s.id !== sid) } : p
      ),
    };
    persist(next);
    showToast("Sesi dihapus");
  };

  const saveTestTime = () => {
    if (!newTestTime) return showToast("Pilih waktu tes", "err");
    persist({ ...data, testTime: newTestTime });
    setModal(null);
    showToast("Waktu tes disimpan!");
  };

  const latestSession = activeProfile?.sessions?.[0];
  const latestStatus = latestSession ? getStatus(latestSession, activeProfile?.formasi) : null;

  // Trend: last 5 sessions
  const trend = activeProfile?.sessions?.slice(0, 5).reverse() || [];

  // ─── STYLES ────────────────────────────────────────────────────────────────
  const S = {
    app: {
      minHeight: "100vh",
      background: "#080e1a",
      color: "#e2e8f0",
      fontFamily: "'DM Sans', sans-serif",
      position: "relative",
    },
    header: {
      background: "rgba(8,14,26,0.9)",
      backdropFilter: "blur(12px)",
      borderBottom: "1px solid #1e293b",
      padding: "0 20px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      height: 56,
      position: "sticky",
      top: 0,
      zIndex: 100,
    },
    logo: {
      fontFamily: "'Space Mono', monospace",
      fontWeight: 700,
      fontSize: 16,
      color: "#38bdf8",
      letterSpacing: 2,
    },
    logoSub: { color: "#475569", fontSize: 10, letterSpacing: 3 },
    nav: { display: "flex", gap: 4 },
    navBtn: (active) => ({
      background: active ? "rgba(56,189,248,0.12)" : "transparent",
      border: active ? "1px solid rgba(56,189,248,0.3)" : "1px solid transparent",
      color: active ? "#38bdf8" : "#64748b",
      borderRadius: 8,
      padding: "6px 12px",
      cursor: "pointer",
      fontFamily: "'Space Mono', monospace",
      fontSize: 11,
      letterSpacing: 1,
      transition: "all 0.2s",
    }),
    container: { maxWidth: 640, margin: "0 auto", padding: "20px 16px 80px" },
    card: {
      background: "rgba(15,23,42,0.8)",
      border: "1px solid #1e293b",
      borderRadius: 16,
      padding: 20,
      marginBottom: 16,
    },
    sectionTitle: {
      fontFamily: "'Space Mono', monospace",
      fontSize: 12,
      color: "#475569",
      letterSpacing: 2,
      textTransform: "uppercase",
      marginBottom: 14,
    },
    btn: (variant = "primary") => ({
      background:
        variant === "primary"
          ? "linear-gradient(135deg,#0ea5e9,#6366f1)"
          : variant === "danger"
          ? "rgba(239,68,68,0.15)"
          : "rgba(255,255,255,0.06)",
      border: variant === "danger" ? "1px solid rgba(239,68,68,0.3)" : "1px solid transparent",
      color: variant === "danger" ? "#ef4444" : "#fff",
      borderRadius: 10,
      padding: "13px 18px",
      cursor: "pointer",
      fontFamily: "'DM Sans', sans-serif",
      fontWeight: 600,
      fontSize: 15,
      transition: "opacity 0.2s",
      minHeight: 48,
    }),
    input: {
      background: "#0f172a",
      border: "1px solid #1e293b",
      borderRadius: 10,
      color: "#e2e8f0",
      fontFamily: "'DM Sans', sans-serif",
      fontSize: 16,
      padding: "12px 14px",
      width: "100%",
      boxSizing: "border-box",
      outline: "none",
    },
    label: { fontSize: 13, color: "#64748b", marginBottom: 8, display: "block", fontFamily: "'Space Mono', monospace", letterSpacing: 1 },
    overlay: {
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.7)",
      backdropFilter: "blur(6px)",
      zIndex: 200,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 16,
    },
    modalBox: {
      background: "#0f172a",
      border: "1px solid #1e293b",
      borderRadius: 20,
      padding: 24,
      width: "100%",
      maxWidth: 420,
      maxHeight: "90vh",
      overflowY: "auto",
    },
    modalTitle: {
      fontFamily: "'Space Mono', monospace",
      fontSize: 14,
      color: "#38bdf8",
      letterSpacing: 2,
      marginBottom: 18,
    },
    statusChip: (color) => ({
      display: "inline-block",
      background: color === "green" ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)",
      border: `1px solid ${color === "green" ? "#22c55e" : "#ef4444"}`,
      color: color === "green" ? "#22c55e" : "#ef4444",
      borderRadius: 20,
      padding: "2px 10px",
      fontSize: 11,
      fontFamily: "'Space Mono', monospace",
      fontWeight: 700,
      letterSpacing: 1,
    }),
  };

  // ─── PAGES ─────────────────────────────────────────────────────────────────

  const renderDashboard = () => (
    <div>
      {/* Countdown */}
      {data.testTime && (
        <CountdownTimer testTime={data.testTime} onReset={() => persist({ ...data, testTime: null })} />
      )}

      {/* Profile selector */}
      <div style={S.card}>
        <div style={S.sectionTitle}>Profil Aktif</div>
        {data.profiles.length === 0 ? (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{ fontSize: 36, marginBottom: 8 }}>👤</div>
            <div style={{ color: "#475569", fontSize: 14, marginBottom: 16 }}>Belum ada profil. Buat profil pertama!</div>
            <button style={S.btn()} onClick={() => setModal("addProfile")}>+ Buat Profil</button>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              {data.profiles.map((p) => (
                <button
                  key={p.id}
                  onClick={() => persist({ ...data, activeProfile: p.id })}
                  style={{
                    background: p.id === data.activeProfile ? "rgba(56,189,248,0.15)" : "rgba(255,255,255,0.04)",
                    border: `1px solid ${p.id === data.activeProfile ? "#38bdf8" : "#1e293b"}`,
                    color: p.id === data.activeProfile ? "#38bdf8" : "#94a3b8",
                    borderRadius: 10,
                    padding: "8px 14px",
                    cursor: "pointer",
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: 13,
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <span>{p.id === data.activeProfile ? "✦" : "○"}</span>
                  {p.name}
                  <span style={{ fontSize: 10, color: "#475569" }}>[{PASSING_GRADES[p.formasi]?.label?.split(" ")[0]}]</span>
                </button>
              ))}
              {data.profiles.length < 3 && (
                <button
                  onClick={() => setModal("addProfile")}
                  style={{
                    background: "transparent",
                    border: "1px dashed #334155",
                    color: "#475569",
                    borderRadius: 10,
                    padding: "8px 14px",
                    cursor: "pointer",
                    fontSize: 13,
                  }}
                >
                  +
                </button>
              )}
            </div>
            {activeProfile && (
              <div style={{ fontSize: 12, color: "#475569", display: "flex", gap: 12, flexWrap: "wrap" }}>
                <span>Formasi: <b style={{ color: "#94a3b8" }}>{PASSING_GRADES[activeProfile.formasi]?.label}</b></span>
                <span>Total Sesi: <b style={{ color: "#94a3b8" }}>{activeProfile.sessions.length}</b></span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Latest score */}
      {activeProfile && (
        <div style={S.card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={S.sectionTitle}>Nilai Tryout Terakhir</div>
            {latestStatus && <span style={S.statusChip(latestStatus.color)}>{latestStatus.overall}</span>}
          </div>
          {latestSession ? (
            <>
              <ScoreBar
                label="TWK — Tes Wawasan Kebangsaan"
                value={latestSession.TWK}
                max={MAX_SCORES.TWK}
                passing={PASSING_GRADES[activeProfile.formasi].TWK || 0}
                status={latestStatus?.TWK}
              />
              <ScoreBar
                label="TIU — Tes Intelegensi Umum"
                value={latestSession.TIU}
                max={MAX_SCORES.TIU}
                passing={PASSING_GRADES[activeProfile.formasi].TIU || 0}
                status={latestStatus?.TIU}
              />
              <ScoreBar
                label="TKP — Tes Karakteristik Pribadi"
                value={latestSession.TKP}
                max={MAX_SCORES.TKP}
                passing={PASSING_GRADES[activeProfile.formasi].TKP || 0}
                status={latestStatus?.TKP}
              />
              <div
                style={{
                  marginTop: 14,
                  paddingTop: 14,
                  borderTop: "1px solid #1e293b",
                  display: "flex",
                  justifyContent: "space-between",
                  fontFamily: "'Space Mono', monospace",
                  fontSize: 13,
                }}
              >
                <span style={{ color: "#64748b" }}>TOTAL NILAI</span>
                <span style={{ color: "#e2e8f0", fontWeight: 700 }}>
                  {latestStatus.total} / {MAX_SCORES.total}
                </span>
              </div>
            </>
          ) : (
            <div style={{ textAlign: "center", padding: "16px 0", color: "#475569", fontSize: 14 }}>
              Belum ada sesi tryout. Catat nilai pertamamu!
            </div>
          )}
          <button
            style={{ ...S.btn(), marginTop: 14, width: "100%", textAlign: "center" }}
            onClick={() => { setEditScoreData({ date: new Date().toISOString().slice(0, 10) }); setModal("editScore"); }}
          >
            + Catat Nilai Tryout
          </button>
        </div>
      )}

      {/* Quick actions */}
      {activeProfile && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <button
            style={{
              ...S.card,
              textAlign: "left",
              cursor: "pointer",
              padding: "14px 16px",
              border: "1px solid #1e293b",
              background: "rgba(15,23,42,0.8)",
            }}
            onClick={() => { setNewTestTime(data.testTime || ""); setModal("setTime"); }}
          >
            <div style={{ fontSize: 20, marginBottom: 6 }}>⏰</div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Atur Waktu Tes</div>
            <div style={{ fontSize: 11, color: "#475569" }}>{data.testTime ? "Tersimpan" : "Belum diatur"}</div>
          </button>
          <button
            style={{ ...S.card, textAlign: "left", cursor: "pointer", padding: "14px 16px", border: "1px solid #1e293b", background: "rgba(15,23,42,0.8)" }}
            onClick={() => setModal("info")}
          >
            <div style={{ fontSize: 20, marginBottom: 6 }}>📋</div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Info Passing Grade</div>
            <div style={{ fontSize: 11, color: "#475569" }}>Data resmi SKD</div>
          </button>
        </div>
      )}
    </div>
  );

  const renderHistory = () => (
    <div>
      <div style={S.card}>
        <div style={S.sectionTitle}>Riwayat Sesi Tryout</div>
        {!activeProfile ? (
          <div style={{ color: "#475569", textAlign: "center", padding: "20px 0" }}>Pilih profil terlebih dahulu</div>
        ) : activeProfile.sessions.length === 0 ? (
          <div style={{ color: "#475569", textAlign: "center", padding: "20px 0" }}>Belum ada riwayat sesi</div>
        ) : (
          activeProfile.sessions.map((s, i) => {
            const st = getStatus(s, activeProfile.formasi);
            return (
              <div
                key={s.id}
                style={{
                  background: "#080e1a",
                  border: "1px solid #1e293b",
                  borderRadius: 12,
                  padding: "12px 14px",
                  marginBottom: 10,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div>
                    <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "#64748b" }}>
                      {s.date} {s.note && `· ${s.note}`}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 18, marginTop: 2 }}>
                      Total: <span style={{ color: st.color === "green" ? "#22c55e" : "#ef4444" }}>{st.total}</span>
                      <span style={{ color: "#334155", fontSize: 13, fontWeight: 400 }}> / {MAX_SCORES.total}</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span style={S.statusChip(st.color)}>{st.overall}</span>
                    <button
                      onClick={() => deleteSession(s.id)}
                      style={{ background: "transparent", border: "none", color: "#475569", cursor: "pointer", fontSize: 16 }}
                    >
                      ×
                    </button>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, fontSize: 12, fontFamily: "'Space Mono', monospace", flexWrap: "wrap" }}>
                  {["TWK", "TIU", "TKP"].map((k) => {
                    const pg = PASSING_GRADES[activeProfile.formasi][k];
                    const val = s[k];
                    const ok = pg ? val >= pg : true;
                    return (
                      <span
                        key={k}
                        style={{
                          background: ok ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
                          border: `1px solid ${ok ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"}`,
                          color: ok ? "#22c55e" : "#ef4444",
                          borderRadius: 6,
                          padding: "2px 8px",
                          fontSize: 11,
                        }}
                      >
                        {k}: <b>{val}</b>{pg ? ` / ${pg}` : ""}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Trend mini chart */}
      {trend.length > 1 && (
        <div style={S.card}>
          <div style={S.sectionTitle}>Tren 5 Sesi Terakhir</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 80 }}>
            {trend.map((s, i) => {
              const total = s.TWK + s.TIU + s.TKP;
              const h = Math.max((total / MAX_SCORES.total) * 70, 6);
              const passed = getStatus(s, activeProfile.formasi).color === "green";
              return (
                <div key={s.id} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                  <div style={{ fontSize: 9, color: "#475569", fontFamily: "'Space Mono', monospace" }}>{total}</div>
                  <div
                    style={{
                      width: "100%",
                      height: h,
                      background: passed ? "#22c55e" : "#ef4444",
                      borderRadius: 3,
                      opacity: 0.8,
                    }}
                  />
                  <div style={{ fontSize: 9, color: "#334155" }}>{s.date.slice(5)}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  const renderGrafik = () => {
    if (!activeProfile) return (
      <div style={S.card}>
        <div style={{ color: "#475569", textAlign: "center", padding: "40px 0", fontSize: 14 }}>
          Pilih profil terlebih dahulu untuk melihat grafik
        </div>
      </div>
    );

    const sessions = [...(activeProfile.sessions || [])].reverse(); // oldest first
    const pg = PASSING_GRADES[activeProfile.formasi];

    if (sessions.length === 0) return (
      <div style={S.card}>
        <div style={{ color: "#475569", textAlign: "center", padding: "40px 0", fontSize: 14 }}>
          Belum ada data sesi. Catat nilai tryout terlebih dahulu!
        </div>
      </div>
    );

    // ── chart data
    const lineData = sessions.map((s, i) => ({
      label: s.date.slice(5),
      TWK: s.TWK,
      TIU: s.TIU,
      TKP: s.TKP,
      Total: s.TWK + s.TIU + s.TKP,
      note: s.note,
    }));

    const latest = sessions[sessions.length - 1];
    const latestTotal = latest.TWK + latest.TIU + latest.TKP;
    const best = sessions.reduce((a, b) => (a.TWK + a.TIU + a.TKP > b.TWK + b.TIU + b.TKP ? a : b));
    const bestTotal = best.TWK + best.TIU + best.TKP;
    const avg = (key) => Math.round(sessions.reduce((s, r) => s + r[key], 0) / sessions.length);

    // radar data (latest vs best)
    const radarData = [
      { subject: "TWK", latest: latest.TWK, best: best.TWK, max: MAX_SCORES.TWK },
      { subject: "TIU", latest: latest.TIU, best: best.TIU, max: MAX_SCORES.TIU },
      { subject: "TKP", latest: latest.TKP, best: best.TKP, max: MAX_SCORES.TKP },
    ];

    // improvement trend
    const improved = sessions.length >= 2
      ? ((sessions[sessions.length - 1].TWK + sessions[sessions.length - 1].TIU + sessions[sessions.length - 1].TKP) -
         (sessions[0].TWK + sessions[0].TIU + sessions[0].TKP))
      : 0;

    const customTooltipStyle = {
      background: "#0f172a",
      border: "1px solid #1e293b",
      borderRadius: 10,
      fontFamily: "'Space Mono', monospace",
      fontSize: 11,
      color: "#e2e8f0",
      padding: "8px 12px",
    };

    const CustomTooltip = ({ active, payload, label }) => {
      if (!active || !payload?.length) return null;
      return (
        <div style={customTooltipStyle}>
          <div style={{ color: "#64748b", marginBottom: 4 }}>{label}</div>
          {payload.map((p) => (
            <div key={p.name} style={{ color: p.color }}>{p.name}: <b>{p.value}</b></div>
          ))}
        </div>
      );
    };

    const statCard = (label, value, sub, color = "#38bdf8") => (
      <div style={{
        background: "#080e1a",
        border: "1px solid #1e293b",
        borderRadius: 12,
        padding: "14px 16px",
      }}>
        <div style={{ fontSize: 10, color: "#475569", fontFamily: "'Space Mono', monospace", letterSpacing: 1, marginBottom: 4 }}>{label}</div>
        <div style={{ fontSize: 22, fontWeight: 700, color, fontFamily: "'Space Mono', monospace" }}>{value}</div>
        {sub && <div style={{ fontSize: 10, color: "#334155", marginTop: 2 }}>{sub}</div>}
      </div>
    );

    return (
      <div>
        {/* Stat summary row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
          {statCard("TOTAL SESI", sessions.length, "tryout dicatat")}
          {statCard("TERBAIK", bestTotal, `${best.date.slice(5)}`, "#22c55e")}
          {statCard("PROGRESS", (improved >= 0 ? "+" : "") + improved, "dari sesi pertama", improved >= 0 ? "#22c55e" : "#ef4444")}
          {statCard("RATA-RATA", avg("TWK") + avg("TIU") + avg("TKP"), "total per sesi", "#f59e0b")}
        </div>

        {/* Line chart – total trend */}
        <div style={S.card}>
          <div style={S.sectionTitle}>Tren Total Nilai</div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={lineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="label" tick={{ fill: "#475569", fontSize: 10, fontFamily: "'Space Mono', monospace" }} />
              <YAxis domain={[0, MAX_SCORES.total]} tick={{ fill: "#475569", fontSize: 10, fontFamily: "'Space Mono', monospace" }} />
              <Tooltip content={<CustomTooltip />} />
              {activeProfile.formasi === "umum" && (
                <ReferenceLine y={PASSING_GRADES.umum.TWK + PASSING_GRADES.umum.TIU + PASSING_GRADES.umum.TKP}
                  stroke="#f59e0b" strokeDasharray="4 4"
                  label={{ value: "Min PG", fill: "#f59e0b", fontSize: 9, fontFamily: "'Space Mono', monospace" }} />
              )}
              <Area type="monotone" dataKey="Total" stroke="#38bdf8" strokeWidth={2} fill="url(#totalGrad)" dot={{ fill: "#38bdf8", r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Line chart – per subtests */}
        <div style={S.card}>
          <div style={S.sectionTitle}>Nilai Per Sub-Tes</div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={lineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="label" tick={{ fill: "#475569", fontSize: 10, fontFamily: "'Space Mono', monospace" }} />
              <YAxis tick={{ fill: "#475569", fontSize: 10, fontFamily: "'Space Mono', monospace" }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "#64748b", paddingTop: 6 }} />
              {pg.TWK && <ReferenceLine y={pg.TWK} stroke="#60a5fa" strokeDasharray="3 3" />}
              {pg.TIU && <ReferenceLine y={pg.TIU} stroke="#a78bfa" strokeDasharray="3 3" />}
              {pg.TKP && <ReferenceLine y={pg.TKP} stroke="#34d399" strokeDasharray="3 3" />}
              <Line type="monotone" dataKey="TWK" stroke="#60a5fa" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="TIU" stroke="#a78bfa" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="TKP" stroke="#34d399" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
          <div style={{ marginTop: 8, display: "flex", gap: 12, flexWrap: "wrap" }}>
            {[
              { key: "TWK", color: "#60a5fa", pg: pg.TWK },
              { key: "TIU", color: "#a78bfa", pg: pg.TIU },
              { key: "TKP", color: "#34d399", pg: pg.TKP },
            ].map(({ key, color, pg: passing }) => passing && (
              <div key={key} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "#475569", fontFamily: "'Space Mono', monospace" }}>
                <div style={{ width: 16, height: 2, background: color, opacity: 0.5 }} />
                min {key}: {passing}
              </div>
            ))}
          </div>
        </div>

        {/* Bar chart comparison */}
        <div style={S.card}>
          <div style={S.sectionTitle}>Perbandingan Sesi (Bar)</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={lineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="label" tick={{ fill: "#475569", fontSize: 10, fontFamily: "'Space Mono', monospace" }} />
              <YAxis tick={{ fill: "#475569", fontSize: 10, fontFamily: "'Space Mono', monospace" }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "#64748b", paddingTop: 6 }} />
              <Bar dataKey="TWK" stackId="a" fill="#60a5fa" radius={[0,0,0,0]} />
              <Bar dataKey="TIU" stackId="a" fill="#a78bfa" />
              <Bar dataKey="TKP" stackId="a" fill="#34d399" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Radar chart – latest vs best */}
        {sessions.length >= 2 && latest.id !== best.id && (
          <div style={S.card}>
            <div style={S.sectionTitle}>Radar: Terakhir vs Terbaik</div>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#1e293b" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: "#64748b", fontFamily: "'Space Mono', monospace", fontSize: 12 }} />
                <PolarRadiusAxis angle={90} domain={[0, 175]} tick={{ fill: "#334155", fontSize: 9 }} />
                <Radar name="Terakhir" dataKey="latest" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.2} strokeWidth={2} />
                <Radar name="Terbaik" dataKey="best" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.15} strokeWidth={2} />
                <Legend wrapperStyle={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "#64748b" }} />
                <Tooltip content={<CustomTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Analisis Kelemahan */}
        <div style={S.card}>
          <div style={S.sectionTitle}>⚠ Analisis Kelemahan</div>
          <div style={{ fontSize: 12, color: "#475569", marginBottom: 14 }}>
            Rata-rata nilai kamu vs passing grade. Sub-tes merah perlu perhatian lebih.
          </div>
          {[
            { key: "TWK", color: "#60a5fa", max: MAX_SCORES.TWK },
            { key: "TIU", color: "#a78bfa", max: MAX_SCORES.TIU },
            { key: "TKP", color: "#34d399", max: MAX_SCORES.TKP },
          ].map(({ key, color, max }) => {
            const pg = PASSING_GRADES[activeProfile.formasi][key];
            const avgVal = avg(key);
            const gap = pg ? avgVal - pg : null;
            const isWeak = pg ? avgVal < pg : false;
            const pct = (avgVal / max) * 100;
            const pgPct = pg ? (pg / max) * 100 : null;
            return (
              <div key={key} style={{
                background: isWeak ? "rgba(239,68,68,0.05)" : "rgba(34,197,94,0.05)",
                border: `1px solid ${isWeak ? "rgba(239,68,68,0.2)" : "rgba(34,197,94,0.15)"}`,
                borderRadius: 10,
                padding: "12px 14px",
                marginBottom: 10,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontFamily: "'Space Mono', monospace", fontWeight: 700, fontSize: 13 }}>{key}</span>
                    <span style={{
                      fontSize: 10,
                      fontFamily: "'Space Mono', monospace",
                      background: isWeak ? "rgba(239,68,68,0.15)" : "rgba(34,197,94,0.15)",
                      color: isWeak ? "#ef4444" : "#22c55e",
                      border: `1px solid ${isWeak ? "rgba(239,68,68,0.3)" : "rgba(34,197,94,0.3)"}`,
                      borderRadius: 20,
                      padding: "1px 8px",
                    }}>
                      {isWeak ? "⚠ LEMAH" : "✓ AMAN"}
                    </span>
                  </div>
                  <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 12 }}>
                    <span style={{ color: isWeak ? "#ef4444" : "#22c55e", fontWeight: 700 }}>{avgVal}</span>
                    <span style={{ color: "#475569" }}> / {max}</span>
                    {pg && <span style={{ color: "#64748b", fontSize: 10 }}> (min {pg})</span>}
                  </div>
                </div>
                <div style={{ height: 8, background: "#1e293b", borderRadius: 4, position: "relative" }}>
                  <div style={{ height: "100%", width: `${pct}%`, background: isWeak ? "#ef4444" : color, borderRadius: 4, transition: "width 0.5s" }} />
                  {pgPct && (
                    <div style={{ position: "absolute", left: `${pgPct}%`, top: -3, bottom: -3, width: 2, background: "#f59e0b", borderRadius: 2 }} />
                  )}
                </div>
                {gap !== null && (
                  <div style={{ marginTop: 6, fontSize: 11, color: isWeak ? "#ef4444" : "#22c55e", fontFamily: "'Space Mono', monospace" }}>
                    {isWeak
                      ? `Kurang ${Math.abs(gap)} poin dari passing grade`
                      : `Surplus ${gap} poin di atas passing grade`}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Avg breakdown */}
        <div style={S.card}>
          <div style={S.sectionTitle}>Rata-Rata Sub-Tes</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {[
              { key: "TWK", color: "#60a5fa", max: MAX_SCORES.TWK, passing: pg.TWK },
              { key: "TIU", color: "#a78bfa", max: MAX_SCORES.TIU, passing: pg.TIU },
              { key: "TKP", color: "#34d399", max: MAX_SCORES.TKP, passing: pg.TKP },
            ].map(({ key, color, max, passing }) => {
              const a = avg(key);
              const pct = (a / max) * 100;
              const passingPct = passing ? (passing / max) * 100 : null;
              const isOk = passing ? a >= passing : true;
              return (
                <div key={key}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 12, fontFamily: "'Space Mono', monospace", color: "#64748b" }}>{key} rata-rata</span>
                    <span style={{ fontSize: 12, fontFamily: "'Space Mono', monospace", color: isOk ? "#22c55e" : "#ef4444", fontWeight: 700 }}>
                      {a} / {max} {passing && `(min ${passing})`}
                    </span>
                  </div>
                  <div style={{ height: 8, background: "#1e293b", borderRadius: 4, position: "relative" }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 4, transition: "width 0.5s" }} />
                    {passingPct && (
                      <div style={{ position: "absolute", left: `${passingPct}%`, top: -3, bottom: -3, width: 2, background: "#f59e0b", borderRadius: 2 }} />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderProfiles = () => (
    <div>
      <div style={S.card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={S.sectionTitle}>Manajemen Profil ({data.profiles.length}/3)</div>
          {data.profiles.length < 3 && (
            <button style={S.btn()} onClick={() => setModal("addProfile")}>+ Buat</button>
          )}
        </div>
        {data.profiles.length === 0 ? (
          <div style={{ color: "#475569", textAlign: "center", padding: "20px 0" }}>Belum ada profil</div>
        ) : (
          data.profiles.map((p) => (
            <div
              key={p.id}
              style={{
                background: p.id === data.activeProfile ? "rgba(56,189,248,0.05)" : "#080e1a",
                border: `1px solid ${p.id === data.activeProfile ? "rgba(56,189,248,0.3)" : "#1e293b"}`,
                borderRadius: 12,
                padding: "14px 16px",
                marginBottom: 10,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{p.name}</div>
                <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>
                  {PASSING_GRADES[p.formasi]?.label} · {p.sessions.length} sesi
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {p.id !== data.activeProfile && (
                  <button
                    style={S.btn("ghost")}
                    onClick={() => persist({ ...data, activeProfile: p.id })}
                  >
                    Pilih
                  </button>
                )}
                <button style={S.btn("danger")} onClick={() => deleteProfile(p.id)}>Hapus</button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  // ─── MODALS ────────────────────────────────────────────────────────────────

  const renderModal = () => {
    if (!modal) return null;

    const gap = { marginBottom: 14 };

    const content = {
      addProfile: (
        <>
          <div style={S.modalTitle}>BUAT PROFIL BARU</div>
          <div style={gap}>
            <label style={S.label}>NAMA PROFIL</label>
            <input style={S.input} value={newProfileName} onChange={(e) => setNewProfileName(e.target.value)} placeholder="e.g. Budi Santoso" maxLength={30} />
          </div>
          <div style={gap}>
            <label style={S.label}>JENIS FORMASI</label>
            <select
              style={S.input}
              value={newProfileFormasi}
              onChange={(e) => setNewProfileFormasi(e.target.value)}
            >
              {Object.entries(PASSING_GRADES).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button style={{ ...S.btn("ghost"), flex: 1 }} onClick={() => setModal(null)}>Batal</button>
            <button style={{ ...S.btn(), flex: 1 }} onClick={addProfile}>Simpan</button>
          </div>
        </>
      ),

      editScore: (
        <>
          <div style={S.modalTitle}>CATAT NILAI TRYOUT</div>
          <div style={gap}>
            <label style={S.label}>TANGGAL</label>
            <input type="date" style={S.input} value={editScoreData.date || ""} onChange={(e) => setEditScoreData({ ...editScoreData, date: e.target.value })} />
          </div>
          {["TWK", "TIU", "TKP"].map((k) => (
            <div style={gap} key={k}>
              <label style={S.label}>{k} (maks {MAX_SCORES[k]})</label>
              <input
                type="number"
                min="0"
                max={MAX_SCORES[k]}
                style={S.input}
                placeholder={`0–${MAX_SCORES[k]}`}
                value={editScoreData[k] || ""}
                onChange={(e) => setEditScoreData({ ...editScoreData, [k]: e.target.value })}
              />
            </div>
          ))}
          <div style={gap}>
            <label style={S.label}>CATATAN (OPSIONAL)</label>
            <input style={S.input} value={editScoreData.note || ""} onChange={(e) => setEditScoreData({ ...editScoreData, note: e.target.value })} placeholder="e.g. Tryout BKN ke-3" maxLength={50} />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button style={{ ...S.btn("ghost"), flex: 1 }} onClick={() => setModal(null)}>Batal</button>
            <button style={{ ...S.btn(), flex: 1 }} onClick={saveScore}>Simpan</button>
          </div>
        </>
      ),

      setTime: (
        <>
          <div style={S.modalTitle}>ATUR WAKTU TES</div>
          <div style={gap}>
            <label style={S.label}>TANGGAL & WAKTU TES SKD</label>
            <input
              type="datetime-local"
              style={S.input}
              value={newTestTime}
              onChange={(e) => setNewTestTime(e.target.value)}
            />
            <div style={{ fontSize: 11, color: "#475569", marginTop: 6 }}>
              Digunakan untuk hitung mundur otomatis menuju hari H tes SKD kamu.
            </div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button style={{ ...S.btn("ghost"), flex: 1 }} onClick={() => setModal(null)}>Batal</button>
            <button style={{ ...S.btn(), flex: 1 }} onClick={saveTestTime}>Simpan</button>
          </div>
        </>
      ),

      info: (
        <>
          <div style={S.modalTitle}>INFO PASSING GRADE SKD</div>
          <div style={{ fontSize: 12, color: "#475569", marginBottom: 14 }}>
            Berdasarkan Kepmenpan-RB No. 321 Tahun 2024 (berlaku s/d 2026)
          </div>

          {/* Formasi Umum */}
          <div style={{ background: "#080e1a", border: "1px solid #1e293b", borderRadius: 12, padding: 14, marginBottom: 10 }}>
            <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "#38bdf8", marginBottom: 10 }}>FORMASI UMUM</div>
            {[
              { k: "TWK", pg: 65, max: 150, soal: 30, info: "Jawaban benar = 5 poin, salah = 0" },
              { k: "TIU", pg: 80, max: 175, soal: 35, info: "Jawaban benar = 5 poin, salah = 0" },
              { k: "TKP", pg: 166, max: 225, soal: 45, info: "Skor 1–5 per soal, tidak menjawab = 0" },
            ].map(({ k, pg, max, soal, info }) => (
              <div key={k} style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{k}</span>
                  <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 12 }}>
                    Min <span style={{ color: "#f59e0b" }}>{pg}</span> / {max}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: "#475569" }}>{soal} soal · {info}</div>
              </div>
            ))}
            <div style={{ borderTop: "1px solid #1e293b", paddingTop: 10, fontFamily: "'Space Mono', monospace", fontSize: 12 }}>
              Total maks: <b style={{ color: "#38bdf8" }}>550</b> · Durasi: <b style={{ color: "#38bdf8" }}>100 menit</b>
            </div>
          </div>

          {/* Khusus */}
          <div style={{ background: "#080e1a", border: "1px solid #1e293b", borderRadius: 12, padding: 14, marginBottom: 10 }}>
            <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "#a78bfa", marginBottom: 10 }}>CUMLAUDE / DIASPORA</div>
            <div style={{ fontSize: 13 }}>Kumulatif min <span style={{ color: "#f59e0b", fontWeight: 700 }}>311</span> · TIU min <span style={{ color: "#f59e0b", fontWeight: 700 }}>85</span></div>
          </div>

          <div style={{ background: "#080e1a", border: "1px solid #1e293b", borderRadius: 12, padding: 14, marginBottom: 16 }}>
            <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "#fb923c", marginBottom: 10 }}>DISABILITAS / PAPUA / DAERAH TERTINGGAL</div>
            <div style={{ fontSize: 13 }}>Kumulatif min <span style={{ color: "#f59e0b", fontWeight: 700 }}>286</span> · TIU min <span style={{ color: "#f59e0b", fontWeight: 700 }}>60</span></div>
          </div>

          <div style={{ fontSize: 11, color: "#334155", marginBottom: 14 }}>
            ⚠️ Semua sub-tes harus memenuhi ambang batas masing-masing secara bersamaan. Nilai tinggi di satu sub-tes tidak bisa mengkompensasi sub-tes lain.
          </div>

          <button style={{ ...S.btn("ghost"), width: "100%" }} onClick={() => setModal(null)}>Tutup</button>
        </>
      ),
    };

    return (
      <div style={S.overlay} onClick={(e) => e.target === e.currentTarget && setModal(null)}>
        <div style={S.modalBox}>{content[modal]}</div>
      </div>
    );
  };

  // ─── RENDER ───────────────────────────────────────────────────────────────
  const NAV_ITEMS = [
    { key: "dashboard", icon: "⊞", label: "Dashboard" },
    { key: "history",   icon: "☰", label: "Riwayat" },
    { key: "grafik",    icon: "◈", label: "Grafik" },
    { key: "profiles",  icon: "◉", label: "Profil" },
  ];

  return (
    <>
      <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
      <link href="https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <style>{`
        * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        body { margin: 0; padding: 0; overflow-x: hidden; }
        input, select, button { font-size: 16px !important; }
      `}</style>
      <div style={S.app}>
        {/* BG decoration */}
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, height: 300,
          background: "radial-gradient(ellipse at 50% -20%, rgba(56,189,248,0.08) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />

        {/* Header – compact, logo only */}
        <header style={S.header}>
          <div>
            <div style={S.logo}>SKD TRACKER</div>
            <div style={S.logoSub}>CPNS TRYOUT MONITOR</div>
          </div>
          {activeProfile && (
            <div style={{
              fontSize: 12,
              color: "#38bdf8",
              fontFamily: "'Space Mono', monospace",
              background: "rgba(56,189,248,0.1)",
              border: "1px solid rgba(56,189,248,0.2)",
              borderRadius: 8,
              padding: "4px 10px",
              maxWidth: 130,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}>
              {activeProfile.name}
            </div>
          )}
        </header>

        {/* Main – extra bottom padding for bottom nav */}
        <main style={{ ...S.container, paddingBottom: 90 }}>
          {page === "dashboard" && renderDashboard()}
          {page === "history" && renderHistory()}
          {page === "grafik" && renderGrafik()}
          {page === "profiles" && renderProfiles()}
        </main>

        {/* Bottom Navigation Bar */}
        <nav style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          height: 64,
          background: "rgba(8,14,26,0.97)",
          backdropFilter: "blur(16px)",
          borderTop: "1px solid #1e293b",
          display: "flex",
          alignItems: "stretch",
          zIndex: 100,
        }}>
          {NAV_ITEMS.map(({ key, icon, label }) => {
            const active = page === key;
            return (
              <button
                key={key}
                onClick={() => setPage(key)}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  padding: "8px 4px",
                  position: "relative",
                }}
              >
                {active && (
                  <div style={{
                    position: "absolute",
                    top: 0,
                    left: "20%",
                    right: "20%",
                    height: 2,
                    background: "#38bdf8",
                    borderRadius: "0 0 3px 3px",
                  }} />
                )}
                <span style={{ fontSize: 18, lineHeight: 1, color: active ? "#38bdf8" : "#475569" }}>{icon}</span>
                <span style={{
                  fontSize: 10,
                  fontFamily: "'Space Mono', monospace",
                  letterSpacing: 0.5,
                  color: active ? "#38bdf8" : "#475569",
                  fontWeight: active ? 700 : 400,
                }}>
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Modal */}
        {renderModal()}

        {/* Toast */}
        {toast && (
          <div style={{
            position: "fixed", bottom: 80, left: "50%", transform: "translateX(-50%)",
            background: toast.type === "err" ? "#ef4444" : "#22c55e",
            color: "#fff", padding: "10px 20px", borderRadius: 24,
            fontFamily: "'Space Mono', monospace", fontSize: 12, letterSpacing: 1,
            zIndex: 999, whiteSpace: "nowrap",
            boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
          }}>
            {toast.msg}
          </div>
        )}
      </div>
    </>
  );
}
