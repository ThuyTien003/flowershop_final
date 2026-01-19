
export default function PaymentPolicy() {
  return (
    <div className="max-w-[1200px] mx-auto px-5 py-4">
      <h1 className="text-2xl font-bold mb-4">HÌNH THỨC THANH TOÁN</h1>

      <section className="mb-5 bg-white border border-gray-200 rounded-lg p-4">
        <h2 className="text-xl font-bold mb-2">Chính Sách Thanh Toán của Shop Hoa Tươi</h2>
        <p className="text-gray-700">
          Chào mừng quý khách đến với shop hoa tươi của chúng tôi. Chúng tôi cam kết mang đến cho quý khách trải nghiệm mua sắm tiện lợi và an toàn nhất. 
          Dưới đây là các hình thức thanh toán chi tiết mà chúng tôi hiện đang áp dụng:
        </p>
      </section>

      <section className="mb-5 bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-bold mb-2">1. Thanh Toán Khi Nhận Hàng (COD)</h3>
        <p className="text-gray-700"><b>Mô tả:</b> Quý khách có thể chọn hình thức thanh toán khi nhận hàng (COD) để thanh toán trực tiếp cho nhân viên giao hàng khi sản phẩm được giao đến địa chỉ của quý khách.</p>
        <p className="text-gray-700"><b>Lưu ý:</b> Quý khách vui lòng chuẩn bị số tiền chính xác để thanh toán nhằm giúp quá trình giao hàng diễn ra nhanh chóng và thuận lợi.</p>
      </section>

      <section className="mb-5 bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-bold mb-2">2. Chuyển Khoản Ngân Hàng</h3>
        <p className="text-gray-700"><b>Mô tả:</b> Quý khách có thể thanh toán bằng cách chuyển khoản vào tài khoản ngân hàng của chúng tôi trước khi nhận hàng.</p>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mt-2">
          <div className="font-bold mb-2">Thông tin tài khoản ngân hàng</div>
          <ul className="list-disc pl-5">
            <li>Ngân hàng: <b>MB BANK</b></li>
            <li>Chủ tài khoản: <b>ĐOÀN THỊ YẾN BÌNH</b></li>
            <li>Số tài khoản: <b>0965687352</b></li>
            <li>Chi nhánh: <b>QUẬN 8, THÀNH PHỐ HỒ CHÍ MINH</b></li>
          </ul>
        </div>
        <div className="mt-4">
          <div className="font-bold mb-2">Quy trình thanh toán</div>
          <ol className="list-decimal pl-5 text-gray-700">
            <li>Sau khi đặt hàng, quý khách sẽ nhận được thông tin chi tiết về đơn hàng và tài khoản ngân hàng để chuyển khoản.</li>
            <li>Khách hàng tiến hành chuyển khoản theo thông tin đã cung cấp.</li>
            <li>Sau khi chuyển khoản thành công, hệ thống sẽ xác nhận đã thanh toán, quý khách có thể theo dõi đơn hàng trong chi tiết đơn hàng.</li>
            <li>Chúng tôi sẽ kiểm tra, sau đó tiến hành giao hàng theo thời gian quy định.</li>
          </ol>
        </div>
      </section>

      <section className="mb-5 bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-bold mb-2">3. Thanh Toán Trực Tuyến Qua Cổng Thanh Toán VNPAY</h3>
        <p className="text-gray-700"><b>Mô tả:</b> Khách hàng có thể thanh toán trực tuyến qua cổng thanh toán VNPAY.</p>
        <p className="text-gray-700"><b>Phí dịch vụ:</b> Không phát sinh phí dịch vụ cho hình thức thanh toán trực tuyến.</p>
        <p className="text-gray-700"><b>Lưu ý:</b> Sau khi chuyển khoản thành công, hệ thống sẽ xác nhận đã thanh toán, quý khách có thể theo dõi đơn hàng trong chi tiết đơn hàng.</p>
      </section>

      <section className="mb-5 bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-bold mb-2">4. Lưu Ý Chung</h3>
        <ul className="list-disc pl-5 text-gray-700">
          <li><b>Thông tin chính xác:</b> Quý khách vui lòng cung cấp đầy đủ và chính xác các thông tin cần thiết để tránh nhầm lẫn và chậm trễ trong quá trình xử lý đơn hàng.</li>
          <li><b>Bảo mật thông tin:</b> Chúng tôi cam kết bảo mật tuyệt đối các thông tin thanh toán của quý khách và chỉ sử dụng cho mục đích xử lý đơn hàng.</li>
        </ul>
      </section>

      <section className="mb-5 bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-bold mb-2">5. Liên Hệ Hỗ Trợ</h3>
        <p className="text-gray-700">
          Nếu quý khách có bất kỳ câu hỏi hoặc gặp vấn đề liên quan đến thanh toán, vui lòng liên hệ với chúng tôi qua số hotline <b>0965 687 352</b> hoặc email <b>nhahoatuoi@gmail.com</b>. 
          Chúng tôi luôn sẵn sàng hỗ trợ quý khách.
        </p>
      </section>

      <section className="bg-white border border-gray-200 rounded-lg p-4">
        <p className="text-gray-700">
          -------------------------------------<br/>
          Chúng tôi hy vọng rằng các hình thức thanh toán này sẽ giúp quý khách có thêm nhiều sự lựa chọn và yên tâm hơn khi mua sắm tại shop hoa tươi của chúng tôi. 
          Cảm ơn quý khách đã tin tưởng và ủng hộ!
        </p>
      </section>
    </div>
  );
}

