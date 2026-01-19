import { useState, useEffect } from 'react';
import { getPersonalizedRecommendations } from '@/services/api';
import ProductCard from './ProductCard';
import ProductSkeleton from './LoadingSkeleton';
import { useSessionId } from '@/hooks/useSessionId';

const PersonalizedRecommendations = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const sessionId = useSessionId();

  useEffect(() => {
    if (sessionId) {
      loadRecommendations(sessionId);
    }
  }, [sessionId]);

  const loadRecommendations = async (sid) => {
    try {
      setLoading(true);
      const response = await getPersonalizedRecommendations(sid, 8);
      if (response.data.success) {
        setRecommendations(response.data.data.recommendations);
      }
    } catch (error) {
      console.error('Error loading recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <section className="py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold mb-2.5 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent">
               Dành riêng cho bạn
            </h2>
            <p className="text-base text-gray-500 m-0">Đang tải gợi ý...</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
            <ProductSkeleton count={8} />
          </div>
        </div>
      </section>
    );
  }

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <section className="py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold mb-2.5 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent">
             Dành riêng cho bạn
          </h2>
          <p className="text-base text-gray-500 m-0">
            Gợi ý dựa trên sở thích và lịch sử của bạn
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
          {recommendations.map((product) => (
            <ProductCard key={product.product_id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default PersonalizedRecommendations;

