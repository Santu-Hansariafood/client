import { useEffect, useRef, useState } from "react";
import teamData from "../../data/teamData";
import {
  FaFacebook,
  FaInstagram,
  FaLinkedin,
  FaArrowLeft,
  FaEnvelope,
} from "react-icons/fa";
import { Link } from "react-router-dom";

const Teams = () => {
  const [visible, setVisible] = useState(new Set());
  const refs = useRef([]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = entry.target.dataset.index;

            setVisible((prev) => {
              if (prev.has(index)) return prev;
              const newSet = new Set(prev);
              newSet.add(index);
              return newSet;
            });

            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 },
    );

    refs.current.forEach((el) => el && observer.observe(el));

    return () => observer.disconnect();
  }, []);

  return (
    <section className="bg-lux-ivory">
      <header className="relative h-screen flex flex-col justify-center items-center text-center px-6 bg-gradient-to-br from-lux-cream via-[#f7f4ec] to-lux-cream">
        <Link
          to="/"
          className="absolute top-8 left-8 flex items-center gap-2 px-5 py-2 bg-gradient-to-br from-lux-emerald to-lux-deep text-lux-gold-soft rounded-lg shadow hover:shadow-lg transition"
        >
          <FaArrowLeft />
          Home
        </Link>

        <div className="absolute top-0 left-0 w-72 h-72 bg-lux-gold-soft rounded-full blur-3xl opacity-30"></div>
        <div className="absolute bottom-0 right-0 w-72 h-72 bg-lux-emerald rounded-full blur-3xl opacity-30"></div>

        <div className="relative z-10 max-w-3xl">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif font-extrabold bg-gradient-to-r from-lux-emerald to-lux-gold bg-clip-text text-transparent">
            Our Leadership
          </h1>

          <p className="mt-6 text-lg md:text-xl text-lux-muted leading-relaxed">
            Meet the experienced leadership team behind
            <span className="font-semibold text-lux-emerald">
              {" "}
              Hansaria Food Private Limited
            </span>
            , guiding innovation, trust, and long-term growth in India’s
            agricultural commodity trading industry.
          </p>

          <div className="flex justify-center mt-8">
            <div className="h-1 w-28 bg-gradient-to-r from-lux-emerald via-lux-gold to-lux-emerald rounded-full"></div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-20">
        {teamData.map((member, index) => {
          const isVisible = visible.has(index.toString());

          return (
            <article
              key={member.id}
              ref={(el) => (refs.current[index] = el)}
              data-index={index}
              className={`flex flex-col md:flex-row items-center gap-14 my-32 transition-all duration-1000
              ${index % 2 !== 0 ? "md:flex-row-reverse" : ""}
              ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-20"}
              `}
            >
              {/* IMAGE */}
              <div className="md:w-1/2 w-full">
                <div className="relative group">
                  <img
                    src={member.image}
                    alt={`${member.name} - ${member.position} at Hansaria Food Private Limited`}
                    loading="lazy"
                    decoding="async"
                    className="rounded-3xl shadow-xl w-full object-cover transition duration-500 group-hover:scale-105 group-hover:shadow-2xl"
                  />

                  <div className="absolute inset-0 rounded-3xl bg-gradient-to-t from-black/10 to-transparent"></div>
                </div>
              </div>

              {/* CONTENT */}
              <div className="md:w-1/2 w-full">
                <h2 className="text-3xl md:text-4xl font-serif font-bold text-lux-ink">
                  {member.name}
                </h2>

                <p className="text-lux-emerald font-semibold mt-2 text-lg">
                  {member.position}
                </p>

                {member.email && (
                  <a
                    href={`mailto:${member.email}`}
                    className="flex items-center gap-2 mt-2 text-lux-muted hover:text-lux-emerald"
                  >
                    <FaEnvelope />
                    {member.email}
                  </a>
                )}

                <p className="text-lux-muted mt-5 leading-relaxed text-lg">
                  {member.description}
                </p>

                <div className="mt-6 border-l-4 border-lux-gold pl-5">
                  <p className="italic text-lux-muted text-lg">
                    &ldquo;{member.quote}&rdquo;
                  </p>
                </div>

                {/* SOCIAL */}
                <div className="flex gap-5 mt-6 text-2xl">
                  {member.social.facebook && (
                    <a
                      href={member.social.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-lux-emerald hover:scale-125 transition"
                    >
                      <FaFacebook />
                    </a>
                  )}

                  {member.social.instagram && (
                    <a
                      href={member.social.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-lux-gold hover:scale-125 transition"
                    >
                      <FaInstagram />
                    </a>
                  )}

                  {member.social.linkedin && (
                    <a
                      href={member.social.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-lux-deep hover:scale-125 transition"
                    >
                      <FaLinkedin />
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default Teams;
