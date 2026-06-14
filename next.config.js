'use client'
import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../../lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function ChatPage({ params }) {
  const router = useRouter()
  const { conversacionId } = params
  const [user, setUser] = useState(null)
  const [conversacion, setConversacion] = useState(null)
  const [mensajes, setMensajes] = useState([])
  const [texto, setTexto] = useState('')
  const [loading, setLoading] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data?.user) { router.push('/login-cliente'); return }
      setUser(data.user)

      // Cargar conversación
      const { data: conv } = await supabase
        .from('conversaciones')
        .select(`*, trabajadores(nombre, apellido, titulo, foto_url)`)
        .eq('id', conversacionId)
        .single()

      if (!conv) { router.push('/'); return }
      setConversacion(conv)

      // Cargar mensajes previos
      const { data: msgs } = await supabase
        .from('chat_mensajes')
        .select('*')
        .eq('conversacion_id', conversacionId)
        .order('creado_en', { ascending: true })
      setMensajes(msgs || [])

      // Marcar como leídos según quién soy
      const esCliente = conv.cliente_id === data.user.id
      await supabase.from('conversaciones').update(
        esCliente ? { no_leidos_cliente: 0 } : { no_leidos_trabajador: 0 }
      ).eq('id', conversacionId)

      setLoading(false)

      // Suscripción Realtime para mensajes nuevos
      const channel = supabase
        .channel(`chat-${conversacionId}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_mensajes',
          filter: `conversacion_id=eq.${conversacionId}`
        }, (payload) => {
          setMensajes(prev => {
            if (prev.find(m => m.id === payload.new.id)) return prev
            return [...prev, payload.new]
          })
        })
        .subscribe()

      return () => supabase.removeChannel(channel)
    })
  }, [conversacionId])

  // Scroll al último mensaje
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensajes])

  async function enviar(e) {
    e.preventDefault()
    if (!texto.trim() || enviando) return
    setEnviando(true)
    const contenido = texto.trim()
    setTexto('')

    const nuevoMsg = {
      conversacion_id: conversacionId,
      autor_id: user.id,
      autor_nombre: user.user_metadata?.full_name || user.email.split('@')[0],
      contenido,
    }

    const { data: msg } = await supabase.from('chat_mensajes').insert(nuevoMsg).select().single()

    // Actualizar último mensaje en la conversación
    const esCliente = conversacion?.cliente_id === user.id
    await supabase.from('conversaciones').update({
      ultimo_mensaje: contenido,
      ultimo_mensaje_en: new Date().toISOString(),
      ...(esCliente
        ? { no_leidos_trabajador: (conversacion.no_leidos_trabajador || 0) + 1 }
        : { no_leidos_cliente: (conversacion.no_leidos_cliente || 0) + 1 }
      )
    }).eq('id', conversacionId)

    setEnviando(false)
    inputRef.current?.focus()
  }

  function formatHora(ts) {
    return new Date(ts).toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit' })
  }
  function formatFecha(ts) {
    const d = new Date(ts)
    const hoy = new Date()
    if (d.toDateString() === hoy.toDateString()) return 'Hoy'
    const ayer = new Date(hoy); ayer.setDate(hoy.getDate() - 1)
    if (d.toDateString() === ayer.toDateString()) return 'Ayer'
    return d.toLocaleDateString('es-UY', { day: 'numeric', month: 'short' })
  }

  if (loading) return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center">
      <div className="text-stone-400 text-sm">Cargando chat...</div>
    </div>
  )

  const esCliente = conversacion?.cliente_id === user?.id
  const worker = conversacion?.trabajadores
  const otroNombre = esCliente
    ? `${worker?.nombre} ${worker?.apellido}`
    : conversacion?.cliente_nombre || conversacion?.cliente_email

  // Agrupar mensajes por fecha
  const grupos = mensajes.reduce((acc, msg) => {
    const fecha = formatFecha(msg.creado_en)
    if (!acc[fecha]) acc[fecha] = []
    acc[fecha].push(msg)
    return acc
  }, {})

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-stone-200 px-4 py-3 flex items-center gap-3 sticky top-0 z-10">
        <Link href={esCliente ? '/' : '/dashboard'} className="text-stone-400 hover:text-stone-600 p-1">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
        </Link>
        <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-medium text-sm overflow-hidden flex-shrink-0">
          {worker?.foto_url
            ? <img src={worker.foto_url} className="w-full h-full object-cover" alt="" />
            : otroNombre?.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase()
          }
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-medium text-stone-900 text-sm truncate">{otroNombre}</div>
          {worker && <div className="text-xs text-stone-400 truncate">{worker.titulo}</div>}
        </div>
        {worker && esCliente && (
          <Link href={`/perfil/${conversacion.trabajador_id}`} className="text-xs text-emerald-600 hover:underline">
            Ver perfil
          </Link>
        )}
      </div>

      {/* Mensajes */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1" style={{ maxHeight: 'calc(100vh - 130px)' }}>
        {mensajes.length === 0 && (
          <div className="text-center py-12">
            <div className="text-3xl mb-2">💬</div>
            <p className="text-stone-400 text-sm">Sé el primero en enviar un mensaje</p>
          </div>
        )}
        {Object.entries(grupos).map(([fecha, msgs]) => (
          <div key={fecha}>
            <div className="text-center my-4">
              <span className="text-xs text-stone-400 bg-stone-100 px-3 py-1 rounded-full">{fecha}</span>
            </div>
            {msgs.map((msg, i) => {
              const esMio = msg.autor_id === user?.id
              const anterior = i > 0 ? msgs[i-1] : null
              const mismoAutor = anterior?.autor_id === msg.autor_id
              return (
                <div key={msg.id} className={`flex ${esMio ? 'justify-end' : 'justify-start'} ${mismoAutor ? 'mt-0.5' : 'mt-3'}`}>
                  <div className={`max-w-xs lg:max-w-md ${esMio ? 'items-end' : 'items-start'} flex flex-col`}>
                    {!mismoAutor && !esMio && (
                      <span className="text-xs text-stone-400 ml-1 mb-1">{msg.autor_nombre}</span>
                    )}
                    <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed
                      ${esMio
                        ? 'bg-emerald-600 text-white rounded-br-sm'
                        : 'bg-white border border-stone-200 text-stone-800 rounded-bl-sm'
                      }`}>
                      {msg.contenido}
                    </div>
                    <span className="text-xs text-stone-400 mt-0.5 mx-1">{formatHora(msg.creado_en)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="bg-white border-t border-stone-200 px-4 py-3 sticky bottom-0">
        <form onSubmit={enviar} className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            className="flex-1 px-4 py-2.5 border border-stone-200 rounded-2xl text-sm resize-none focus:outline-none focus:border-emerald-300 transition"
            placeholder="Escribí un mensaje..."
            value={texto}
            onChange={e => setTexto(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(e) } }}
            rows={1}
            style={{ maxHeight: '100px', overflowY: 'auto' }}
          />
          <button
            type="submit"
            disabled={!texto.trim() || enviando}
            className="w-10 h-10 bg-emerald-600 text-white rounded-full flex items-center justify-center hover:bg-emerald-700 transition disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z"/></svg>
          </button>
        </form>
      </div>
    </div>
  )
}
