import Image from 'next/image';

const industries = [
  {
    title: 'High-Rise & Commercial',
    image: 'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=600&q=80',
    alt: 'High-rise building under construction',
    desc: 'Track multi-floor builds with phase precision from earthworks to facade.',
  },
  {
    title: 'Infrastructure & Civil',
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80',
    alt: 'Civil infrastructure project',
    desc: 'Roads, bridges, and utilities — maintain full visibility on large-scale civil works.',
  },
  {
    title: 'Residential Developments',
    image: 'https://images.unsplash.com/photo-1523217582562-09d0def993a6?w=600&q=80',
    alt: 'Residential construction site',
    desc: 'Manage multiple houses across a subdivision with individual phase tracking.',
  },
];

export default function AboutSection() {
  return (
    <section id="about" className="bg-gray-950 py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-16">
          <div className="max-w-xl">
            <p className="text-orange-400 text-sm font-semibold tracking-widest uppercase mb-4">
              Industries We Serve
            </p>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-white leading-tight">
              Built for every
              <br />
              <span className="bg-gradient-to-r from-orange-400 to-amber-300 bg-clip-text text-transparent">
                build type
              </span>
            </h2>
          </div>
          <p className="text-gray-400 max-w-sm leading-relaxed text-sm">
            Whether you&apos;re managing a single townhouse or a 40-storey tower, Aspirar scales to
            your project's complexity without the enterprise price tag.
          </p>
        </div>

        {/* Industry cards */}
        <div className="grid sm:grid-cols-3 gap-6">
          {industries.map((ind) => (
            <div
              key={ind.title}
              className="group relative rounded-2xl overflow-hidden border border-white/5 hover:border-orange-500/20 transition-colors"
            >
              <div className="relative h-64">
                <Image
                  src={ind.image}
                  alt={ind.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover grayscale-[40%] group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/40 to-transparent" />
              </div>

              <div className="absolute bottom-0 inset-x-0 p-6">
                <h3 className="font-display font-bold text-white text-xl mb-1">{ind.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{ind.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Metrics strip */}
        <div className="mt-20 grid grid-cols-2 sm:grid-cols-4 gap-px bg-white/5 rounded-2xl overflow-hidden border border-white/5">
          {[
            { metric: '40%', label: 'Reduction in reporting time' },
            { metric: '3×', label: 'Faster phase sign-offs' },
            { metric: '100%', label: 'Cloud-based — zero infra' },
            { metric: '<2 min', label: 'Average project setup time' },
          ].map((m) => (
            <div key={m.label} className="bg-gray-950 px-8 py-8 text-center">
              <p className="font-display text-4xl font-bold bg-gradient-to-r from-orange-400 to-amber-300 bg-clip-text text-transparent mb-2">
                {m.metric}
              </p>
              <p className="text-gray-400 text-sm">{m.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
