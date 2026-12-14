# Ateliê de Beads (nome provisório)

Ferramenta gratuita, feita por Toca Pixel, para quem cria peças de hama beads e perler beads (2,6 mm e 5 mm).
React + TypeScript + Vite. Sem login, sem cadastro, sem pagamento e sem servidor: tudo roda no navegador.

- Calculadora de moldes: quantidade de beads por cor (MARD 221), tamanho real, custo e preço de venda.
- Foto em molde: transforma foto ou desenho em molde, grátis e sem limite.
- Minhas peças e Estoque: ficam salvos só neste navegador (se limpar os dados do navegador, somem).
- Modo montagem, PDF em tamanho real, cartão de venda, nome personalizado.
- Missão com passo a passo (sem níveis), guardada neste navegador.
- Exemplos prontos, passo a passo na primeira visita, imagem do molde para compartilhar e botão **Quero esta peça**, que leva o molde para a conversa da Toca Pixel no Instagram.

Para trocar o nome: `src/config.ts` e o `<title>` do `index.html`.

## Foto em molde

- Tela em `paginas/Foto.tsx`, conversão em `lib/foto.ts`.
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

## Ferramentas de montagem

- **Modo montagem** (`components/Montagem.tsx`): uma cor por vez; o progresso fica neste aparelho.
- **Placas** (`lib/placas.ts`): 29 pinos no bead de 5 mm e 28 no de 2,6 mm.
- **PDF em tamanho real** (`lib/pdf.ts`): imprima em 100% e confira a régua. Se não encaixar na placa, ajuste "Distância entre pinos".
- **Desfazer**, **baixa no estoque** e **cartão de venda**.

## 1. Rodar no seu computador

Precisa do [Node.js](https://nodejs.org) 22.12 ou mais novo.

```bash
npm install
npm run dev        # abra o endereço que aparecer
```

Outros comandos: `npm test` (testa as contas) e `npm run build` (gera a versão final, na pasta `dist`).

## 2. Onde fica cada coisa

```
src/
  lib/          contas puras, sem React (comece a estudar por aqui)
    cores.ts      221 códigos e comparação de cores
    imagem.ts     fundo, contagem dos quadradinhos, molde
    preco.ts      custos e preço
    desenho.ts    desenho do molde e PNG
  dados/        salvamento no navegador (localStorage)
  components/   pedaços de tela
  paginas/      as telas
  jogo.ts       níveis, XP e missões
tests/          testes
```

## 3. Publicar

O app usa caminhos relativos (`base: './'` no `vite.config.ts`) e funciona em qualquer endereço.
O workflow `.github/workflows/deploy.yml` roda os testes, gera o `dist` e publica no GitHub Pages a cada push na `main`.
**Uma vez só:** no repositório, abra **Settings > Pages** e, em **Source**, escolha **GitHub Actions**.
O endereço será `https://nstelluto.github.io/atelie-beads/`.

## Observações

- Preços iniciais são exemplos.
- Os tons das 221 cores (MARD 221) vêm de [craft-color-codes, do MakeBead](https://github.com/makebead/craft-color-codes), CC BY 4.0. São aproximados: confira com seus beads.
- As medidas podem mudar um pouco depois de passar o ferro.
