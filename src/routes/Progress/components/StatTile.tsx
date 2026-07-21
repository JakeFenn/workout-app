interface StatTileProps {
  label: string
  value: string
  unit: string
}

export const StatTile = ({ label, value, unit }: StatTileProps) => {
  return (
    <div className="bg-card flex-1 rounded-2xl p-4 shadow-sm">
      <p className="text-muted-foreground text-[11px] font-medium tracking-wide">
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-muted-foreground text-sm">{unit}</p>
    </div>
  )
}
