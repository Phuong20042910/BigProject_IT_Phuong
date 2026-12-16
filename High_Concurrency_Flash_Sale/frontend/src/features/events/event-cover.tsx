import Image from "next/image";

export function EventCover({ detail = false }: { detail?: boolean }) {
  return (
    <div className={`relative overflow-hidden bg-[#181239] ${detail ? "aspect-[16/7] max-h-80" : "aspect-[16/7]"}`}>
      <Image
        src="/images/hero-ticket-illustration.jpg"
        alt=""
        fill
        loading={detail ? "eager" : "lazy"}
        sizes={detail ? "(max-width: 900px) 100vw, 850px" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"}
        className="object-cover object-[center_45%]"
      />
    </div>
  );
}
