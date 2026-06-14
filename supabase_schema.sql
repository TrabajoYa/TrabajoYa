'use client'
import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import Link from 'next/link'

export default function RecuperarPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/nueva-contrasena`,
    })
    setSent(true)
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl border border-stone-200 p-8 w-full max-w-sm">
        <Link href="/login" className="text-stone-400 text-sm flex items-center gap-1 mb-6 hover:text-stone-600">
          ← Volver al login
        </Link>
        {!sent ? (
          <>
            <h1 className="text-xl font-semibold mb-1">Recuperar contraseña</h1>
            <p className="text-sm text-stone-500 mb-6">Ingresá tu email y te enviamos un enlace para resetear tu contraseña.</p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="email"
                className="w-full px-4 py-2.5 border border-stone-200 rounded-lg text-sm"
                placeholder="tu@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-emerald-600 text-white rounded-xl font-medium hover:bg-emerald-700 transition disabled:opacity-50"
              >
                {loading ? 'Enviando...' : 'Enviar enlace de recuperación'}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center py-4">
            <div className="text-4xl mb-3">📬</div>
            <h2 className="font-semibold text-stone-800 mb-2">Revisá tu email</h2>
            <p className="text-sm text-stone-500">
              Si existe una cuenta con <strong>{email}</strong>, recibirás un enlace para crear una nueva contraseña.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
