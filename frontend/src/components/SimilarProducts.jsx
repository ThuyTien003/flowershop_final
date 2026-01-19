import { useFetch } from '@/hooks/useFetch';
import { getSimilarProducts } from '@/services/api';
import ProductCard from './ProductCard';
import ProductSkeleton from './LoadingSkeleton';

const SimilarProducts = ({ productId }) => {
  const { data, loading } = useFetch(
    () => getSimilarProducts(productId, 8),
    [productId]
  );

  const products = data?.products || [];

  if (loading) {
    return (
      <section className="py-12 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-gray-800 mb-3 text-center">
             Gợi ý tương tự
          </h2>
          <p className="text-base text-gray-500 text-center mb-10">
            Hoa cùng loại, cùng giá, cùng dịp
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
            <ProductSkeleton count={8} />
          </div>
        </div>
      </section>
    );
  }

  if (products.length === 0) return null;

  return (
    <section className="py-12 bg-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-3 text-center">
          Gợi ý tương tự
        </h2>
        <p className="text-base text-gray-500 text-center mb-10">
          Hoa cùng loại, cùng giá, cùng dịp
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
          {products.map((product) => (
            <ProductCard key={product.product_id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default SimilarProducts;

