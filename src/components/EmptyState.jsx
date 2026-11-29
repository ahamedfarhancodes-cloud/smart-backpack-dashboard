export default function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      {Icon && <Icon className="h-9 w-9 text-slate-600" />}
      <p className="mt-3 text-sm font-medium text-slate-300">{title}</p>
      {children && <p className="mt-1 max-w-sm text-xs text-slate-500">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
