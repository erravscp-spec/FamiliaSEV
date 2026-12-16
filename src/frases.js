// Lista de frases para a família.
// Podes adicionar, remover ou editar frases livremente nesta lista.
const FRASES = [
  "Cada dia com o Vasco é uma pequena aventura. Aproveitem.",
  "Sejam pacientes um com o outro — estão os dois a aprender ao mesmo tempo.",
  "Respirem fundo. Estão a fazer um trabalho incrível.",
  "Não precisam de ter tudo perfeito — só precisam de estar presentes.",
  "Os dias cansativos passam; estes primeiros tempos não voltam.",
  "Celebrem as pequenas vitórias — uma noite mais descansada, um sorriso novo.",
  "A casa não precisa de estar perfeita. Precisa de amor, e isso já têm.",
  "Vocês os dois, juntos, conseguem ultrapassar qualquer imprevisto.",
  "Sejam gentis um com o outro nos dias mais difíceis. É normal.",
  "Pedir ajuda também faz parte de ser um bom pai e uma boa mãe.",
  "Vão ser (e já são) excelentes pais. Dá para ver todos os dias.",
  "Este capítulo passa rápido — tentem aproveitar também os momentos a dois.",
  "Cada novo dia traz uma coisa nova que o Vasco aprende. Estejam lá para ver.",
  "Uma família não se faz de dias perfeitos, mas de dias passados juntos.",
]

/**
 * Devolve sempre a mesma frase para o mesmo dia do calendário,
 * mudando automaticamente à meia-noite (hora local).
 */
export function fraseDoDia() {
  const hoje = new Date()
  // Número de dias desde uma data fixa, usado como "semente" estável
  const diasDesdeEpoca = Math.floor(hoje.getTime() / (1000 * 60 * 60 * 24))
  const indice = diasDesdeEpoca % FRASES.length
  return FRASES[indice]
}
