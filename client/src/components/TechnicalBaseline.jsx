import { BASELINE_SPECS } from '../data/hardwareData';

export default function TechnicalBaseline({ onOpenLightbox }) {
  return (
    <section id="baseline" className="py-16 lg:py-24 bg-gradient-to-b from-[#f5f5f7] to-white border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-3 reveal-item" style={{ transitionDelay: '100ms' }}>
            <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-zinc-950">
              Technical Baseline
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
              Built as a native desktop application with a strict separation between the Qt 6 UI, C++20 core, local toolchain adapters, and the bare-metal C RTOS.
            </p>
          </div>

          <div id="baseline-panel" className="lg:col-span-7 reveal-item will-change-transform" style={{ transitionDelay: '200ms' }}>
            <div className="rounded-md bg-white border border-zinc-200 overflow-hidden shadow-sm">
              <div className="px-4 py-3 bg-gradient-to-r from-zinc-50 to-[#f5f5f7] border-b border-zinc-200 flex items-center justify-between">
                <span className="font-display text-xs font-semibold tracking-tight text-zinc-950">Technical Baseline</span>
              </div>

              <div className="divide-y divide-zinc-200 text-xs">
                {BASELINE_SPECS.map((row) => (
                  <div key={row.label} className="grid grid-cols-12 px-4 py-3 items-center hover:bg-zinc-50 transition-colors">
                    <span className="col-span-4 text-zinc-500 font-medium">{row.label}</span>
                    <span className="col-span-8 font-mono text-zinc-950">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16 max-w-4xl mx-auto">
          <div className="text-center max-w-xl mx-auto mb-6 reveal-item">
            <h3 className="font-display font-semibold tracking-tight text-2xl sm:text-3xl text-zinc-950">
              Real-time C RTOS kernel.
            </h3>
            <p className="text-sm sm:text-base text-zinc-600 mt-2 leading-relaxed">
              Preemptive task scheduling, sensor APIs, and failsafe tracing on ARM Cortex-M4.
            </p>
          </div>
          <div
            onClick={() => onOpenLightbox('/assets/kernel_test_3.jpg', 'ANSA Drone Kernel — Priority Scheduler & 800-Tick Accuracy Report')}
            className="reveal-item scroll-glide rounded-md bg-zinc-950 border border-zinc-200 hover:border-zinc-400 overflow-hidden cursor-zoom-in transition-colors shadow-[0_20px_50px_-15px_rgba(0,0,0,0.12)]"
          >
            <img src="/assets/kernel_test_3.jpg" alt="ANSA Drone Kernel Scheduler" className="w-full h-auto block" />
          </div>
        </div>
      </div>
    </section>
  );
}
