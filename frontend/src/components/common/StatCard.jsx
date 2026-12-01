export function StatCard({ icon: Icon, iconBg, iconColor, value, label, sublabel }) {
  return (
    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col justify-between transition-colors hover:border-[#D0D3DC]">
      <div className="flex items-start justify-between mb-4">
        <div
          className="w-9 h-9 rounded-md flex items-center justify-center"
          style={{ backgroundColor: iconBg || '#ECECFE' }}
        >
          <Icon className="w-4 h-4" style={{ color: iconColor || '#5252D4' }} strokeWidth={2} />
        </div>
        {sublabel ? (
          <span className="text-xs font-medium text-[#64748B] tabular-nums">{sublabel}</span>
        ) : null}
      </div>
      <div>
        <div className="text-3xl font-bold text-[#11131B] tracking-tight tabular-nums leading-none">
          {value}
        </div>
        <div className="text-xs font-medium text-[#64748B] mt-2">{label}</div>
      </div>
    </div>
  );
}
