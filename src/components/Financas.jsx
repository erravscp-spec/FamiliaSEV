import { useState, useEffect, useMemo } from 'react'
import { collection, addDoc, deleteDoc, doc, onSnapshot, query, orderBy, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'

const CATEGORIAS = ['Casa', 'Alimentação', 'Transporte', 'Saúde', 'Bebé', 'Lazer', 'Outros']

function formatarEuro(valor) {
  return new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(valor)
}

function chaveMes(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function labelMes(mesStr) {
  const [ano, mes] = mesStr.split('-').map(Number)
  return new Date(ano, mes - 1, 1).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' })
}

export default function Financas({ utilizador }) {
  const [despesas, setDespesas] = useState(null)
  const [recorrencia, setRecorrencia] = useState('mensal') // 'mensal' | 'pontual'
  const [descricao, setDescricao] = useState('')
  const [valor, setValor] = useState('')
  const [categoria, setCategoria] = useState(CATEGORIAS[0])
  const [mes, setMes] = useState(chaveMes(new Date()))

  const mesAtual = chaveMes(new Date())

  useEffect(() => {
    const q = query(collection(db, 'despesasPrevistas'), orderBy('criadoEm', 'desc'))
    const unsub = onSnapshot(q, (snap) => {
      setDespesas(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
    return unsub
  }, [])

  async function adicionarDespesa(e) {
    e.preventDefault()
    const valorNum = parseFloat(valor.replace(',', '.'))
    if (!descricao.trim() || isNaN(valorNum) || valorNum <= 0) return
    if (recorrencia === 'pontual' && !mes) return

    await addDoc(collection(db, 'despesasPrevistas'), {
      descricao: descricao.trim(),
      valor: valorNum,
      categoria,
      recorrencia,
      mes: recorrencia === 'pontual' ? mes : null,
      registadoPor: utilizador,
      criadoEm: serverTimestamp(),
    })
    setDescricao('')
    setValor('')
  }

  async function removerDespesa(id) {
    await deleteDoc(doc(db, 'despesasPrevistas', id))
  }

  const mensais = useMemo(() => (despesas || []).filter((d) => d.recorrencia === 'mensal'), [despesas])

  // Pontuais ordenadas por mês; as de meses passados ficam de fora
  const pontuais = useMemo(
    () => (despesas || [])
      .filter((d) => d.recorrencia === 'pontual' && d.mes >= mesAtual)
      .sort((a, b) => a.mes.localeCompare(b.mes)),
    [despesas, mesAtual]
  )

  const totalMensal = mensais.reduce((s, d) => s + d.valor, 0)
  const totalPontuais = pontuais.reduce((s, d) => s + d.valor, 0)

  // Previsão para os próximos 6 meses (mensais + pontuais desse mês)
  const previsao = useMemo(() => {
    const hoje = new Date()
    const lista = []
    for (let i = 0; i < 6; i++) {
      const m = chaveMes(new Date(hoje.getFullYear(), hoje.getMonth() + i, 1))
      const pontuaisDoMes = pontuais.filter((d) => d.mes === m).reduce((s, d) => s + d.valor, 0)
      lista.push({ mes: m, total: totalMensal + pontuaisDoMes })
    }
    return lista
  }, [pontuais, totalMensal])

  if (despesas === null) {
    return <p className="text-center text-ink-800/40 py-12">A carregar…</p>
  }

  const linha = (d) => (
    <li key={d.id} className="flex items-center justify-between gap-3 bg-clay-50 rounded-lg px-4 py-3">
      <div className="min-w-0">
        <p className="text-ink-900 truncate">{d.descricao}</p>
        <p className="text-xs text-ink-800/40 capitalize">
          {d.recorrencia === 'pontual' ? `${labelMes(d.mes)} · ` : ''}{d.categoria} · {d.registadoPor}
        </p>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <span className="font-medium tabular-nums text-clay-600">{formatarEuro(d.valor)}</span>
        <button onClick={() => removerDespesa(d.id)} className="focus-ring text-ink-800/30 hover:text-red-500 transition" aria-label="Remover despesa">✕</button>
      </div>
    </li>
  )

  return (
    <div className="space-y-6">
      {/* Totais */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-xl2 shadow-sm border border-clay-100 p-4 text-center">
          <p className="text-xs text-ink-800/50 uppercase tracking-wide mb-1">Mensais</p>
          <p className="font-display text-lg sm:text-xl font-semibold text-clay-600">{formatarEuro(totalMensal)}<span className="text-xs font-normal text-ink-800/40"> /mês</span></p>
        </div>
        <div className="bg-white rounded-xl2 shadow-sm border border-clay-100 p-4 text-center">
          <p className="text-xs text-ink-800/50 uppercase tracking-wide mb-1">Pontuais a vir</p>
          <p className="font-display text-lg sm:text-xl font-semibold text-clay-600">{formatarEuro(totalPontuais)}</p>
        </div>
      </div>

      {/* Formulário */}
      <div className="bg-white rounded-xl2 shadow-sm border border-clay-100 p-6">
        <div className="flex gap-2 mb-4">
          {['mensal', 'pontual'].map((r) => (
            <button
              key={r}
              onClick={() => setRecorrencia(r)}
              className={`focus-ring flex-1 py-2 rounded-lg font-medium text-sm transition capitalize ${
                recorrencia === r ? 'bg-clay-500 text-white' : 'bg-clay-50 text-ink-800/60'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <form onSubmit={adicionarDespesa} className="space-y-3">
          <input
            type="text"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Despesa (ex: Creche, Seguro)"
            className="focus-ring w-full rounded-lg border border-clay-200 px-3.5 py-2.5 text-ink-900 placeholder:text-ink-800/30 focus:border-clay-400 outline-none transition"
          />
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="0,00 €"
              className="focus-ring w-28 rounded-lg border border-clay-200 px-3.5 py-2.5 text-ink-900 placeholder:text-ink-800/30 focus:border-clay-400 outline-none transition"
            />
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className="focus-ring flex-1 min-w-0 rounded-lg border border-clay-200 px-3.5 py-2.5 text-ink-900 focus:border-clay-400 outline-none transition bg-white"
            >
              {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            {recorrencia === 'pontual' && (
              <input
                type="month"
                value={mes}
                min={mesAtual}
                onChange={(e) => setMes(e.target.value)}
                className="focus-ring flex-1 rounded-lg border border-clay-200 px-3.5 py-2.5 text-ink-900 focus:border-clay-400 outline-none transition bg-white"
              />
            )}
            <button
              type="submit"
              className="focus-ring flex-1 bg-clay-500 hover:bg-clay-600 text-white font-medium rounded-lg px-5 py-2.5 transition"
            >
              Adicionar
            </button>
          </div>
        </form>
      </div>

      {/* Previsão */}
      <div className="bg-white rounded-xl2 shadow-sm border border-clay-100 p-6">
        <h3 className="font-display text-lg text-ink-900 font-medium mb-4">Próximos meses</h3>
        <ul className="space-y-2">
          {previsao.map((p) => (
            <li key={p.mes} className="flex items-center justify-between text-sm">
              <span className="text-ink-800/70 capitalize">{labelMes(p.mes)}</span>
              <span className="font-medium tabular-nums text-clay-600">{formatarEuro(p.total)}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Mensais */}
      <div className="bg-white rounded-xl2 shadow-sm border border-clay-100 p-6">
        <h3 className="font-display text-lg text-ink-900 font-medium mb-4">Despesas mensais</h3>
        {mensais.length === 0 ? (
          <p className="text-ink-800/40 text-sm text-center py-4">Ainda sem despesas mensais.</p>
        ) : (
          <ul className="space-y-2">{mensais.map(linha)}</ul>
        )}
      </div>

      {/* Pontuais */}
      <div className="bg-white rounded-xl2 shadow-sm border border-clay-100 p-6">
        <h3 className="font-display text-lg text-ink-900 font-medium mb-4">Despesas pontuais</h3>
        {pontuais.length === 0 ? (
          <p className="text-ink-800/40 text-sm text-center py-4">Ainda sem despesas pontuais.</p>
        ) : (
          <ul className="space-y-2">{pontuais.map(linha)}</ul>
        )}
      </div>
    </div>
  )
}
