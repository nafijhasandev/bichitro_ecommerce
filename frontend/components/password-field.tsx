"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";

export function PasswordField({ creatingAccount = false }: { creatingAccount?: boolean }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const action = visible ? "Hide password" : "Show password";

  return (
    <div className="password-field">
      <label htmlFor={id}>Password</label>
      <div className="password-control">
        <input
          id={id}
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={creatingAccount ? "new-password" : "current-password"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          minLength={creatingAccount ? 10 : 1}
          maxLength={128}
          required
        />
        <button
          className="password-toggle icon-button"
          type="button"
          aria-label={action}
          aria-controls={id}
          title={action}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
