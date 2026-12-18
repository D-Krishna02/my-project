import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// In development the browser talks only to Vite (http://localhost:5173).
// Vite proxies every /api call to the Spring Boot backend (Render or localhost:8080),
// so for the browser it is the SAME origin: HttpOnly cookies and XSRF-TOKEN work without CORS issues.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.VITE_API_TARGET || 'https://my-project-h4iv.onrender.com';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          secure: true,
          cookieDomainRewrite: '',
          configure: (proxy) => {
            // When proxying to an HTTPS Render backend from http://localhost:5173,
            // strip the Secure attribute on Set-Cookie so every local browser stores the cookies.
            proxy.on('proxyRes', (proxyRes) => {
              const cookies = proxyRes.headers['set-cookie'];
              if (Array.isArray(cookies)) {
                proxyRes.headers['set-cookie'] = cookies.map((c) =>
                  c.replace(/;\s*Secure/gi, ''),
                );
              }
            });
          },
        },
      },
    },
  };
});
