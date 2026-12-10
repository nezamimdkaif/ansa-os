import { HARDWARE_CARDS } from '../data/hardwareData';

export default function Hardware({ onOpenLightbox }) {
  return (
    <section id="hardware" className="py-16 lg:py-24 bg-[#f5f5f7]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-10">
          <h2 className="font-sans font-semibold text-2xl sm:text-3xl tracking-tight text-zinc-950">
            Supported Boards &amp; Spaceborn Hardware
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 mt-2 leading-relaxed">
            From STM32 BlackPill and Nucleo board packs to Spaceborn custom avionics (ELARA F7, HPU, ARIA 50A ESC, and SB ELIO).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {HARDWARE_CARDS.map((card) => (
            <div
              key={card.title}
              onClick={() => onOpenLightbox(card.src, card.caption)}
              style={{ transitionDelay: card.delay }}
              className="reveal-item scroll-glide rounded-md bg-white border border-zinc-200 hover:border-zinc-400 overflow-hidden cursor-zoom-in transition-colors group"
            >
              <div className={`aspect-[16/10] ${card.bgClass} overflow-hidden`}>
                <img
                  src={card.src}
                  alt={card.title}
                  className={`w-full h-full ${card.imgClass} group-hover:scale-[1.02] transition-transform duration-300`}
                />
              </div>
              <div className="p-4 border-t border-zinc-200">
                <h3 className="font-sans font-semibold tracking-tight text-sm text-zinc-950">{card.title}</h3>
                <p className="text-xs text-zinc-600 mt-1">{card.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
