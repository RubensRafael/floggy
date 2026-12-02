# 📋 Plano de Voo: Servidor Self-Hosted de Feature Flags com Redis & SDK Isolado

## 🎯 Objetivo do Projeto

Criar um sistema de **Feature Flags** (sinalizadores de recursos) de alta performance, totalmente autocontido (*self-hosted*), ideal para portfólio de engenharia de software sênior.

O projeto demonstra conceitos avançados de:

- Design de sistemas
- Otimização de infraestrutura
- Baixa latência
- Gerenciamento de memória

O ecossistema será construído em cima de um **Monorepo utilizando Turborepo** e consistirá em duas frentes principais:

1. **Servidor Unificado (`apps/server`)**
   - Único serviço NestJS
   - Gerencia regras no Redis
   - Expõe APIs de sincronização
   - Expõe métricas
   - Serve nativamente um Dashboard React (Vite) na rota `/`

2. **SDK Isolado (`packages/sdk`)**
   - Biblioteca TypeScript pura
   - Zero dependências pesadas
   - Distribuída via NPM
   - Consumida por aplicações clientes
   - Cache em memória
   - Sincronização em background (*polling*)

---

# 🧹 Passo 0 — Preparação e Limpeza do Template (EXECUTAR PRIMEIRO)

Antes de iniciar qualquer linha de código das Feature Flags, limpar completamente o template atual.

## 1. Remover o App Web Antigo

Excluir completamente:

```text
apps/web/
```

Não será utilizado o Next.js isolado para evitar dois servidores rodando em portas diferentes.

---

## 2. Renomear a API

Renomear:

```text
apps/api/
```

para

```text
apps/server/
```

---

## 3. Ajustar Dependências Globais

Atualizar referências de workspaces:

- `package.json`
- `turbo.json`

Substituindo:

```text
api
```

por

```text
server
```

---

## 4. Banco de Dados

O template possui Prisma/PostgreSQL em:

```text
packages/database
```

Neste projeto:

- Redis será o banco principal
- Redis será o único armazenamento de configuração
- Redis armazenará estatísticas

O Prisma pode permanecer no repositório ou ser removido posteriormente.

---

# 🏗️ Estrutura Final do Repositório

```text
rubensrafael-fullstack-repo/
├── apps/
│   ├── server/
│   │   ├── public/       # build do dashboard, servido em "/" (gerado, gitignored)
│   │   └── src/
│   │       ├── app.module.ts
│   │       └── modules/
│   │           ├── redis/
│   │           └── flags/
│   ├── dashboard/        # movido de apps/server/dashboard, ver nota abaixo
│   └── demo/             # landing + playground, fora do workspaces, ver seção "Landing Page"
│
└── packages/
    ├── shared/
    └── sdk/
        ├── src/
        │   ├── index.ts
        │   └── types.ts
        └── package.json
```

> ⚠️ **Mudança em relação ao plano original:** o plano previa `apps/server/dashboard/` (aninhado). Movemos para `apps/dashboard/` (irmão de `apps/server`) depois de bater num bug real do npm: workspaces aninhados (um workspace dentro da pasta de outro) ficam registrados no lockfile mas o npm nunca escreve os pacotes em `node_modules`. Como irmão, `apps/dashboard` casa normalmente no glob `apps/*` — sem bug, sem exclude no `tsconfig.json` do server, e entra de graça no `npm run build`/`dev`/`lint` da raiz via turbo. O `vite.config.ts` só aponta `outDir` pra `../server/public` em vez de `../public`; o comportamento em runtime (Nest servindo `public/`) é idêntico.

---

# 🛠️ Especificações Técnicas por Módulo

# 1. SDK Isolado (`packages/sdk`)

O SDK deve ser:

- TypeScript puro
- Extremamente leve
- Focado em performance absoluta
- Nunca realizar requisições HTTP síncronas durante `isEnabled()`

## Estratégia

**In-Memory Cache + Background Polling**

---

## Fluxo de Execução

### `init()`

- Executa um único GET para o servidor
- Carrega todas as flags
- Salva tudo em memória (`Map`)

---

### Background

Um `setInterval` atualiza o cache a cada:

```text
15 segundos
```

(configurável)

---

### `isEnabled()`

Avalia localmente.

Características:

- Sem chamadas HTTP
- Latência de microssegundos

---

## Código Base Obrigatório

`packages/sdk/src/index.ts`

