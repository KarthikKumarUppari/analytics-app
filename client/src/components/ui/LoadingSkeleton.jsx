export default function LoadingSkeleton({ variant = 'card', count = 1 }) {
  const renderSkeleton = (index) => {
    switch (variant) {
      case 'card':
        return (
          <div key={index} className="glass-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="skeleton w-10 h-10 rounded-xl" />
              <div className="skeleton w-16 h-5 rounded-full" />
            </div>
            <div className="skeleton w-24 h-3 rounded" />
            <div className="skeleton w-32 h-7 rounded" />
            <div className="skeleton w-full h-12 rounded-lg" />
          </div>
        )

      case 'chart':
        return (
          <div key={index} className="glass-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="skeleton w-40 h-6 rounded" />
              <div className="flex gap-2">
                <div className="skeleton w-16 h-8 rounded-lg" />
                <div className="skeleton w-16 h-8 rounded-lg" />
                <div className="skeleton w-16 h-8 rounded-lg" />
              </div>
            </div>
            <div className="skeleton w-full h-[300px] rounded-xl" />
          </div>
        )

      case 'table':
        return (
          <div key={index} className="glass-card p-5 space-y-3">
            <div className="skeleton w-48 h-6 rounded mb-4" />
            {/* Header row */}
            <div className="flex gap-4 pb-3 border-b border-glass-border">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="skeleton h-4 rounded flex-1" />
              ))}
            </div>
            {/* Data rows */}
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-4 py-2">
                {[1, 2, 3, 4, 5].map((j) => (
                  <div key={j} className="skeleton h-4 rounded flex-1" />
                ))}
              </div>
            ))}
          </div>
        )

      case 'text':
        return (
          <div key={index} className="space-y-2">
            <div className="skeleton w-full h-4 rounded" />
            <div className="skeleton w-4/5 h-4 rounded" />
            <div className="skeleton w-3/5 h-4 rounded" />
            <div className="skeleton w-2/3 h-4 rounded" />
          </div>
        )

      default:
        return <div key={index} className="skeleton w-full h-20 rounded-xl" />
    }
  }

  return (
    <>
      {Array.from({ length: count }).map((_, i) => renderSkeleton(i))}
    </>
  )
}
