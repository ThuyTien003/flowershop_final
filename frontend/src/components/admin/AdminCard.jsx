export default function AdminCard({ title, extra, children, footer, className, ...props }) {
  return (
    <div
      className={`border border-gray-200 rounded-xl bg-white overflow-hidden shadow-md ${className || ''}`}
      {...props}
    >
      {(title || extra) && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-3 border-b bg-gray-50">
          {title && <div className="font-semibold text-base text-gray-800">{title}</div>}
          {extra && <div className="text-sm">{extra}</div>}
        </div>
      )}
      <div className="p-3">{children}</div>
      {footer && (
        <div className="p-3 border-t bg-gray-50 flex flex-col sm:flex-row sm:justify-between gap-2">
          {footer}
        </div>
      )}
    </div>
  );
}

