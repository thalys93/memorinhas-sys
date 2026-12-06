import { useState } from 'react';
import { Plus, Pencil, Trash2, Tag, Power } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  useProductTypes,
  useCreateProductType,
  useUpdateProductType,
  useDeleteProductType,
} from '@/hooks/queries';
import { toast } from '@/lib/toast';
import type { ProductTypeEntity } from '@/types/api';
import { Shimmer } from '@shimmer-from-structure/react';
import { useQueryClient } from '@tanstack/react-query';

export function ProductTypesPage() {
  const { data, isLoading } = useProductTypes();
  const createType = useCreateProductType();
  const updateType = useUpdateProductType();
  const deleteType = useDeleteProductType();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [isCustomizable, setIsCustomizable] = useState(false);
  const [editing, setEditing] = useState<ProductTypeEntity | null>(null);

  const handleCreate = async () => {
    if (!name.trim()) return;
    await createType.mutateAsync({
      name: name.trim(),
      isCustomizable,
    });
    toast(`Tipo "${name.trim()}" criado`);
    setName('');
    setIsCustomizable(false);
  };

  const handleUpdate = async () => {
    if (!editing) return;
    await updateType.mutateAsync({
      id: editing.id,
      payload: {
        name: editing.name,
        isCustomizable: editing.isCustomizable,
      },
    });
    toast('Tipo atualizado');
    setEditing(null);
  };

  const handleToggleActive = async (type: ProductTypeEntity) => {
    const newActive = !type.active;

    // Update otimista
    queryClient.setQueryData(['product-types', 1], (old: any) => {
      if (!old) return old;
      return {
        ...old,
        items: old.items.map((item: ProductTypeEntity) =>
          item.id === type.id ? { ...item, active: newActive } : item
        ),
      };
    });

    try {
      await updateType.mutateAsync({
        id: type.id,
        payload: { active: newActive },
      });
      toast(type.active ? 'Tipo desativado' : 'Tipo ativado');
    } catch (error) {
      // Reverter em caso de erro
      queryClient.invalidateQueries({ queryKey: ['product-types'] });
      toast('Erro ao atualizar status');
    }
  }; 

  return (
    <Shimmer loading={isLoading}>
      <div className="space-y-8">
        <div>
          <h1 className="text-section-title mb-1">Tipos de produto</h1>
          <p className="text-muted-foreground text-sm">
            Catálogo global usado pelas lojas ao cadastrar produtos.
          </p>
        </div>

        <Card className="p-6 rounded-2xl space-y-4">
          <h2 className="font-medium text-sm text-muted-foreground">Novo tipo</h2>
          <div className="flex flex-col sm:flex-row gap-4 sm:items-end">
            <div className="space-y-2 grow max-w-xs">
              <Label>Nome</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Kit"
                className="rounded mt-2"
                icon={<Tag size={16} />}
              />
            </div>
            <label className="flex items-center gap-2 h-10 cursor-pointer">
              <input
                type="checkbox"
                checked={isCustomizable}
                onChange={(e) => setIsCustomizable(e.target.checked)}
                className="rounded border-input"
              />
              <span className="text-sm text-muted-foreground">Customizável</span>
            </label>
            <Button onClick={handleCreate} className="rounded-xl" isLoading={createType.isPending}>
              {createType.isPending ? "Criando..." : <><Plus size={16} className="mr-2" /> Criar</>}
            </Button>
          </div>
        </Card>

        <Card className="rounded-2xl overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-muted/50 border-b">
              <tr>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                  Nome
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                  Customizável
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                  Status
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground text-right">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(data?.items ?? []).map((type) => (
                <tr key={type.id} className="hover:bg-muted/20">
                  <td className="px-6 py-4 font-medium">{type.name}</td>
                  <td className="px-6 py-4">
                    {type.isCustomizable ? 'Sim' : 'Não'}
                  </td>
                  <td className="px-6 py-4">
                    <Switch
                      checked={type.active}
                      onCheckedChange={() => handleToggleActive(type)}
                      disabled={updateType.isPending}                                            
                    />
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setEditing({ ...type })}
                    >
                      <Pencil size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      disabled={!type.active || deleteType.isPending}
                      onClick={() => deleteType.mutate(type.id)}
                      isLoading={deleteType.isPending}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        {editing ? (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
            <Card className="w-full max-w-md p-6 rounded-2xl space-y-4">
              <h3 className="text-xl font-semibold tracking-tight">Editar tipo</h3>
              <div className="space-y-2">
                <Label>Nome</Label>
                <Input
                  value={editing.name}
                  onChange={(e) =>
                    setEditing({ ...editing, name: e.target.value })
                  }
                  className="rounded mt-2"
                  icon={<Tag size={16} />}
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isCustomizable}
                  onChange={(e) =>
                    setEditing({ ...editing, isCustomizable: e.target.checked })
                  }
                  className="rounded border-input"
                />
                <span className="text-sm text-muted-foreground">Customizável</span>
              </label>
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => setEditing(null)}
                  className="rounded-xl"
                >
                  Cancelar
                </Button>
                <Button onClick={handleUpdate} className="rounded-xl" isLoading={updateType.isPending}>
                  {updateType.isPending ? "Salvando..." : "Salvar"}
                </Button>
              </div>
            </Card>
          </div>
        ) : null}
      </div>
    </Shimmer>
  );
}
