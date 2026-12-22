# Compilar e instalar sem internet

## 1. Compilar a interface

Num computador com [Bun](https://bun.sh) ou Node.js instalado:

```bash
bun install
bun run build:offline
```

O resultado fica em `dist/offline/` (HTML, JavaScript, CSS, tipos de letra e ícone). Não há pedidos a
CDNs, tipos de letra remotos, análises nem serviços na nuvem: tudo o que a interface precisa está
nessa pasta. A API simulada de desenvolvimento não é incluída.

Para outro endereço do backend: `VITE_API_BASE_URL=http://192.168.1.10:8000 bun run build:offline`.

## 2. Servir a partir do FastAPI

Copiar `dist/offline/` para uma pasta do backend (por exemplo `web/`) e servir os ficheiros na raiz,
devolvendo `index.html` para qualquer caminho que não seja `/api/...` nem um ficheiro existente
(as páginas `/precos`, `/historico`, `/configuracoes` e `/cliente` são resolvidas pela interface):

```python
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import FileResponse

WEB = Path(__file__).parent / "web"
app = FastAPI()

# ... rotas /api/... registadas antes ...

@app.get("/{path:path}")
def interface(path: str):
    file = (WEB / path).resolve()
    if path and file.is_file() and WEB.resolve() in file.parents:
        return FileResponse(file)
    return FileResponse(WEB / "index.html")
```

Com a interface e a API no mesmo endereço (`http://127.0.0.1:8000`) não é preciso configurar CORS.

## 3. Utilização

- Painel do administrador: `http://127.0.0.1:8000/`
- Ecrã do cliente: `http://127.0.0.1:8000/cliente`

## Desenvolvimento

`bun run dev` arranca a interface com a **API simulada** (dados guardados no navegador, PIN de teste
1234, faixa "Modo de demonstração" sempre visível). Para desenvolver contra o backend real:
`VITE_API_MODE=live bun run dev` (o backend terá então de permitir CORS para o endereço de desenvolvimento).

## O que ainda não existe

Esta entrega é só a interface. O bloqueio do Windows, a validação do PIN e a gravação de sessões e
pagamentos só passam a ser reais quando o backend local e o Agente Windows estiverem feitos e testados.
