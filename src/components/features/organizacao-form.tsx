'use client';

import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schemaOrganizacao, type OrganizacaoFormData } from '@/lib/validations';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import type { Organizacao } from '@/lib/db/schema';

const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

interface OrganizacaoFormProps {
  organizacao?: Organizacao;
  onSubmit: (data: OrganizacaoFormData) => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
}

export function OrganizacaoForm({ organizacao, onSubmit, onCancel, loading }: OrganizacaoFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<OrganizacaoFormData>({
    resolver: zodResolver(schemaOrganizacao) as Resolver<OrganizacaoFormData>,
    defaultValues: organizacao
      ? {
          nome: organizacao.nome,
          tipoDocumento: organizacao.tipoDocumento ?? undefined,
          documento: organizacao.documento ?? '',
          telefone: organizacao.telefone ?? '',
          cep: organizacao.cep ?? '',
          logradouro: organizacao.logradouro ?? '',
          numero: organizacao.numero ?? '',
          complemento: organizacao.complemento ?? '',
          bairro: organizacao.bairro ?? '',
          cidade: organizacao.cidade ?? '',
          uf: organizacao.uf ?? '',
          responsavelNome: organizacao.responsavelNome ?? '',
          responsavelEmail: organizacao.responsavelEmail ?? '',
          responsavelTelefone: organizacao.responsavelTelefone ?? '',
          observacoes: organizacao.observacoes ?? '',
        }
      : {},
  });

  const tipoDocumento = watch('tipoDocumento');

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div>
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Informações Básicas
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="col-span-1 sm:col-span-2">
            <Input
              label="Nome da organização"
              required
              error={errors.nome?.message}
              {...register('nome')}
              placeholder="Ex: Mercado Central"
              autoFocus
            />
          </div>
          <Select
            label="Tipo de documento"
            options={[
              { value: 'cnpj', label: 'CNPJ' },
              { value: 'cpf', label: 'CPF' },
            ]}
            placeholder="Selecionar..."
            error={errors.tipoDocumento?.message}
            {...register('tipoDocumento')}
          />
          <Input
            label={tipoDocumento === 'cpf' ? 'CPF' : 'CNPJ'}
            error={errors.documento?.message}
            {...register('documento')}
            placeholder={tipoDocumento === 'cpf' ? '000.000.000-00' : '00.000.000/0000-00'}
          />
          <Input label="Telefone" error={errors.telefone?.message} {...register('telefone')} placeholder="(00) 00000-0000" />
        </div>
      </div>

      <div>
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Endereço</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="CEP" error={errors.cep?.message} {...register('cep')} placeholder="00000-000" />
          <Select
            label="UF"
            options={UFS.map((uf) => ({ value: uf, label: uf }))}
            placeholder="Selecionar..."
            error={errors.uf?.message}
            {...register('uf')}
          />
          <div className="col-span-1 sm:col-span-2">
            <Input label="Logradouro" error={errors.logradouro?.message} {...register('logradouro')} placeholder="Rua, avenida..." />
          </div>
          <Input label="Número" error={errors.numero?.message} {...register('numero')} />
          <Input label="Complemento" error={errors.complemento?.message} {...register('complemento')} placeholder="Sala, bloco..." />
          <Input label="Bairro" error={errors.bairro?.message} {...register('bairro')} />
          <Input label="Cidade" error={errors.cidade?.message} {...register('cidade')} />
        </div>
      </div>

      <div>
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Responsável pela organização
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Nome"
            error={errors.responsavelNome?.message}
            {...register('responsavelNome')}
            placeholder="Nome completo"
          />
          <Input
            label="Telefone"
            error={errors.responsavelTelefone?.message}
            {...register('responsavelTelefone')}
            placeholder="(00) 00000-0000"
          />
          <div className="col-span-1 sm:col-span-2">
            <Input
              label="E-mail"
              type="email"
              error={errors.responsavelEmail?.message}
              {...register('responsavelEmail')}
              placeholder="responsavel@empresa.com"
            />
          </div>
        </div>
      </div>

      <div>
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Observações</h4>
        <Textarea error={errors.observacoes?.message} {...register('observacoes')} placeholder="Notas internas sobre essa organização..." rows={3} />
      </div>

      <div className="flex gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
          Cancelar
        </Button>
        <Button type="submit" loading={loading} className="flex-1">
          {organizacao ? 'Salvar alterações' : 'Criar organização'}
        </Button>
      </div>
    </form>
  );
}
