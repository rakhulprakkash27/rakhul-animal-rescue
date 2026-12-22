import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
	ArrowRight,
	ArrowUpRight,
	CheckCircle2,
	Compass,
	HeartHandshake,
	MapPin,
	PawPrint,
	PlusCircle,
	ShieldCheck,
	Sparkles,
	Users,
} from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import { rescueService } from '../services/rescueService.js'

const fadeUp = {
	hidden: { opacity: 0, y: 20 },
	visible: (delay = 0) => ({
		opacity: 1,
		y: 0,
		transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] },
	}),
}

const STEPS = [
	{
		number: '01',
		icon: PlusCircle,
		title: 'Report with GPS & photo',
		description: 'Upload a clear photo, select urgency, and pin the exact location with one-tap GPS.',
		link: '/report',
		cta: 'Start a report',
	},
	{
		number: '02',
		icon: Compass,
		title: 'Alert nearby teams',
		description: 'Rescue teams and coordinators receive real-time alerts with photos, maps, and contact info.',
		link: '/#teams',
		cta: 'Browse teams',
	},
	{
		number: '03',
		icon: HeartHandshake,
		title: 'Accept & dispatch care',
		description: 'A registered team accepts the case and moves it from Pending to Accepted to In Progress.',
		link: '/register?type=rescue',
		cta: 'Join as a team',
	},
	{
		number: '04',
		icon: CheckCircle2,
		title: 'Track until rescued',
		description: 'Follow every timestamped update from your dashboard until the animal reaches safety.',
		link: '/my-reports',
		cta: 'Track requests',
	},
]

