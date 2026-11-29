import Card from './ui/Card'

const valueColor = {
  neutral: 'text-slate-100',
  success: 'text-emerald-400',
  warning: 'text-amber-400',
  danger: 'text-red-400',
  info: 'text-sky-400',
}

const iconStyle = {
  neutral: 'bg-slate-500/10 text-slate-300',
  success: 'bg-emerald-500/10 text-emerald-400',
  warning: 'bg-amber-500/10 text-amber-400',
  danger: 'bg-red-500/10 text-red-400',
  info: 'bg-sky-500/10 text-sky-400',
}

export default function StatusCard({
  title,
  value,
  unit,
  hint,
  icon: Icon,
  tone = 'neutral',
  children,
}) {
  return (
    <Card>
      <div className="flex items-start justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        {Icon && (
          <span className={`rounded-lg p-2 ${iconStyle[tone]}`}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className={`mt-3 text-3xl font-semibold ${valueColor[tone]}`}>
        {value}
        {unit && <span className="ml-1 text-base font-normal text-slate-400">{unit}</span>}
      </p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {children && <div className="mt-3">{children}</div>}
    </Card>
  )
}