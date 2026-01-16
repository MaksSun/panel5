import React, { useEffect, useMemo, useState } from "react";
import { loadScheduleFromHtml, SCHEDULE_HTML_PATH } from "../schedule/scheduleParser";
import ScheduleTable from "../schedule/ScheduleTable";

function cx(...a){ return a.filter(Boolean).join(" "); }

export default function ScheduleModal({ open, onClose }){
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [data, setData]       = useState(null); // { classes, byGrade }
  const [grade, setGrade]     = useState("5");
  const [klass, setKlass]     = useState("");

  useEffect(()=>{
    if(!open) return;
    setLoading(true);
    setError("");
    // eslint-disable-next-line no-console
    console.groupCollapsed("[Расписание] Старт загрузки");
    loadScheduleFromHtml(SCHEDULE_HTML_PATH)
      .then(d=>{
        setData(d);
        const firstGrade = ["5","6","7","8","9","10","11"].find(g => d.byGrade[g]?.length);
        const g = firstGrade || "5";
        setGrade(g);
        setKlass(d.byGrade[g]?.[0] || "");
        // eslint-disable-next-line no-console
        console.log("Итог:", {firstGrade:g, firstClass:d.byGrade[g]?.[0], totalClasses:Object.keys(d.classes).length});
      })
      .catch(e=>{
        setError(e?.message || "Не удалось загрузить расписание.");
        // eslint-disable-next-line no-console
        console.error("[Расписание] Ошибка:", e, e?._debugTried);
      })
      .finally(()=>{
        setLoading(false);
        console.groupEnd();
      });
  },[open]);

  const classList = useMemo(()=>data?.byGrade?.[grade] || [], [data, grade]);
  const selected  = useMemo(()=> (klass && data?.classes?.[klass]) || null, [klass, data]);

  if(!open) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      <div className="absolute inset-0 bg-black/50" onMouseDown={onClose}/>
      <div className="relative z-10 flex min-h-full items-center justify-center p-4" onMouseDown={e=>e.stopPropagation()}>
        <div className="w-full max-w-[1200px] rounded-2xl bg-white text-slate-900 shadow-2xl ring-1 ring-black/5 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-b from-white to-slate-50">
            <div>
              <h2 className="text-2xl font-bold">Расписание учебных занятий</h2>
              <p className="text-slate-500 text-sm">
                Источник: <code>/public/data/Расписание по классам.html</code> (или корень <code>/public</code>)
              </p>
            </div>
            <button onClick={onClose} className="text-3xl leading-none text-slate-500 hover:text-slate-900">×</button>
          </div>

          <div className="px-6 pt-4 space-y-4">
            {/* Статус */}
            <div className="text-xs text-slate-500">
              {loading ? "Загружаем HTML…" :
               error   ? <span className="text-red-600">Ошибка: {error}</span> :
               data    ? <>Найдено классов: <b>{Object.keys(data.classes).length}</b>. Параллели: {Object.keys(data.byGrade||{}).join(", ")||"—"}.</>
                       : "—"}
            </div>

            {/* Параллели 5–11 */}
            <div className="flex flex-wrap gap-2">
              {["5","6","7","8","9","10","11"].map(g=>(
                <button
                  key={g}
                  onClick={()=>{ setGrade(g); setKlass(""); }}
                  className={cx(
                    "px-3 py-1.5 rounded-xl text-sm ring-1 transition",
                    grade===g ? "bg-slate-900 text-white ring-slate-900"
                              : "bg-slate-100 text-slate-700 ring-slate-200 hover:bg-slate-200"
                  )}
                >
                  {g} класс
                </button>
              ))}
            </div>

            {/* Список классов в параллели */}
            <div className="flex flex-wrap gap-2 min-h-[32px]">
              {loading
                ? <div className="text-slate-500">Загружаем…</div>
                : error
                  ? <div className="text-red-600">Нет данных из-за ошибки.</div>
                  : classList.length
                    ? classList.map(k=>(
                        <button
                          key={k}
                          onClick={()=>setKlass(k)}
                          className={cx(
                            "px-3 py-1.5 rounded-full text-sm ring-1 transition",
                            klass===k ? "bg-emerald-600 text-white ring-emerald-600"
                                      : "bg-emerald-50 text-emerald-800 ring-emerald-200 hover:bg-emerald-100"
                          )}
                        >
                          {k}
                        </button>
                      ))
                    : <div className="text-slate-500">Нет данных для выбранной параллели.11111111</div>
              }
            </div>

            {/* Таблица */}
            <div className="pb-6">
              {selected
                ? <ScheduleTable data={selected}/>
                : (!loading && !error) ? <div className="text-slate-500">Выберите класс выше</div> : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
