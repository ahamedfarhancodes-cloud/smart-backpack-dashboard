import { ResponsiveContainer } from 'recharts'
import Card from '../ui/Card'

export default function ChartCard({ title, subtitle, className = '', children }) {
  return (
    <Card title={title} className={className}>
      {subtitle && <p className="-mt-2 mb-3 text-xs text-slate-500">{subtitle}</p>}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </Card>
  )
}