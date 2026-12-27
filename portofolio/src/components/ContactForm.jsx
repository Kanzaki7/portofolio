import { useState } from 'react'
import { profile } from '../content.js'

const env = import.meta.env

/** Même service EmailJS et mêmes variables qu'avant, appelés sans bibliothèque. */
async function send({ name, email, message, subject }) {
  const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: env.VITE_APP_EMAILJS_SERVICE_ID,
      template_id: env.VITE_APP_EMAILJS_TEMPLATE_ID,
      user_id: env.VITE_APP_EMAILJS_PUBLIC_KEY,
      template_params: {
        from_name: name, to_name: 'Emrah', from_email: email, email, to_email: 'emrah.oztek97@gmail.com', subject, message,
      },
    }),
  })
  if (!response.ok) throw new Error(`EmailJS ${response.status}`)
}

export default function ContactForm({ t }) {
  const [status, setStatus] = useState('idle')
  const f = t.form

  async function submit(e) {
    e.preventDefault()
    const form = e.currentTarget
    setStatus('sending')
    try {
      await send({ ...Object.fromEntries(new FormData(form)), subject: f.subject })
      form.reset()
      setStatus('sent')
    } catch (error) {
      console.error(error)
      setStatus('error')
    }
  }

  return (
    <form className="contact" onSubmit={submit}>
      <label>{f.name}<input name="name" autoComplete="name" required /></label>
      <label>{f.email}<input name="email" type="email" autoComplete="email" required /></label>
      <label>{f.message}<textarea name="message" rows={5} required /></label>
      <button type="submit" disabled={status === 'sending'}>{status === 'sending' ? f.sending : f.send}</button>
      <p role="status" className={`contact-status is-${status}`}>
        {status === 'sent' && f.sent}
        {status === 'error' && <>{f.error} <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>.</>}
      </p>
    </form>
  )
}
