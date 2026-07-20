# Setup da VPS pro deploy (GitHub Actions → VPS)

Passo a passo pra configurar uma VPS nova (testado com uma VM do Google Cloud)
pra rodar o `deploy.yml`. Só precisa fazer isso uma vez por VPS.

## 1. Firewall — liberar a porta do app

O app é sempre exposto na porta **80** do host (ver `docker-compose.yml`). No
GCP, SSH (22) já vem liberado por padrão, mas a 80 não. As caixinhas "Allow
HTTP traffic" / "Allow HTTPS traffic" da tela de criação da VM servem —
"Allow HTTP traffic" já libera a 80, então só precisa marcar essa. Se preferir
fazer manual (ou já tiver criado a VM sem marcar):

Via terminal (`gcloud` autenticado):
```bash
gcloud compute firewall-rules create floggy-allow-app \
  --allow=tcp:80 \
  --source-ranges=0.0.0.0/0 \
  --description="Floggy server"
```

Via Console (se não tiver `gcloud` à mão): busca "Firewall" na barra de busca
do topo → **VPC network → Firewall** (não é a aba de firewall da própria VM)
→ botão **CREATE FIREWALL RULE** → Targets: "All instances in the network" →
Source IPv4 ranges: `0.0.0.0/0` → Protocols and ports: marca TCP, coloca `80`.

## 2. Gerar uma chave SSH dedicada (não usa a sua pessoal)

Na sua máquina local:

```bash
ssh-keygen -t ed25519 -f floggy_deploy_key -N "" -C "floggy-ssh-deploy"
```

> Roda isso **fora** da pasta do repositório (ex: `~/.ssh/` direto), senão o
> arquivo da chave privada fica sentado num diretório versionado pelo git.
> Se acontecer, mova pra `~/.ssh/` antes de continuar — a privada nunca pode
> ser commitada.

Gera dois arquivos:
- `floggy_deploy_key` — **privada**, vai no secret do GitHub.
- `floggy_deploy_key.pub` — **pública**, vai na VPS.

## 3. Instalar Docker na VPS

Abre o terminal da VPS (via SSH normal, ou o terminal integrado no console do
provedor — ex: botão "SSH" do GCP Console) e roda:

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
```

Fecha e reabre o terminal (ou `newgrp docker`) pra o grupo valer. Testa com
`docker ps` — se não pedir `sudo`, tá certo.

## 4. Autorizar a chave pública na VPS

Ainda no terminal da VPS:

```bash
mkdir -p ~/.ssh && chmod 700 ~/.ssh
echo "CONTEUDO_DO_floggy_deploy_key.pub" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

Confirma o usuário atual (é o valor que vai em `VPS_USER`):

```bash
whoami
```

## 5. Configurar a GitHub Environment `production`

Repo → Settings → Environments → `production` (cria se não existir):

| Nome | Tipo | Valor |
|---|---|---|
| `VPS_HOST` | Variable | IP externo da VPS |
| `VPS_USER` | Variable | usuário SSH (saída do `whoami` do passo 4) |
| `VPS_SSH_KEY` | Secret | conteúdo do arquivo `floggy_deploy_key` (a **privada**) |
| `ENV_PRODUCTION` | Variable | conteúdo completo do `.env` real da VPS (ver abaixo) |

`ENV_PRODUCTION` — mesmo formato do `.env.example` da raiz, com valores reais:

```
PORT=3001
NODE_ENV=production
REDIS_URL=redis://redis:6379
DASHBOARD_PASSWORD=<senha forte>
SESSION_SECRET=<string aleatória longa — ex: openssl rand -hex 32>
```

## 6. Cloudflare (domínio + HTTPS)

Se o domínio estiver na Cloudflare:
1. DNS → cria um registro **A** apontando pro IP da VPS, com o proxy **ligado**
   (nuvem laranja).
2. SSL/TLS → Overview → modo **Flexible**.

Pronto — a Cloudflare termina o HTTPS na borda dela e fala HTTP puro com a
VPS na porta 80. Não precisa de certificado nem proxy reverso na própria VPS.

## 7. Disparar o primeiro deploy

Push na `main` (ou "Run workflow" manual na aba Actions) — o `deploy.yml`
builda a imagem, publica no GHCR, copia o `docker-compose.yml` pra VPS via
SCP, e sobe os containers.

## 8. Conferir

```bash
curl http://IP_DA_VPS/health          # direto na VPS
curl https://SEU_DOMINIO/health       # via Cloudflare
```
