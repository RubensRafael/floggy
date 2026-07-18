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
│   └── dashboard/        # movido de apps/server/dashboard, ver nota abaixo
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

### GET `/api/v1/flags/sync`

Consumido pelo SDK.

Responsabilidades:

- Validar `SECRET_KEY`
- Guard personalizado
- Retornar `HGETALL` do Redis

---

### POST `/api/v1/flags`

Responsabilidades:

- Criar flag
- Atualizar flag

Operação Redis:

```text
HSET
```

---

### GET `/api/v1/flags/stats`

Responsabilidades:

- Agrupar métricas
- Retornar contadores
- Alimentar gráficos do Dashboard

---

# 4. Dashboard (`apps/dashboard`)

Projeto SPA utilizando:

- React
- TypeScript
- Vite

**Status: ✅ Implementado** (scaffold via `npm create vite@latest -- --template react-ts`, UI ainda é o boilerplate padrão — decisões de UI ficam para depois)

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

# 🧭 Decisões de Arquitetura Pendentes

Durante o desenvolvimento avaliar as seguintes decisões.

| Decisão | Resolver no passo | Status |
|---|---|---|
| Targeting por Grupos (A/B/C) | 11-12 (módulo `flags` + integração Redis) | ✅ Resolvido (Opção B) |
| Coleta de Métricas (batch vs. imediato) | 14 (sincronização do SDK) | 🔲 Pendente |
| Autenticação do Dashboard (sessão/JWT/senha mestre) | 13 e 15 (endpoints + Dashboard) | 🔲 Pendente |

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

**Status: 🔲 Pendente — resolver no Passo 14 (sincronização do SDK)**

Avaliar como o SDK enviará métricas.

## Opção 1

Batch

- Agrupar eventos
- Enviar a cada 30 segundos

---

## Opção 2

Background imediato

Cada evento gera um `fetch` assíncrono isolado.

---

# Autenticação do Dashboard

**Status: 🔲 Pendente — resolver nos Passos 13 (guard dos endpoints) e 15 (Dashboard)**

Avaliar uma das abordagens.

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
13. 🔲 Implementar endpoints — ⚠️ depende da decisão **Autenticação do Dashboard / SECRET_KEY** (ver abaixo)
14. 🔲 Implementar sincronização do SDK — ⚠️ depende da decisão **Coleta de Métricas** (ver abaixo)
15. 🔲 Implementar Dashboard — ⚠️ depende da decisão **Autenticação do Dashboard** (ver abaixo)
16. 🔲 Avaliar e consolidar as decisões de arquitetura pendentes (já cobertas nos passos acima — este item vira só uma checagem final)

> Obs.: já removemos também `packages/database` (Prisma/Postgres) e os DTOs órfãos de `packages/shared`, indo além do que o Passo 0 original previa — decisão tomada em conversa, registrada aqui para histórico.

---

# 📦 Publicação do SDK no NPM

**Status: 🔲 Pendente — decidir quando o SDK estiver funcionalmente pronto (pós-Passo 14)**

O nome atual (`@repo/sdk`) é só a convenção interna do monorepo — o Turbo/npm workspaces resolvem pacotes locais pelo **caminho da pasta** (`packages/*` no `workspaces` da raiz), não pelo `"name"` do `package.json`. O nome só importa (1) pra usar `--workspace=<nome>` e (2) se outro workspace do monorepo dependesse dele internamente — hoje nada depende (`server`/`dashboard` não importam o SDK), então renomear pra algo publicável (ex: `floggy-sdk` ou `@usuario/floggy-sdk`) é trivial, sem quebrar o build local.

Antes de publicar de fato, falta:
- Escolher o nome público (checar disponibilidade/escopo no npm)
- Adicionar `"files": ["dist"]` no `package.json` do SDK, pra não publicar `src/`/`tsconfig.json` junto
- Versionamento real (sai do `0.0.0`) e um jeito de publicar (manual via `npm publish` ou workflow automatizado)

---

# 🧪 Testes (ideia registrada, não decidida)

**Status: 🔲 Pendente — avaliar depois que o SDK e os endpoints do server estiverem prontos**

Ideia levantada: testes unitários dentro do próprio `packages/sdk` (`FlagClient`, `calculateHash`, etc.), e possivelmente testes e2e num pacote/app separado (cobrindo SDK + server + Redis juntos). Ainda não decidido onde exatamente o e2e mora nem a estrutura — só registrando a intenção pra não esquecer.