export const ProductSkeleton = ({ count = 4 }) => {
  return (
    <>
      {[...Array(count)].map((_, i) => (
        <div key={i} className="border border-gray-200 rounded-xl overflow-hidden animate-pulse">
          <div className="w-full aspect-[4/3] bg-gradient-to-r from-gray-100 via-gray-200 to-gray-100 bg-[length:200%_100%] animate-[shimmer_1.5s_infinite]"></div>
          <div className="h-4 mx-3.5 mt-3 mb-2 bg-gray-100 rounded"></div>
          <div className="h-4 w-[60%] mx-3.5 mb-3 bg-gray-100 rounded"></div>
        </div>
      ))}
    </>
  );
};

export default ProductSkeleton;

