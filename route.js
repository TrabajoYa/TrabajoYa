'use client'
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import Link from 'next/link'

const RUBROS = [
  'Plomería','Electricidad','Limpieza','Diseño gráfico',
  'Programación','Contabilidad','Carpintería','Pintura','Otro'
]

const AVATAR_COLORS = [
  'bg-emerald-100 text-emerald-700',
  'bg-blue-100 text-blue-700',
  'bg-amber-100 text-amber-700',
  'bg-purple-100 text-purple-700',
  'bg-rose-100 text-rose-700',
]

export default function Home() {
  const [workers, setWorkers] = useState([])
  const [filtered, setFiltered] = useState([])
  const [search, setSearch] = useState('')
  const [rubro, setRubro] = useState('')
  const [disp, setDisp] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchWorkers()
  }, [])

  useEffect(() => {
    let result = workers
    if (search) result = result.filter(w =>
      `${w.nombre} ${w.apellido} ${w.rubro} ${w.bio}`.toLowerCase().includes(search.toLowerCase())
    )
    if (rubro) result = result.filter(w => w.rubro === rubro)
    if (disp === 'disponible') result = result.filter(w => w.disponible)
    setFiltered(result)
  }, [search, rubro, disp, workers])

  async function fetchWorkers() {
    const { data } = await supabase
      .from('trabajadores')
      .select('*')
      .eq('aprobado', true)
      .order('creado_en', { ascending: false })
    setWorkers(data || [])
    setFiltered(data || [])
    setLoading(false)
  }

  function initials(w) {
    return `${w.nombre[0]}${w.apellido[0]}`.toUpperCase()
  }
  function avatarColor(w) {
    const idx = (w.nombre.charCodeAt(0) + w.apellido.charCodeAt(0)) % AVATAR_COLORS.length
    return AVATAR_COLORS[idx]
  }

  return (
    <div className="min-h-screen">
      {/* NAV */}
      <nav className="bg-white border-b border-stone-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2 font-semibold text-lg text-emerald-700">
          <span className="text-2xl">💼</span> TrabajoYa
        </div>
        <div className="flex gap-3 items-center">
          <Link href="/mis-chats" className="px-4 py-2 text-sm border border-stone-300 rounded-lg hover:bg-stone-50 transition flex items-center gap-1.5">
            💬 Mis chats
          </Link>
          <Link href="/registro" className="px-4 py-2 text-sm border border-stone-300 rounded-lg hover:bg-stone-50 transition">
            Ofrecé tu servicio
          </Link>
          <Link href="/login" className="px-4 py-2 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition">
            Iniciar sesión
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white px-6 py-16 text-center">
        <h1 className="text-4xl font-semibold mb-3">Encontrá el profesional que necesitás</h1>
        <p className="text-emerald-100 text-lg mb-8">Servicios del hogar, profesionales independientes y más</p>
        <div className="max-w-xl mx-auto">
          <input
            className="w-full px-5 py-3 rounded-xl text-stone-900 text-base shadow-lg outline-none"
            placeholder="Buscar por nombre, rubro o servicio..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* FILTERS + GRID */}
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex gap-3 mb-6 flex-wrap">
          <select
            className="px-4 py-2 border border-stone-200 rounded-lg text-sm bg-white"
            value={rubro} onChange={e => setRubro(e.target.value)}
          >
            <option value="">Todos los rubros</option>
            {RUBROS.map(r => <option key={r}>{r}</option>)}
          </select>
          <select
            className="px-4 py-2 border border-stone-200 rounded-lg text-sm bg-white"
            value={disp} onChange={e => setDisp(e.target.value)}
          >
            <option value="">Cualquier disponibilidad</option>
            <option value="disponible">Disponible ahora</option>
          </select>
          {(search || rubro || disp) && (
            <button
              onClick={() => { setSearch(''); setRubro(''); setDisp('') }}
              className="px-4 py-2 text-sm text-stone-500 hover:text-stone-800 transition"
            >
              ✕ Limpiar filtros
            </button>
          )}
        </div>

        {loading ? (
          <div className="text-center py-20 text-stone-400">Cargando trabajadores...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-stone-400">No se encontraron resultados.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(w => (
              <Link key={w.id} href={`/perfil/${w.id}`}>
                <div className="bg-white rounded-2xl border border-stone-200 p-5 hover:border-emerald-300 hover:shadow-sm transition cursor-pointer h-full">
                  <div className="flex items-start gap-3 mb-3">
                    <div className={`w-11 h-11 rounded-full flex items-center justify-center font-medium text-sm flex-shrink-0 ${avatarColor(w)}`}>
                      {w.foto_url
                        ? <img src={w.foto_url} className="w-11 h-11 rounded-full object-cover" alt="" />
                        : initials(w)
                      }
                    </div>
                    <div>
                      <div className="font-medium text-stone-900">{w.nombre} {w.apellido}</div>
                      <div className="text-sm text-stone-500">{w.titulo}</div>
                    </div>
                  </div>
                  <span className="inline-block text-xs px-2 py-1 bg-stone-100 text-stone-600 rounded-full mb-2">{w.rubro}</span>
                  {w.bio && <p className="text-sm text-stone-600 line-clamp-2 mb-3">{w.bio}</p>}
                  <div className="flex items-center gap-2 text-xs text-stone-500">
                    <span className={`w-2 h-2 rounded-full ${w.disponible ? 'bg-emerald-500' : 'bg-red-400'}`}></span>
                    {w.disponible ? 'Disponible' : 'Ocupado'}
                    {w.dias_disponibles?.length > 0 && (
                      <span>· {w.dias_disponibles.slice(0,3).join(', ')}{w.dias_disponibles.length > 3 ? '...' : ''}</span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
