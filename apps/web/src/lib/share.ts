import { env } from '@/constants/env';
import { toast } from '@/lib/toast';

export function productShareUrl(id: string): string {
  return `${env.apiUrl.replace(/\/+$/, '')}/p/${id}`;
}

export async function shareProduct(options: {
  title: string;
  text?: string;
  url: string;
}): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share(options);
      return true;
    } catch (error) {
      if ((error as DOMException)?.name === 'AbortError') return false;
    }
  }

  try {
    await navigator.clipboard.writeText(options.url);
    toast('Link copiado!');
    return true;
  } catch {
    toast('Não foi possível copiar o link.');
    return false;
  }
}
