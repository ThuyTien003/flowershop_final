export default function ShippingPolicy() {
  return (
    <div className="max-w-[1200px] mx-auto px-5 p-4">
      <h1 className="text-2xl font-bold mb-4">CHÍNH SÁCH GIAO HÀNG</h1>

      <section className="mb-5 bg-white border border-gray-200 rounded-lg p-4">
        <h2 className="text-xl font-bold mb-2">Chính Sách Giao Hàng – Góc Hoa Xinh</h2>
        <p>
          Góc Hoa Xinh hiện cung cấp dịch vụ giao hoa tươi nhanh tại khu vực TP. Hồ Chí Minh
          thông qua đối tác vận chuyển <b>Giao Hàng Nhanh (GHN)</b>. 
          Chúng tôi luôn cố gắng đảm bảo hoa được giao đúng hẹn, an toàn và đúng chất lượng.
        </p>
      </section>

      <section className="mb-5 bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-bold mb-2">1. Khu Vực Giao Hàng</h3>
        <p>
          Hệ thống hiện <b>chỉ hỗ trợ giao hàng trong khu vực TP. Hồ Chí Minh</b>.
          Tuy nhiên, do đảm bảo hoa được tươi xinh khi giao tới khách hàng nên  
          <b> một số quận/phường có thể chưa được hỗ trợ giao hàng tự động</b>.
        </p>
        <p className="mt-2">
          Trong trường hợp hệ thống không thể tạo đơn giao hàng, 
          khách hàng vui lòng <b>liên hệ trực tiếp với shop qua hotline 0965 687 352</b> để được hỗ trợ phương án giao hàng phù hợp.
        </p>
      </section>

      <section className="mb-5 bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-bold mb-2">2. Phí Vận Chuyển</h3>
        <ul className="list-disc pl-5">
          <li>
            Phí giao hàng được <b>tính tự động bởi hệ thống GHN</b> dựa trên địa chỉ giao hàng cụ thể.
          </li>
          <li>
            Trường hợp giao hàng thủ công theo thỏa thuận, phí vận chuyển sẽ được shop thông báo trực tiếp cho khách hàng.
          </li>
        </ul>
      </section>

      <section className="mb-5 bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-bold mb-2">3. Quy Trình Giao Hàng</h3>
        <ol className="list-decimal pl-5">
          <li><b>Đặt hàng:</b> Khách hàng đặt hoa và cung cấp thông tin giao hàng.</li>
          <li><b>Xác nhận đơn:</b> Hệ thống kiểm tra khả năng giao hàng qua GHN.</li>
          <li><b>Giao hàng:</b> Đơn hàng được giao bởi GHN hoặc theo phương án hỗ trợ thủ công.</li>
        </ol>
      </section>

      <section className="mb-5 bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-bold mb-2">4. Liên Hệ Hỗ Trợ</h3>
        <p>
          Hotline: <b>0965 687 352</b><br />
          Email: <b>nhahoatuoi@gmail.com</b>
        </p>
      </section>
    </div>
  );
}

