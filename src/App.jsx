import React, { useState } from "react";
import Login from "./components/Login";
import Registration from "./components/Registration";
import Entry from "./components/Entry";
import Admin from "./components/Admin";
import { loadSession, saveSession, clearSession } from "./session";

export default function App() {
  const [session, setSession] = useState(loadSession());

  const logout = () => {
    clearSession();
    setSession(null);
  };

  const updateSession = (patch) => {
    const next = { ...session, ...patch };
    saveSession(next);
    setSession(next);
  };

  let body;
  if (!session) {
    body = <Login onLogin={setSession} />;
  } else if (session.role === "reg") {
    body = <Registration session={session} onLogout={logout} />;
  } else if (session.role === "entry") {
    body = <Entry session={session} onLogout={logout} />;
  } else {
    body = <Admin session={session} onLogout={logout} onUpdateSession={updateSession} />;
  }

  return (
    <div className="cmh-app-wrap">
      <div className="cmh-phone">{body}</div>
    </div>
  );
}
