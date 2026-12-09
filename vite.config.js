import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: 'prompt',
            includeAssets: [
                'favicon.svg',
                'icons/pwa-icon.svg',
                'icons/pwa-maskable.svg',
                'icons/pwa-192x192.png',
                'icons/pwa-512x512.png',
                'icons/pwa-maskable-512x512.png',
                'icons/apple-touch-icon.png',
            ],
            manifest: {
                id: '/',
                name: 'EduSarpras TaskFlow',
                short_name: 'EduSarpras',
                description: 'Manajemen tugas offline-first untuk Guru Informatika (14 Rombel) dan Staf Sarpras Sekolah dengan mesin skor prioritas otomatis.',
                theme_color: '#1e293b',
                background_color: '#f8fafc',
                display: 'standalone',
                orientation: 'portrait-primary',
                scope: '/',
                start_url: '/',
                lang: 'id',
                categories: ['education', 'productivity'],
                icons: [
                    {
                        src: '/icons/pwa-192x192.png',
                        sizes: '192x192',
                        type: 'image/png',
                        purpose: 'any',
                    },
                    {
                        src: '/icons/pwa-512x512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'any',
                    },
                    {
                        src: '/icons/pwa-maskable-512x512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'maskable',
                    },
                    {
                        src: '/icons/pwa-icon.svg',
                        sizes: 'any',
                        type: 'image/svg+xml',
                        purpose: 'any',
                    },
                ],
            },
            workbox: {
                globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
                cleanupOutdatedCaches: true,
                clientsClaim: true,
                runtimeCaching: [
                    {
                        urlPattern: function (_a) {
                            var request = _a.request;
                            return request.destination === 'document';
                        },
                        handler: 'NetworkFirst',
                        options: {
                            cacheName: 'edusarpas-pages',
                            networkTimeoutSeconds: 3,
                        },
                    },
                ],
            },
            devOptions: {
                enabled: true,
                type: 'module',
            },
        }),
    ],
});
