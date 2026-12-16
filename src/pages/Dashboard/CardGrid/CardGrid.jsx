import { useEffect, useState, Suspense } from "react";
import { FaUsers, FaStore, FaTruck, FaGavel } from "react-icons/fa";
import Loading from "../../../common/Loading/Loading";
import Cards from "../../../common/Cards/Cards";

const useCountUp = (end, duration = 800) => {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let start = 0;
    const increment = end / (duration / 16);

    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setValue(end);
        clearInterval(timer);
      } else {
        setValue(Math.floor(start));
      }
    }, 16);

    return () => clearInterval(timer);
  }, [end, duration]);

  return value;
};

const CardItem = ({ card, count, index }) => {
  const animatedCount = useCountUp(count);

  return (
    <Cards
      title={card.title}
      count={animatedCount}
      icon={card.icon}
      link={card.link}
      color={card.accent}
      index={index}
    />
  );
};

const cardConfig = [
  {
    title: "Total Buyers",
    countKey: "buyers",
    icon: FaUsers,
    link: "/buyer/list",
    accent: "from-lux-emerald to-[#0f8a6c]",
  },
  {
    title: "Total Sellers",
    countKey: "sellers",
    icon: FaStore,
    link: "/seller-details/list",
    accent: "from-[#0d7a68] to-[#12a594]",
  },
  {
    title: "Total Consignee",
    countKey: "consignees",
    icon: FaTruck,
    link: "/consignee/list",
    accent: "from-lux-gold to-lux-gold-soft",
  },
  {
    title: "Today's Bids",
    countKey: "bids",
    icon: FaGavel,
    link: "/manage-bids/bid-list",
    accent: "from-lux-night to-lux-deep",
  },
];

const CardGrid = ({ counts }) => {
  return (
    <Suspense fallback={<Loading />}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="lux-eyebrow mb-1.5">Portfolio Snapshot</p>
            <h2 className="font-serif text-2xl font-semibold tracking-tight text-lux-ink sm:text-3xl">
              System Overview
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-[#e6dcc4] bg-lux-cream px-4 py-2 shadow-sm sm:self-auto">
            <span className="h-1.5 w-1.5 rounded-full bg-lux-emerald animate-pulse" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-lux-muted">
              Live
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {cardConfig.map((card, index) => (
            <CardItem
              key={card.title}
              card={card}
              count={counts[card.countKey] ?? 0}
              index={index}
            />
          ))}
        </div>
      </div>
    </Suspense>
  );
};

export default CardGrid;
