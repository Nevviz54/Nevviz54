# Imagens do jogo

Coloque aqui PNGs para **substituir os desenhos feitos por código**. O jogo procura
sozinho; o que não existir continua com o desenho atual, sem erro nenhum.

## Formato

- **PNG com fundo transparente**
- Personagem **virado para a direita** (o jogo espelha sozinho quando anda para a esquerda)
- Heróis e monstros: **48x48** · Chefes: **96x96** · Ícones: **32x32**
- O jogo encaixa a imagem na mesma altura do desenho que ela substitui, para o
  tamanho das criaturas e a área de colisão continuarem valendo

## Nomes dos arquivos

O nome do arquivo tem que ser igual ao nome do sprite, com `.png` no fim.
Exemplo: `imagens/heroi_cavaleiro.png`.

### Heróis
`heroi_cavaleiro` · `heroi_arqueiro` · `heroi_bruxa` · `heroi_paladino`
`heroi_barbaro` · `heroi_ladino` · `heroi_valquiria`

### Monstros
`hum_esqueleto` · `hum_goblin` · `hum_orc` · `hum_arqueiro` · `hum_cavaleiro`
`hum_cultista` · `hum_carnical` · `rato` · `lobo` · `alfa` · `morcego` · `vampiro`
`espectro` · `alma` · `gosma`

### Chefes (96x96)
`chefe_ogro` · `chefe_necro` · `chefe_rei` · `chefe_ceifador`

### Itens e cenário (32x32)
`gema1` · `gema2` · `gema3` · `gema4` · `moeda` · `coracao` · `bau` · `ima` · `trovao`
`tumulo` · `arvore` · `pedra` · `cranio`

## Como testar

Abra o `index.html` e veja o console do navegador (F12): ele lista quais imagens
próprias foram carregadas.
