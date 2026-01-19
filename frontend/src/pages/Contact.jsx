import { useState } from 'react';
import { submitContact } from '@/services/api';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    if (!form.name || !form.email || !form.message) {
      setStatus({ type: 'error', text: 'Vui lòng nhập Họ tên, Email và Nội dung.' });
      return;
    }
    try {
      setLoading(true);
      await submitContact(form);
      setStatus({ type: 'success', text: 'Gửi liên hệ thành công! Chúng tôi sẽ phản hồi sớm.' });
      setForm({ name: '', email: '', phone: '', message: '' });
    } catch (e) {
      setStatus({ type: 'error', text: 'Gửi liên hệ thất bại. Vui lòng thử lại.' });
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto p-4">
      <h1 className="text-3xl font-bold mb-2">Liên hệ</h1>
      <p className="mb-4">Nếu bạn có thắc mắc hoặc yêu cầu, vui lòng điền form dưới đây.</p>

      <form onSubmit={onSubmit} className="grid gap-3 max-w-[640px] bg-white border border-gray-300 rounded-xl p-4">
        <div className="grid gap-1.5">
          <label htmlFor="name" className="font-bold">Họ và tên</label>
          <input id="name" name="name" value={form.name} onChange={onChange} className="p-2.5 rounded-lg border border-gray-200 bg-white" placeholder="Nguyễn Văn A" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="email" className="font-bold">Email</label>
          <input id="email" name="email" type="email" value={form.email} onChange={onChange} className="p-2.5 rounded-lg border border-gray-200 bg-white" placeholder="email@domain.com" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="phone" className="font-bold">Điện thoại</label>
          <input id="phone" name="phone" value={form.phone} onChange={onChange} className="p-2.5 rounded-lg border border-gray-200 bg-white" placeholder="0327 458 490" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="message" className="font-bold">Nội dung</label>
          <textarea id="message" name="message" rows={4} value={form.message} onChange={onChange} className="p-2.5 rounded-lg border border-gray-200 bg-white min-h-[120px]" placeholder="Nhập nội dung liên hệ..." />
        </div>
        <button type="submit" disabled={loading} className="p-2.5 px-4 rounded-lg bg-[#14452F] text-white border-none font-bold w-fit">
          {loading ? 'Đang gửi...' : 'Gửi liên hệ'}
        </button>
        {status && (
          <div className={`font-bold ${status.type === 'success' ? 'text-green-700' : 'text-red-700'}`}>{status.text}</div>
        )}
      </form>
    </div>
  );
}

