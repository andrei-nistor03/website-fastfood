import Image from "next/image";
import Lockup from "./Lockup";
import FranchiseForm from "./FranchiseForm";

export default function Franchise() {
  return (
    <section
      id="franciza"
      className="relative overflow-hidden border-b border-u-white/15 bg-u-ink py-20 text-u-white md:py-28"
    >
      <div className="relative z-10 mx-auto grid max-w-[1400px] grid-cols-1 gap-12 px-5 md:px-10 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col">
          <p className="u-eyebrow mb-5 text-u-yellow">Franciză</p>
          <Lockup
            as="h2"
            size="lg"
            className="max-[400px]:text-[2rem]"
            // Motion.tsx settles bands about 6° clockwise of these values; tilts this
            // close together keep one band from covering the text of another.
            lines={[
              { text: "Deschide", tone: "white", tilt: -5 },
              { text: "propriul tău", tone: "red", tilt: -4 },
              { text: "restaurant", tone: "yellow", textTone: "red", tilt: -5 },
              { text: "UTOPIA!", tone: "red", tilt: -3.5 },
            ]}
          />
          <p className="mt-10 max-w-[36ch] text-[clamp(1.2rem,1.7vw,1.45rem)] leading-[1.5] text-u-white/65">
            Vrei Utopia în orașul tău? Lasă-ne datele tale și spune-ne ce plan
            ai. Te contactăm noi.
          </p>
          <Image
            src="/brand/m-stand.svg"
            alt=""
            width={248}
            height={390}
            className="pointer-events-none mt-auto hidden w-[130px] pt-8 lg:block"
          />
        </div>

        <div
          data-reveal="card"
          className="u-hidden border-[3px] border-u-white/25 bg-u-white/[0.04] p-6 md:p-10"
        >
          <FranchiseForm />
        </div>
      </div>
    </section>
  );
}
