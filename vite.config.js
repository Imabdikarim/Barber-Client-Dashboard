import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const proxy = {
        '/api': {
            target: env.LARAVEL_API_TARGET || 'http://127.0.0.1:8000',
            changeOrigin: true,
        },
    };
    return { plugins: [vue(), tailwindcss()], server: { proxy }, preview: { proxy } };
});
