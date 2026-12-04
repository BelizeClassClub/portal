import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { ArrowLeft, Building2, MailCheck } from 'lucide-react'
import { supabase } from '@/shared/lib/supabase'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { useAuth } from './auth-context'

const CODE_LENGTH = 6

function redirectUrl(): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}`
}

export function LoginPage() {
  const { session } = useAuth()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (session) return <Navigate to="/pautas" replace />

  async function requestCode(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: redirectUrl() },
    })
    setBusy(false)
    if (otpError?.status === 429) {
      setError('Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.')
      return
    }
    // Unknown or disabled e-mails get the same screen, so the form does not reveal who is registered.
    setStep('code')
  }

  async function verifyCode(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    const { error: verifyError } = await supabase.auth.verifyOtp({ email: email.trim(), token: code, type: 'email' })
    setBusy(false)
    if (verifyError) setError('Código inválido ou expirado. Confira o e-mail ou peça um novo código.')
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <div className="mx-auto mb-2 flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Building2 className="size-5" />
          </div>
          <CardTitle className="text-lg">Condomínio Belize Class Club</CardTitle>
          <CardDescription>Portal exclusivo para moradores</CardDescription>
        </CardHeader>
        <CardContent>
          {step === 'email' ? (
            <form onSubmit={requestCode}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="email">E-mail cadastrado</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    autoFocus
                  />
                  <FieldDescription>Enviaremos um código de acesso. Não é preciso senha.</FieldDescription>
                </Field>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" size="lg" disabled={busy}>
                  {busy ? 'Enviando...' : 'Receber código'}
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  O cadastro é feito pela administração do condomínio.
                </p>
              </FieldGroup>
            </form>
          ) : (
            <form onSubmit={verifyCode}>
              <FieldGroup>
                <div className="flex flex-col items-center gap-2 text-center">
                  <MailCheck className="size-9 text-emerald-600" />
                  <p className="text-sm text-muted-foreground">
                    Se <strong className="text-foreground">{email}</strong> estiver cadastrado, você vai receber um
                    e-mail com o código. Também é possível entrar pelo link do e-mail, neste mesmo navegador.
                  </p>
                </div>
                <Field>
                  <FieldLabel htmlFor="code">Código de acesso</FieldLabel>
                  <Input
                    id="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH))}
                    className="text-center text-lg tracking-[0.5em]"
                    autoFocus
                    required
                  />
                </Field>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" size="lg" disabled={busy || code.length !== CODE_LENGTH}>
                  {busy ? 'Verificando...' : 'Entrar'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStep('email')
                    setCode('')
                    setError(null)
                  }}
                >
                  <ArrowLeft />
                  Usar outro e-mail
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  Não recebeu? Confira o spam e confirme com a administração se seu e-mail está cadastrado.
                </p>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
