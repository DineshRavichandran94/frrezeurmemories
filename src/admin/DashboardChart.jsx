import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

function DashboardChart({ data }) {
  const sample = data[0] || {}
  const xKey = ['month', 'month_name', 'date', 'label'].find((key) => key in sample) || 'month'
  const dataKeys = Object.keys(sample).filter((key) =>
    !['month', 'date', 'month_name', 'label'].includes(key) &&
    data.some((row) => typeof row[key] === 'number'),
  )

  if (!dataKeys.length) return <div className="grid h-[265px] place-items-center text-xs text-muted">No numeric monthly activity was returned.</div>
  return <div className="h-[265px] w-full">
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
        <defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#64866a" stopOpacity={0.2} /><stop offset="95%" stopColor="#64866a" stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid vertical={false} stroke="#edf0eb" />
        <XAxis dataKey={xKey} axisLine={false} tickLine={false} tick={{ fill: '#929b94', fontSize: 10 }} />
        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#929b94', fontSize: 10 }} />
        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e7eae5', fontSize: 12 }} />
        {dataKeys.map((key, index) => <Area key={key} type="monotone" dataKey={key} stroke={index ? '#b5c76a' : '#52745a'} strokeWidth={2} fill={index ? 'transparent' : 'url(#chartFill)'} />)}
      </AreaChart>
    </ResponsiveContainer>
  </div>
}

export default DashboardChart
