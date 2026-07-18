import React, { useEffect, useState } from "react";
import { DoorOpen, CheckCircle2, AlertTriangle, XCircle, Search } from "lucide-react";
import { supabase } from "../supabaseClient";
import TopBar from "./TopBar";

const SPECIALTIES = [
  { key: "asnan", name: "طب الأسنان" },
  { key: "ouyoun", name: "العيون" },
  { key: "atfal", name: "الأطفال" },
  { key: "amm", name: "الطب العام" },
  { key: "jild", name: "الجلد" },
  { key: "qalb", name: "القلب" },
  { key: "anf", name: "الأنف والحنجرة" },
  { key: "khitan", name: "الختان" },
  { key: "maeda", name: "المعدة" },
  { key: "sukari", name: "السكري" },
  { key: "roumatizm", name: "الروماتيزم" },
  { key: "masalik", name: "المسالك البولية" },
];

export default function Entry({ session, onLogout }) {
  const [activeKey, setActiveKey] = useState(null);
  const [ticketInput, setTicketInput] = useState("");
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const active = SPECIALTIES.find((s) => s.key === activeKey);

  const loadStats = async (key) => {
    const { data } = await supabase.rpc("entry_stats", {
      p_username: session.username,
      p_password: session.password,
      p_specialty_key: key,
    });
    if (data && data[0]) setStats(data[0]);
  };

  useEffect(() => {
    if (activeKey) loadStats(activeKey);
  }, [activeKey]);

  const runSearch = async (q) => {
    setQuery(q);
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    const { data } = await supabase.rpc("entry_search_patients", {
      p_username: session.username,
      p_password: session.password,
      p_specialty_key: active?.key,
      p_query: q.trim(),
    });
    setSearching(false);
    setResults(data || []);
  };

  if (!active) {
    return (
      <div className="cmh-screen">
        <TopBar title="تأمين الدخول" subtitle="اختر التخصص الذي تعمل عليه الآن" onLogout={onLogout} />
        <div className="cmh-content">
          <div className="cmh-grid2">
            {SPECIALTIES.map((s) => (
              <button
                key={s.key}
                className="cmh-spec-btn"
                onClick={() => {
                  setActiveKey(s.key);
                  setResult(null);
                  setTicketInput("");
                  setQuery("");
                  setResults([]);
                }}
              >
                <DoorOpen size={18} />
                <span>{s.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    const num = parseInt(ticketInput, 10);
    if (!num || busy) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("confirm_entry", {
      p_username: session.username,
      p_password: session.password,
      p_specialty_key: active.key,
      p_ticket: num,
    });
    setBusy(false);
    if (error) {
      console.error(error);
      setResult({ status: "error", message: error.message });
      return;
    }
    if (data && data[0]) {
      setResult({
        status: data[0].status,
        name: data[0].patient_name,
        ticket: data[0].ticket_number,
      });
      loadStats(active.key);
    }
    setTicketInput("");
    setQuery("");
    setResults([]);
  };

  return (
    <div className="cmh-screen">
      <TopBar
        title={`باب — ${active.name}`}
        subtitle={stats ? `عوين اليوم: ${stats.seen} من ${stats.registered} مسجَّل` : ""}
        onBack={() => {
          setActiveKey(null);
          setResult(null);
        }}
        onLogout={onLogout}
      />
      <div className="cmh-content">
        <form onSubmit={submit} className="cmh-card">
          <label className="cmh-label">رقم التذكرة</label>
          <input
            className="cmh-input cmh-input-big"
            value={ticketInput}
            onChange={(e) => setTicketInput(e.target.value.replace(/\D/g, ""))}
            placeholder="0"
            inputMode="numeric"
            dir="ltr"
          />
          <button className="cmh-btn-primary" type="submit" disabled={!ticketInput || busy}>
            {busy ? "جارٍ التحقق..." : "تأكيد الدخول"}
          </button>
        </form>

        {result && (
          <div
            className={
              result.status === "ok"
                ? "cmh-alert cmh-alert-ok"
                : result.status === "already"
                ? "cmh-alert cmh-alert-warn"
                : "cmh-alert cmh-alert-error"
            }
          >
            {result.status === "ok" && (
              <>
                <CheckCircle2 size={20} />
                <div>
                  <div className="cmh-alert-title">تم تأكيد الدخول</div>
                  <div>{result.name} — تذكرة #{result.ticket}</div>
                </div>
              </>
            )}
            {result.status === "already" && (
              <>
                <AlertTriangle size={20} />
                <div>
                  <div className="cmh-alert-title">هذا الرقم مُستخدم من قبل</div>
                  <div>{result.name} — تذكرة #{result.ticket}</div>
                </div>
              </>
            )}
            {result.status === "notfound" && (
              <>
                <XCircle size={20} />
                <div>
                  <div className="cmh-alert-title">الرقم غير مسجَّل</div>
                  <div>تحقق من الرقم أو من صحة التخصص</div>
                </div>
              </>
            )}
            {result.status === "error" && (
              <>
                <XCircle size={20} />
                <div>
                  <div className="cmh-alert-title">حدث خطأ تقني</div>
                  <div dir="ltr" style={{ fontSize: 11 }}>{result.message}</div>
                </div>
              </>
            )}
          </div>
        )}
        {result && result.status === "notfound" && (
          <div className="cmh-search-box">
            <Search size={16} />
            <input
              className="cmh-search-input"
              placeholder="ابحث باسم المريض للتأكد من رقمه الصحيح"
              value={query}
              onChange={(e) => runSearch(e.target.value)}
            />
          </div>
        )}
        {query.trim() && (
          <div className="cmh-results">
            {searching ? (
              <div className="cmh-muted">جارٍ البحث...</div>
            ) : results.length === 0 ? (
              <div className="cmh-muted">لا توجد نتائج — المريض غير مسجَّل فعلاً في هذا التخصص</div>
            ) : (
              results.map((p) => (
                <button
                  className="cmh-result-row"
                  key={p.id}
                  onClick={() => {
                    setTicketInput(String(p.ticket_number));
                    setQuery("");
                    setResults([]);
                  }}
                  style={{ width: "100%", border: "1px solid #eaefea", cursor: "pointer" }}
                >
                  <span dir="ltr" className="cmh-result-ticket">#{p.ticket_number}</span>
                  <span>{p.name}</span>
                  <span className={p.seen ? "cmh-tag-ok" : "cmh-tag-pending"}>
                    {p.seen ? "عوين" : "لم يُعاين بعد"}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
