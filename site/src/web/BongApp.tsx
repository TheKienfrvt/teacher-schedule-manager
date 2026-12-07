"use client";

import { useEffect, useState } from "react";
import { CalendarPage } from "./features/calendar/CalendarPage.tsx";
import { StudentsPage } from "./features/students/StudentsPage.tsx";
import { MonthlyPage } from "./features/reports/MonthlyPage.tsx";
import { createSiteGateways } from "./gateways/bong-api.ts";
import { watchSiteSession } from "./gateways/site-session.ts";

export default function SiteApp({ userId, displayName }: { userId: string, displayName: string }) {
  const [section, setSection] = useState<"calendar" | "students" | "reports">("calendar");
  const [gateways, setGateways] = useState<ReturnType<typeof createSiteGateways> | null>(null);
  const [expired, setExpired] = useState(false);
  const [signOut, setSignOut] = useState<(() => void) | null>(null);
  useEffect(() => {
    let active = true;
    const invalidate = () => { instance.dispose(); session.close(); if (active) setExpired(true); };
    const instance = createSiteGateways(userId, { onUnauthorized: invalidate });
    const session = watchSiteSession(userId, invalidate);
    // Creating in the effect also handles React's development setup/cleanup cycle.
    void Promise.resolve().then(() => { if (active) { setGateways(instance); setSignOut(() => session.signOut); } });
    const hide = () => instance.dispose();
    const show = (event: PageTransitionEvent) => { if (event.persisted) window.location.reload(); };
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    return () => {
      active = false;
      instance.dispose();
      session.close();
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
    };
  }, [userId]);
  if (expired) return <main className="login-page"><h1>Vui lòng xác nhận lại tài khoản</h1><a href="/signin-with-chatgpt?return_to=%2F" target="_top">Đăng nhập lại</a></main>;
  if (!gateways || gateways.userId !== userId) return <main className="login-page" role="status">Đang mở lịch học…</main>;
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand" aria-label="Bông — góc dạy học"><span className="brand-mark" aria-hidden="true">✿</span><span><strong>Bông</strong><small>Góc dạy học của mình</small></span></div>
      <nav aria-label="Điều hướng chính" className="main-nav">
        <button type="button" className={section === "calendar" ? "nav-item active" : "nav-item"} onClick={() => setSection("calendar")} aria-current={section === "calendar" ? "page" : undefined}>Lịch học</button>
        <button type="button" className={section === "students" ? "nav-item active" : "nav-item"} onClick={() => setSection("students")} aria-current={section === "students" ? "page" : undefined}>Học sinh</button>
        <button type="button" className={section === "reports" ? "nav-item active" : "nav-item"} onClick={() => setSection("reports")} aria-current={section === "reports" ? "page" : undefined}>Học phí</button>
      </nav>
      <div className="sidebar-note">{displayName}<br />Một chút dịu dàng cho mỗi ngày dạy học <span aria-hidden="true">♡</span></div>
      <a className="sign-out-button" href="/signout-with-chatgpt?return_to=%2F" target="_top" onClick={() => { if (signOut) signOut(); else gateways.dispose(); }}>Đăng xuất</a>
    </aside>
    <main className="main-content">
      <div className="topline"><span>Không gian dạy học</span><span className="topline-flower" aria-hidden="true">✿</span></div>
      {section === "calendar" ? <CalendarPage sessions={gateways.sessions} students={gateways.students} attendance={gateways.attendance} /> : section === "students" ? <StudentsPage gateway={gateways.students} /> : <MonthlyPage gateway={gateways.reports} teacherName={displayName} />}
    </main>
  </div>;
}
