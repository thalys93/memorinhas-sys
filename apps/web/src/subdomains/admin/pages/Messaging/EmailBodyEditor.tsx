import { useEffect, useRef, useState } from 'react';
import { Node as TiptapNode, Extension } from '@tiptap/core';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import {
  Bold,
  Code2,
  Eraser,
  Eye,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Undo2,
} from 'lucide-react';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { EmailTemplateVariable } from '@/types/api';

type EditorMode = 'visual' | 'html';

type EmailBodyEditorProps = {
  value: string;
  onChange: (html: string) => void;
  variables?: EmailTemplateVariable[];
  disabled?: boolean;
};

/**
 * Preserva tabelas e outros blocos complexos do email como conteúdo intacto.
 * Sem isso o editor visual descartaria o HTML das tabelas de itens/totais.
 */
const RawHtmlBlock = TiptapNode.create({
  name: 'rawHtmlBlock',
  group: 'block',
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      html: {
        default: '',
        parseHTML: (element) => element.outerHTML,
        renderHTML: () => ({}),
      },
    };
  },
  parseHTML() {
    return [{ tag: 'table' }];
  },
  renderHTML({ node }) {
    if (typeof document === 'undefined') {
      return ['div', {}];
    }
    const template = document.createElement('template');
    template.innerHTML = String(node.attrs.html ?? '');
    return template.content.firstElementChild ?? ['div', {}];
  },
});

/**
 * Mantém os estilos inline existentes (os emails dependem deles).
 */
const PreserveInlineStyles = Extension.create({
  name: 'preserveInlineStyles',
  addGlobalAttributes() {
    return [
      {
        types: [
          'paragraph',
          'heading',
          'bulletList',
          'orderedList',
          'listItem',
          'blockquote',
        ],
        attributes: {
          style: {
            default: null,
            parseHTML: (element) => element.getAttribute('style'),
            renderHTML: (attributes) =>
              attributes.style ? { style: attributes.style } : {},
          },
        },
      },
    ];
  },
});

/**
 * Realça as variáveis {{assim}} sem alterar o HTML salvo.
 */
