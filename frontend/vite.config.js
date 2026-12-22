import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

export default defineConfig({
	plugins: [
		react(),
		tailwindcss(),
		VitePWA({
			registerType: 'autoUpdate',
			includeAssets: [
				'favicon.svg',
				'apple-touch-icon.png',
				'pwa-192x192.png',
				'pwa-512x512.png',
				'pwa-maskable-192x192.png',
				'pwa-maskable-512x512.png',
			],
			manifest: {
				name: 'Animal Rescue',
				short_name: 'Animal Rescue',
				description:
					'Report injured or distressed animals with live GPS pins and photos. Connect with verified rescue teams in real time.',
				start_url: '/',
				scope: '/',
				display: 'standalone',
				orientation: 'portrait-primary',
				theme_color: '#059669',
				background_color: '#f8f9f4',
				categories: ['utilities', 'social', 'lifestyle'],
				icons: [
					{
						src: '/pwa-192x192.png',
						sizes: '192x192',
						type: 'image/png',
						purpose: 'any',
					},
					{
						src: '/pwa-512x512.png',
						sizes: '512x512',
						type: 'image/png',
						purpose: 'any',
					},
					{
						src: '/pwa-maskable-192x192.png',
						sizes: '192x192',
						type: 'image/png',
						purpose: 'maskable',
					},
					{
						src: '/pwa-maskable-512x512.png',
						sizes: '512x512',
						type: 'image/png',
						purpose: 'maskable',
					},
				],
				shortcuts: [
					{
						name: 'Report an Animal',
						short_name: 'Report',
						description: 'Report an injured animal with photo and GPS location',
						url: '/report',
						icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }],
					},
					{
						name: 'My Reports',
						short_name: 'Reports',
						description: 'Track your submitted rescue requests',
						url: '/my-reports',
						icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }],
					},
				],
			},
			workbox: {
				globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
				navigateFallback: '/index.html',
				navigateFallbackDenylist: [/^\/api\//, /^\/uploads\//, /^\/socket\.io\//],
				cleanupOutdatedCaches: true,
				clientsClaim: true,
				skipWaiting: true,
				runtimeCaching: [
					// NEVER cache API mutations, auth responses, or live rescue requests
					{
						urlPattern: ({ url }) =>
							url.pathname.startsWith('/api/') ||
							url.pathname.startsWith('/socket.io/') ||
							url.pathname.startsWith('/uploads/'),
						handler: 'NetworkOnly',
					},
					// Google Fonts stylesheets
					{
						urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
						handler: 'StaleWhileRevalidate',
						options: {
							cacheName: 'google-fonts-stylesheets',
						},
					},
					// Google Fonts font files
					{
						urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
						handler: 'CacheFirst',
						options: {
							cacheName: 'google-fonts-webfonts',
							expiration: { maxEntries: 15, maxAgeSeconds: 60 * 60 * 24 * 365 },
							cacheableResponse: { statuses: [0, 200] },
						},
					},
					// OpenStreetMap tiles (safe light caching)
					{
						urlPattern: /^https:\/\/[abc]\.tile\.openstreetmap\.org\/.*/i,
						handler: 'CacheFirst',
						options: {
							cacheName: 'osm-map-tiles',
							expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 7 },
							cacheableResponse: { statuses: [0, 200] },
						},
					},
				],
			},
			devOptions: {
				enabled: false,
			},
		}),
	],
	server: {
		port: 5173,
		proxy: {
			'/api': {
				target: 'http://localhost:5000',
				changeOrigin: true,
			},
			'/uploads': {
				target: 'http://localhost:5000',
				changeOrigin: true,
			},
			'/socket.io': {
				target: 'http://localhost:5000',
				ws: true,
				changeOrigin: true,
			},
		},
	},
})
