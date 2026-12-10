export default function Architecture({ onOpenLightbox }) {
  return (
    <section id="architecture" className="py-16 lg:py-24 bg-white border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-10">
          <h2 className="font-sans font-semibold text-2xl sm:text-3xl tracking-tight text-zinc-950">
            Desktop &amp; Embedded Architecture
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 mt-2 leading-relaxed">
            ANSA Studio separates the Qt 6 desktop UI and C++20 Application Core from local toolchain adapters and the bare-metal C11/C17 RTOS running on the target microcontroller.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-md bg-[#f5f5f7] border border-zinc-200">
            <h3 className="font-sans font-semibold tracking-tight text-base text-zinc-950">Qt 6 Desktop UI &amp; C++20 Core</h3>
            <p className="text-xs text-zinc-600 mt-2 leading-relaxed">
              Qt Widgets with selective QML, JSON Schema project configs, SQLite history, Hardware Registry, and asynchronous QProcess execution.
            </p>
          </div>
          <div className="p-5 rounded-md bg-[#f5f5f7] border border-zinc-200">
            <h3 className="font-sans font-semibold tracking-tight text-base text-zinc-950">Toolchain Adapters &amp; Extensions</h3>
            <p className="text-xs text-zinc-600 mt-2 leading-relaxed">
              Wraps CMake, Ninja, ARM GCC, and STM32_Programmer_CLI. Supports versioned board packs and customer plugins without core forks.
            </p>
          </div>
          <div className="p-5 rounded-md bg-[#f5f5f7] border border-zinc-200">
            <h3 className="font-sans font-semibold tracking-tight text-base text-zinc-950">Preemptive C RTOS &amp; Board BSP</h3>
            <p className="text-xs text-zinc-600 mt-2 leading-relaxed">
              Cortex-M4 preemptive scheduler, IPC, watchdog, stack guard, fault dumping, CMSIS/STM32 HAL, and uniform board contract.
            </p>
          </div>
        </div>

        <div className="mt-16 max-w-4xl mx-auto">
          <div className="text-center max-w-xl mx-auto mb-6 reveal-item">
            <h3 className="font-display font-semibold tracking-tight text-2xl sm:text-3xl text-zinc-950">
              Verified on real silicon.
            </h3>
            <p className="text-sm sm:text-base text-zinc-600 mt-2 leading-relaxed">
              Physical STM32 Nucleo-F446RE and companion compute board running the ANSA execution runtime.
            </p>
          </div>
          <div
            onClick={() => onOpenLightbox('/assets/setup_runtime.jpg', 'STM32 Nucleo & Companion Hardware-in-the-Loop Bench')}
            className="reveal-item scroll-glide rounded-md bg-zinc-950 border border-zinc-200 hover:border-zinc-400 overflow-hidden cursor-zoom-in transition-colors shadow-[0_20px_50px_-15px_rgba(0,0,0,0.12)]"
          >
            <img src="/assets/setup_runtime.jpg" alt="STM32 HIL Bench" className="w-full h-auto block" />
          </div>
        </div>
      </div>
    </section>
  );
}
