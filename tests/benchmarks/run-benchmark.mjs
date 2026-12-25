const API_BASE = process.env.CREATIVE_API_URL || "http://localhost:4000";

const BENCHMARK_PROMPTS = [
  { id: 1, label: "Pitch Deck B2B SaaS", prompt: "Cria um pitch deck de 8 slides para startup B2B SaaS", expectedType: "presentation" },
  { id: 2, label: "Aula Energia Renovável", prompt: "Cria uma apresentação educativa de 6 slides sobre energia renovável", expectedType: "presentation" },
  { id: 3, label: "Relatório Executivo A4", prompt: "Cria um relatório executivo de 6 páginas sobre transformação digital", expectedType: "document" },
  { id: 4, label: "E-book Empreendedorismo", prompt: "Cria um e-book sobre empreendedorismo", expectedType: "document" },
  { id: 5, label: "Landing Page Produto", prompt: "Constrói uma landing page para o meu produto digital", expectedType: "website" },
  { id: 6, label: "Carrossel Instagram", prompt: "Cria um carrossel de 5 cartões para Instagram sobre produtividade", expectedType: "social" },
  { id: 7, label: "Fluxograma Onboarding", prompt: "Cria um fluxograma de onboarding de clientes", expectedType: "visual" },
  { id: 8, label: "Deck Luxo", prompt: "Cria uma apresentação de 5 slides estilo luxo para marca de relógios", expectedType: "presentation" },
  { id: 9, label: "Deck Tecnologia IA", prompt: "Cria uma apresentação de 6 slides sobre inteligência artificial", expectedType: "presentation" },
  { id: 10, label: "Guia Educativo", prompt: "Cria um guia prático de 5 capítulos para iniciantes em marketing", expectedType: "document" },
];

async function run() {
  const results = [];
  for (const item of BENCHMARK_PROMPTS) {
    const start = Date.now();
    const res = await fetch(`${API_BASE}/api/v1/projects/plan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: item.prompt }),
    });
    const ms = Date.now() - start;
    const data = await res.json();
    const typeOk = data.plan?.projectType === item.expectedType;
    results.push({
      id: item.id,
      label: item.label,
      latencyMs: ms,
      detectedType: data.plan?.projectType,
      expectedType: item.expectedType,
      typeOk,
      sections: data.plan?.sectionCount,
      theme: data.plan?.recommendedThemeSlug,
      estimatedCredits: data.plan?.estimatedCredits,
    });
  }

  const avgMs = Math.round(results.reduce((s, r) => s + r.latencyMs, 0) / results.length);
  const accuracy = `${results.filter((r) => r.typeOk).length}/${results.length}`;
  console.log(JSON.stringify({ avgPlanLatencyMs: avgMs, typeAccuracy: accuracy, results }, null, 2));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
