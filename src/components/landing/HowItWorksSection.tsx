import Image from 'next/image';

const steps = [
  {
    number: '01',
    title: 'Create your project',
    description:
      'Add project details: client, location, start & end dates, and set the overall status. Takes under 60 seconds.',
    image: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=600&q=80',
    alt: 'Architect reviewing blueprints',
  },
  {
    number: '02',
    title: 'Define phases & tasks',
    description:
      'Break the project into construction phases — each with weighted tasks. The system handles all progress calculations automatically.',
    image: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=600&q=80',
    alt: 'Engineer planning on site',
  },
  {
    number: '03',
    title: 'Track & report in real time',
    description:
      'Update task progress from the field. Watch phase and project totals update instantly. Generate daily reports for stakeholders.',
    image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=600&q=80',
    alt: 'Construction site manager',
  },
];

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="bg-gray-900 py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-20">
          <p className="text-orange-400 text-sm font-semibold tracking-widest uppercase mb-4">
            Simple By Design
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-white leading-tight mb-5">
            Up and running
            <br />
            <span className="bg-gradient-to-r from-orange-400 to-amber-300 bg-clip-text text-transparent">
              in three steps
            </span>
          </h2>
          <p className="text-gray-400 text-lg">
            No lengthy onboarding. No consultant hours. Just sign up and start tracking.
          </p>
        </div>

        {/* Steps */}
        <div className="space-y-12 lg:space-y-0 lg:grid lg:grid-cols-3 lg:gap-8">
          {steps.map((step, i) => (
            <div
              key={step.number}
              className="relative group"
            >
              {/* Connector line (desktop) */}
              {i < steps.length - 1 && (
                <div className="hidden lg:block absolute top-10 left-[calc(50%+3rem)] w-[calc(100%-6rem)] h-px bg-gradient-to-r from-orange-500/40 to-transparent" />
              )}

              {/* Card */}
              <div className="rounded-2xl overflow-hidden border border-white/5 bg-white/[0.03] group-hover:border-orange-500/20 transition-colors">
                {/* Image */}
                <div className="relative h-52 overflow-hidden">
                  <Image
                    src={step.image}
                    alt={step.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/20 to-transparent" />
                  {/* Step number */}
                  <div className="absolute top-4 left-4 w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center font-display font-bold text-white text-sm">
                    {step.number}
                  </div>
                </div>

                <div className="p-6">
                  <h3 className="font-display font-bold text-white text-xl mb-3">
                    {step.title}
                  </h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{step.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
