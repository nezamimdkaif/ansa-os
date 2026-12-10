import { WORKFLOW_STAGES } from '../data/hardwareData';

export default function Workflow() {
  return (
    <section id="workflow" className="py-16 lg:py-24 bg-[#f5f5f7] border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-10">
          <h2 className="font-sans font-semibold text-2xl sm:text-3xl tracking-tight text-zinc-950">
            Eight-Stage Configuration Workflow
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 mt-2 leading-relaxed">
            Each stage builds on the previous one. Selecting a quadcopter exposes flight controllers, motor mixers, and aerial failsafes; selecting a rover exposes drive controllers, wheel encoders, and ground safety stops.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WORKFLOW_STAGES.map((stage) => (
            <div key={stage.title} className="p-4 rounded-md bg-white border border-zinc-200">
              <h3 className="font-sans font-semibold tracking-tight text-sm text-zinc-950">{stage.title}</h3>
              <p className="text-xs text-zinc-600 mt-1 leading-relaxed">{stage.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
