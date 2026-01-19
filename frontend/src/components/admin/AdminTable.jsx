export default function AdminTable({ columns = [], data = [], emptyText = 'Không có dữ liệu' }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="min-w-full border-collapse bg-white rounded-xl text-sm">
        <thead className="bg-gray-100">
          <tr>
            {columns.map((col, idx) => (
              <th
                key={idx}
                className={`text-left px-3 py-2 font-semibold text-gray-700 border-b ${col.className || ''}`}
              >
                {col.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(!data || data.length === 0) ? (
            <tr>
              <td colSpan={columns.length} className="p-4 text-center text-gray-500">
                {emptyText}
              </td>
            </tr>
          ) : (
            data?.map((row, ridx) => (
              <tr key={ridx} className={`${ridx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                {columns.map((col, cidx) => (
                  <td key={cidx} className={`px-3 py-2 border-b text-gray-800`}>
                    {col.render ? col.render(row)  : row[col.dataIndex]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