```ts
import { SdkConfig, FlagRule } from './types';

export class FlagClient {
  private config: SdkConfig;
  private flagsStore: Map<string, FlagRule> = new Map();
  private intervalId: NodeJS.Timeout | null = null;

  constructor(config: SdkConfig) {
    this.config = { refreshIntervalMs: 15000, ...config };
  }

  async init(): Promise<void> {
    await this.fetchFlags();

    this.intervalId = setInterval(() => {
      this.fetchFlags().catch((err) =>
        console.error('[SDK-Flags] Erro na sincronização:', err)
      );
    }, this.config.refreshIntervalMs);
  }

  private async fetchFlags(): Promise<void> {
    try {
      const response = await fetch(
        `${this.config.serverUrl}/api/v1/flags/sync`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${this.config.secretKey}`,
            'X-Application-Id': this.config.applicationId,
          },
        }
      );

      if (!response.ok)
        throw new Error(`Status: ${response.status}`);

      const flags: Record<string, FlagRule> = await response.json();

      this.flagsStore.clear();

      for (const [key, rule] of Object.entries(flags)) {
        this.flagsStore.set(key, rule);
      }
    } catch (error) {
      console.warn(
        '[SDK-Flags] Falha ao atualizar. Mantendo cache anterior.',
        error
      );
    }
  }

  isEnabled(flagName: string, userId?: string): boolean {
    const rule = this.flagsStore.get(flagName);

    if (!rule || !rule.enabled)
      return false;

    if (rule.type === 'boolean')
      return !!rule.value;

    if (rule.type === 'percentage' && userId) {
      const percentageLimit = rule.value as number;
      const userHash = this.calculateHash(`${userId}:${flagName}`);

      return userHash < percentageLimit;
    }

    return false;
  }

  private calculateHash(str: string): number {
    let hash = 0;

    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }

    return Math.abs(hash) % 100;
  }

  destroy(): void {
    if (this.intervalId)
      clearInterval(this.intervalId);
  }
}
```

---

# 2. Modelagem de Dados no Redis

O servidor será totalmente baseado nas estruturas nativas do Redis.

Todas as chaves respeitam o:

```text
applicationId
```

---

## Configurações das Flags

Estrutura:

```text
Hash
```

Operações:

```text
HSET
HGETALL
```

Key:

```text
applicationId:flags
```

Field:

```text
novo-checkout
```

Value:

```json
{
  "type": "percentage",
  "value": 25,
  "enabled": true
}
```

---

## Grupos Dinâmicos

Estrutura:

```text
Set
```

Operações:

```text
SADD
SISMEMBER
```

Key:

```text
applicationId:group:nome_do_grupo
```

Values:

```text
client_1
client_2
client_3
...
```

---

## Métricas

Estrutura:

```text
INCRBY
```

Formato:

```text
applicationId:stats:nome_da_flag:AAAA-MM-DD:true
```

e

```text
applicationId:stats:nome_da_flag:AAAA-MM-DD:false
```

---

# 3. Servidor Unificado (`apps/server`)

Construído em NestJS.

Responsabilidades:

- API
- Dashboard
- Redis
- Sincronização
- Estatísticas

---

## Configuração do `ServeStaticModule`

**Status: ✅ Implementado** (`FlagsModule` ainda não existe — entra no Passo 11)

`apps/server/src/app.module.ts`

```ts
import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';

import { RedisModule } from './modules/redis/redis.module';
import { FlagsModule } from './modules/flags/flags.module';

@Module({
  imports: [
    RedisModule,
    FlagsModule,

    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
      exclude: ['/api*'],
    }),
  ],
})

