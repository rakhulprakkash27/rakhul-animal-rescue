export function StatSkeleton({ count = 4 }) {
	return (
		<div className={`grid gap-4 sm:grid-cols-2 ${count >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
			{Array.from({ length: count }).map((_, index) => (
				<div key={index} className="surface-card rounded-2xl p-5 space-y-3">
					<div className="skeleton h-3.5 w-24 rounded-full" />
					<div className="skeleton h-8 w-16 rounded-lg" />
					<div className="skeleton h-3 w-32 rounded-full" />
				</div>
			))}
		</div>
	)
}

export function ReportListSkeleton({ count = 4 }) {
	return (
		<div className="space-y-3">
			{Array.from({ length: count }).map((_, index) => (
				<div key={index} className="surface-card flex items-center gap-4 rounded-2xl p-4">
					<div className="skeleton h-14 w-14 shrink-0 rounded-xl" />
					<div className="flex-1 space-y-2">
						<div className="skeleton h-4 w-2/5 rounded-full" />
						<div className="skeleton h-3 w-3/5 rounded-full" />
					</div>
					<div className="skeleton h-7 w-24 shrink-0 rounded-full" />
				</div>
			))}
		</div>
	)
}

export function DetailSkeleton() {
	return (
		<div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
			<div className="flex items-start justify-between gap-4">
				<div className="space-y-2 flex-1">
					<div className="skeleton h-3.5 w-32 rounded-full" />
					<div className="skeleton h-9 w-2/3 rounded-xl" />
				</div>
				<div className="skeleton h-8 w-28 rounded-full" />
			</div>
			<div className="skeleton h-72 w-full rounded-2xl" />
			<div className="grid gap-4 sm:grid-cols-2">
				{Array.from({ length: 6 }).map((_, index) => (
					<div key={index} className="space-y-2 py-2">
						<div className="skeleton h-3 w-20 rounded-full" />
						<div className="skeleton h-4 w-4/5 rounded-full" />
					</div>
				))}
			</div>
		</div>
	)
}
