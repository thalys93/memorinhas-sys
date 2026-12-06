import { useState } from 'react';
import { Lock, Mail } from 'lucide-react';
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

export function ShopkeeperLoginPage() {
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
      const result = await signInToPanel('lojista', token, userData);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      navigate(
        result.mustChangePassword ? '/lojista/trocar-senha' : '/lojista',
      );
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
            <Logo size={60} />
          </div>
          <CardTitle className="text-card-title">Painel do Lojista</CardTitle>
          <CardDescription className="text-body">Gerencie sua loja Memorinhas.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                icon={<Mail size={16} />}
                required
                className="mt-2"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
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
                onClick={() => navigate('/lojista/recuperar-senha')}
                className="text-sm text-primary hover:underline"
              >
                Esqueci minha senha
              </button>
            </div>
            {error && <p className="text-sm text-destructive text-center">{error}</p>}
            <Button className="w-full" size="lg" type="submit" isLoading={loading}>
              {loading ? 'Entrando...' : 'Acessar painel'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="justify-center">
          <button
            type="button"
            onClick={() => {
              navigate('/');
              window.scrollTo(0, 0);
            }}
            className="text-muted-foreground text-sm hover:text-foreground transition-colors"
          >
            Voltar para a loja
          </button>
        </CardFooter>
      </Card>
    </div>
  );
}
