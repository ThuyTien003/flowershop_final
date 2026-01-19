export default function AdminHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 pb-2 border-b border-gray-200">
      <div>
        <h2 className="m-0 text-lg sm:text-xl font-semibold text-gray-800 leading-tight">{title}</h2>
        {subtitle && <div className="text-gray-500 mt-1 text-sm">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 mt-2 sm:mt-0">{actions}</div>}
    </div>
  );
}

