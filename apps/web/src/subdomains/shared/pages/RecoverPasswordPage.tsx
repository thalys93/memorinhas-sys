import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, Mail } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { OtpInput } from '@/components/ui/otp-input';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { authService } from '@/services/auth.service';
import { panelConfig, signInToPanel, type PanelId } from '@/lib/panel-session';
import { isValidPassword, PASSWORD_REQUIREMENTS } from '@/lib/password';
import { resolveApiErrorMessage } from '@/lib/api-error';

type Step = 1 | 2 | 3;

export function RecoverPasswordPage({ panel }: { panel: PanelId }) {
  const config = panelConfig[panel];
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timeout = window.setTimeout(
      () => setResendCooldown((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => window.clearTimeout(timeout);
  }, [resendCooldown]);

  const requestCode = async () => {
    setError('');
    setLoading(true);
    try {
      await authService.forgotPassword(email.trim());
      setInfo(
        'Se este e-mail estiver cadastrado, enviaremos um código de 6 dígitos.',
      );
      setCode('');
      setStep(2);
      setResendCooldown(30);
    } catch (err) {
      setError(resolveApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    await requestCode();
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    await requestCode();
  };

  const handleCodeSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (code.replace(/\D/g, '').length !== 6) {
      setError('Informe os 6 dígitos do código.');
      return;
    }

    setLoading(true);
    try {
      await authService.verifyResetCode(email.trim(), code);
      setInfo('');
      setStep(3);
    } catch (err) {
      setError(resolveApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!isValidPassword(password)) {
      setError(PASSWORD_REQUIREMENTS);
      return;
    }

    if (password !== confirmation) {
      setError('A confirmação não confere com a nova senha.');
      return;
    }

    setLoading(true);
    try {
      const session = await authService.resetPassword(
        email.trim(),
        code,
        password,
      );
      const result = await signInToPanel(
        panel,
        session.token,
        session.userData,
      );

      if (!result.ok) {
        setError(result.error);
        return;
      }

      navigate(config.homePath, { replace: true });
    } catch (err) {
      setError(resolveApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const titles: Record<Step, string> = {
    1: 'Recuperar senha',
    2: 'Digite o código',
    3: 'Criar nova senha',
  };

  const descriptions: Record<Step, string> = {
    1: `Informe o e-mail da sua conta para receber um código de verificação.`,
    2: `Enviamos um código de 6 dígitos para ${email}.`,
    3: 'Defina a nova senha que você usará para acessar o painel.',
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6 relative">
      <div className="absolute top-6 right-6">
        <ThemeToggle variant="outline" scope="panel" />
      </div>
      <Card className="max-w-md w-full p-2">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center mb-2">
            <Logo size={60} />
          </div>
          <div className="flex justify-center">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
              <KeyRound size={26} className="text-primary" />
            </div>
          </div>
          <CardTitle className="text-card-title">{titles[step]}</CardTitle>
          <CardDescription className="text-body">
            {descriptions[step]}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {step === 1 ? (
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="recover-email">E-mail</Label>
                <Input
                  id="recover-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="seu@email.com"
                  icon={<Mail size={16} />}
                  required
                  autoFocus
                  className="mt-2"
                />
              </div>
              {error ? (
                <p className="text-sm text-destructive text-center">{error}</p>
              ) : null}
              <Button
                type="submit"
                className="w-full"
                size="lg"
                isLoading={loading}
              >
                {loading ? 'Enviando...' : 'Enviar código'}
              </Button>
            </form>
          ) : null}

          {step === 2 ? (
            <form onSubmit={handleCodeSubmit} className="space-y-4">
              <OtpInput
                value={code}
                onChange={setCode}
                disabled={loading}
                autoFocus
              />
              {info ? (
                <p className="text-xs text-muted-foreground text-center">
                  {info}
                </p>
              ) : null}
              {error ? (
                <p className="text-sm text-destructive text-center">{error}</p>
              ) : null}
              <Button
                type="submit"
                className="w-full"
                size="lg"
                isLoading={loading}
                disabled={code.replace(/\D/g, '').length !== 6}
              >
                {loading ? 'Validando...' : 'Validar código'}
              </Button>
              <div className="flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setCode('');
                    setError('');
                    setInfo('');
                  }}
                  className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                >
                  <ArrowLeft size={14} /> Usar outro e-mail
                </button>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendCooldown > 0 || loading}
                  className="text-primary disabled:text-muted-foreground disabled:cursor-not-allowed hover:underline transition-colors"
                >
                  {resendCooldown > 0
                    ? `Reenviar em ${resendCooldown}s`
                    : 'Reenviar código'}
                </button>
              </div>
            </form>
          ) : null}

          {step === 3 ? (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="recover-password">Nova senha</Label>
                <Input
                  id="recover-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Nova senha"
                  icon={<Lock size={16} />}
                  autoComplete="new-password"
                  required
                  className="mt-2"
                />
                <p className="text-xs text-muted-foreground pl-1">
                  {PASSWORD_REQUIREMENTS}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="recover-confirmation">
                  Confirmar nova senha
                </Label>
                <Input
                  id="recover-confirmation"
                  type="password"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  placeholder="Repita a nova senha"
                  icon={<Lock size={16} />}
                  autoComplete="new-password"
                  required
                  className="mt-2"
                />
              </div>
              {error ? (
                <p className="text-sm text-destructive text-center">{error}</p>
              ) : null}
              <Button
                type="submit"
                className="w-full"
                size="lg"
                isLoading={loading}
              >
                {loading ? 'Salvando...' : 'Definir senha e acessar'}
              </Button>
            </form>
          ) : null}
        </CardContent>

        <CardFooter className="justify-center">
          <button
            type="button"
            onClick={() => navigate(config.loginPath)}
            className="text-muted-foreground text-sm hover:text-foreground transition-colors"
          >
            Voltar para o login
          </button>
        </CardFooter>
      </Card>
    </div>
  );
}

export function ShopkeeperRecoverPasswordPage() {
  return <RecoverPasswordPage panel="lojista" />;
}

export function AdminRecoverPasswordPage() {
  return <RecoverPasswordPage panel="admin" />;
}
