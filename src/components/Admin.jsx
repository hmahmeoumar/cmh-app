import React, { useEffect, useState } from "react";
import { Download, KeyRound, UserCog, Ban, CheckCircle } from "lucide-react";
import { supabase } from "../supabaseClient";
import TopBar from "./TopBar";
import Modal from "./Modal";

const ROLE_LABELS = { reg: "تسجيل", entry: "تأمين الدخول", admin: "الإدارة العامة" };

export default function Admin({ session, onLogout, onUpdateSession }) {
  const [tab, setTab] = useState("dashboard");
  const [rows, setRows] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [modalKey, setModalKey] = useState(0);

  const openModal = (config) => {
    setModal(config);
    setModalKey((k) => k + 1);
  };
  const closeModal = () => setModal(null);
  const [accounts, setAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [accountsError, setAccountsError] = useState("");

  const specialtyName = (key) => rows.find((r) => r.specialty_key === key)?.specialty_name || key;

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.rpc("admin_dashboard", {
      p_username: session.username,
      p_password: session.password,
    });
    setRows(data || []);
    setLoading(false);
  };

  const loadAccounts = async () => {
    setLoadingAccounts(true);
    setAccountsError("");
    const { data, error } = await supabase.rpc("admin_list_accounts", {
      p_username: session.username,
      p_password: session.password,
    });
    setLoadingAccounts(false);
    if (error) {
      console.error(error);
      setAccountsError(error.message);
      return;
    }
    setAccounts(data || []);
  };

  useEffect(() => {
    load();
    loadAccounts();
  }, []);

  const toggle = async (key) => {
    if (expanded === key) {
      setExpanded(null);
      return;
    }
    setExpanded(key);
    const { data } = await supabase.rpc("admin_patients", {
      p_username: session.username,
      p_password: session.password,
      p_specialty_key: key,
    });
    setPatients(data || []);
  };

  const changePassword = (acc) => {
    openModal({
      type: "prompt",
      title: "تغيير كلمة المرور",
      message: `كلمة مرور جديدة للحساب: ${acc.username}`,
      inputType: "password",
      confirmLabel: "حفظ",
      onCancel: closeModal,
      onConfirm: async (newPass) => {
        if (!newPass || !newPass.trim()) {
          closeModal();
          return;
        }
        const { error } = await supabase.rpc("admin_set_password", {
          p_username: session.username,
          p_password: session.password,
          p_target_username: acc.username,
          p_new_password: newPass.trim(),
        });
        if (error) {
          openModal({
            type: "alert",
            title: "خطأ",
            message: "تعذّر تغيير كلمة المرور: " + error.message,
            onConfirm: closeModal,
          });
          return;
        }
        if (acc.username === session.username) {
          onUpdateSession({ password: newPass.trim() });
        }
        openModal({
          type: "alert",
          title: "تم بنجاح",
          message: "تم تغيير كلمة المرور",
          onConfirm: closeModal,
        });
        loadAccounts();
      },
    });
  };

  const renameAccount = (acc) => {
    openModal({
      type: "prompt",
      title: "تغيير اسم المستخدم",
      message: `اسم مستخدم جديد بدل: ${acc.username}`,
      defaultValue: acc.username,
      confirmLabel: "حفظ",
      onCancel: closeModal,
      onConfirm: async (newName) => {
        if (!newName || !newName.trim() || newName.trim() === acc.username) {
          closeModal();
          return;
        }
        const { error } = await supabase.rpc("admin_rename_account", {
          p_username: session.username,
          p_password: session.password,
          p_target_username: acc.username,
          p_new_username: newName.trim(),
        });
        if (error) {
          openModal({
            type: "alert",
            title: "خطأ",
            message: "تعذّر تغيير اسم المستخدم: " + error.message,
            onConfirm: closeModal,
          });
          return;
        }
        if (acc.username === session.username) {
          onUpdateSession({ username: newName.trim() });
        }
        closeModal();
        loadAccounts();
      },
    });
  };

  const toggleActive = (acc) => {
    openModal({
      type: "confirm",
      title: acc.is_active ? "تعليق الحساب" : "تفعيل الحساب",
      message: acc.is_active
        ? `تعليق حساب ${acc.username}؟ لن يستطيع الدخول بعد الآن.`
        : `إعادة تفعيل حساب ${acc.username}؟`,
      confirmLabel: acc.is_active ? "تعليق" : "تفعيل",
      onCancel: closeModal,
      onConfirm: async () => {
        const { error } = await supabase.rpc("admin_set_active", {
          p_username: session.username,
          p_password: session.password,
          p_target_username: acc.username,
          p_active: !acc.is_active,
        });
        closeModal();
        if (error) {
          openModal({
            type: "alert",
            title: "خطأ",
            message: "تعذّر تنفيذ العملية: " + error.message,
            onConfirm: closeModal,
          });
          return;
        }
        loadAccounts();
      },
    });
  };

  const totals = rows.reduce(
    (acc, r) => {
      acc.registered += r.registered;
      acc.seen += r.seen;
      return acc;
    },
    { registered: 0, seen: 0 }
  );

  const exportCSV = () => {
    let csv = "التخصص,مسجل,معاين\n";
    rows.forEach((r) => {
      csv += `${r.specialty_name},${r.registered},${r.seen}\n`;
    });
    csv += `المجموع,${totals.registered},${totals.seen}\n`;
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "نتائج_القافلة.csv";
    link.click();
  };

  const exportPDF = () => {
    const bodyRows = rows
      .map((r) => `<tr><td>${r.specialty_name}</td><td>${r.registered}</td><td>${r.seen}</td></tr>`)
      .join("");
    const html = `<html dir="rtl"><head><meta charset="utf-8"><title>نتائج القافلة</title>
      <style>
        body{font-family:Tahoma,Arial,sans-serif;padding:20px}
        h2{color:#1c2b4a}
        table{width:100%;border-collapse:collapse;margin-top:12px}
        th,td{border:1px solid #333;padding:8px;text-align:right;font-size:13px}
        th{background:#f0f0f0}
      </style>
      </head><body>
      <h2>الحصيلة الطبية — قافلة الحضر الطبية</h2>
      <table>
        <tr><th>التخصص</th><th>مسجل</th><th>معاين</th></tr>
        ${bodyRows}
        <tr><td><b>المجموع</b></td><td><b>${totals.registered}</b></td><td><b>${totals.seen}</b></td></tr>
      </table>
      <script>window.onload = function(){ window.print(); }</script>
      </body></html>`;
    const w = window.open("", "_blank");
    w.document.write(html);
    w.document.close();
  };

  const grouped = ["admin", "entry", "reg"].map((role) => ({
    role,
    items: accounts.filter((a) => a.role === role),
  }));

  return (
    <div className="cmh-screen">
      <TopBar title="الإدارة العامة" subtitle="نتائج حية لكل التخصصات" onLogout={onLogout} />
      <Modal key={modalKey} config={modal} />
      <div className="cmh-content">
        <div className="cmh-tabs">
          <button
            className={tab === "dashboard" ? "cmh-tab cmh-tab-active" : "cmh-tab"}
            onClick={() => setTab("dashboard")}
          >
            النتائج
          </button>
          <button
            className={tab === "accounts" ? "cmh-tab cmh-tab-active" : "cmh-tab"}
            onClick={() => setTab("accounts")}
          >
            إدارة الحسابات
          </button>
        </div>

        {tab === "dashboard" &&
          (loading ? (
            <div className="cmh-spinner">جارٍ تحميل النتائج...</div>
          ) : (
            <>
              <div className="cmh-stats-row">
                <div className="cmh-stat-card">
                  <div className="cmh-stat-num">{totals.registered}</div>
                  <div className="cmh-stat-label">مسجَّل</div>
                </div>
                <div className="cmh-stat-card">
                  <div className="cmh-stat-num">{totals.seen}</div>
                  <div className="cmh-stat-label">معايَن</div>
                </div>
              </div>

              <div className="cmh-export-row">
                <button className="cmh-btn-secondary" onClick={exportCSV}>
                  <Download size={16} /> تصدير Excel
                </button>
                <button className="cmh-btn-secondary" onClick={exportPDF}>
                  <Download size={16} /> تصدير PDF
                </button>
              </div>
              <button className="cmh-btn-secondary" onClick={load}>تحديث النتائج</button>

              <div className="cmh-table">
                <div className="cmh-table-head">
                  <span>التخصص</span>
                  <span>مسجل</span>
                  <span>معاين</span>
                </div>
                {rows.map((r) => {
                  const isOpen = expanded === r.specialty_key;
                  return (
                    <div key={r.specialty_key}>
                      <button className="cmh-table-row" onClick={() => toggle(r.specialty_key)}>
                        <span>{r.specialty_name}</span>
                        <span dir="ltr">{r.registered}</span>
                        <span dir="ltr">{r.seen}</span>
                      </button>
                      {isOpen && (
                        <div className="cmh-subtable">
                          {patients.length === 0 ? (
                            <div className="cmh-muted">لا يوجد مسجَّلون بعد</div>
                          ) : (
                            patients.map((p) => (
                              <div className="cmh-sub-row" key={p.id}>
                                <span dir="ltr">#{p.ticket_number}</span>
                                <span>{p.name}</span>
                                <span className={p.seen ? "cmh-tag-ok" : "cmh-tag-pending"}>
                                  {p.seen ? "عوين" : "بالانتظار"}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ))}

        {tab === "accounts" &&
          (loadingAccounts ? (
            <div className="cmh-spinner">جارٍ تحميل الحسابات...</div>
          ) : (
            <>
              <button className="cmh-btn-secondary" onClick={loadAccounts}>تحديث القائمة</button>
              {accountsError && <div className="cmh-error">خطأ: {accountsError}</div>}
              {grouped.map((g) =>
                g.items.length === 0 ? null : (
                  <div key={g.role}>
                  <div className="cmh-group-title">{ROLE_LABELS[g.role]}</div>
                  <div className="cmh-accounts-list">
                    {g.items.map((acc) => (
                      <div className="cmh-account-row" key={acc.username}>
                        <div>
                          <div style={{ fontWeight: 700 }} dir="ltr">
                            {acc.username}
                            {acc.username === session.username && " (أنت)"}
                          </div>
                          {acc.specialty_key && (
                            <div className="cmh-muted" style={{ padding: 0, textAlign: "right" }}>
                              {specialtyName(acc.specialty_key)}
                            </div>
                          )}
                          {!acc.is_active && <span className="cmh-tag-pending">معلَّق</span>}
                        </div>
                        <div className="cmh-account-actions">
                          <button className="cmh-small-btn" onClick={() => changePassword(acc)}>
                            <KeyRound size={13} /> كلمة المرور
                          </button>
                          <button className="cmh-small-btn" onClick={() => renameAccount(acc)}>
                            <UserCog size={13} /> الاسم
                          </button>
                          {acc.username !== session.username && (
                            <button
                              className={acc.is_active ? "cmh-small-btn cmh-small-btn-danger" : "cmh-small-btn"}
                              onClick={() => toggleActive(acc)}
                            >
                              {acc.is_active ? <Ban size={13} /> : <CheckCircle size={13} />}
                              {acc.is_active ? "تعليق" : "تفعيل"}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  </div>
                )
              )}
            </>
          ))}
      </div>
    </div>
  );
}
