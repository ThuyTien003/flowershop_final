import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchBlogCategories, fetchBlogPosts } from '@/services/api';

export default function Blog() {
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [error, setError] = useState('');
  const [params, setParams] = useSearchParams();

  const category_id = params.get('category_id') || '';
  const page = Number(params.get('page') || 1);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [catRes, postRes] = await Promise.all([
          fetchBlogCategories(),
          fetchBlogPosts({ category_id: category_id || undefined, page, limit: 8 }),
        ]);
        setCategories(catRes.data?.data || []);
        setPosts(postRes.data?.data || []);
        setPagination(postRes.data?.pagination || null);
      } catch (e) {
        console.error(e);
        setError('Không tải được bài viết');
      }
    finally {
        setLoading(false);
      }
    };
    load();
  }, [category_id, page]);

  const goPage = (p) =>
    setParams((prev) => {
      const np = new URLSearchParams(prev);
      np.set('page', String(p));
      return np;
    });

  const chooseCategory = (id) =>
    setParams((prev) => {
      const np = new URLSearchParams(prev);
      if (id) np.set('category_id', String(id));
      else np.delete('category_id');
      np.set('page', '1');
      return np;
    });

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-8 py-6">
      <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-5 text-center md:text-left">
        Tin tức, chăm sóc hoa, ý nghĩa hoa
      </h1>

      <div className="flex flex-col lg:flex-row gap-6">
        <aside className="w-full lg:w-[260px] border border-gray-300 rounded-xl bg-white shadow-sm overflow-hidden">
          <div className="py-3 px-4 border-b border-gray-300 font-bold text-gray-800 text-center lg:text-left">
            Chuyên mục
          </div>
          <div className="flex flex-wrap lg:flex-col">
            <button
              onClick={() => chooseCategory('')}
              className={`w-1/2 lg:w-full text-left py-[10px] px-3 border-b border-gray-100 hover:bg-gray-100 transition ${
                category_id === '' ? 'text-[#14452F] font-semibold' : 'text-gray-800'
              }`}
            >
              Tất cả
            </button>
            {categories.map((c) => (
              <button
                key={c.blog_category_id}
                onClick={() => chooseCategory(c.blog_category_id)}
                className={`w-1/2 lg:w-full text-left py-[10px] px-3 border-b border-gray-100 hover:bg-gray-100 transition ${
                  String(category_id) === String(c.blog_category_id)
                    ? 'text-[#14452F] font-semibold'
                    : 'text-gray-800'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </aside>

        <section className="flex-1">
          {loading ? (
            <div className="text-center py-10 text-gray-600">Đang tải...</div>
          ) : error ? (
            <div className="text-center py-10 text-red-600">{error}</div>
          ) : posts.length === 0 ? (
            <div className="text-center py-10 text-gray-600">Không có bài viết nào.</div>
          ) : (
            <div className="grid gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {posts.map((p) => (
                  <Link
                    key={p.post_id}
                    to={`/news/${p.post_id}`}
                    className="no-underline text-gray-900 border border-gray-200 rounded-xl overflow-hidden bg-white hover:shadow-lg transition duration-200 flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-gray-50 overflow-hidden">
                      <img
                        src={p.image_url || 'https://via.placeholder.com/400x300?text=No+Image'}
                        alt={p.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3 flex flex-col gap-1 flex-1">
                      <div className="font-bold text-gray-900 line-clamp-2">{p.title}</div>
                      {p.category_name && (
                        <div className="text-xs text-gray-600">{p.category_name}</div>
                      )}
                      <div className="text-xs text-gray-500 mt-auto">
                        {new Date(p.created_at).toLocaleDateString('vi-VN')}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {pagination && pagination.totalPages > 1 && (
                <div className="flex flex-wrap justify-center gap-2 mt-4">
                  <button
                    disabled={page <= 1}
                    onClick={() => goPage(page - 1)}
                    className="py-2 px-3 rounded-lg border border-gray-300 bg-white text-gray-900 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    ‹
                  </button>
                  {Array.from({ length: pagination.totalPages }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => goPage(i + 1)}
                      className={`py-2 px-3 rounded-lg border border-gray-300 text-gray-900 hover:bg-gray-50 ${
                        page === i + 1 ? 'bg-[#14452F] text-white' : 'bg-white'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                  <button
                    disabled={page >= pagination.totalPages}
                    onClick={() => goPage(page + 1)}
                    className="py-2 px-3 rounded-lg border border-gray-300 bg-white text-gray-900 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    ›
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

