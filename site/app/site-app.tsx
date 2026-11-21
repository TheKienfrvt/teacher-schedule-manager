"use client";

import { useState } from "react";
import { CalendarPage } from "../legacy/features/calendar/CalendarPage";
import { StudentsPage } from "../legacy/features/students/StudentsPage";
import { MonthlyPage } from "../legacy/features/reports/MonthlyPage";
import { siteAttendance, siteReports, siteSessions, siteStudents } from "./site-gateways";

export default function SiteApp({ displayName }: { displayName: string }) {
  const [section, setSection] = useState<"calendar" | "students" | "reports">("calendar");
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand" aria-label="Bông — góc dạy học"><span className="brand-mark" aria-hidden="true">✿</span><span><strong>Bông</strong><small>Góc dạy học của mình</small></span></div>
      <nav aria-label="Điều hướng chính" className="main-nav">
        <button type="button" className={section === "calendar" ? "nav-item active" : "nav-item"} onClick={() => setSection("calendar")} aria-current={section === "calendar" ? "page" : undefined}>Lịch học</button>
        <button type="button" className={section === "students" ? "nav-item active" : "nav-item"} onClick={() => setSection("students")} aria-current={section === "students" ? "page" : undefined}>Học sinh</button>
        <button type="button" className={section === "reports" ? "nav-item active" : "nav-item"} onClick={() => setSection("reports")} aria-current={section === "reports" ? "page" : undefined}>Học phí</button>
      </nav>
      <div className="sidebar-note">{displayName}<br />Một chút dịu dàng cho mỗi ngày dạy học <span aria-hidden="true">♡</span></div>
      <a className="sign-out-button" href="/signout-with-chatgpt?return_to=%2F" target="_top">Đăng xuất</a>
    </aside>
    <main className="main-content">
      <div className="topline"><span>Không gian dạy học</span><span className="topline-flower" aria-hidden="true">✿</span></div>
      {section === "calendar" ? <CalendarPage sessions={siteSessions} students={siteStudents} attendance={siteAttendance} /> : section === "students" ? <StudentsPage gateway={siteStudents} /> : <MonthlyPage gateway={siteReports} teacherName={displayName} />}
    </main>
  </div>;
}
