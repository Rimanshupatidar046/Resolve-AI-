import { ArrowDown, ArrowRight, BarChart3, Search, Shield, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LogoMark } from '../components/common/LogoMark';
import { AboutSection } from '../components/landing/AboutSection';
import { FeaturesSection } from '../components/landing/FeaturesSection';
import { HeroVisual } from '../components/landing/HeroVisual';
import { HowItWorksSection } from '../components/landing/HowItWorksSection';
import { ProblemSection } from '../components/landing/ProblemSection';
import { PublicHeader } from '../components/layout/PublicHeader';

const HERO_PILLARS = [
  {
    icon: BarChart3,
    title: 'Find Recurring Patterns',
    description: 'Detect repeated issues across regions.',
  },
  {
    icon: Search,
    title: 'Uncover Root Causes',
    description: 'Go beyond symptoms to real problems.',
  },
  {
    icon: Shield,
    title: 'Prevent Complaints',
    description: 'Get actionable insights for long-term solutions.',
  },
  {
    icon: Zap,
    title: 'Build Better Services',
    description: 'Improve public service delivery with data.',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-[#11131B]">
      <PublicHeader variant="light" />

      {/* Hero Section */}
      <section className="relative bg-arch-grid overflow-hidden">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-12 sm:pt-16 pb-16 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
            <div className="lg:col-span-7 animate-fade-up">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#5252D4] mb-5">
                <span className="w-2 h-2 bg-[#5252D4]" />
                Grievance Root-Cause Intelligence
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-extrabold text-[#11131B] leading-[1.03] tracking-[-0.035em] max-w-[15ch]">
                Every Complaint Has a Root Cause. Find It.
              </h1>

              <p className="text-xl sm:text-[23px] font-medium text-[#1F2433] mt-6 leading-snug max-w-xl">
                Find root causes. Prevent repeat complaints.
              </p>

              <p className="text-[15px] sm:text-base text-[#525866] mt-4 max-w-lg leading-relaxed">
                ResolveAI uses Gemini intelligence to analyze grievance patterns, identify underlying issues, and build a fairer, more responsive service system.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-5 animate-fade-up-delay-1">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2.5 bg-[#11131B] text-white text-sm font-medium px-5 py-3 rounded-lg hover:bg-[#232738] transition-colors"
                >
                  Explore Platform
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#about"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#11131B] hover:text-[#5252D4] transition-colors py-2"
                >
                  Learn More
                  <ArrowDown className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 animate-fade-up-delay-2">
              <HeroVisual />
            </div>
          </div>

          {/* 4-column editorial value strip matching reference bottom hero */}
          <div className="mt-10 sm:mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up-delay-3">
            {HERO_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-[#F4F5F8] border border-[#EAECEF] rounded-lg px-5 py-5 transition-colors hover:border-[#D5D8E2]"
                >
                  <div className="mb-3">
                    <Icon className="w-4 h-4 text-[#5252D4]" strokeWidth={2.2} />
                  </div>
                  <h2 className="text-sm font-bold text-[#11131B] mb-1">{item.title}</h2>
                  <p className="text-xs text-[#64748B] leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <AboutSection />
      <ProblemSection />
      <FeaturesSection />
      <HowItWorksSection />

      {/* Minimalist Footer */}
      <footer className="border-t border-[#E5E7EB] bg-white py-10">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <LogoMark size={20} />
            <span className="text-sm font-bold text-[#11131B]">ResolveAI</span>
            <span className="text-xs text-[#64748B] ml-2">
              Grievance Root-Cause Intelligence
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#525866]">
            <Link to="/dashboard" className="hover:text-[#11131B]">
              Overview
            </Link>
            <Link to="/submit" className="hover:text-[#11131B]">
              Submit Grievance
            </Link>
            <Link to="/track" className="hover:text-[#11131B]">
              Track Complaint
            </Link>
            <Link to="/dashboard/root-cause" className="hover:text-[#11131B]">
              Root Cause Analysis
            </Link>
            <Link to="/dashboard/settings" className="hover:text-[#11131B]">
              System Setup
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
