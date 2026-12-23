import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaArrowRight, FaCalendarAlt, FaNewspaper } from "react-icons/fa";
import api, { clearApiCache } from "../../../utils/apiClient/apiClient";
import Loading from "../../../common/Loading/Loading";

const DashboardBlogSection = () => {
  const navigate = useNavigate();
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        clearApiCache();
        const res = await api.get("/blogs", {
          params: { page: 1, limit: 6 },
        });
        setNews(Array.isArray(res.data?.blogs) ? res.data.blogs : []);
      } catch (error) {
        console.error("Error fetching news", error);
      } finally {
        setLoading(false);
      }
    };
    fetchNews();
  }, []);

  if (loading) return <Loading />;

  const leadStory = news[0];
  const otherStories = news.slice(1);

  return (
    <section className="mt-8 overflow-hidden rounded-3xl border border-[#d9cfb8] bg-[#fbf8ef] shadow-[0_18px_50px_rgba(47,55,42,0.08)]">
      <header className="border-b-4 border-double border-lux-ink/70 px-5 py-5 sm:px-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[9px] font-black uppercase tracking-[0.22em] text-lux-muted sm:text-[10px]">
          <span className="flex items-center gap-2">
            <FaNewspaper className="text-lux-emerald" />
            Kolkata · Hansaria Food newsroom
          </span>
          <span>
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-serif text-3xl font-semibold italic leading-none tracking-tight text-lux-ink sm:text-4xl">
              Hansaria Food News
            </h2>
            <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-lux-muted">
              Market notes · Company updates · Industry headlines
            </p>
          </div>
          <Link
            to="/news/archive"
            className="inline-flex items-center gap-2 self-start text-[10px] font-black uppercase tracking-widest text-lux-emerald transition-colors hover:text-lux-deep sm:self-auto"
          >
            All editions <FaArrowRight size={10} />
          </Link>
        </div>
      </header>

      {leadStory ? (
        <div className="grid grid-cols-1 divide-y divide-[#ded5c2] lg:grid-cols-[1.2fr_0.8fr] lg:divide-x lg:divide-y-0">
          <button
            type="button"
            onClick={() => navigate(`/blog/${leadStory._id}`)}
            className="group min-w-0 p-5 text-left transition-colors hover:bg-white/60 sm:p-7"
          >
            {(leadStory.imageUrl || leadStory.images?.[0]) && (
              <div className="mb-5 aspect-[16/8] overflow-hidden border border-[#e6dcc4] bg-lux-ivory">
                <img
                  src={leadStory.imageUrl || leadStory.images[0]}
                  alt={leadStory.title}
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
            )}
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] font-black uppercase tracking-[0.16em] text-lux-muted">
              <span className="text-lux-emerald">
                {leadStory.category || "General"}
              </span>
              <span aria-hidden="true">·</span>
              <time dateTime={leadStory.date}>
                {new Date(leadStory.date).toLocaleDateString("en-GB", {
                  weekday: "long",
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </time>
              <span className="rounded-full bg-lux-gold/15 px-2.5 py-1 text-lux-emerald">
                Lead story
              </span>
            </div>
            <h3 className="font-serif text-2xl font-semibold leading-tight text-lux-ink transition-colors group-hover:text-lux-emerald sm:text-3xl">
              {leadStory.title}
            </h3>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-lux-muted sm:text-base">
              {leadStory.heading}
            </p>
            <span className="mt-5 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-lux-emerald">
              Read the full story <FaArrowRight size={10} />
            </span>
          </button>

          <div className="p-5 sm:p-7">
            <div className="mb-4 flex items-center justify-between border-b-2 border-double border-lux-ink/50 pb-3">
              <h3 className="font-serif text-lg font-semibold text-lux-ink">
                Latest headlines
              </h3>
              <span className="text-[9px] font-black uppercase tracking-widest text-lux-muted">
                By publication date
              </span>
            </div>
            {otherStories.length ? (
              <div className="divide-y divide-[#e6dcc4]">
                {otherStories.map((story) => (
                  <button
                    key={story._id}
                    type="button"
                    onClick={() => navigate(`/blog/${story._id}`)}
                    className="group block w-full py-4 text-left first:pt-1 last:pb-1"
                  >
                    <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[9px] font-black uppercase tracking-widest text-lux-muted">
                      <FaCalendarAlt className="text-lux-gold" />
                      <time dateTime={story.date}>
                        {new Date(story.date).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </time>
                      <span className="text-lux-emerald">
                        {story.category || "General"}
                      </span>
                    </div>
                    <h4 className="font-serif text-base font-semibold leading-snug text-lux-ink transition-colors group-hover:text-lux-emerald">
                      {story.title}
                    </h4>
                    {story.heading && (
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-lux-muted">
                        {story.heading}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <p className="py-4 text-sm italic text-lux-muted">
                More headlines will appear here as they are published.
              </p>
            )}
          </div>
        </div>
        ) : (
          <div className="px-6 py-12 text-center sm:px-10">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#ece4d2] text-lux-muted">
              <FaNewspaper size={20} />
            </div>
            <p className="font-serif text-lg font-semibold text-lux-ink">
              No news published yet
            </p>
            <p className="mt-1 text-sm text-lux-muted">
              Check back for the latest from Hansaria Food.
            </p>
          </div>
        )}
    </section>
  );
};

export default DashboardBlogSection;
