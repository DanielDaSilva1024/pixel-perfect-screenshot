/**
 * Cálculos de preço usados para a pré-visualização na interface e pela API simulada.
 * Em produção, o backend local repete e valida estes cálculos: o valor dele é o que conta.
 */

/** Segundos de jogo comprados com um pagamento, ao preço por hora indicado. */
export function secondsForPayment(amount: number, hourlyPrice: number): number {
  if (!(amount > 0) || !(hourlyPrice > 0)) return 0;
  return Math.round((amount / hourlyPrice) * 3600);
}

/** Valor a cobrar (Kz inteiros) por uma duração em minutos. */
export function costForMinutes(minutes: number, hourlyPrice: number): number {
  if (!(minutes > 0) || !(hourlyPrice > 0)) return 0;
  return Math.round((minutes * hourlyPrice) / 60);
}
