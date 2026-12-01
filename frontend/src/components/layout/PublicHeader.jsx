import { ArrowRight, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogoMark } from '../common/LogoMark';

export function PublicHeader({ variant = 'light' }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isDark = variant === 'dark';

  const navLinks = [
    { label: 'Overview', href: '/#about' },
    { label: 'Problem', href: '/#problem' },
    { label: 'Features', href: '/#features' },
    { label: 'How it works', href: '/#how-it-works' },
  ];

  return (
    <header
      className={`sticky top-0 z-40 border-b ${
        isDark
          ? 'bg-[#11131B] border-[#1E2230] text-white'
          : 'bg-white/95 backdrop-blur-sm border-[#EAECEF] text-[#11131B]'
      }`}
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
        <Link to="/" className="flex items-center gap-2.5 group">
          <LogoMark dark={isDark} size={24} />
          <span className="text-[17px] font-bold tracking-tight">ResolveAI</span>
        </Link>

        {!isDark ? (
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#525866]">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="hover:text-[#11131B] transition-colors"
              >
                {item.label}
              </a>
            ))}
            <Link to="/dashboard" className="hover:text-[#11131B] transition-colors">
              Dashboard
            </Link>
          </nav>
        ) : (
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-[#CBD5E1]">
            <Link
              to="/submit"
              className={`hover:text-white transition-colors ${
                location.pathname === '/submit' ? 'text-white' : ''
              }`}
            >
              Submit Grievance
            </Link>
            <Link
              to="/track"
              className={`hover:text-white transition-colors ${
                location.pathname === '/track' ? 'text-white' : ''
              }`}
            >
              Track Complaint
            </Link>
            <Link to="/dashboard" className="hover:text-white transition-colors">
              Dashboard
            </Link>
          </div>
        )}

        <div className="hidden md:flex items-center gap-3">
          {!isDark ? (
            <>
              <Link
                to="/track"
                className="text-sm font-medium text-[#525866] hover:text-[#11131B] px-3 py-2 transition-colors"
              >
                Track Status
              </Link>
              <Link
                to="/submit"
                className="inline-flex items-center gap-2 bg-[#11131B] text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-[#232738] transition-colors"
              >
                Submit a grievance
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </>
          ) : (
            <Link
              to="/dashboard"
              className="w-8 h-8 rounded-full bg-[#F1F5F9] text-[#11131B] text-xs font-bold flex items-center justify-center hover:bg-white transition-colors"
              title="Open Operations Dashboard"
            >
              A
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className={`md:hidden p-2 rounded-md ${
            isDark ? 'text-white hover:bg-[#1E2230]' : 'text-[#11131B] hover:bg-[#F6F7FA]'
          }`}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          className={`md:hidden border-t px-5 py-4 space-y-3 ${
            isDark ? 'bg-[#11131B] border-[#1E2230] text-white' : 'bg-white border-[#EAECEF] text-[#11131B]'
          }`}
        >
          {!isDark &&
            navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block text-sm font-medium py-1.5"
              >
                {item.label}
              </a>
            ))}
          <Link
            to="/track"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-medium py-1.5"
          >
            Track Complaint
          </Link>
          <Link
            to="/dashboard"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-medium py-1.5"
          >
            Operations Dashboard
          </Link>
          <Link
            to="/submit"
            onClick={() => setMobileOpen(false)}
            className={`inline-flex items-center gap-2 text-sm font-medium px-4 py-2.5 rounded-lg ${
              isDark ? 'bg-[#5252D4] text-white' : 'bg-[#11131B] text-white'
            }`}
          >
            Submit a grievance
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </header>
  );
}
