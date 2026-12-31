const paths = {
  refresh: 'M20 11a8 8 0 1 0-2 6M20 4v7h-7',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  down: 'M6 9l6 6 6-6',
  up: 'M12 20V4m-6 6 6-6 6 6',
  sort: 'M8 20V4L4 8m12-4v16l4-4',
  check: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
  filter: 'M3 7h3m4 0h11M3 17h11m4 0h3M6 5h4v4H6zM14 15h4v4h-4z',
  inbox: 'M3 13l4-9h10l4 9v7H3zM3 13h5l2 3h4l2-3h5'
}
export function Icon({ name, className = '' }: { name: keyof typeof paths, className?: string }) {
  return <svg aria-hidden="true" className={className} width="16" height="16" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}

export function Brand() {
  return <div className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
    <svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="9" fill="#116857"/>
      <path d="M6 9h15l5 5H11z" fill="#bcf5ca"/>
      <path d="M11 17h15l-6 6H5z" fill="white"/>
    </svg>
    Dispatch
  </div>
}
