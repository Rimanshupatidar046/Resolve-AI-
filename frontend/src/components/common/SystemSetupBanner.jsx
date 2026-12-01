import { AlertCircle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function SystemSetupBanner({ health }) {
  if (!health || health.status === 'ready') return null;

  const missingSupabase = !health.supabase?.connected || !health.supabase?.schema_ready;
  const missingGemini = !health.gemini?.configured;

  if (!missingSupabase && !missingGemini) return null;

  const items = [];
  if (!health.supabase?.configured) {
    items.push('Supabase credentials (SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY / ANON_KEY)');
  } else if (!health.supabase?.schema_ready) {
    items.push('Supabase tables (run backend/supabase/schema.sql)');
  }
  if (missingGemini) {
    items.push('Gemini API key (GEMINI_API_KEY)');
  }

  return (
    <div className="mb-6 bg-[#F6F7FA] border border-[#E5E7EB] rounded-lg px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-[#5252D4] mt-0.5 shrink-0" />
        <div className="text-sm text-[#374151]">
          <span className="font-semibold text-[#11131B]">Environment setup required: </span>
          <span>
            Configure {items.join(' and ')} in <code className="text-xs bg-white px-1.5 py-0.5 border border-[#E5E7EB] rounded">backend/.env</code> to enable live storage and Gemini inference.
          </span>
        </div>
      </div>
      <Link
        to="/dashboard/settings"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5252D4] hover:text-[#4341C4] shrink-0"
      >
        Open Setup Guide
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}