const VariableHighlight = Extension.create({
  name: 'variableHighlight',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('emailVariables'),
        props: {
          decorations(state) {
            const decorations: Decoration[] = [];

            state.doc.descendants((node, pos) => {
              if (!node.isText || !node.text) return;
              const regex = /{{[^{}]+}}/g;
              let match: RegExpExecArray | null;

              while ((match = regex.exec(node.text)) !== null) {
                decorations.push(
                  Decoration.inline(
                    pos + match.index,
                    pos + match.index + match[0].length,
                    { class: 'email-var-token' },
                  ),
                );
              }
            });

            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});

function ToolbarButton({
  active,
  disabled,
  onClick,
  children,
  label,
}: {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50',
        active && 'bg-muted text-foreground',
      )}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <span className="mx-1 h-5 w-px bg-border" />;
}

export function EmailBodyEditor({
  value,
  onChange,
  variables = [],
  disabled,
}: EmailBodyEditorProps) {
  const [mode, setMode] = useState<EditorMode>('visual');
  const onChangeRef = useRef(onChange);
  const htmlRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: false,
        code: false,
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
      }),
      PreserveInlineStyles,
      RawHtmlBlock,
      VariableHighlight,
    ],
    content: value || '',
    editable: !disabled,
    onUpdate: ({ editor: current }) => {
      const html = current.isEmpty ? '' : current.getHTML();
      onChangeRef.current(html);
    },
    editorProps: {
      attributes: {
        class: 'email-editor-content',
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled, false);
  }, [editor, disabled]);

  useEffect(() => {
    if (!editor) return;
    const current = editor.isEmpty ? '' : editor.getHTML();
    if ((value || '') !== current) {
      editor.commands.setContent(value || '', { emitUpdate: false });
    }
  }, [editor, value]);

  const insertVariable = (variableKey: string) => {
    const token = `{{${variableKey}}}`;

    if (mode === 'visual') {
      editor?.chain().focus().insertContent(token).run();
      return;
    }

    const textarea = htmlRef.current;
    if (!textarea) {
      onChange((value || '') + token);
      return;
    }

    const start = textarea.selectionStart ?? (value || '').length;
    const end = textarea.selectionEnd ?? (value || '').length;
    const next = (value || '').slice(0, start) + token + (value || '').slice(end);
    onChange(next);

    requestAnimationFrame(() => {
      textarea.focus();
      const caret = start + token.length;
      textarea.setSelectionRange(caret, caret);
    });
  };

  const setLink = () => {
    if (!editor) return;
    const previous = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('URL do link', previous ?? 'https://');
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  return (
    <div
      className={cn(
        'rounded border border-input bg-background overflow-hidden',
        disabled && 'opacity-70',
      )}
    >
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border/60 px-2 py-1.5 bg-muted/50">
        {mode === 'visual' ? (
          <>
            <ToolbarButton
              label="Desfazer"
              disabled={disabled}
              onClick={() => editor?.chain().focus().undo().run()}
            >
              <Undo2 size={15} />
            </ToolbarButton>
            <ToolbarButton
              label="Refazer"
              disabled={disabled}
              onClick={() => editor?.chain().focus().redo().run()}
            >
              <Redo2 size={15} />
            </ToolbarButton>
            <ToolbarDivider />
            <ToolbarButton
              label="Título grande"
              disabled={disabled}
              active={editor?.isActive('heading', { level: 1 })}
              onClick={() =>
                editor?.chain().focus().toggleHeading({ level: 1 }).run()
              }
            >
              <Heading1 size={15} />
            </ToolbarButton>
            <ToolbarButton
              label="Título médio"
              disabled={disabled}
              active={editor?.isActive('heading', { level: 2 })}
              onClick={() =>
                editor?.chain().focus().toggleHeading({ level: 2 }).run()
              }
            >
              <Heading2 size={15} />
            </ToolbarButton>
            <ToolbarButton
              label="Título pequeno"
              disabled={disabled}
              active={editor?.isActive('heading', { level: 3 })}
              onClick={() =>
                editor?.chain().focus().toggleHeading({ level: 3 }).run()
              }
            >
              <Heading3 size={15} />
            </ToolbarButton>
            <ToolbarDivider />
            <ToolbarButton
              label="Negrito"
              disabled={disabled}
              active={editor?.isActive('bold')}
              onClick={() => editor?.chain().focus().toggleBold().run()}
            >
              <Bold size={15} />
            </ToolbarButton>
            <ToolbarButton
              label="Itálico"
              disabled={disabled}
              active={editor?.isActive('italic')}
              onClick={() => editor?.chain().focus().toggleItalic().run()}
            >
              <Italic size={15} />
            </ToolbarButton>
            <ToolbarButton
              label="Riscado"
              disabled={disabled}
              active={editor?.isActive('strike')}
              onClick={() => editor?.chain().focus().toggleStrike().run()}
            >
              <Strikethrough size={15} />
            </ToolbarButton>
            <ToolbarDivider />
            <ToolbarButton
              label="Lista com marcadores"
              disabled={disabled}
              active={editor?.isActive('bulletList')}
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
            >
              <List size={15} />
            </ToolbarButton>
            <ToolbarButton
              label="Lista numerada"
              disabled={disabled}
              active={editor?.isActive('orderedList')}
              onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            >
              <ListOrdered size={15} />
            </ToolbarButton>
            <ToolbarButton
              label="Citação"
              disabled={disabled}
              active={editor?.isActive('blockquote')}
              onClick={() => editor?.chain().focus().toggleBlockquote().run()}
            >
              <Quote size={15} />
            </ToolbarButton>
            <ToolbarButton
              label="Linha divisória"
              disabled={disabled}
              onClick={() => editor?.chain().focus().setHorizontalRule().run()}
            >
              <Minus size={15} />
            </ToolbarButton>
            <ToolbarDivider />
            <ToolbarButton
              label="Link"
              disabled={disabled}
              active={editor?.isActive('link')}
              onClick={setLink}
            >
              <LinkIcon size={15} />
            </ToolbarButton>
            <ToolbarButton
              label="Limpar formatação"
              disabled={disabled}
              onClick={() =>
                editor?.chain().focus().clearNodes().unsetAllMarks().run()
              }
            >
              <Eraser size={15} />
            </ToolbarButton>
          </>
        ) : (
          <span className="px-2 text-xs text-muted-foreground">
            Editando o HTML bruto do template
          </span>
        )}

        <div className="ml-auto flex items-center gap-2">
          <Select
            value=""
            onChange={(event) => {
              if (event.target.value) insertVariable(event.target.value);
            }}
            disabled={disabled || variables.length === 0}
            className="h-8 w-44 text-xs"
            title="Inserir variável"
          >
            <option value="">Inserir variável…</option>
            {variables.map((variable) => (
              <option key={variable.key} value={variable.key}>
                {variable.label}
              </option>
            ))}
          </Select>

          <div className="flex rounded-lg border bg-background p-0.5">
            <button
              type="button"
              onClick={() => setMode('visual')}
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors',
                mode === 'visual'
                  ? 'bg-muted text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Eye size={13} /> Visual
            </button>
            <button
              type="button"
              onClick={() => setMode('html')}
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors',
                mode === 'html'
                  ? 'bg-muted text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Code2 size={13} /> HTML
            </button>
          </div>
        </div>
      </div>

      {mode === 'visual' ? (
        <EditorContent editor={editor} />
      ) : (
        <textarea
          ref={htmlRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          spellCheck={false}
          className="w-full min-h-[380px] rounded-none border-0 bg-background p-4 font-mono text-xs leading-relaxed outline-none disabled:cursor-not-allowed disabled:opacity-50"
        />
      )}

      <div className="border-t px-3 py-2 text-xs text-muted-foreground">
        {mode === 'visual' ? (
          <>
            Use os botões para formatar. Variáveis como{' '}
            <code className="rounded bg-muted px-1">{'{{cliente}}'}</code> são
            substituídas no envio; tabelas do sistema aparecem como blocos fixos
            e são preservadas.
          </>
        ) : (
          <>
            Modo avançado: mantenha <code className="rounded bg-muted px-1">{'{{variavel}}'}</code>{' '}
            e os blocos <code className="rounded bg-muted px-1">{'{{#if ...}}'}</code>.
            O layout do sistema é aplicado por cima deste conteúdo.
          </>
        )}
      </div>
    </div>
  );
}
