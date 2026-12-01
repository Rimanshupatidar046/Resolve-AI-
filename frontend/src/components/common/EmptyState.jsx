export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="bg-white border border-[#E5E7EB] rounded-lg p-10 text-center">
      {Icon && (
        <div className="w-10 h-10 rounded-md bg-[#F6F7FA] border border-[#E5E7EB] mx-auto mb-4 flex items-center justify-center">
          <Icon className="w-5 h-5 text-[#5252D4]" strokeWidth={1.8} />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#11131B]">{title}</h3>
      <p className="text-sm text-[#64748B] max-w-md mx-auto mt-1.5 leading-relaxed">{description}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
