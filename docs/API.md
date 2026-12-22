# API do backend local

Contrato entre a interface (este projeto) e o backend local em Python + FastAPI + SQLite.
A definição em código está em `src/api/contract.ts` e os tipos em `src/types/index.ts`.

- Endereço por omissão: `http://127.0.0.1:8000` (alterável em Configurações ou com `VITE_API_BASE_URL` na compilação).
- Formato: JSON. Datas em ISO 8601. Durações em segundos. Valores em Kz inteiros.
- O backend é a única fonte de verdade do tempo: a interface só desconta os segundos passados
  entre duas respostas e volta a sincronizar a cada 2 segundos.
- Todos os cálculos (tempo por pagamento, valor por duração) têm de ser repetidos e validados no backend.

## Autenticação

`POST /api/auth/login` recebe `{ "pin": "…" }` e devolve `{ "token": "…" }`.
A interface envia `Authorization: Bearer <token>` nos pedidos seguintes e guarda o token apenas
enquanto o navegador estiver aberto. O PIN nunca é guardado na interface: deve ficar no backend,
guardado com hash. Quando a definição `confirm_pin_sensitive` está ligada, terminar, prolongar e
reduzir sessões enviam também `admin_pin`, que o backend tem de verificar.

## Endpoints

| Método | Caminho | Auth | Corpo / parâmetros | Resposta |
| --- | --- | --- | --- | --- |
| GET | `/api/status` | não | — | `SystemStatus` |
| POST | `/api/auth/login` | não | `{ pin }` | `{ token }` |
| POST | `/api/auth/logout` | sim | — | 204 |
| GET | `/api/computers` | sim | — | `Computer[]` |
| GET | `/api/sessions/active` | sim | — | `Session[]` |
| GET | `/api/sessions/history` | sim | `?from&to&q` | `Session[]` (mais recentes primeiro) |
| POST | `/api/sessions/start` | sim | `{ computer_id, mode, minutes? , amount_paid? }` | `Session` |
| POST | `/api/sessions/pause` | sim | `{ session_id }` | `Session` |
| POST | `/api/sessions/resume` | sim | `{ session_id }` | `Session` |
| POST | `/api/sessions/extend` | sim | `{ session_id, mode, minutes?, amount_paid?, admin_pin? }` | `Session` |
| POST | `/api/sessions/reduce` | sim | `{ session_id, minutes, admin_pin? }` | `Session` |
| POST | `/api/sessions/end` | sim | `{ session_id, admin_pin? }` | `Session` |
| GET | `/api/settings` | sim | — | `Settings` |
| PUT | `/api/settings` | sim | campos de `Settings` a alterar | `Settings` |
| GET | `/api/reports/daily` | sim | — | `DailyReport` |
| GET | `/api/payments` | sim | `?from&to` | `Payment[]` |
| GET | `/api/customer/state` | não | — | `CustomerState` |

`/api/sessions/reduce`, `/api/payments` e `/api/customer/state` foram acrescentados à lista inicial:
a interface precisa deles para remover tempo, mostrar o histórico de pagamentos e alimentar o ecrã
do cliente. `/api/customer/state` é público e por isso só pode devolver o que o cliente vê.

`from` é inclusivo e `to` exclusivo.

## Regras de cálculo

- `mode = "payment"`: segundos = `round(amount_paid / hourly_price × 3600)`. Exemplo: 250 Kz a 500 Kz/hora = 30 minutos.
- `mode = "manual"`: valor = `round(minutes × hourly_price / 60)`.
- `remaining_seconds` é calculado no momento da resposta. Com 0 segundos a sessão passa a `expired`
  e continua aberta até o administrador adicionar tempo ou a terminar.
- Estado do computador: `offline` (agente sem resposta), `expired`, `warning` (resta menos do que o
  maior aviso configurado), `occupied`, `available`.

## Erros

Qualquer resposta com código 4xx/5xx deve ter o formato:

```json
{ "error": { "code": "invalid_pin", "message": "PIN incorreto." } }
```

(o formato `{"detail": {"code", "message"}}` do FastAPI também é aceite). A mensagem é mostrada ao
administrador, por isso deve estar em português.

| `code` | HTTP | Significado |
| --- | --- | --- |
| `unauthorized` | 401 | Token em falta ou expirado: a interface volta ao ecrã do PIN |
| `invalid_pin` | 403 | PIN errado |
| `validation` | 400 / 422 | Dados inválidos (por exemplo, pagamento de 0 Kz) |
| `not_found` | 404 | Sessão ou computador inexistente |
| `conflict` | 409 | Operação impossível no estado atual |
| `agent_unavailable` | 503 | Agente Windows sem resposta |
| `database` | 500 | Erro ao guardar no SQLite |
| `missing_config` | 500 | Falta configuração (por exemplo, preço por hora) |

Sem resposta em 6 segundos, a interface mostra "Servidor local indisponível" e não regista nada.
