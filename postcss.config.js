'use client'
import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const RUBROS = [
  'Plomería','Electricidad','Limpieza','Diseño gráfico',
  'Programación','Contabilidad','Carpintería','Pintura','Otro'
]
const DIAS = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom']

export default function RegistroPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [form, setForm] = useState({
    nombre: '', apellido: '', titulo: '', rubro: '', bio: '',
    experiencia: '', telefono: '', horario_desde: '08:00', horario_hasta: '18:00',
    disponible: true,
  })
  const [dias, setDias] = useState([])
  const [foto, setFoto] = useState(null)
  const [fotoPreview, setFotoPreview] = useState(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) setUser(data.user)
    })
  }, [])

  function toggleDia(d) {
    setDias(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d])
  }

  function handleFoto(e) {
    const file = e.target.files[0]
    if (!file) return
    setFoto(file)
    setFotoPreview(URL.createObjectURL(file))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.nombre || !form.apellido || !form.rubro || !form.email) { setError('Completá todos los campos obligatorios.'); return }
    if (password.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return }
    if (password !== confirmPassword) { setError('Las contraseñas no coinciden.'); return }
    setLoading(true)
    setError('')

    // Crear cuenta con email y contraseña
    let currentUser = user
    if (!currentUser) {
      const { data, error: signUpError } = await supabase.auth.signUp({ email: form.email, password })
      if (signUpError) { setError('Error al crear la cuenta: ' + signUpError.message); setLoading(false); return }
      currentUser = data.user
    }
    if (!currentUser) { setError('No se pudo crear la cuenta. Intentá de nuevo.'); setLoading(false); return }

    let foto_url = null
    if (foto) {
      const ext = foto.name.split('.').pop()
      const path = `${currentUser.id}/foto.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('fotos-perfil')
        .upload(path, foto, { upsert: true })
      if (!uploadError) {
        const { data } = supabase.storage.from('fotos-perfil').getPublicUrl(path)
        foto_url = data.publicUrl
      }
    }

    const { error: insertError } = await supabase.from('trabajadores').insert({
      ...form,
      user_id: currentUser.id,
      dias_disponibles: dias,
      foto_url,
    })

    if (insertError) {
      setError('Hubo un error al guardar el perfil. Intentá de nuevo.')
    } else {
      setDone(true)
    }
    setLoading(false)
  }

  const f = (key, val) => setForm(prev => ({ ...prev, [key]: val }))

  if (done) return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl border border-stone-200 p-8 max-w-sm w-full text-center">
        <div className="text-4xl mb-3">🎉</div>
        <h2 className="text-xl font-semibold mb-2">¡Perfil enviado!</h2>
        <p className="text-stone-500 text-sm mb-6">Tu perfil está siendo revisado. Te avisamos por email cuando esté publicado (generalmente en menos de 24hs).</p>
        <Link href="/" className="text-emerald-600 hover:underline text-sm">Volver al inicio</Link>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-stone-50">
      <nav className="bg-white border-b border-stone-200 px-6 py-4">
        <Link href="/" className="text-emerald-700 font-semibold flex items-center gap-2">← TrabajoYa</Link>
      </nav>
      <div className="max-w-xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-semibold mb-1">Publicá tu perfil</h1>
        <p className="text-stone-500 text-sm mb-8">Completá tus datos para que clientes puedan encontrarte.</p>

        {!user && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 text-sm text-amber-700">
            Necesitás <Link href="/login" className="font-medium underline">iniciar sesión</Link> antes de registrarte.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Foto */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-stone-100 overflow-hidden flex items-center justify-center text-stone-400">
              {fotoPreview ? <img src={fotoPreview} className="w-full h-full object-cover" alt="" /> : '📷'}
            </div>
            <div>
              <label className="text-sm font-medium text-stone-700 block mb-1">Foto de perfil</label>
              <input type="file" accept="image/*" onChange={handleFoto} className="text-sm text-stone-500" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-stone-500 block mb-1">Nombre *</label>
              <input className="w-full px-3 py-2.5 border border-stone-200 rounded-lg text-sm" placeholder="Ana" value={form.nombre} onChange={e => f('nombre', e.target.value)} required />
            </div>
            <div>
              <label className="text-xs text-stone-500 block mb-1">Apellido *</label>
              <input className="w-full px-3 py-2.5 border border-stone-200 rounded-lg text-sm" placeholder="García" value={form.apellido} onChange={e => f('apellido', e.target.value)} required />
            </div>
          </div>

          <div>
            <label className="text-xs text-stone-500 block mb-1">Título / Rol</label>
            <input className="w-full px-3 py-2.5 border border-stone-200 rounded-lg text-sm" placeholder="Ej: Plomero matriculado, Diseñadora gráfica..." value={form.titulo} onChange={e => f('titulo', e.target.value)} />
          </div>

          <div>
            <label className="text-xs text-stone-500 block mb-1">Rubro *</label>
            <select className="w-full px-3 py-2.5 border border-stone-200 rounded-lg text-sm bg-white" value={form.rubro} onChange={e => f('rubro', e.target.value)} required>
              <option value="">Seleccioná...</option>
              {RUBROS.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs text-stone-500 block mb-1">Sobre vos</label>
            <textarea className="w-full px-3 py-2.5 border border-stone-200 rounded-lg text-sm h-20 resize-none" placeholder="Contá tu experiencia y especialidades..." value={form.bio} onChange={e => f('bio', e.target.value)} />
          </div>

          <div>
            <label className="text-xs text-stone-500 block mb-1">Antecedentes laborales</label>
            <textarea className="w-full px-3 py-2.5 border border-stone-200 rounded-lg text-sm h-16 resize-none" placeholder="Ej: 5 años en empresa X, 2 años freelance..." value={form.experiencia} onChange={e => f('experiencia', e.target.value)} />
          </div>

          <div>
            <label className="text-xs text-stone-500 block mb-1">Email *</label>
            <input type="email" className="w-full px-3 py-2.5 border border-stone-200 rounded-lg text-sm" placeholder="tu@email.com" value={form.email || ''} onChange={e => f('email', e.target.value)} required />
          </div>

          <div>
            <label className="text-xs text-stone-500 block mb-1">Teléfono</label>
            <input className="w-full px-3 py-2.5 border border-stone-200 rounded-lg text-sm" placeholder="+598 99 000 000" value={form.telefono} onChange={e => f('telefono', e.target.value)} />
          </div>

          <div>
            <label className="text-xs text-stone-500 block mb-2">Días disponibles</label>
            <div className="flex gap-2 flex-wrap">
              {DIAS.map(d => (
                <button type="button" key={d}
                  onClick={() => toggleDia(d)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition ${dias.includes(d) ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'border-stone-200 text-stone-500'}`}
                >{d}</button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-stone-500 block mb-1">Horario desde</label>
              <input type="time" className="w-full px-3 py-2.5 border border-stone-200 rounded-lg text-sm" value={form.horario_desde} onChange={e => f('horario_desde', e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-stone-500 block mb-1">Horario hasta</label>
              <input type="time" className="w-full px-3 py-2.5 border border-stone-200 rounded-lg text-sm" value={form.horario_hasta} onChange={e => f('horario_hasta', e.target.value)} />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input type="checkbox" id="disp" checked={form.disponible} onChange={e => f('disponible', e.target.checked)} className="w-4 h-4 accent-emerald-600" />
            <label htmlFor="disp" className="text-sm text-stone-600">Estoy disponible para nuevos trabajos ahora</label>
          </div>

          <div className="border-t border-stone-100 pt-5">
            <p className="text-sm font-medium text-stone-700 mb-3">Crear contraseña de acceso</p>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-stone-500 block mb-1">Contraseña *</label>
                <input type="password" className="w-full px-3 py-2.5 border border-stone-200 rounded-lg text-sm"
                  placeholder="Mínimo 8 caracteres" value={password} onChange={e => setPassword(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs text-stone-500 block mb-1">Confirmá la contraseña *</label>
                <input type="password" className="w-full px-3 py-2.5 border border-stone-200 rounded-lg text-sm"
                  placeholder="Repetí tu contraseña" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
              </div>
            </div>
          </div>

          {error && <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

          <button type="submit" disabled={loading || !user}
            className="w-full py-3 bg-emerald-600 text-white rounded-xl font-medium hover:bg-emerald-700 transition disabled:opacity-50">
            {loading ? 'Publicando...' : 'Publicar mi perfil'}
          </button>
        </form>
      </div>
    </div>
  )
}
