import { useState } from 'react';
import { Lock, Mail, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { authService } from '@/services/auth.service';
import { signInToPanel } from '@/lib/panel-session';
import { resolveApiErrorMessage } from '@/lib/api-error';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token, userData } = await authService.login(email, password);
      const result = await signInToPanel('admin', token, userData);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      navigate(result.mustChangePassword ? '/admin/trocar-senha' : '/admin');
    } catch (err) {
      setError(resolveApiErrorMessage(err, 'Email ou senha incorretos.'));
    } finally {
      setLoading(false);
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
            <div className="w-16 h-16 rounded-lg bg-primary/10 flex items-center justify-center">
              <Shield size={32} className="text-primary" />
            </div>
          </div>
          <CardTitle className="text-card-title">Admin Memorinhas</CardTitle>
          <CardDescription className="text-body">
            Gestão da plataforma — loja, usuários e papéis.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-email">E-mail</Label>
              <Input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@memorinhas.com.br"
                icon={<Mail size={16} />}
                required
                className="mt-2"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-password">Senha</Label>
              <Input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Sua senha"
                icon={<Lock size={16} />}
                required
                className="mt-2"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => navigate('/admin/recuperar-senha')}
                className="text-sm text-primary hover:underline"
              >
                Esqueci minha senha
              </button>
            </div>
            {error && <p className="text-sm text-destructive text-center">{error}</p>}
            <Button className="w-full" size="lg" type="submit" isLoading={loading}>
              {loading ? 'Entrando...' : 'Acessar plataforma'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="justify-center">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-muted-foreground text-body hover:text-foreground transition-colors flex items-center gap-2"
          >
            <Logo size={20} /> Voltar ao site
          </button>
        </CardFooter>
      </Card>
    </div>
  );
}
