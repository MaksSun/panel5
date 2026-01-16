import React from "react";
import ProjectCard from "./components/ProjectCard";
import { ScheduleModal, ExtraModal, WPCModal, TeachersModal, LabsModal } from "./modals";

// Простые встроенные иконки
const IconBase = ({ className = "", children }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);
const CalendarIcon = (p) => (
  <IconBase {...p}><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></IconBase>
);
const BookIcon = (p) => (
  <IconBase {...p}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M4 4v15.5A2.5 2.5 0 0 0 6.5 22H20V6a2 2 0 0 0-2-2H6.5A2.5 2.5 0 0 0 4 6.5" /></IconBase>
);
const ShieldIcon = (p) => (
  <IconBase {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /></IconBase>
);
const UsersIcon = (p) => (
  <IconBase {...p}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></IconBase>
);
const FlaskIcon = (p) => (
  <IconBase {...p}><path d="M10 2v7.31a2 2 0 0 1-.59 1.41L5 15l-1.5 1.5A3.54 3.54 0 0 0 6 22h12a3.54 3.54 0 0 0 2.5-5.5L19 15l-4.41-4.28A2 2 0 0 1 14 9.31V2" /></IconBase>
);

const projects = [
  { id: "schedule", title: "Расписание учебных занятий", subtitle: "Параллели 5–11", Icon: CalendarIcon, Modal: ScheduleModal },
  { id: "extra", title: "Дополнительное образование", Icon: BookIcon, Modal: ExtraModal },
  { id: "wpc", title: "Военно-патриотический центр", Icon: ShieldIcon, Modal: WPCModal },
  { id: "teachers", title: "Педагоги", Icon: UsersIcon, Modal: TeachersModal },
  { id: "labs", title: "Онлайн лаборатории", Icon: FlaskIcon, Modal: LabsModal },
];

// Палитры сияния для кнопок
const tones = [
  "from-sky-400 via-emerald-400 to-amber-400",
  "from-fuchsia-400 via-rose-400 to-orange-400",
  "from-cyan-400 via-blue-400 to-violet-400",
  "from-emerald-400 via-lime-400 to-yellow-400",
  "from-indigo-400 via-sky-400 to-cyan-400",
];

export default function StartPage() {
  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Фон: мягкий градиент + «плавающие» блики */}
      <div className="absolute inset-0 bg-gradient-to-br from-sky-50 via-emerald-50 to-amber-50" />
      <div className="pointer-events-none absolute -top-24 -left-24 h-[360px] w-[360px] rounded-full blur-3xl opacity-30 bg-sky-300 animate-[float_14s_ease-in-out_infinite]" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-[420px] w-[420px] rounded-full blur-3xl opacity-30 bg-emerald-300 animate-[float_16s_ease-in-out_infinite_reverse]" />
      <div className="pointer-events-none absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 h-[520px] w-[520px] rounded-full blur-3xl opacity-20 bg-amber-300 animate-[float_18s_ease-in-out_infinite]" />

      <div className="relative w-full max-w-3xl px-6 py-12">
        <h1 className="text-3xl font-extrabold text-slate-900 text-center drop-shadow-sm">Стартовая страница</h1>
        <p className="text-slate-600 text-center mt-2">Выберите раздел</p>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {projects.map((p, i) => (
            <div key={p.id} className="group relative">
              {/* Мягкое цветное свечение вокруг карточки */}
              <div className={`absolute -inset-0.5 rounded-2xl bg-gradient-to-br ${tones[i % tones.length]} opacity-60 blur transition duration-500 group-hover:opacity-100`} />
              <div className="relative">
                <ProjectCard {...p} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Анимация фона */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translate3d(0,0,0) scale(1); }
          50%      { transform: translate3d(0,-10px,0) scale(1.03); }
        }
      `}</style>
    </main>
  );
}
