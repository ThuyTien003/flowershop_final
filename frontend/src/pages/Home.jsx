import { useEffect, useState } from "react";
import {
  fetchFeaturedProducts,
  fetchCategoriesWithCounts,
  getActiveSliders,
} from "@/services/api";
import ProductCard from "@/components/ProductCard";
import PersonalizedRecommendations from "@/components/PersonalizedRecommendations";
import {
  getCategoryIcon,
  getCategoryColor,
  getCategoryImage,
} from "@/constants/categories";
import { Link } from "react-router-dom";
import DiscountCodes from "@/components/DiscountCodes";

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [sliders, setSliders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [hoveredCategoryId, setHoveredCategoryId] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [sliderRes, productRes, categoryRes] = await Promise.all([
          getActiveSliders({ limit: 10 }),
          fetchFeaturedProducts({ limit: 8 }),
          fetchCategoriesWithCounts(),
        ]);

        setSliders(sliderRes.data?.data || []);
        setFeatured(productRes.data?.data || []);
        setCategories(categoryRes.data?.data || []);
      } catch (e) {
        console.error("Error loading home data:", e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!sliders.length) return;
    const id = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % sliders.length);
    }, 3000);
    return () => clearInterval(id);
  }, [sliders.length]);

  return (
    <div>
      <section className="bg-gradient-to-b from-[#fff0f6] to-white py-6 sm:py-10 border-b border-gray-200" >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          {sliders.length > 0 ? (
            <div className="relative w-full h-[220px] sm:h-[400px] lg:h-[480px] rounded-2xl overflow-hidden shadow-md">
              {sliders.map((s, i) => (
                <a
                  key={s.slider_id || i}
                  href={s.link_url || "#"}
                  target={s.link_url ? "_blank" : "_self"}
                  rel="noreferrer"
                >
                  <img
                    src={s.image_url}
                    alt={s.title || `Slider ${i + 1}`}
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                      i === currentSlide ? "opacity-100" : "opacity-0"
                    }`}
                    loading="lazy"
                  />
                </a>
              ))}
              <div className="absolute left-3 bottom-3 flex gap-2 p-2 bg-white/70 rounded-full">
                {sliders.map((_, i) => (
                  <span
                    key={i}
                    className={`w-2.5 h-2.5 rounded-full cursor-pointer transition-colors ${
                      i === currentSlide ? "bg-[#0f3524]" : "bg-gray-300"
                    }`}
                    onClick={() => setCurrentSlide(i)}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center text-gray-500 py-20">
              Chưa có slider nào hoạt động
            </div>
          )}
        </div>
      </section>

      <section className="py-6 sm:py-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <DiscountCodes />
        </div>
      </section>

      <section className="py-6 sm:py-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-5">
          <h2 className="text-center text-xl sm:text-2xl font-bold mb-6">
            DANH MỤC NỔI BẬT
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
            {categories.map((c) => (
              <Link
                key={c.category_id}
                to={`/category/${c.slug}`}
                title={c.name}
                onMouseEnter={() => setHoveredCategoryId(c.category_id)}
                onMouseLeave={() => setHoveredCategoryId(null)}
                className={`block border rounded-xl p-4 text-center transition-all duration-200 ${
                  hoveredCategoryId === c.category_id
                    ? "bg-[#0f3524] text-white shadow-lg scale-[1.03]"
                    : "bg-gray-100 text-gray-800 hover:shadow-md"
                }`}
              >

                <div className="relative w-full aspect-square rounded-lg overflow-hidden mb-3">
                  {getCategoryImage(c) ? (
                    <img
                      src={getCategoryImage(c)}
                      alt={c.name}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="absolute inset-0 grid place-items-center text-3xl"
                      style={{ color: getCategoryColor(c.name) }}
                    >
                      {(() => {
                        const Icon = getCategoryIcon(c.name);
                        return <Icon />;
                      })()}
                    </div>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-bold">{c.name}</h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="py-6 sm:py-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-5">
          <h2 className="text-center text-xl sm:text-2xl font-bold mb-6">
            SẢN PHẨM MỚI
          </h2>
          {loading ? (
            <div className="text-center text-lg sm:text-xl">Đang tải...</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {featured.map((p) => (
                <ProductCard key={p.product_id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      <PersonalizedRecommendations />
    </div>
  );
}

