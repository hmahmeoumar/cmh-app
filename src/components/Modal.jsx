import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function Modal({ config }) {
  const [value, setValue] = useState(config?.defaultValue || "");
  const [showPassword, setShowPassword] = useState(false);

  if (!config) return null;

  const isPasswordField = config.type === "prompt" && config.inputType === "password";

  return (
    <div className="cmh-modal-backdrop">
      <div className="cmh-modal">
        {config.title && <div className="cmh-modal-title">{config.title}</div>}
        {config.message && <div className="cmh-modal-message">{config.message}</div>}

        {config.type === "prompt" && isPasswordField && (
          <div className="cmh-password-wrap">
            <input
              className="cmh-input"
              type={showPassword ? "text" : "password"}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoFocus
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
        )}

        {config.type === "prompt" && !isPasswordField && (
          <input
            className="cmh-input"
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoFocus
            dir={config.dir || "ltr"}
          />
        )}

        <div className="cmh-modal-actions">
          {config.onCancel && (
            <button className="cmh-btn-secondary" onClick={config.onCancel}>
              إلغاء
            </button>
          )}
          <button
            className="cmh-btn-primary"
            onClick={() => config.onConfirm(value)}
          >
            {config.confirmLabel || "حسناً"}
          </button>
        </div>
      </div>
    </div>
  );
}
