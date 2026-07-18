import React from "react";
import { LogOut, ChevronLeft } from "lucide-react";

export default function TopBar({ title, subtitle, onBack, onLogout }) {
  return (
    <div className="cmh-topbar">
      <div className="cmh-topbar-right">
        {onBack && (
          <button className="cmh-icon-btn" onClick={onBack} aria-label="رجوع">
            <ChevronLeft size={20} />
          </button>
        )}
        <div>
          <div className="cmh-topbar-title">{title}</div>
          {subtitle && <div className="cmh-topbar-sub">{subtitle}</div>}
        </div>
      </div>
      {onLogout && (
        <button className="cmh-icon-btn" onClick={onLogout} aria-label="تسجيل الخروج">
          <LogOut size={19} />
        </button>
      )}
    </div>
  );
}
