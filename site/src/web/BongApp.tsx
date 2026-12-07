"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { CalendarPage } from "./features/calendar/CalendarPage.tsx";
import { StudentsPage } from "./features/students/StudentsPage.tsx";
import { TeacherReportsPage } from "./features/reports/TeacherReportsPage.tsx";
import { createSiteGateways } from "./gateways/bong-api.ts";
import { watchSiteSession } from "./gateways/site-session.ts";
import { SettingsPage } from "./features/settings/SettingsPage.tsx";
import type { TeacherSettings, ThemeId } from "../business/domain/teacher-settings.ts";
import { themeVariables } from "./themes.ts";

export default function SiteApp({ userId, displayName }: { userId: string, displayName: string }) {
  type Section = "calendar" | "students" | "reports" | "settings";
  const [section, setSection] = useState<Section>("calendar");
  const [gateways, setGateways] = useState<ReturnType<typeof createSiteGateways> | null>(null);
  const [expired, setExpired] = useState(false);
  const [signOut, setSignOut] = useState<(() => void) | null>(null);
  const [savedSettings, setSavedSettings] = useState<TeacherSettings | null>(null);
  const [previewTheme, setPreviewTheme] = useState<ThemeId | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [settingsReload, setSettingsReload] = useState(0);
  const [settingsSaving, setSettingsSaving] = useState(false);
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
  useEffect(() => {
    if (!gateways || gateways.userId !== userId) return;
    let active = true;
    void gateways.settings.get().then(value => {
      if (active) { setSavedSettings(value); setSettingsError(null); }
    }).catch(cause => {
      if (active) setSettingsError(cause instanceof Error ? cause.message : "Chưa tải được cài đặt.");
    });
    return () => { active = false; };
  }, [gateways, userId, settingsReload]);
  function navigate(next: Section) {
    if (settingsSaving || next === section) return;
    setPreviewTheme(null);
    setSection(next);
  }
  if (expired) return <main className="login-page"><h1>Vui lòng xác nhận lại tài khoản</h1><a href="/signin-with-chatgpt?return_to=%2F" target="_top">Đăng nhập lại</a></main>;
  if (!gateways || gateways.userId !== userId) return <main className="login-page" role="status">Đang mở lịch học…</main>;
  const teacherName = savedSettings?.teacherName ?? displayName;
  const activeTheme = previewTheme ?? savedSettings?.themeId ?? "rose";
  return <div className="app-shell" data-theme={activeTheme} style={themeVariables(activeTheme) as CSSProperties}>
    <aside className="sidebar">
      <div className="brand" aria-label="Bông — góc dạy học"><span className="brand-mark" aria-hidden="true">✿</span><span><strong>Bông</strong><small>Góc dạy học của mình</small></span></div>
      <nav aria-label="Điều hướng chính" className="main-nav">
        <button type="button" disabled={settingsSaving} className={section === "calendar" ? "nav-item active" : "nav-item"} onClick={() => navigate("calendar")} aria-current={section === "calendar" ? "page" : undefined}>Lịch học</button>
        <button type="button" disabled={settingsSaving} className={section === "students" ? "nav-item active" : "nav-item"} onClick={() => navigate("students")} aria-current={section === "students" ? "page" : undefined}>Học sinh</button>
        <button type="button" disabled={settingsSaving} className={section === "reports" ? "nav-item active" : "nav-item"} onClick={() => navigate("reports")} aria-current={section === "reports" ? "page" : undefined}>Học phí</button>
        <button type="button" disabled={settingsSaving} className={section === "settings" ? "nav-item active" : "nav-item"} onClick={() => navigate("settings")} aria-current={section === "settings" ? "page" : undefined}>Cài đặt</button>
      </nav>
      <div className="sidebar-note"><strong>{teacherName}</strong><br />Một chút dịu dàng cho mỗi ngày dạy học <span aria-hidden="true">♡</span></div>
      <a className="sign-out-button" href="/signout-with-chatgpt?return_to=%2F" target="_top" onClick={() => { if (signOut) signOut(); else gateways.dispose(); }}>Đăng xuất</a>
    </aside>
    <main className="main-content">
      <div className="topline"><span>Không gian dạy học{savedSettings?.teacherName ? ` · ${teacherName}` : ""}</span><span className="topline-flower" aria-hidden="true">✿</span></div>
      {settingsError && <div className="form-error settings-load-error" role="alert"><span>{settingsError}</span><button type="button" onClick={() => { setSettingsError(null); setSettingsReload(value => value + 1); }}>Thử tải lại</button></div>}
      {section === "calendar" ? <CalendarPage sessions={gateways.sessions} students={gateways.students} attendance={gateways.attendance} /> : section === "students" ? <StudentsPage gateway={gateways.students} /> : section === "reports" ? <TeacherReportsPage settings={savedSettings} settingsError={settingsError !== null} fallbackName={displayName} gateway={gateways.reports} /> : savedSettings ? <SettingsPage saved={savedSettings} fallbackName={displayName} gateway={gateways.settings}
        onPreview={setPreviewTheme} onCancel={() => setPreviewTheme(null)} onBusyChange={setSettingsSaving}
        onSaved={value => { setSavedSettings(value); setPreviewTheme(null); }} /> : <section className="settings-loading"><h1>Cài đặt</h1>{!settingsError && <p role="status">Đang tải cài đặt…</p>}</section>}
    </main>
  </div>;
}
