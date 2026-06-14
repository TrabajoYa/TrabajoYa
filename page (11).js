import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(request) {
  try {
    const { worker, nombre, email, mensaje } = await request.json()

    await resend.emails.send({
      from: 'TrabajoYa <noreply@trabajoya.uy>',
      to: worker.email,
      subject: `📩 Nuevo contacto de ${nombre} — TrabajoYa`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #059669; margin-bottom: 4px;">¡Tenés un nuevo mensaje!</h2>
          <p style="color: #78716c; margin-bottom: 24px;">Alguien te contactó a través de TrabajoYa.</p>
          
          <div style="background: #f5f5f4; border-radius: 12px; padding: 20px; margin-bottom: 20px;">
            <p style="margin: 0 0 4px; font-weight: 500;">${nombre}</p>
            <a href="mailto:${email}" style="color: #059669; font-size: 14px;">${email}</a>
            <hr style="border: none; border-top: 1px solid #e7e5e4; margin: 12px 0;">
            <p style="margin: 0; color: #44403c; line-height: 1.6;">${mensaje}</p>
          </div>
          
          <a href="mailto:${email}" style="display: inline-block; background: #059669; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500;">
            Responder
          </a>
          
          <p style="margin-top: 24px; font-size: 12px; color: #a8a29e;">
            Este mensaje fue enviado a través de tu perfil en TrabajoYa.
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
