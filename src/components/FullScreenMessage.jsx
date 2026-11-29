export default function FullScreenMessage({ title, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-center text-slate-100">
      <div className="max-w-md">
        <p className="text-lg font-semibold">{title}</p>
        {children && <div className="mt-3 text-sm text-slate-400">{children}</div>}
      </div>
    </div>
  )
}