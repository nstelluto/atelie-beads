# Ateliê de Beads

Calculadora e conversor de fotos em molde para **hama beads** e **perler beads** (2,6 mm e 5 mm): contagem por cor, tamanho da peça, preço de venda, modo montagem, galeria e estoque.

**Palavras-chave:** hama-beads · perler-beads · pixel-art · bead-pattern · pattern-generator · image-to-pixel · artesanato · react · typescript · vite · supabase · pwa

> Nome provisório. "Hama" é marca registrada: escolha um nome próprio antes de lançar.

React + TypeScript + Vite. Calculadora de moldes (2,6 mm e 5 mm), Galeria, e, para quem entra na conta, Minhas peças, Estoque e Perfil.

Para trocar o nome: `src/config.ts` e o `<title>` do `index.html`.

## Foto em molde e pontos

- Tela em `paginas/Foto.tsx`, conversão em `lib/foto.ts`. Só aparece para quem está logado.
- **Antes de lançar:** `FOTO_SEM_LOGIN` em `src/config.ts` está `true` para testes (só sem Supabase). Mude para `false`.
- **Fundo com IA** (`ia/fundo.ts`): modelo U-2-Net pequeno, roda no aparelho, sem custo por foto.
  São cerca de 19 MB (4 MB a 9 MB comprimidos), baixados só no primeiro uso. Licenças em `public/ia/LICENCAS.txt`.
- **Foto de uma peça de beads:** o app acha os furos e copia bead por bead (`src/lib/beads.ts`). Funciona com beads sem passar a ferro (com furo visível), fotografados de frente.
- **Fundo:** a retirada por IA vem desligada, porque pode confundir cabelo e pelo com o fundo.
- **Nome personalizado** (na aba Calcular): escreve o nome com letras coloridas e contorno (`src/lib/nome.ts`).
- **Branco mais branco:** tira o amarelado de reflexo no pelo ou na roupa (`src/lib/brancos.ts`); liga sozinho quando há um gato.
- **Olhos de gato:** primeiro procura manchas com a cor da íris (verde, amarela ou azul, mesmo apagada) de cada lado do rosto; se não achar um par à mesma altura, usa a busca por contraste (`detalhesDoGato`).
- **Gatos de frente:** o app acha o rosto (`src/lib/gato.ts`, detector do OpenCV, licença em `src/ia/LICENCA-rosto-de-gato.txt`) e desenha olhos e nariz sozinho.
- **Desenhar olhos e focinho:** botão **Os olhos sumiram?**, depois toque na foto, no centro de cada um, para desenhar íris, pupila e brilho, ou um focinho rosa (`src/lib/olhos.ts`).
- **Estilos:** Desenho (cores chapadas, com olhos, boca, fios e costuras preservados, e contorno; a lógica está em `src/lib/cartum.ts`) e Foto fiel.
- 4 pontos iniciais; 1 por arquivo novo. Com Supabase, rode `supabase/pontos.sql`.
- **Sem Supabase os pontos são só demonstração** (ficam no navegador e podem ser alterados).
- Com Supabase, o saldo fica protegido no banco, mas a conversão roda no navegador: quem entende de código
  consegue pular a cobrança. Para impedir de vez, leve a conversão para uma Edge Function.
- **Falta o pagamento.** Quando o Mercado Pago ou o Stripe confirmar, uma Edge Function (com a chave secreta)
  chama `creditar_pontos(usuario, quantidade, id_do_pagamento)`. Nunca chame essa função pelo app.
- Quem excluir a conta e criar outra ganha 4 pontos de novo.

## Ferramentas de montagem

- **Modo montagem** (`components/Montagem.tsx`): uma cor por vez; o progresso fica neste aparelho.
- **Placas** (`lib/placas.ts`): 29 pinos no bead de 5 mm e 28 no de 2,6 mm.
- **PDF em tamanho real** (`lib/pdf.ts`): imprima em 100% e confira a régua. Se não encaixar na placa, ajuste "Distância entre pinos".
- **Desfazer**, **baixa no estoque** e **cartão de venda**.
- **Instalar no celular** (`public/`): só funciona com o app publicado em https. Ao trocar nome ou cores, atualize `manifest.webmanifest` e os ícones.
- **Termos e privacidade** (`components/Rodape.tsx`): são rascunhos; preencha os colchetes e revise com um profissional.

## 1. Rodar no seu computador

