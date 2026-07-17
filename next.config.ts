import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Reduz o bundle client-side importando apenas os ícones usados
  // (lucide-react exporta centenas de ícones em um único barrel file).
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },

  async headers() {
    return [
      {
        // Aplica-se a todas as rotas. A Content-Security-Policy com nonce
        // é montada dinamicamente por requisição no middleware.ts, então
        // aqui ficam os cabeçalhos estáticos que não dependem de nonce.
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
