import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchBlogPost } from '@/services/api';

export default function BlogDetail() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError('');
        const res = await fetchBlogPost(id);
        setPost(res.data?.data || null);
      } catch (e) {
        console.error(e);
        setError('Không tải được bài viết');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading)
    return <div className="max-w-[1200px] mx-auto px-5 p-4">Đang tải...</div>;

  if (error)
    return <div className="max-w-[1200px] mx-auto px-5 p-4 text-red-600">{error}</div>;

  if (!post)
    return <div className="max-w-[1200px] mx-auto px-5 p-4">Không tìm thấy bài viết</div>;

  return (
    <div className="max-w-[1200px] mx-auto px-5 p-4">
      <nav className="mb-3">
        <Link to="/news">Tin tức</Link> / <span>{post.title}</span>
      </nav>

      <article className="max-w-[900px] mx-auto bg-white border border-gray-300 rounded-xl overflow-hidden">
        {post.image_url && (
          <div className="aspect-[4/3] bg-gray-50">
            <img src={post.image_url} alt={post.title} className="w-full h-full object-cover" />
          </div>
        )}

        <div className="p-4">
          <h1>{post.title}</h1>

          {post.category_name && (
            <div className="text-gray-600 text-sm mb-2">{post.category_name}</div>
          )}

          <div className="text-gray-500 text-xs mb-4">
            {new Date(post.created_at).toLocaleString('vi-VN')}
          </div>

          <div
            className="leading-relaxed"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />
        </div>
      </article>
    </div>
  );
}
