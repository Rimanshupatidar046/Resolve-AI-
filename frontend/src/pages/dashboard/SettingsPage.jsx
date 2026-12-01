import { Check, CheckCircle2, Copy, Database, RefreshCw, Sparkles, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../../api/client';

export function SettingsPage() {
  const { health, refreshHealth } = useOutletContext();
  const [schemaSql, setSchemaSql] = useState('');
  const [copied, setCopied] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');
  const [seedError, setSeedError] = useState('');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    api
      .getSchema()
      .then((res) => setSchemaSql(res.sql || ''))
      .catch(() => setSchemaSql(''));
  }, []);

  async function handleRecheck() {
    setChecking(true);
    await refreshHealth();
    setChecking(false);
  }

  async function handleCopySql() {
    if (!schemaSql) return;
    await navigator.clipboard.writeText(schemaSql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSeed() {
    setSeeding(true);
    setSeedMessage('');
    setSeedError('');
    try {
      const res = await api.seedSampleData();
      setSeedMessage(res.message);
    } catch (err) {
      setSeedError(err.message);
    } finally {
      setSeeding(false);
    }
  }

  const sb = health?.supabase;
  const gem = health?.gemini;

  return (
    <div className="space-y-6 animate-fade-up max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#11131B] tracking-tight">
            System Setup &amp; Diagnostics
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Verify Supabase PostgreSQL connectivity, schema readiness, and Gemini API configuration.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRecheck}
          disabled={checking}
          className="h-9 px-3.5 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#11131B] hover:bg-[#F6F7FA] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
          Re-check Connection
        </button>
      </div>

      {/* Connection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[#11131B]">
              <Database className="w-4 h-4 text-[#5252D4]" />
              <span>Supabase PostgreSQL</span>
            </div>
            {sb?.schema_ready ? (
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            ) : (
              <XCircle className="w-4 h-4 text-[#D97706]" />
            )}
          </div>
          <div className="text-xs space-y-1.5 text-[#525866]">
            <div>
              Credentials:{' '}
              <strong className="text-[#11131B]">
                {sb?.configured ? 'Configured' : 'Missing SUPABASE_URL / KEY'}
              </strong>
            </div>
            <div>
              Schema Tables:{' '}
              <strong className="text-[#11131B]">
                {sb?.schema_ready ? 'Ready' : 'Run schema.sql in Supabase SQL Editor'}
              </strong>
            </div>
            {sb?.error && (
              <div className="text-[11px] text-[#B45309] bg-[#FEF3C7] rounded p-2 mt-2">
                {sb.error}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[#11131B]">
              <Sparkles className="w-4 h-4 text-[#5252D4]" />
              <span>Gemini API</span>
            </div>
            {gem?.configured ? (
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            ) : (
              <XCircle className="w-4 h-4 text-[#D97706]" />
            )}
          </div>
          <div className="text-xs space-y-1.5 text-[#525866]">
            <div>
              API Key:{' '}
              <strong className="text-[#11131B]">
                {gem?.configured ? 'Configured' : 'Missing GEMINI_API_KEY'}
              </strong>
            </div>
            <div>
              Reasoning Model:{' '}
              <strong className="text-[#11131B]">{gem?.model || 'gemini-3.8-flash'}</strong>
            </div>
            <div>
              Embedding Model:{' '}
              <strong className="text-[#11131B]">
                {gem?.embedding_model || 'gemini-embedding-001'}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Env File Instructions */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg p-6 space-y-3">
        <h2 className="text-sm font-bold text-[#11131B]">1. Configure backend/.env</h2>
        <p className="text-xs text-[#525866]">
          Copy <code className="bg-[#F6F7FA] px-1.5 py-0.5 rounded">backend/.env.example</code> to{' '}
          <code className="bg-[#F6F7FA] px-1.5 py-0.5 rounded">backend/.env</code> (or{' '}
          <code className="bg-[#F6F7FA] px-1.5 py-0.5 rounded">~/.env</code>) with your project keys:
        </p>
        <pre className="bg-[#11131B] text-[#E2E8F0] text-xs rounded-md p-4 overflow-x-auto leading-relaxed">
{`GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-3.8-flash
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key`}
        </pre>
      </div>

      {/* Seed Sample Data */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-[#11131B]">
            2. Seed Sample Multi-Department Grievances
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            Inserts 22 multi-month realistic complaints into Supabase (with AI columns left blank) so you can test live Gemini root-cause clustering and monthly trends.
          </p>
          {seedMessage && (
            <div className="text-xs text-[#166534] font-medium mt-2">{seedMessage}</div>
          )}
          {seedError && (
            <div className="text-xs text-[#991B1B] font-medium mt-2">{seedError}</div>
          )}
        </div>

        <button
          type="button"
          onClick={handleSeed}
          disabled={seeding}
          className="h-10 px-4 rounded-lg bg-[#5252D4] text-white text-xs font-medium hover:bg-[#4341C4] disabled:opacity-60 shrink-0 cursor-pointer"
        >
          {seeding ? 'Seeding...' : 'Seed Sample Grievances'}
        </button>
      </div>

      {/* SQL Schema */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E5E7EB] bg-[#FAFAFC] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#11131B]">
              3. Supabase SQL Schema (backend/supabase/schema.sql)
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCopySql}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#11131B] hover:bg-[#F6F7FA] cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy SQL'}
          </button>
        </div>

        <pre className="p-5 text-[11.5px] font-mono text-[#374151] bg-white overflow-x-auto max-h-80 leading-relaxed">
          {schemaSql || 'Loading schema...'}
        </pre>
      </div>
    </div>
  );
}
