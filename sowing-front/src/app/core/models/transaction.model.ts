export interface Transaction {
  id: string;
  descricao: string;
  valor: number;
  data_transacao: string;
  tipo: 'RECEITA' | 'DESPESA' | 'TRANSFERENCIA';
  status: 'PENDENTE' | 'EFETIVADA';
  numero_parcela?: number | null;  
  categoria: string; 
  usuario: string;
}