export class AppModule {}
```

> ⚠️ **Bug real encontrado:** o padrão `exclude: ['/api*']` acima quebra em runtime (500 em qualquer request) com a versão do `path-to-regexp` v8 usada pelo Express 5 / Nest 11 — wildcard sem nome não é mais aceito, com ou sem barra antes (`/api/*` também quebra, mesmo erro). Correção aplicada: `exclude: ['/api/*rest']` — a barra antes do wildcard importa: `/api*rest` (sem barra) também bloquearia incorretamente rotas como `/apidocs` ou `/apikeys` como se fossem `/api/*`; `/api/*rest` só bate com o que está de fato sob `/api/`. `FlagsModule` também ainda não existe (entra só no Passo 11), então o import acima é só o formato final, não o estado atual.

---

## Endpoints Obrigatórios

**Status: ✅ Implementado** (`sync` e `POST /flags`; `/stats` adiado — ver nota abaixo)

### GET `/api/v1/flags/sync`

Consumido pelo SDK. Guard: `SdkAuthGuard` (ver seção "Gestão do SECRET_KEY" abaixo).

Responsabilidades:

- Validar `X-Application-Id` + `Authorization: Bearer <secretKey>`
- Retornar `getFlags(applicationId)` (equivalente a um `HGETALL` já desserializado)

---

### POST `/api/v1/flags`

Guard: `DashboardAuthGuard` (ver seção "Autenticação do Dashboard" abaixo). Body validado com `SetFlagSchema` (`{ applicationId, flagName, rule }`), definido em `@repo/shared` (`packages/shared/flags/set-flag.schema.ts`) — ver seção "Tipos e Schemas Compartilhados" abaixo.

Responsabilidades:

- Criar/atualizar flag (upsert — `HSET` não distingue os dois casos, então não há um endpoint separado de "criar" vs. "atualizar")

Operação Redis:

```text
HSET
```

---

### GET `/api/v1/flags/stats`

**Status: 🔲 Adiado para o Passo 14** — depende da decisão de Coleta de Métricas (ainda pendente); implementar o endpoint agora só devolveria contadores vazios.

Responsabilidades (quando implementado):

- Agrupar métricas
- Retornar contadores
- Alimentar gráficos do Dashboard

---

### POST `/api/v1/applications`

**Não estava no plano original** — endpoint novo, necessário pela decisão "Gestão do SECRET_KEY" (por `applicationId`, não um segredo global). Guard: `DashboardAuthGuard`.

Responsabilidades:

- Gerar um `secretKey` novo (32 bytes aleatórios, hex) para o `applicationId` informado
- Salvar no Redis (Hash `applications:secrets`, campo = `applicationId`)
- Retornar `{ applicationId, secretKey }` — chamar de novo para o mesmo `applicationId` **rotaciona** o secret (upsert)

---

### POST `/api/v1/auth/login` e `/api/v1/auth/logout`

**Não estava no plano original** — necessário pela decisão "Autenticação do Dashboard". Sem guard (é o próprio login).

- `login`: recebe `{ password }`, compara com `DASHBOARD_PASSWORD` (comparação em tempo constante via `crypto.timingSafeEqual`), gera um token `${expiresAt}.${assinatura HMAC-SHA256 com SESSION_SECRET}` e devolve num cookie `httpOnly` (`floggy_session`, 12h de validade)
- `logout`: limpa o cookie
- Não há sessão guardada no servidor (nem Redis, nem memória) — o próprio cookie é auto-verificável, então "logout" é só o client parar de mandar um cookie válido

---

# 4. Dashboard (`apps/dashboard`)

Projeto SPA utilizando:

- React
- TypeScript
- Vite

**Status: ✅ Implementado** (scaffold via `npm create vite@latest -- --template react-ts`; UI real implementada no Passo 15 — ver seção "UI do Dashboard" abaixo)

> 📁 **Localização:** o plano original previa `apps/server/dashboard` (aninhado dentro do servidor). Movemos para `apps/dashboard` (irmão de `apps/server`, workspace npm normal via glob `apps/*`) — ver nota na "Estrutura Final do Repositório" acima. O build continua indo pra `apps/server/public`, então em runtime nada muda: o Nest serve exatamente o mesmo jeito.

---

## Configuração do Build

`apps/dashboard/vite.config.ts`

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/react-refresh';
import path from 'path';

export default defineConfig({
  plugins: [react()],

  server: {
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },

  build: {
    outDir: path.resolve(__dirname, '../public'),
    emptyOutDir: true,
  },
});
```

> ⚠️ Ajustes feitos em relação ao snippet do plano:
> - `@vitejs/react-refresh` não existe como pacote — o plugin oficial é `@vitejs/plugin-react` (o que o scaffold do Vite já usa).
> - Proxy do dev-server apontado para `http://localhost:3001` (porta real do `PORT` do server), não `4000`.
> - `outDir` aponta pra `../server/public` (não `../public`), já que agora `apps/dashboard` é irmão de `apps/server`, não filho.
> - `turbo.json` precisou de um override `"dashboard#build"` com `"outputs": ["../server/public/**"]`, já que o output cai fora da pasta do próprio pacote — sem isso o turbo avisa "no output files found" e nunca cacheia o build.
> - O scaffold do Vite não segue o `.prettierrc` do repo (aspas duplas por padrão) — rodei `npm run format --workspace=dashboard` uma vez pra alinhar.
> - `apps/server/tsconfig.json` também precisou de `"rootDir": "./src"` explícito — ao remover os testes de auth/notes no Passo 0, sobrou só `src/` como fonte, e o `tsc` sem `rootDir` fixo mudou o layout de saída de `dist/src/main.js` para `dist/main.js`, quebrando `start:prod` e o `CMD` do `Dockerfile.server` (ambos corrigidos para `dist/main`). Isso não tem relação com o dashboard, mas foi descoberto durante essa validação.

---

## UI do Dashboard (Passo 15)

Design importado do Claude Design (projeto "Floggy design system e painel", arquivo `Floggy.dc.html`) via MCP `claude_design`/`DesignSync` — tema escuro, mascote sapo, verde como cor de marca. Todo o copy da UI é em inglês (só este arquivo `docs/PLAN-floggy.md` e o histórico de commits seguem em português/inglês conforme a convenção do projeto).

**Stack de UI:**
- Tailwind CSS v4 (`@tailwindcss/vite`), tokens de tema (cores, radius, fonte) definidos globalmente via `@theme` em `src/index.css` — sem light mode, o tema é fixo (dark) igual ao design importado.
- `react-router-dom` para as rotas (`/login`, `/`, `/applications/:applicationId`, `/settings`, `*` → 404).
- Mascote sapo (`FrogMascot.tsx`) reimplementado em React/SVG a partir da lógica do componente `FrogMascot.dc.html` do design (variante "A", expressões neutral/confused/happy/sad).

**Padrão de data-fetching:** revivido do `apps/web` do template original (commit `cfa0c23`, removido no Passo 0) — mesma estrutura `data/services/*.api.ts` + `data/helpers/responseHandler.ts` (envelope `{ data, errors, status }`, parsing do erro `{ statusCode, details, fields }` do `AllExceptionsFilter`) + hooks `use-query`/`use-mutation`. Adaptado pro contexto de SPA (sem `"use server"`/`next/headers`): a sessão é um cookie `httpOnly` que o browser já envia sozinho em requests same-origin (via proxy do Vite em dev, mesma origem do Nest em produção), então não existe lógica de cookie no client — cada página que depende de auth apenas verifica `res.status === 401` e redireciona pra `/login`, igual o `apps/web` antigo fazia.

**Endpoints novos, não previstos no plano original nem no Passo 13** — necessários pra a UI listar dados que antes só existiam via SDK (`secretKey`) ou individualmente:
- `GET /api/v1/applications` (`DashboardAuthGuard`) — lista todas as applications com contagem de flags. Implementado com `RedisService.hKeys`/`hLen` novos.
- `GET /api/v1/flags?applicationId=` (`DashboardAuthGuard`) — reaproveita `FlagsService.getFlags` (mesmo método já usado pelo `/flags/sync` do SDK), só troca o guard.

**Descoberta durante a implementação:** o `@nestjs/serve-static` já resolve o fallback de SPA (deep-link) nativamente — qualquer rota GET que não bate em nenhum arquivo estático nem em `/api/*` cai automaticamente pro `index.html` (usa `connect-history-api-fallback` por baixo dos panos). Não foi preciso adicionar nenhuma rota catch-all no `AppController`; validado via curl (`/applications/qualquer-coisa` → 200 + `index.html`, `/api/v1/rota-que-nao-existe` → 404 JSON).

**Correção de copy:** o popover "How it works" do tipo `group` no design original descrevia o targeting por grupo como baseado num "identificador único" do SDK, igual o `percentage` — isso está incorreto. O SDK (`FlagClient.isGroupEnabled(flagName, match)`) não calcula nada a partir de um identificador: quem chama o SDK é quem informa explicitamente a qual grupo(s) o usuário pertence via `match` (`{ group }` / `{ anyOf }` / `{ allOf }`), sem hash nem subjectId envolvido (diferente do `percentage`, que de fato usa `hash(subjectId:flagName)`). O copy em inglês foi reescrito pra refletir isso corretamente.

**Página de docs do SDK (`/docs`):** o projeto do Claude Design também tinha um segundo arquivo (`Floggy-Docs.dc.html`) com uma página de documentação standalone (fora do shell logado, TOC fixo à direita com scroll-spy, toggle claro/escuro). Implementada com conteúdo real (não lorem ipsum) baseado no código atual do SDK — inclusive corrigindo outro erro do mockup original: o `GroupMatch` do design tinha o formato `{ subjectId, groups }`, que não existe no código; o tipo real é a union `{ group } | { anyOf } | { allOf }` (`packages/sdk/src/types.ts`). Os exemplos usam `floggy-flags`, o nome público decidido pra publicação no npm (ver seção "Publicação do SDK no NPM").

**Commits:** feitos com o prefixo "Dashboard UI:" — endpoints de listagem no backend, setup do frontend (Tailwind + data layer + componentes de design system), páginas principais (Login, Applications, detalhe de Application com flags, Settings, 404), e por fim a página de docs.

---

# 5. Landing Page (`apps/demo`)

Vite+React+TS. É uma landing page simples (hero + link pra `/docs`) com um "Playground" no final da página que consome `floggy-flags` **direto do browser**, contra um Floggy real (application dedicada `demo-app`, flags `default` boolean, `percentage` 60%, `groups` A/B/C/D — o visitante escolhe os próprios grupos pra ver/esconder cards, em vez de sorteado). Hospedada em `demo.floggy.uk` (Vercel), sem servidor próprio — só estático. Pasta continua se chamando `apps/demo` (nome interno, não afeta nada externo).

**Fora do npm workspaces, de propósito:** depois que `floggy-flags` foi publicado no npm, essa app deixou de ser workspace do monorepo (`package.json` raiz, campo `workspaces`) e virou um projeto standalone, com `package-lock.json` próprio. Antes disso, mesmo declarando `"floggy-flags"` como dependência, o npm sempre preferia o link local (`packages/sdk`) em vez de baixar o pacote publicado — não tem como isso coexistir com workspaces. Agora ela instala `floggy-flags@^0.1.0` de verdade do registry, igual qualquer consumidor externo — é o próprio dogfooding do pacote publicado. Efeito colateral: `turbo run build`/`lint`/etc na raiz não cobrem mais essa pasta (ela não é workspace); rodar `npm run build`/`lint`/`type:check` de dentro de `apps/demo/` diretamente.

**Bug real encontrado e corrigido (antes da publicação):** era o primeiro consumidor do SDK fora do próprio monorepo em Node — o SDK compilava pra CommonJS (`tsc` + `nodenext` sem `"type": "module"`), e o Vite (ESM nativo, browser) não conseguia importar (`does not provide an export named 'FlagClient'`). Corrigido adicionando `"type": "module"` ao `packages/sdk/package.json` e extensão `.js` explícita no import relativo interno (exigida pelo `nodenext` em ESM).

**Precisa de `CORS_ORIGINS`:** como a landing roda em origem diferente do server, o server precisa liberar essa origem via `CORS_ORIGINS` (ver seção CORS abaixo/env do server) — sem isso o `fetch` de `/api/v1/flags/sync` é bloqueado silenciosamente pelo browser e o SDK fica com cache vazio (parece que "nada funciona", mas não dá erro visível óbvio).

**Dev:** porta fixada em `5174` (`vite.config.ts`) pra não colidir com o dashboard, que usa a porta padrão do Vite (`5173`).

**Vercel:** como não é mais workspace do turbo, o build simplificou — Root Directory = `apps/demo`, Install/Build Command = padrão (`npm install` / `npm run build`), Output Directory = `dist`. Não precisa mais do truque `cd ../.. && turbo run build --filter=demo`.

---

# 🧭 Decisões de Arquitetura Pendentes

Durante o desenvolvimento avaliar as seguintes decisões.

| Decisão | Resolver no passo | Status |
|---|---|---|
| Targeting por Grupos (A/B/C) | 11-12 (módulo `flags` + integração Redis) | ✅ Resolvido (Opção B) |
| Coleta de Métricas (batch vs. imediato) | 14 (sincronização do SDK) | ✅ Resolvido (batch, a cada 30s) |
| Autenticação do Dashboard (sessão/JWT/senha mestre) | 13 e 15 (endpoints + Dashboard) | ✅ Resolvido (senha mestre) |
| Gestão do `SECRET_KEY` (global vs. por `applicationId`) — decisão nova, não estava no plano original | 13 (endpoints) | ✅ Resolvido (por `applicationId`) |

---

# Targeting por Grupos

**Status: ✅ Resolvido — Opção B, com uma variação**

Decisão final: **Opção B**, mas sem o formato de `context` do snippet original do plano. Em vez de embutir `groups` dentro de um terceiro parâmetro genérico de `isEnabled`, o SDK ganhou um método dedicado `isGroupEnabled(flagName, match)`, com `match` sendo um union discriminado (`{ group: string } | { anyOf: string[] } | { allOf: string[] }`) — ver `packages/sdk/src/types.ts` e `src/index.ts`.

Consequência importante: a estrutura de "Grupos Dinâmicos" da seção 2 (Redis Set, `SADD`/`SISMEMBER`, chave `applicationId:group:nome`) **não é usada**. A membership de grupo não vive no nosso Redis — quem sabe se um usuário pertence a um grupo é a aplicação cliente (ela já tem essa informação no próprio domínio dela). O nosso servidor só guarda, na própria flag, **quais nomes de grupo ela exige** — um array em `value` quando `type: 'group'`:

```json
{ "type": "group", "value": ["vip", "beta-tester"], "enabled": true }
```

Isso simplificou o Passo 12: nenhum Set de membership, nenhum endpoint de gerenciamento de membros — só o Hash de flags já existente (seção 2), guardando esse novo `type` como mais uma variante.

> Motivo da escolha: Opção A (baixar todos os grupos) tem os mesmos problemas de tráfego/memória que já descartavam a ideia; Opção C (consultar o servidor via `SISMEMBER`) quebra o princípio de avaliação 100% local do SDK. A Opção B mantém o SDK "burro" e sem rede, e evita duplicar uma fonte de verdade que quase sempre já existe na aplicação cliente (banco de assinaturas, papéis, etc.).

## Opção A

O SDK baixa todos os grupos.

Vantagens:

- Avaliação totalmente local

Desvantagens:

- Muito tráfego
- Muito consumo de memória
- Escala ruim para milhares de usuários

---

## Opção B

O SDK recebe o contexto do usuário.

Exemplo:

```ts
flags.isEnabled(
  'flag',
  userId,
  {
    groups: ['vip']
  }
)
```

Responsabilidade de descobrir grupos fica com a aplicação cliente.

---

## Opção C

O SDK consulta o servidor.

Fluxo:

```text
SDK
    ↓
HTTP
    ↓
Redis (SISMEMBER)
    ↓
Resposta
```

Desvantagem:

- Adiciona latência
- Quebra o princípio de avaliação totalmente local

---

# Coleta de Métricas

**Status: ✅ Resolvido — Opção 1 (batch)**

Decisão final: o SDK acumula os eventos de avaliação (`{ flagName, resultado }`) em memória e envia tudo de uma vez a cada 30 segundos, em vez de um `fetch` por avaliação.

> Motivo da escolha: `isEnabled`/`isGroupEnabled` são hot path (podem ser chamados centenas/milhares de vezes por segundo num app com tráfego real) — gerar uma requisição HTTP por avaliação sobrecarregaria rapidamente o próprio server self-hosted. Batch a cada 30s reduz drasticamente o volume de requisições e a carga no Redis, ao custo de um atraso irrelevante pro caso de uso (é estatística pra visualizar depois, não uma feature de tempo real). É o mesmo padrão usado por SDKs de analytics/flags equivalentes (LaunchDarkly, PostHog, etc.).

## Opção 1 — escolhida

Batch

- Agrupar eventos
- Enviar a cada 30 segundos

---

## Opção 2 — descartada

Background imediato

Cada evento gera um `fetch` assíncrono isolado.

---

# Autenticação do Dashboard

**Status: ✅ Resolvido — Opção 3 (senha mestre), com uma variação**

Decisão final: **Opção 3**, mas com uma forma de manter o "login" válido entre requests sem precisar de um store de sessão. `POST /api/v1/auth/login` compara a senha enviada com a env var `DASHBOARD_PASSWORD` (comparação em tempo constante) e, se bater, emite um token `${expiresAt}.${HMAC-SHA256(SESSION_SECRET, expiresAt)}` guardado num cookie `httpOnly` (`floggy_session`). O `DashboardAuthGuard` só recalcula o HMAC e confere a assinatura + validade — não há sessão guardada em lugar nenhum (nem Redis, nem memória), então isso continua sendo "sem estado no servidor" mesmo usando cookie. Ver `apps/server/src/modules/auth/`.

> Motivo da escolha: senha mestre já era a recomendação do próprio plano original ("mais simples e alinhada com a proposta self-hosted"); a variação do cookie assinado resolve o único problema prático da Opção 3 pura (como o browser continua "logado" nos requests seguintes) sem herdar a complexidade de sessão+Redis (Opção 1) ou de JWT com refresh (Opção 2).

## Opção 1

Sessão + Cookie

---

## Opção 2

JWT

---

## Opção 3

Senha mestre

Variável:

```text
DASHBOARD_PASSWORD
```

Mais simples e alinhada com a proposta self-hosted.

---

# Gestão do `SECRET_KEY`

**Status: ✅ Resolvido — por `applicationId` (decisão nova, não estava no plano original)**

O plano original citava só "validar `SECRET_KEY`" no endpoint de sync, sem detalhar se é um segredo único (env var global) ou um por aplicação. Optamos por **um secret por `applicationId`**: cada app que for usar o SDK tem seu próprio `secretKey`, gerado via `POST /api/v1/applications` (guardado por `DashboardAuthGuard`) e salvo no Redis (Hash `applications:secrets`, campo = `applicationId`). O `SdkAuthGuard` valida `X-Application-Id` + `Authorization: Bearer <secretKey>` contra esse Hash em `GET /flags/sync`. Ver `apps/server/src/modules/applications/`.

> Motivo da escolha: um secret global não permite revogar/rotacionar o acesso de uma única app sem afetar todas as outras — e já isolamos flags por `applicationId:flags`, então isolar o secret da mesma forma é consistente com o resto do design. Chamar `POST /api/v1/applications` de novo para o mesmo `applicationId` rotaciona o secret (upsert simples, sem endpoint separado de "rotate").

---

# Tipos e Schemas Compartilhados (`@repo/shared`)

**Status: ✅ Implementado** — reintroduz, para o SDK/server, a mesma ideia de DTOs que já existia no template original (removida no Passo 0 junto com Prisma) antes de qualquer coisa de flags existir.

`packages/shared` é a fonte única de verdade pros formatos que atravessam o SDK, o server e (futuramente) o Dashboard — organizado por módulo, um sub-diretório por domínio:

- `flags/flag-rule.sdk.schema.ts` — `FlagRuleSchema` (Zod) + `FlagRule` (`z.infer`). O nome carrega `sdk` porque esse é o tipo que o `FlagClient` avalia localmente (`isEnabled`/`isGroupEnabled`) — quem mais usa isso é o SDK.
- `flags/set-flag.schema.ts` — `SetFlagSchema` + `SetFlagInput`, o payload de `POST /flags`. Fica num arquivo separado do `flag-rule.sdk.schema.ts` porque o consumo é diferente: o **server** usa o schema pra validar o body (`SetFlagSchema.parse(body)`), enquanto um eventual **frontend** (Dashboard) só precisaria do tipo `SetFlagInput` pra tipar o formulário de criação/edição de flag, sem precisar rodar a validação de novo.
- `applications/application-response.dto.ts` — `ApplicationResponseDto`, resposta de `POST /applications`.

Consumo por pacote:

- **`packages/sdk`** só importa `FlagRule` via `import type` — como é um import só-de-tipo, ele desaparece do JS compilado (só sobrevive no `.d.ts`), então o Zod nunca entra no bundle do SDK, mesmo o pacote inteiro dependendo de `@repo/shared`.
- **`apps/server`** importa tanto os *schemas* (pra validar requests, ex: `SetFlagSchema.parse(body)`) quanto os *tipos* (pra tipar retornos, ex: `Promise<Record<string, FlagRule>>`).

## Padrão de Response DTO (pesquisado no histórico do template original)

O commit inicial (`cfa0c23`, antes da reestruturação pro projeto de flags) tinha um padrão estabelecido em `packages/shared/dtos/response/*.dto.ts`: uma **classe** por entidade de resposta, com um construtor que recebe o dado bruto (ex: um model do Prisma) e monta só os campos que devem ir pro cliente, normalizando tipos (ex: `Date` → `string` via `.toISOString()`). O service instancia a classe (`return new NoteResponseDto(note)`); o controller só repassa o retorno do service, sem montar objeto solto. O frontend antigo (`apps/web`) importava essas classes só como *tipo* (`import type`), pra tipar a resposta que o `fetch` recebia — nunca instanciava no client.

Replicamos esse padrão no `ApplicationsService`: `createApplication` monta e devolve `new ApplicationResponseDto({ applicationId, secretKey })`; `ApplicationsController.create` só faz `return this.applicationsService.createApplication(applicationId)`. Não aplicamos o mesmo padrão em `GET /flags/sync` (`Record<string, FlagRule>`) nem nos endpoints que só respondem `{ ok: true }` (`POST /flags`, `/auth/login`, `/auth/logout`) — nenhum dos dois tem uma transformação real de "modelo bruto → forma de resposta" acontecendo (`FlagRule` já É a forma final, e `{ ok: true }` não carrega dado nenhum pra normalizar), então virar classe ali seria só burocracia sem função, na linha do padrão original (que também nunca envolveu acks simples como `remove()` numa DTO).

---

# 🚀 Ordem de Inicialização

Executar exatamente nesta sequência:

1. ✅ Remover `apps/web`
2. ✅ Renomear `apps/api` para `apps/server`
3. ✅ Atualizar `package.json`
4. ✅ Atualizar `turbo.json`
5. ✅ Instalar `@nestjs/serve-static`
6. ✅ Configurar `ServeStaticModule` (com correção do wildcard, ver seção 3 abaixo)
7. ✅ Criar `apps/dashboard` (scaffold Vite+React+TS padrão; movido de `apps/server/dashboard` pra ser workspace irmão — ver seção 4)
8. ✅ Configurar o Vite para gerar build em `public/` (validado end-to-end: `/` serve o dashboard, `/health` e `/api*` continuam roteando pro Nest, `/apidocs` não é mais bloqueado incorretamente, e o server não quebra se `public/` não existir)
9. ✅ Estruturar `packages/sdk` (`@repo/sdk`, `package.json`/`tsconfig.json` no mesmo padrão de `packages/shared`)
10. ✅ Inserir o código base fornecido (`src/index.ts` com `FlagClient`, `src/types.ts` com `SdkConfig`/`FlagRule` — tipos citados no plano mas não definidos, criados agora)
11. ✅ Criar o módulo `flags` (`FlagsModule`/`FlagsService`, sem controller ainda — endpoints entram no Passo 13)
12. ✅ Implementar integração Redis (`RedisService.hSet`/`hGetAll` + `FlagsService.getFlags`/`setFlag`, Hash `applicationId:flags` — ver decisão de Targeting por Grupos abaixo, que mudou o escopo original)
13. ✅ Implementar endpoints — `sync` (`SdkAuthGuard`) e `POST /flags` (`DashboardAuthGuard`), mais `AuthModule` (login/logout por senha mestre) e `ApplicationsModule` (secret por `applicationId`), novos módulos não previstos no plano original. `GET /flags/stats` adiado pro Passo 14 (ver seção "Endpoints Obrigatórios")
14. 🔲 Implementar sincronização do SDK — ⚠️ depende da decisão **Coleta de Métricas** (ver abaixo)
15. ✅ Implementar Dashboard — UI real (Login, Applications, detalhe da Application com flags, Settings, 404), Tailwind, data layer e `GET /applications`/`GET /flags` novos — ver seção "UI do Dashboard" acima
16. 🔲 Avaliar e consolidar as decisões de arquitetura pendentes (já cobertas nos passos acima — este item vira só uma checagem final)

> Obs.: já removemos também `packages/database` (Prisma/Postgres) e os DTOs órfãos de `packages/shared`, indo além do que o Passo 0 original previa — decisão tomada em conversa, registrada aqui para histórico.

---

# 📦 Publicação do SDK no NPM

**Status: ✅ Publicado — [`floggy-flags@0.1.0`](https://www.npmjs.com/package/floggy-flags) no registry público.**

Nome público escolhido: **`floggy-flags`** (sem escopo — não precisou criar org no npm nem usar `--access public`). O `package.json` do pacote já usa esse nome diretamente (não é mais `@repo/sdk` em lugar nenhum do código — essa era só a convenção antiga, interna, de antes da publicação). `apps/demo` foi tirado do `workspaces` do monorepo justamente pra consumir esse pacote de verdade do registry, em vez do link local (ver seção "Landing Page").

**Publicar via WSL:** `npm login` abre um fluxo web que não tem como abrir browser sozinho no WSL — usar `export BROWSER=explorer.exe` antes (abre no navegador do Windows) ou gerar um token "Automation" em npmjs.com → Access Tokens e rodar `npm config set //registry.npmjs.org/:_authToken=<token>` (bypassa o fluxo web, funciona mesmo com 2FA). `npm publish` numa conta com 2FA também pode pedir uma confirmação via link no browser da mesma forma — mesmo truque do `BROWSER`.

**Correção feita antes de publicar:** o `packages/sdk/src/types.ts` importava `FlagRule` de `@repo/shared` (só como tipo, mas isso vazava pro `.d.ts` gerado). Pra alguém de fora do monorepo, `@repo/shared` não existe — `npm install` não teria como resolver essa referência. Corrigido duplicando a definição de `FlagRule` direto dentro de `packages/sdk/src/types.ts` (3 campos, baixo risco de desatualizar) e removendo `@repo/shared` das `dependencies` do SDK. O SDK publicado é 100% autocontido, zero dependências de runtime.

Feito: `"files": ["dist"]`, versão `0.1.0`, `LICENSE` (MIT) e `README.md` em `packages/sdk/`, `description`/`keywords` no `package.json`.

Próxima versão: bump manual (`npm version patch`/`minor`/`major` de dentro de `packages/sdk/`) + `npm publish` de novo — cada publish precisa de um número de versão novo, não dá pra sobrescrever uma versão já publicada.

---

# 🧪 Testes (ideia registrada, não decidida)

**Status: 🔲 Pendente — avaliar depois que o SDK e os endpoints do server estiverem prontos**

Ideia levantada: testes unitários dentro do próprio `packages/sdk` (`FlagClient`, `calculateHash`, etc.), e possivelmente testes e2e num pacote/app separado (cobrindo SDK + server + Redis juntos). Ainda não decidido onde exatamente o e2e mora nem a estrutura — só registrando a intenção pra não esquecer.

---

# 🐳 Docker Compose de exemplo pro usuário final (ideia registrada, não decidida)

**Status: 🔲 Pendente — avaliar quando o server estiver pronto pra ser consumido por terceiros**

Hoje existem dois `docker-compose*.yml` na raiz e nenhum dos dois serve como exemplo de uso pra quem for self-hostear o Floggy de verdade:

- `docker-compose.yml` — só sobe o `redis`, não sobe o `server`
- `docker-compose.vps.yml` — é a infra **deste projeto** (nginx + certbot pra TLS, imagens `ghcr.io/${REPO}/server:prod`/`:staging` publicadas por CI, ambientes staging/prod lado a lado). Não é algo que um usuário final rodaria — ele não tem (nem precisa) do nosso `REPO`/CI/nginx.

Nenhum dos dois está documentado neste arquivo até agora (nem a lógica de `env_file` por serviço, nem a variável `REPO` usada pelo próprio Compose pra resolver a tag da imagem, nem o fato de que produção e staging cada um lê seu próprio `.env`/`.env.staging`).

Ideia: criar um compose simples (ex: `docker-compose.example.yml` ou uma seção no README), só com `server` + `redis`, imagem do server buildada localmente (`build: .`, sem depender do `ghcr.io`/CI), e um `.env.example` ao lado listando exatamente as envs que o usuário final precisa preencher (`PORT`, `NODE_ENV`, `REDIS_URL`, `DASHBOARD_PASSWORD`, `SESSION_SECRET`) — sem nginx, certbot, staging ou qualquer coisa específica da nossa própria hospedagem.