Precisa do [Node.js](https://nodejs.org) 22.12 ou mais novo.

```bash
npm install
npm run dev        # abra o endereço que aparecer
```

Já funciona assim, **sem backend**: os dados ficam salvos no navegador, e o cadastro é só de experiência
(não protege nada; não use uma senha de verdade).
Se limpar os dados do navegador, eles somem.

Outros comandos: `npm test` (testa as contas) e `npm run build` (gera a versão final).

## 2. Onde fica cada coisa

```
src/
  lib/          contas puras, sem React (comece a estudar por aqui)
    cores.ts      221 códigos e comparação de cores
    imagem.ts     fundo, contagem dos quadradinhos, molde
    preco.ts      custos e preço
    desenho.ts    desenho do molde e PNG
  dados/        o "backend" visto pelo frontend
    repositorio.ts  único arquivo que sabe onde os dados ficam
    useTabela.ts    hook usado pelas telas
  components/   pedaços de tela
  paginas/      as telas
supabase/schema.sql   as tabelas do banco
tests/                testes
```

## 3. Ligar o backend (Supabase), quando quiser

1. Crie uma conta e um projeto em https://supabase.com
2. No **SQL Editor**, cole todo o `supabase/schema.sql` e clique em **Run**.
   Depois faça o mesmo com `supabase/fase1.sql` (perfil, galeria e imagens).
3. Copie `.env.example` para `.env.local` e preencha com a **URL do projeto** e a
   **chave pública** (publishable ou anon). **Nunca** use a chave secreta (secret ou service_role).
4. Em **Authentication > URL Configuration**, coloque `http://localhost:5173` como Site URL.
5. Pare e rode `npm run dev` de novo. O login passa a ser de verdade (e-mail e senha).

O que você salvou antes no navegador **não é copiado** para o Supabase.

### Para entender o backend

- **Tabela:** uma planilha. `pecas`, `estoque`, `perfis`, `publicacoes` e `denuncias`.
- **user_id:** diz de quem é cada linha. O banco preenche sozinho.
- **RLS (Row Level Security):** regra no banco que só deixa cada pessoa ver e mudar as próprias linhas.
  É ela que protege os dados, não o React.

### Entrar com Google

Faça depois dos passos acima. [Documentação oficial](https://supabase.com/docs/guides/auth/social-login/auth-google).

1. No Supabase, abra **Authentication > Providers > Google** e copie a **Callback URL**.
2. No [Google Cloud Console](https://console.cloud.google.com), crie um projeto e abra **Google Auth Platform**:
   - **Branding:** nome do app e seu e-mail.
   - **Audience:** quem pode entrar. Enquanto estiver em teste, adicione os e-mails das testadoras.
   - **Data Access:** `openid`, `userinfo.email` e `userinfo.profile` (não precisa de mais nada).
3. Em **Clients**, crie um **OAuth client ID** do tipo **Web application**:
   - **Authorized JavaScript origins:** `http://localhost:5173` (e depois o endereço publicado).
   - **Authorized redirect URIs:** a Callback URL do passo 1.
4. Copie o **Client ID** e o **Client Secret** para o Supabase e ative o Google.
   O Client Secret fica **só no Supabase**: não coloque no código nem no `.env.local`.
5. No Supabase, em **Authentication > URL Configuration**, inclua o endereço do app em **Redirect URLs**.

O botão usa só texto. Antes de lançar, siga as
[regras de marca do Google](https://developers.google.com/identity/branding-guidelines) para o botão oficial.

## 4. Publicar

1. Suba a pasta para um repositório no GitHub (o `.env.local` fica de fora automaticamente).
2. Na [Vercel](https://vercel.com) ou [Netlify](https://netlify.com), importe o repositório.
   Comando de build: `npm run build`. Pasta de saída: `dist`.
3. Se usar o Supabase, cadastre lá `VITE_SUPABASE_URL` e `VITE_SUPABASE_KEY`,
   e troque a Site URL do Supabase pelo endereço publicado.

## 5. Antes de chamar as testadoras

- [ ] **Configurar o envio de e-mail (obrigatório).** O e-mail padrão do Supabase só envia para
      pessoas do seu próprio time, com limite de 2 por hora
      ([documentação](https://supabase.com/docs/guides/auth/auth-smtp)). Sem um serviço SMTP próprio,
      as testadoras não conseguem entrar.
- [ ] Testar com **duas contas**: salvar peça com imagem, publicar, ver pela outra, denunciar, excluir conta.
- [ ] Escrever **termos de uso** e **política de privacidade** (ainda não existem no app) e revisar com um profissional.
- [ ] Escolher o nome definitivo e verificar se está livre.

## Moderação

No Supabase, em **Table Editor**:
- `denuncias`: veja o que foi denunciado (confira com frequência, não há aviso automático).
- `publicacoes`: marque `oculta` como verdadeiro para tirar do ar. A dona ainda pode apagar e publicar de novo;
  se isso acontecer, bloqueie a conta em **Authentication**.

## Observações

- Preços iniciais são exemplos.
- Os tons das 221 cores (MARD 221) vêm de [craft-color-codes, do MakeBead](https://github.com/makebead/craft-color-codes), CC BY 4.0. São aproximados: confira com seus beads. O MakeBead avisa que não há licença conhecida dos sites de onde os valores foram reunidos; verifique antes de vender o app.
- As medidas podem mudar um pouco depois de passar o ferro.
