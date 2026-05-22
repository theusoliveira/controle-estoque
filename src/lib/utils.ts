import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, isAfter, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatarMoeda(valor: string | number | null | undefined): string {
  if (valor === null || valor === undefined || valor === '') return '—';
  const num = typeof valor === 'string' ? parseFloat(valor) : valor;
  if (isNaN(num)) return '—';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(num);
}

export function formatarData(data: Date | string | null | undefined): string {
  if (!data) return '—';
  try {
    const d = typeof data === 'string' ? new Date(data) : data;
    return format(d, 'dd/MM/yyyy', { locale: ptBR });
  } catch {
    return '—';
  }
}

export function formatarDataHora(data: Date | string | null | undefined): string {
  if (!data) return '—';
  try {
    const d = typeof data === 'string' ? new Date(data) : data;
    return format(d, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  } catch {
    return '—';
  }
}

export function validadeProxima(validade: Date | string | null | undefined, diasAviso = 30): boolean {
  if (!validade) return false;
  const d = typeof validade === 'string' ? new Date(validade) : validade;
  const limite = addDays(new Date(), diasAviso);
  return !isAfter(d, limite);
}

export function estoqueBaixo(quantidade: number, quantidadeMinima: number | null | undefined): boolean {
  if (quantidadeMinima === null || quantidadeMinima === undefined) return false;
  return quantidade <= quantidadeMinima;
}
