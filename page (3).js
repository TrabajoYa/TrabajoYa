'use client'
import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useRouter } from 'next/navigation'

// Cambiar por el email del administrador
const ADMIN_EMAIL = 'admin@trabajoya.uy'

export default function AdminPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [pendientes, setPendientes] = useState([])
  const [aprobados, setAprobados] = useState([])
  const [tab, setTab] = useState('pendientes')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data?.user || data.user.email !== ADMIN_EMAIL) {
        router.push('/'); return
      }
      setUser(data.user)
      await fetchAll()
      setLoading(false)
    })
  }, [])

  async function fetchAll() {
    const { data: pend } = await supabase.from('trabajadores').select('*').eq('aprobado', false).order('creado_en', { ascending: false })
    const { data: apro } = await supabase.from('trabajadores').select('*').eq('aprobado', true).order('creado_en', { ascending: false })
    setPendientes(pend || [])
    setAprobados(apro || [])
  }

  async function aprobar(id) {
    await supabase.from('trabajadores').update({ aprobado: true }).eq('id', id)
    // Notificar por email
    const worker = pendientes.find(w => w.id === id)
    if (worker) {
      await fetch('/api/aprobar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ worker, url: `${process.env.NEXT_PUBLIC_SITE_URL}/perfil/${id}` })
      })
    }
    await fetchAll()
  }

  async function rechazar(id) {
    if (!confirm('¿Rechazar y eliminar este perfil?')) return
    await supabase.from('trabajadores').delete().eq('id', id)
    await fetchAll()
  }

  async function eliminar(id) {
    if (!confirm('¿Eliminar este perfil publicado?')) return
    await supabase.from('trabajadores').delete().eq('id', id)
    await fetchAll()
  }

  const lista = tab === 'pendientes' ? pendientes : aprobados

  if (loading) return <div className="text-center py-20 text-stone-400">Cargando panel...</div>

  return (
    <div className="min-h-screen bg-stone-50">
      <nav className="bg-white border-b border-stone-200 px-6 py-4 flex items-center justify-between">
        <span className="font-semibold text-lg">⚙️ Panel de administración</span>
        <span className="text-sm text-stone-500">{user?.email}</span>
      </nav>

      <div className="max-w-3xl mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-stone-200 p-4 text-center">
            <div className="text-3xl font-semibold text-amber-600">{pendientes.length}</div>
            <div className="text-sm text-stone-500 mt-1">Pendientes de aprobación</div>
          </div>
          <div className="bg-white rounded-xl border border-stone-200 p-4 text-center">
            <div className="text-3xl font-semibold text-emerald-600">{aprobados.length}</div>
            <div className="text-sm text-stone-500 mt-1">Perfiles publicados</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-5">
          <button onClick={() => setTab('pendientes')} className={`px-4 py-2 rounded-lg text-sm border transition ${tab === 'pendientes' ? 'bg-white border-stone-300 font-medium' : 'border-transparent text-stone-500'}`}>
            Pendientes {pendientes.length > 0 && <span className="ml-1 bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full text-xs">{pendientes.length}</span>}
          </button>
          <button onClick={() => setTab('aprobados')} className={`px-4 py-2 rounded-lg text-sm border transition ${tab === 'aprobados' ? 'bg-white border-stone-300 font-medium' : 'border-transparent text-stone-500'}`}>
            Publicados
          </button>
        </div>

        {lista.length === 0 ? (
          <div className="text-center py-16 text-stone-400 text-sm">
            {tab === 'pendientes' ? 'No hay perfiles pendientes.' : 'No hay perfiles publicados.'}
          </div>
        ) : (
          <div className="space-y-3">
            {lista.map(w => (
              <div key={w.id} className="bg-white rounded-xl border border-stone-200 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="font-medium text-stone-900">{w.nombre} {w.apellido}</div>
                    <div className="text-sm text-stone-500">{w.titulo} · {w.rubro}</div>
                    <div className="text-xs text-stone-400 mt-0.5">{w.email} · {new Date(w.creado_en).toLocaleDateString('es-UY')}</div>
                    {w.bio && <p className="text-sm text-stone-600 mt-2 line-clamp-2">{w.bio}</p>}
                    {w.experiencia && <p className="text-xs text-stone-400 mt-1 line-clamp-1">📋 {w.experiencia}</p>}
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    {tab === 'pendientes' ? (
                      <>
                        <button onClick={() => aprobar(w.id)} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs hover:bg-emerald-700 transition">
                          ✓ Aprobar
                        </button>
                        <button onClick={() => rechazar(w.id)} className="px-3 py-1.5 border border-red-200 text-red-500 rounded-lg text-xs hover:bg-red-50 transition">
                          ✕ Rechazar
                        </button>
                      </>
                    ) : (
                      <button onClick={() => eliminar(w.id)} className="px-3 py-1.5 border border-red-200 text-red-500 rounded-lg text-xs hover:bg-red-50 transition">
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
