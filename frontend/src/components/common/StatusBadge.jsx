const STYLE_MAP = {
  // Statuses
  pending: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  in_progress: 'bg-[#E8E8FC] text-[#4341C4] border-[#D3D3F8]',
  under_review: 'bg-[#E8E8FC] text-[#4341C4] border-[#D3D3F8]',
  approved: 'bg-[#E0E7FF] text-[#3730A3] border-[#C7D2FE]',
  escalated: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
  resolved: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
  active: 'bg-[#E8E8FC] text-[#4341C4] border-[#D3D3F8]',
  mitigating: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  planned: 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]',
  implemented: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
  verified: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
  // Severities
  low: 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]',
  medium: 'bg-[#F4F5FA] text-[#374151] border-[#D9DCE6]',
  high: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  critical: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
};

const LABEL_MAP = {
  in_progress: 'In Progress',
  under_review: 'Under Review',
  approved: 'Approved',
  pending: 'Pending',
  escalated: 'Escalated',
  resolved: 'Resolved',
  active: 'Active',
  mitigating: 'Mitigating',
  planned: 'Planned',
  implemented: 'Implemented',
  verified: 'Verified',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export function StatusBadge({ value }) {
  const key = (value || 'pending').toLowerCase();
  const cls = STYLE_MAP[key] || 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]';
  const label = LABEL_MAP[key] || value;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${cls}`}
    >
      {label}
    </span>
  );
}
