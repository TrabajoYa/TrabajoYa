'use client'
import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useRouter } from 'next/navigation'

export default function NuevaContrasenaPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (password.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return }
    if (password !== confirm) { setError('Las contraseñas no coinciden.'); return }
    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password })
    if (error) { setError('Hubo un error. Intentá de nuevo.'); setLoading(false) }
    else router.push('/dashboard')
  }

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl border border-stone-200 p-8 w-full max-w-sm">
        <h1 className="text-xl font-semibold mb-1">Nueva contraseña</h1>
        <p className="text-sm text-stone-500 mb-6">Elegí una contraseña segura de al menos 8 caracteres.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-stone-500 mb-1">Nueva contraseña</label>
            <input type="password" className="w-full px-4 py-2.5 border border-stone-200 rounded-lg text-sm"
              placeholder="Mínimo 8 caracteres" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Confirmá la contraseña</label>
            <input type="password" className="w-full px-4 py-2.5 border border-stone-200 rounded-lg text-sm"
              placeholder="Repetí tu contraseña" value={confirm} onChange={e => setConfirm(e.target.value)} required />
          </div>
          {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2.5 rounded-lg">{error}</div>}
          <button type="submit" disabled={loading}
            className="w-full py-3 bg-emerald-600 text-white rounded-xl font-medium hover:bg-emerald-700 transition disabled:opacity-50">
            {loading ? 'Guardando...' : 'Guardar contraseña'}
          </button>
        </form>
      </div>
    </div>
  )
}
