import React, { useEffect, useState } from "react";
import { Plus, Search, Download } from "lucide-react";
import { supabase } from "../supabaseClient";
import TopBar from "./TopBar";
import TicketStub from "./TicketStub";

export default function Registration({ session, onLogout }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [lastTicket, setLastTicket] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [allPatients, setAllPatients] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  const loadAll = async () => {
    setLoadingList(true);
    const { data, error: err } = await supabase.rpc("list_own_patients", {
      p_username: session.username,
      p_password: session.password,
    });
    setLoadingList(false);
    if (err) {
      console.error(err);
      return;
    }
    setAllPatients(data || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setError("");
    const { data, error: err } = await supabase.rpc("register_patient", {
      p_username: session.username,
      p_password: session.password,
      p_name: name.trim(),
      p_phone: phone.trim(),
    });
    setBusy(false);
    if (err) {
      setError("تعذّر التسجيل، تحقق من الاتصال بالإنترنت وحاول مجدداً");
      return;
    }
    setLastTicket(data);
    loadAll();
  };

  const resetForm = () => {
    setName("");
    setPhone("");
    setLastTicket(null);
  };

  const filtered = query.trim()
    ? allPatients.filter(
        (p) => p.name.includes(query.trim()) || (p.phone && p.phone.includes(query.trim()))
      )
    : allPatients;

  const exportCSV = () => {
    let csv = "الرقم,الاسم,الهاتف,الحالة\n";
    allPatients.forEach((p) => {
      csv += `${p.ticket_number},${p.name},${p.phone || ""},${p.seen ? "عوين" : "بالانتظار"}\n`;
    });
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${session.specialtyName}.csv`;
    link.click();
  };

  const exportPDF = () => {
    const rows = allPatients
      .map(
        (p) =>
          `<tr><td>${p.ticket_number}</td><td>${p.name}</td><td>${p.phone || ""}</td><td>${
            p.seen ? "عوين" : "بالانتظار"
          }</td></tr>`
      )
      .join("");
    const html = `<html dir="rtl"><head><meta charset="utf-8"><title>${session.specialtyName}</title>
      <style>
        body{font-family:Tahoma,Arial,sans-serif;padding:20px}
        h2{color:#1c2b4a}
        table{width:100%;border-collapse:collapse;margin-top:12px}
        th,td{border:1px solid #333;padding:8px;text-align:right;font-size:13px}
        th{background:#f0f0f0}
      </style>
      </head><body>
      <h2>${session.specialtyName} — قافلة الحضر الطبية</h2>
      <table><tr><th>الرقم</th><th>الاسم</th><th>الهاتف</th><th>الحالة</th></tr>${rows}</table>
      <script>window.onload = function(){ window.print(); }</script>
      </body></html>`;
    const w = window.open("", "_blank");
    w.document.write(html);
    w.document.close();
  };

  return (
    <div className="cmh-screen">
      <TopBar title={`تسجيل — ${session.specialtyName}`} onLogout={onLogout} />
      <div className="cmh-content">
        {lastTicket ? (
          <>
            <TicketStub number={lastTicket} specialtyName={session.specialtyName} />
            <button className="cmh-btn-primary cmh-mt" onClick={resetForm}>
              <Plus size={18} /> تسجيل مريض آخر
            </button>
          </>
        ) : (
          <form onSubmit={submit} className="cmh-card">
            <label className="cmh-label">اسم المريض *</label>
            <input
              className="cmh-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="الاسم الكامل"
            />
            <label className="cmh-label">رقم الهاتف (اختياري)</label>
            <input
              className="cmh-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="غير إلزامي"
              dir="ltr"
            />
            {error && <div className="cmh-error">{error}</div>}
            <button className="cmh-btn-primary" type="submit" disabled={!name.trim() || busy}>
              {busy ? "جارٍ التسجيل..." : "تسجيل مريض جديد"}
            </button>
          </form>
        )}

        <div className="cmh-search-box">
          <Search size={16} />
          <input
            className="cmh-search-input"
            placeholder="ابحث باسم أو رقم هاتف"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="cmh-export-row">
          <button className="cmh-btn-secondary" onClick={exportCSV} disabled={allPatients.length === 0}>
            <Download size={16} /> تصدير Excel
          </button>
          <button className="cmh-btn-secondary" onClick={exportPDF} disabled={allPatients.length === 0}>
            <Download size={16} /> تصدير PDF
          </button>
        </div>

        <div className="cmh-results">
          {loadingList ? (
            <div className="cmh-muted">جارٍ التحميل...</div>
          ) : filtered.length === 0 ? (
            <div className="cmh-muted">لا يوجد مسجَّلون بعد</div>
          ) : (
            filtered.map((p) => (
              <div className="cmh-result-row" key={p.id}>
                <span dir="ltr" className="cmh-result-ticket">#{p.ticket_number}</span>
                <span>{p.name}</span>
                <span className={p.seen ? "cmh-tag-ok" : "cmh-tag-pending"}>
                  {p.seen ? "عوين" : "لم يُعاين بعد"}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

