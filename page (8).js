'use client'
import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function MisChatsPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [convs, setConvs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data?.user) { router.push('/login-cliente'); return }
      setUser(data.user)
      await loadConvs(data.user.id)
      setLoading(false)
    })
  }, [])

  async function loadConvs(uid) {
    const { data } = await supabase
      .from('conversaciones')
      .select(`*, trabajadores(nombre, apellido, titulo, foto_url)`)
      .eq('cliente_id', uid)
      .order('ultimo_mensaje_en', { ascending: false })
    setConvs(data || [])
  }

  function timeAgo(ts) {
    const diff = Date.now() - new Date(ts).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'ahora'
    if (mins < 60) return `${mins}m`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h`
    return `${Math.floor(hrs / 24)}d`
  }

  if (loading) return <div className="min-h-screen bg-stone-50 flex items-center justify-center"><div className="text-stone-400 text-sm">Cargando...</div></div>

  return (
    <div className="min-h-screen bg-stone-50">
      <nav className="bg-white border-b border-stone-200 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <Link href="/" className="text-emerald-700 font-semibold flex items-center gap-2">
          💼 TrabajoYa
        </Link>
        <span className="text-sm text-stone-500 truncate max-w-32">{user?.user_metadata?.full_name || user?.email}</span>
      </nav>

      <div className="max-w-lg mx-auto">
        <div className="px-4 py-5 flex items-center justify-between">
          <h1 className="text-lg font-semibold text-stone-900">Mis conversaciones</h1>
          <Link href="/" className="text-sm text-emerald-600 hover:underline">Buscar trabajadores</Link>
        </div>

        {convs.length === 0 ? (
          <div className="text-center py-20 px-4">
            <div className="text-4xl mb-3">💬</div>
            <p className="text-stone-500 text-sm mb-4">Todavía no tenés conversaciones.</p>
            <Link href="/" className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-sm hover:bg-emerald-700 transition">
              Buscar un trabajador
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {convs.map(conv => {
              const w = conv.trabajadores
              const noLeidos = conv.no_leidos_cliente || 0
              return (
                <Link key={conv.id} href={`/chat/${conv.id}`}>
                  <div className="flex items-center gap-3 px-4 py-4 hover:bg-white transition cursor-pointer">
                    <div className="w-11 h-11 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-medium text-sm flex-shrink-0 overflow-hidden">
                      {w?.foto_url
                        ? <img src={w.foto_url} className="w-full h-full object-cover" alt="" />
                        : `${w?.nombre?.[0]}${w?.apellido?.[0]}`
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="font-medium text-sm text-stone-900">{w?.nombre} {w?.apellido}</span>
                        <span className="text-xs text-stone-400 flex-shrink-0 ml-2">{timeAgo(conv.ultimo_mensaje_en)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-stone-400 truncate">{conv.ultimo_mensaje || 'Sin mensajes aún'}</span>
                        {noLeidos > 0 && (
                          <span className="w-5 h-5 bg-emerald-600 text-white text-xs rounded-full flex items-center justify-center flex-shrink-0 ml-2">{noLeidos}</span>
                        )}
                      </div>
                      <span className="text-xs text-stone-300">{w?.titulo}</span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
