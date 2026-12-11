export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        <a href="#overview" className="flex items-center shrink-0">
          <img
            src="/assets/spaceborn-logo.png"
            alt="SPACEBORN"
            className="h-4 sm:h-[17px] w-auto object-contain brightness-0"
          />
        </a>

        <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-zinc-600">
          <a href="#overview" className="hover:text-zinc-950 transition-colors">Overview</a>
          <a href="#baseline" className="hover:text-zinc-950 transition-colors">Baseline</a>
          <a href="#studio-demo" className="hover:text-zinc-950 transition-colors">Configurator</a>
          <a href="#workflow" className="hover:text-zinc-950 transition-colors">Workflow</a>
          <a href="#architecture" className="hover:text-zinc-950 transition-colors">Architecture</a>
          <a href="#hardware" className="hover:text-zinc-950 transition-colors">Hardware</a>
        </nav>

        <div className="flex items-center gap-2.5">
          <a
            href="/ansa-studio"
            className="px-3.5 py-1.5 rounded-full bg-[#f5f5f7] hover:bg-zinc-200 border border-zinc-200 text-zinc-950 text-xs font-medium transition-colors"
          >
            ANSA Studio
          </a>
          <a
            href="#studio-demo"
            className="px-3.5 py-1.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-medium transition-colors"
          >
            Open Configurator
          </a>
        </div>
      </div>
    </header>
  );
}
