export default function AdminPagination({ page, totalPages, onPrev, onNext }) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2 p-3">
      <button
        className="w-full sm:w-auto px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-medium disabled:opacity-50 hover:bg-gray-100 transition"
        disabled={page <= 1}
        onClick={onPrev}
      >
        ← Trước
      </button>

      <div className="font-semibold text-gray-700 text-sm">
        Trang {page} / {totalPages || 1}
      </div>

      <button
        className="w-full sm:w-auto px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-medium disabled:opacity-50 hover:bg-gray-100 transition"
        disabled={page >= (totalPages || 1)}
        onClick={onNext}
      >
        Sau →
      </button>
    </div>
  );
}

