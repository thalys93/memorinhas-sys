import * as fs from 'fs';
import * as path from 'path';

/**
 * Resolve o caminho de um template .hbs tanto em desenvolvimento
 * (`src/mail/templates`) quanto no build (`dist/mail/templates`).
 */
export function resolveMailTemplatePath(templateName: string): string {
  const candidates = [
    path.join(__dirname, 'templates', templateName),
    path.join(process.cwd(), 'src', 'mail', 'templates', templateName),
    path.join(process.cwd(), 'dist', 'mail', 'templates', templateName),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return '';
}

export function readMailTemplate(templateName: string): string {
  const templatePath = resolveMailTemplatePath(templateName);
  return templatePath ? fs.readFileSync(templatePath, 'utf8') : '';
}
