import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "../supabaseClient";
import { saveSession } from "../session";
import logo from "../assets/logo.jpeg";

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { data, error: err } = await supabase.rpc("login", {
      p_username: username.trim(),
      p_password: password,
    });
    setBusy(false);
    if (err || !data || data.length === 0) {
      setError("اسم المستخدم أو كلمة المرور غير صحيحة");
      return;
    }
    const row = data[0];
    const session = {
      username: username.trim(),
      password,
      role: row.role,
      specialtyKey: row.specialty_key,
      specialtyName: row.specialty_name,
    };
    saveSession(session);
    onLogin(session);
  };

  return (
    <div className="cmh-screen cmh-login">
      <div className="cmh-login-logo">
        <img src={logo} alt="قافلة الحضر الطبية" className="cmh-login-logo-img" />
        <div className="cmh-login-title">قافلة الحضر الطبية</div>
        <div className="cmh-login-sub">النسخة الثالثة — منصة التسجيل والمتابعة</div>
      </div>

      <form onSubmit={submit} className="cmh-card cmh-login-card">
        <label className="cmh-label">اسم المستخدم</label>
        <input
          className="cmh-input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          dir="ltr"
        />
        <label className="cmh-label">كلمة المرور</label>
        <div className="cmh-password-wrap">
          <input
            className="cmh-input"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            dir="ltr"
          />
          <button
            type="button"
            className="cmh-eye-btn"
            onClick={() => setShowPassword((v) => !v)}
            aria-label="إظهار كلمة المرور"
          >
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
        {error && <div className="cmh-error">{error}</div>}
        <button className="cmh-btn-primary" type="submit" disabled={busy}>
          {busy ? "جارٍ التحقق..." : "دخول"}
        </button>
      </form>

      <button className="cmh-hint-toggle" onClick={() => setShowHints((v) => !v)}>
        {showHints ? "إخفاء الحسابات الافتراضية" : "عرض الحسابات الافتراضية"}
      </button>
      {showHints && (
        <div className="cmh-hints">
          <div>تسجيل (الطب العام): <b>tasjil_amm</b> / 1234</div>
          <div>تأمين الدخول: <b>taamin</b> / 1234</div>
          <div>الإدارة العامة: <b>admin</b> / admin1234</div>
          <div style={{ marginTop: 6, opacity: 0.85 }}>غيّر كل كلمات المرور هذه قبل يوم القافلة.</div>
        </div>
      )}
    </div>
  );
}