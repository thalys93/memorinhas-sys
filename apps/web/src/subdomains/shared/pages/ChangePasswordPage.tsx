import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/theme-toggle';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ChangePasswordForm } from '@/subdomains/shared/components/ChangePasswordForm';
import { useAuthStore } from '@/store/use-auth-store';
import { panelConfig, signInToPanel, type PanelId } from '@/lib/panel-session';
import { resolveApiErrorMessage } from '@/lib/api-error';
import type { LoginResponse } from '@/types/api';

export function ChangePasswordPage({ panel }: { panel: PanelId }) {
  const config = panelConfig[panel];
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [error, setError] = useState('');
  const [requiresFirstAccess] = useState(() =>
    Boolean(user?.mustChangePassword),
  );

  if (!token || !user) {
    return <Navigate to={config.loginPath} replace />;
  }

  if (!requiresFirstAccess) {
    return <Navigate to={config.homePath} replace />;
  }

  const handleSuccess = async (session: LoginResponse) => {
    setError('');
    try {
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
    }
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
              <ShieldCheck size={26} className="text-primary" />
            </div>
          </div>
          <CardTitle className="text-card-title">Defina sua nova senha</CardTitle>
          <CardDescription className="text-body">
            {user.name ? `${user.name}, ` : ''}este é seu primeiro acesso ao{' '}
            {config.label}. Por segurança, substitua a senha temporária antes
            de continuar.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <ChangePasswordForm
            requireCurrent={false}
            submitLabel="Definir senha e acessar"
            onSuccess={handleSuccess}
          />
          {error ? (
            <p className="text-sm text-destructive text-center mt-4">{error}</p>
          ) : null}
        </CardContent>

        <CardFooter className="justify-center">
          <button
            type="button"
            onClick={() => {
              logout();
              navigate(config.loginPath, { replace: true });
            }}
            className="text-muted-foreground text-sm hover:text-foreground transition-colors"
          >
            Sair e entrar com outra conta
          </button>
        </CardFooter>
      </Card>
    </div>
  );
}

export function ShopkeeperChangePasswordPage() {
  return <ChangePasswordPage panel="lojista" />;
}

export function AdminChangePasswordPage() {
  return <ChangePasswordPage panel="admin" />;
}