export default function Home() {
	const [teams, setTeams] = useState([])
	const [teamsLoading, setTeamsLoading] = useState(true)
	const [stats, setStats] = useState(null)
	const [statsLoading, setStatsLoading] = useState(true)

	useEffect(() => {
		rescueService
			.listTeams({ available: true })
			.then(({ data }) => setTeams(Array.isArray(data) ? data : []))
			.catch(() => setTeams([]))
			.finally(() => setTeamsLoading(false))

		rescueService
			.getPublicStats()
			.then(({ data }) => setStats(data))
			.catch(() => setStats(null))
			.finally(() => setStatsLoading(false))
	}, [])

	function openAssistant(event) {
		event.preventDefault()
		window.dispatchEvent(new Event('open-rescue-assistant'))
	}

	return (
		<div className="min-h-screen flex flex-col">
			<Navbar />

			<main className="flex-1">
				{/* Hero Section */}
				<section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-8">
					<div className="relative overflow-hidden rounded-[2rem] bg-[#0d281f] text-white shadow-2xl shadow-emerald-950/20 min-h-[500px] lg:min-h-[540px] flex items-center">
						<img
							src="https://upload.wikimedia.org/wikipedia/commons/9/9e/Indian_pariah_dog.jpg"
							alt="A calm street dog looking toward the camera"
							className="absolute inset-0 h-full w-full object-cover object-[center_35%] opacity-55"
						/>
						<div className="absolute inset-0 bg-gradient-to-r from-[#071c15]/95 via-[#071c15]/78 to-[#071c15]/25" />

						<div className="relative z-10 w-full grid gap-10 lg:grid-cols-12 items-center p-7 sm:p-12 lg:p-16">
							<motion.div
								initial="hidden"
								animate="visible"
								className="lg:col-span-7 space-y-6"
							>
								<motion.div
									variants={fadeUp}
									custom={0}
									className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 backdrop-blur-sm px-3.5 py-1.5 text-xs font-semibold text-emerald-200"
								>
									<span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
									Community-powered animal rescue
								</motion.div>

								<motion.h1
									variants={fadeUp}
									custom={0.08}
									className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06]"
								>
									Every life deserves a{' '}
									<span className="font-serif-accent italic font-semibold text-emerald-300">
										second chance.
									</span>
								</motion.h1>

								<motion.p
									variants={fadeUp}
									custom={0.16}
									className="max-w-xl text-sm sm:text-base text-emerald-50/85 leading-relaxed"
								>
									Report injured or distressed animals with live GPS pins and photos, connect directly with registered rescue teams, and track every rescue step in real time.
								</motion.p>

								<motion.div variants={fadeUp} custom={0.24} className="flex flex-wrap items-center gap-3.5 pt-1">
									<Link
										to="/report"
										className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-[#052016] shadow-lg shadow-emerald-950/30 hover:bg-emerald-400 transition-all hover:-translate-y-0.5"
									>
										<PlusCircle className="h-4 w-4" />
										Report an animal
									</Link>
									<a
										href="#how-it-works"
										className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 backdrop-blur-sm px-5 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
									>
										How it works
										<ArrowRight className="h-4 w-4 text-emerald-300" />
									</a>
								</motion.div>

								<motion.div variants={fadeUp} custom={0.32} className="flex flex-wrap items-center gap-5 pt-2 text-xs text-emerald-100/80">
									<span className="inline-flex items-center gap-1.5">
										<ShieldCheck className="h-4 w-4 text-emerald-400" /> Verified rescue teams
									</span>
									<span className="inline-flex items-center gap-1.5">
										<MapPin className="h-4 w-4 text-emerald-400" /> One-tap GPS capture
									</span>
									<span className="inline-flex items-center gap-1.5">
										<Sparkles className="h-4 w-4 text-emerald-400" /> Real-time tracking
									</span>
								</motion.div>
							</motion.div>

							{/* Floating live network card */}
							<motion.div
								initial={{ opacity: 0, y: 24, scale: 0.96 }}
								animate={{ opacity: 1, y: 0, scale: 1 }}
								transition={{ duration: 0.6, delay: 0.2 }}
								className="lg:col-span-5"
							>
								<div className="rounded-3xl border border-white/20 bg-white/95 dark:bg-[#13221c]/95 backdrop-blur-md p-5 sm:p-6 text-[var(--ink-primary)] shadow-2xl">
									<div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
										<div className="flex items-center gap-2.5">
											<span className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
												<HeartHandshake className="h-5 w-5" />
											</span>
											<div>
												<p className="text-sm font-bold text-[var(--ink-primary)]">Live Rescue Network</p>
												<p className="text-xs text-[var(--ink-muted)]">
													{teamsLoading ? 'Checking availability…' : `${teams.length} active ${teams.length === 1 ? 'team' : 'teams'} ready`}
												</p>
											</div>
										</div>
										<span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
											<span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
											Live
										</span>
									</div>

									<div className="py-3 space-y-2.5 max-h-56 overflow-y-auto">
										{teamsLoading ? (
											Array.from({ length: 3 }).map((_, idx) => (
												<div key={idx} className="flex items-center gap-3 p-2">
													<div className="skeleton h-10 w-10 rounded-xl" />
													<div className="flex-1 space-y-1.5">
														<div className="skeleton h-3.5 w-2/3 rounded-full" />
														<div className="skeleton h-3 w-1/2 rounded-full" />
													</div>
												</div>
											))
										) : teams.length > 0 ? (
											teams.slice(0, 4).map((team) => (
												<div
													key={team.id}
													className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)]/60 px-3.5 py-2.5"
												>
													<div className="flex items-center gap-3 min-w-0">
														<span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 font-bold text-sm">
															{team.name?.charAt(0) || 'R'}
														</span>
														<div className="min-w-0">
															<p className="text-xs font-bold text-[var(--ink-primary)] truncate">{team.name}</p>
															<p className="text-[11px] text-[var(--ink-muted)] truncate flex items-center gap-1">
																<MapPin className="h-3 w-3 shrink-0" />
																{team.area}{team.city ? `, ${team.city}` : ''}
															</p>
														</div>
													</div>
													<span className="shrink-0 rounded-full bg-emerald-100 dark:bg-emerald-950/70 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
														Ready
													</span>
												</div>
											))
										) : (
											<div className="rounded-2xl bg-[var(--bg-soft)] p-4 text-center">
												<p className="text-xs font-semibold text-[var(--ink-primary)]">Be the first rescue team in your city</p>
												<p className="mt-1 text-[11px] text-[var(--ink-muted)]">
													Register your NGO or volunteer squad to receive live rescue alerts.
												</p>
												<Link
													to="/register?type=rescue"
													className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
												>
													Register a rescue team <ArrowUpRight className="h-3.5 w-3.5" />
												</Link>
											</div>
										)}
									</div>

									<div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
										<span className="text-[var(--ink-muted)]">Are you a rescuer?</span>
										<Link to="/register?type=rescue" className="font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 hover:underline">
											Join network <ArrowUpRight className="h-3.5 w-3.5" />
										</Link>
									</div>
								</div>
							</motion.div>
						</div>
					</div>

					{/* Live Impact Strip (Real MongoDB Data) */}
					<motion.section
						initial={{ opacity: 0, y: 18 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true }}
						transition={{ duration: 0.45 }}
						aria-label="Live community impact statistics"
						className="relative z-20 -mt-8 mx-3 sm:mx-8 lg:mx-12 rounded-3xl surface-card shadow-xl shadow-emerald-950/10 p-5 sm:p-7 grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-8"
					>
						{statsLoading ? (
							Array.from({ length: 4 }).map((_, i) => (
								<div key={i} className="space-y-2">
									<div className="skeleton h-8 w-20 rounded-lg" />
									<div className="skeleton h-3 w-28 rounded-full" />
								</div>
							))
						) : (
							<>
								<div className="lg:border-r lg:border-[var(--border-subtle)] lg:pr-6">
									<p className="text-3xl font-extrabold text-[var(--ink-primary)] tracking-tight">
										{stats?.totalReports ?? 0}
									</p>
									<p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">Rescue reports submitted</p>
								</div>
								<div className="lg:border-r lg:border-[var(--border-subtle)] lg:pr-6">
									<p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight">
										{stats?.rescuedCount ?? 0}
									</p>
									<p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">Animals rescued safely</p>
								</div>
								<div className="lg:border-r lg:border-[var(--border-subtle)] lg:pr-6">
									<p className="text-3xl font-extrabold text-[var(--ink-primary)] tracking-tight">
										{stats?.teamCount ?? 0}
									</p>
									<p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">Active rescue teams</p>
								</div>
								<div className="flex flex-col justify-center">
									<p className="text-sm font-medium text-[var(--ink-secondary)] leading-snug">
										Small actions create{' '}
										<span className="font-serif-accent italic font-semibold text-emerald-600 dark:text-emerald-400 text-base">
											big second chances.
										</span>
									</p>
									<p className="mt-1 text-[11px] text-[var(--ink-muted)] flex items-center gap-1">
										<Users className="h-3.5 w-3.5 text-emerald-600" />
										{stats?.userCount ?? 0} registered community members
									</p>
								</div>
							</>
						)}
					</motion.section>
				</section>

				{/* How It Works */}
				<section id="how-it-works" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
					<div className="text-center max-w-2xl mx-auto mb-12">
						<p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-3">
							A little help goes a long way
						</p>
						<h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
							From concern to care,{' '}
							<span className="font-serif-accent italic font-semibold text-emerald-600 dark:text-emerald-400">
								one step at a time.
							</span>
						</h2>
					</div>

					<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
						{STEPS.map((step, index) => {
							const Icon = step.icon
							return (
								<motion.article
									key={step.number}
									initial="hidden"
									whileInView="visible"
									viewport={{ once: true, amount: 0.25 }}
									variants={fadeUp}
									custom={index * 0.08}
									className="group surface-card rounded-3xl p-6 flex flex-col justify-between hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-xl hover:shadow-emerald-950/5 hover:-translate-y-1 transition-all duration-300"
								>
									<div>
										<div className="flex items-center justify-between mb-5">
											<span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
												<Icon className="h-5 w-5" />
											</span>
											<span className="text-xs font-extrabold text-emerald-600/40 dark:text-emerald-400/40 tracking-widest">
												{step.number}
											</span>
										</div>
										<h3 className="text-base font-bold text-[var(--ink-primary)] mb-2">{step.title}</h3>
										<p className="text-xs leading-relaxed text-[var(--ink-muted)]">{step.description}</p>
									</div>
									<Link
										to={step.link}
										className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 group-hover:gap-2 transition-all"
									>
										{step.cta} <ArrowUpRight className="h-3.5 w-3.5" />
									</Link>
								</motion.article>
							)
						})}
					</div>
				</section>

				{/* Rescue Teams Directory Preview */}
				<section id="teams" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
					<div className="flex flex-wrap items-end justify-between gap-4 mb-8">
						<div>
							<p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-2">
								On-ground partners
							</p>
							<h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink-primary)]">
								Registered rescue teams
							</h2>
						</div>
						<Link
							to="/register?type=rescue"
							className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
						>
							<HeartHandshake className="h-4 w-4" /> Register your team
						</Link>
					</div>

					{teamsLoading ? (
						<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
							{Array.from({ length: 3 }).map((_, i) => (
								<div key={i} className="surface-card rounded-3xl p-6 space-y-3">
									<div className="skeleton h-10 w-10 rounded-xl" />
									<div className="skeleton h-4 w-1/2 rounded-full" />
									<div className="skeleton h-3 w-full rounded-full" />
								</div>
							))}
						</div>
					) : teams.length > 0 ? (
						<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
							{teams.map((team) => (
								<div key={team.id} className="surface-card rounded-3xl p-6 flex flex-col justify-between hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors">
									<div>
										<div className="flex items-start justify-between gap-3 mb-4">
											<span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold text-base">
												{team.name.charAt(0)}
											</span>
											<div className="flex flex-wrap gap-1.5">
												{team.verified && (
													<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
														<ShieldCheck className="h-3 w-3" /> Verified
													</span>
												)}
												<span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
													{team.activeCases ?? 0} active
												</span>
											</div>
										</div>
										<h3 className="text-base font-bold text-[var(--ink-primary)]">{team.name}</h3>
										<p className="mt-1 text-xs text-[var(--ink-muted)] flex items-center gap-1">
											<MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
											{team.area}{team.city ? `, ${team.city}` : ''}
										</p>
										{team.description && (
											<p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)] line-clamp-2">
												{team.description}
											</p>
										)}
										{team.specialties?.length > 0 && (
											<div className="mt-4 flex flex-wrap gap-1.5">
												{team.specialties.slice(0, 4).map((sp) => (
													<span key={sp} className="rounded-lg bg-[var(--bg-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-secondary)]">
														{sp}
													</span>
												))}
											</div>
										)}
									</div>
									<Link
										to="/report"
										className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
									>
										Request help from team <ArrowUpRight className="h-3.5 w-3.5" />
									</Link>
								</div>
							))}
						</div>
					) : (
						<div className="surface-card rounded-3xl p-10 text-center space-y-3">
							<span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[var(--bg-soft)] text-emerald-600">
								<PawPrint className="h-6 w-6" />
							</span>
							<h3 className="text-base font-bold text-[var(--ink-primary)]">No rescue teams listed yet</h3>
							<p className="text-xs text-[var(--ink-muted)] max-w-md mx-auto">
								Are you part of an animal welfare NGO, shelter, or local volunteer group? Register your team to start receiving rescue alerts directly.
							</p>
							<Link
								to="/register?type=rescue"
								className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
							>
								Register a rescue team <ArrowUpRight className="h-4 w-4" />
							</Link>
						</div>
					)}
				</section>

				{/* Community Call-to-Action */}
				<section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-8">
					<div className="relative overflow-hidden rounded-[2rem] surface-card grid lg:grid-cols-12 items-center shadow-lg shadow-emerald-950/5">
						<div className="lg:col-span-5 h-64 lg:h-full">
							<img
								src="https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=900&q=85"
								alt="A rescued cat resting safely"
								className="h-full w-full object-cover object-center"
							/>
						</div>
						<div className="lg:col-span-7 p-8 sm:p-12 space-y-5 bg-gradient-to-br from-emerald-50/70 to-[var(--bg-surface)] dark:from-emerald-950/30 dark:to-[#13221c]">
							<p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
								Be someone&apos;s second chance
							</p>
							<h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)] leading-tight">
								Small actions.{' '}
								<span className="font-serif-accent italic font-semibold text-emerald-600 dark:text-emerald-400">
									A big difference.
								</span>
							</h2>
							<p className="text-sm text-[var(--ink-secondary)] max-w-lg leading-relaxed">
								Whether you spot an injured animal on your commute, run a local rescue squad, or coordinate volunteers, every timely report helps save a life.
							</p>
							<div className="flex flex-wrap items-center gap-3 pt-1">
								<Link
									to="/report"
									className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 transition-colors"
								>
									Get involved <ArrowUpRight className="h-4 w-4" />
								</Link>
								<button
									type="button"
									onClick={openAssistant}
									className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3 text-xs sm:text-sm font-semibold text-[var(--ink-primary)] hover:border-emerald-400 transition-colors cursor-pointer"
								>
									Ask how you can help <ArrowRight className="h-4 w-4 text-emerald-600" />
								</button>
							</div>
						</div>
					</div>
				</section>
			</main>

			<Footer />
		</div>
	)
}
