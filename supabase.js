import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(request) {
  try {
    const { worker, url } = await request.json()

    await resend.emails.send({
      from: 'TrabajoYa <noreply@trabajoya.uy>',
      to: worker.email,
      subject: '🎉 Tu perfil fue aprobado — TrabajoYa',
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #059669;">¡Tu perfil está publicado!</h2>
          <p style="color: #78716c;">Hola ${worker.nombre}, revisamos tu perfil y ya está visible para todos en TrabajoYa.</p>
          
          <a href="${url}" style="display: inline-block; background: #059669; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500; margin: 16px 0;">
            Ver mi perfil
          </a>
          
          <p style="font-size: 14px; color: #78716c; margin-top: 20px;">
            Podés gestionar tu disponibilidad y ver tus mensajes desde tu <a href="${process.env.NEXT_PUBLIC_SITE_URL}/dashboard" style="color: #059669;">panel de control</a>.
          </p>
        </div>
      `,
    })

    return Response.json({ ok: true })
  } catch (error) {
    console.error('Email error:', error)
    return Response.json({ error: 'Error enviando email' }, { status: 500 })
  }
}
