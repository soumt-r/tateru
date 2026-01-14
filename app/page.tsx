import OutlineGenerator from "@/components/outline-generator"

export default function Home() {
  return (
    <main className="min-h-screen bg-background relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-32 left-20 w-64 h-48 bg-[oklch(0.65_0.2_195)] opacity-30 rounded-2xl blur-md" />
        <div className="absolute top-64 right-32 w-48 h-64 bg-[oklch(0.65_0.25_300)] opacity-30 rounded-2xl blur-md" />
        <div className="absolute bottom-48 left-1/4 w-56 h-40 bg-[oklch(0.7_0.2_120)] opacity-30 rounded-2xl blur-md" />
        <div className="absolute bottom-32 right-1/3 w-40 h-56 bg-[oklch(0.7_0.2_30)] opacity-30 rounded-2xl blur-md" />
      </div>

      <div className="relative z-10 px-8 lg:px-16 py-12 lg:py-16">
        <div className="text-center lg:text-left mb-16 lg:mb-20">
          <h1 className="text-6xl lg:text-8xl xl:text-9xl font-extralight mb-6 tracking-wide text-white">tateru</h1>
          <p className="text-2xl lg:text-3xl font-extralight text-white/70">Acrylic Standee Outline Generator</p>
        </div>

        <OutlineGenerator />
      </div>
    </main>
  )
}
