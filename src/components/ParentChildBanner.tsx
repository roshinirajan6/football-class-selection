import React from 'react';
import { useAcademy } from '../context/AcademyContext';
import { getAgeByBirthYear } from '../utils/rules';

interface ParentChildBannerProps {
  onGoToProfile?: () => void;
}

export function ParentChildBanner({ onGoToProfile }: ParentChildBannerProps) {
  const {
    currentAccount,
    parentChildren,
    activePlayer,
    setSelectedChild,
  } = useAcademy();

  if (!currentAccount || currentAccount.role !== 'parent' || parentChildren.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-2xl border border-[#E6DDD0] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-xs font-medium text-[#665E55]">
          Parent account · Managing:
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {parentChildren.map((child) => {
            const age = getAgeByBirthYear(child.dob);
            const selected = activePlayer?.id === child.id;
            return (
              <button
                key={child.id}
                type="button"
                onClick={() => setSelectedChild(child.id)}
                className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selected
                    ? 'bg-[#171514] text-white'
                    : 'bg-[#FAF6F0] text-[#171514] border border-[#E6DDD0] hover:border-[#171514]/40'
                }`}
              >
                {child.name} ({age})
              </button>
            );
          })}
        </div>
      </div>
      {onGoToProfile && (
        <button
          type="button"
          onClick={onGoToProfile}
          className="text-xs font-medium text-[#9A3412] hover:underline cursor-pointer"
        >
          Manage children / 18+ takeover →
        </button>
      )}
    </div>
  );
}
