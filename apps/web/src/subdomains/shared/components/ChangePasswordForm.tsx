import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/use-auth-store';
import { toAuthUser } from '@/lib/auth-utils';
import { isValidPassword, PASSWORD_REQUIREMENTS } from '@/lib/password';
import { resolveApiErrorMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import type { LoginResponse } from '@/types/api';

interface ChangePasswordFormProps {
  requireCurrent?: boolean;
  submitLabel?: string;
  onSuccess?: (session: LoginResponse) => void;
  className?: string;
}

export function ChangePasswordForm({
  requireCurrent = true,
  submitLabel = 'Alterar senha',
  onSuccess,
  className,
}: ChangePasswordFormProps) {
  const queryClient = useQueryClient();
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (requireCurrent && !currentPassword) {
      setError('Informe a senha atual.');
      return;
    }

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
      const session = await authService.changePassword({
        currentPassword: requireCurrent ? currentPassword : undefined,
        password,
      });

      useAuthStore
        .getState()
        .setSession(session.token, toAuthUser(session.userData));
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });

      setCurrentPassword('');
      setPassword('');
      setConfirmation('');
      toast('Senha alterada com sucesso');
      onSuccess?.(session);
    } catch (err) {
      setError(resolveApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cn('space-y-4', className)}
      autoComplete="off"
    >
      {requireCurrent ? (
        <div className="space-y-2">
          <Label htmlFor="current-password">Senha atual</Label>
          <Input
            id="current-password"
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            placeholder="Sua senha atual"
            icon={<Lock size={16} />}
            autoComplete="current-password"
            required
            className="mt-2"
          />
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="new-password">Nova senha</Label>
        <Input
          id="new-password"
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
        <Label htmlFor="confirm-password">Confirmar nova senha</Label>
        <Input
          id="confirm-password"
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

      <Button type="submit" className="w-full" size="lg" isLoading={loading}>
        {loading ? 'Salvando...' : submitLabel}
      </Button>
    </form>
  );
}
