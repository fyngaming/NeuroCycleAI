import React, { useMemo } from 'react';
import { Award, BookOpen, CheckCircle2, GraduationCap, Lock } from 'lucide-react';
import { getAcademyBadgeSummaries } from '../../services/academyService';

interface AcademyBadgesCardProps {
  userId?: string;
  isDesktop?: boolean;
  onOpenAcademy: () => void;
}

const ACCENT_MAP = {
  emerald: {
    earnedBg: 'bg-emerald-50 border-emerald-300',
    iconBg: 'bg-emerald-600 text-white',
    title: 'text-emerald-950',
    pill: 'bg-emerald-100 text-emerald-800',
  },
  teal: {
    earnedBg: 'bg-teal-50 border-teal-300',
    iconBg: 'bg-teal-600 text-white',
    title: 'text-teal-950',
    pill: 'bg-teal-100 text-teal-800',
  },
  amber: {
    earnedBg: 'bg-amber-50 border-amber-300',
    iconBg: 'bg-amber-500 text-white',
    title: 'text-amber-950',
    pill: 'bg-amber-100 text-amber-900',
  },
};

export const AcademyBadgesCard: React.FC<AcademyBadgesCardProps> = ({
  userId = 'guest',
  isDesktop = true,
  onOpenAcademy,
}) => {
  const summaries = useMemo(() => getAcademyBadgeSummaries(userId), [userId]);
  const earnedCount = summaries.filter((s) => s.earned).length;

  return (
    <div className="bg-white rounded-4xl border border-stone-200/80 p-5 sm:p-6 mb-8 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <GraduationCap size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-display font-black text-stone-900 text-sm sm:text-base">
                Lencana Pusat Edukasi
              </h4>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                {earnedCount}/{summaries.length} Diraih
              </span>
            </div>
            <p className="text-[11px] text-stone-500 font-medium mt-0.5">
              Selesaikan modul &amp; evaluasi di setiap kelas untuk membuka lencana permanen di profil
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAcademy}
          className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-black inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <BookOpen size={14} />
          <span>Buka Modul</span>
        </button>
      </div>

      <div className={isDesktop ? 'grid grid-cols-1 sm:grid-cols-3 gap-3' : 'grid grid-cols-1 gap-3'}>
        {summaries.map(({ badge, earned, earnedAt, completedCount, totalCount }) => {
          const style = ACCENT_MAP[badge.accent] || ACCENT_MAP.emerald;
          return (
            <div
              key={badge.id}
              onClick={onOpenAcademy}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                earned
                  ? `${style.earnedBg} shadow-2xs`
                  : 'bg-stone-50/80 border-stone-200/80 hover:border-emerald-300 opacity-85'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  earned ? style.iconBg : 'bg-stone-200 text-stone-500'
                }`}
              >
                {earned ? <Award size={20} /> : <Lock size={16} />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`text-xs font-black leading-snug ${earned ? style.title : 'text-stone-700'}`}>
                    {badge.title}
                  </span>
                </div>
                <p className="text-[10.5px] text-stone-500 mt-0.5 leading-snug">{badge.subtitle}</p>
                <div className="mt-2 flex items-center gap-1.5">
                  {earned ? (
                    <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${style.pill}`}>
                      <CheckCircle2 size={10} />
                      Diraih {earnedAt ? new Date(earnedAt).toLocaleDateString('id-ID') : ''}
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-stone-500 bg-white border border-stone-200 px-2 py-0.5 rounded-full">
                      {completedCount}/{totalCount} modul • {badge.level}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AcademyBadgesCard;
