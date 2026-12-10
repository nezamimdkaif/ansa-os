export default function Hero({ onOpenLightbox }) {
  return (
    <section id="overview" className="bg-gradient-to-b from-white via-[#f5f5f7] to-white border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <h1 className="hero-stagger-1 font-display font-bold text-4xl sm:text-5xl lg:text-[54px] tracking-tight leading-[1.08] bg-gradient-to-r from-zinc-950 via-zinc-700 to-zinc-950 bg-clip-text text-transparent">
            ANSA Studio.
          </h1>
          <p className="hero-stagger-2 text-base sm:text-lg text-zinc-600 font-normal leading-relaxed">
            One platform. Any vehicle. Configure hardware, validate compatibility, generate C RTOS firmware, and flash controllers offline on Windows and Linux.
          </p>
          <div className="hero-stagger-3 flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href="#studio-demo"
              className="px-5 py-2.5 rounded-full bg-gradient-to-b from-zinc-800 to-zinc-950 hover:from-zinc-700 hover:to-zinc-900 text-white text-sm font-medium transition-all shadow-sm"
            >
              Try Configurator
            </a>
            <a
              href="#baseline"
              className="px-5 py-2.5 rounded-full bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-950 text-sm font-medium transition-colors"
            >
              Technical Baseline
            </a>
          </div>
        </div>

        <div id="hero-parallax" className="hero-stagger-3 mt-10 lg:mt-12 max-w-4xl mx-auto will-change-transform">
          <div className="rounded-md border border-zinc-200 bg-white shadow-[0_20px_50px_-15px_rgba(0,0,0,0.12)] overflow-hidden">
            <div className="px-3.5 py-2 bg-gradient-to-b from-zinc-50 to-[#f5f5f7] border-b border-zinc-200 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-300" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-300" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-300" />
              </div>
              <span className="font-sans text-[11px] font-medium text-zinc-500">ANSA Studio</span>
              <span className="w-8" />
            </div>
            <div
              onClick={() => onOpenLightbox('/assets/ansa-studio-hero.jpg', 'ANSA Studio Desktop Workspace')}
              className="cursor-zoom-in bg-white"
            >
              <img src="/assets/ansa-studio-hero.jpg" alt="ANSA Studio Desktop Workspace" className="w-full h-auto block" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
