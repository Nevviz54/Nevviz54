# 🤼 RING DECK: Do Quintal ao Main Event

**Criado por D.F.B.G. PRODUCTIONS.**

RPG de cartas de luta livre profissional. Você começa lutando em festa de bairro na
**Liga do Quintal** e sobe por federações cada vez maiores até os testes na **TNA**,
**AEW** e **WWE**. As lutas são decididas com cartas de golpes; fora do ringue você
administra casa, treino, bastidores, loja, habilidades, contratos e rivalidades.

Feito em HTML, CSS e JavaScript puro, sem nenhuma biblioteca. Toda a música e todos os
sons são gerados por código (Web Audio), então não há nada com direitos autorais.

![Preview do jogo](preview.jpg)

## ▶️ Como jogar

Abra o arquivo **`index.html`** com dois cliques. É um único arquivo e funciona
offline em qualquer navegador moderno (Chrome, Edge, Firefox, Safari), no celular ou no PC.

O jogo salva sozinho no navegador. Se o armazenamento falhar (aba anônima, por exemplo),
ele continua funcionando e avisa; nesse caso use **Exportar save** para guardar um código.

## 🎮 Controles

| Ação | Toque / mouse | Teclado |
|---|---|---|
| Ver uma carta | toque 1 vez | `1` a `9` |
| Jogar a carta | toque de novo ou botão **Jogar** | `Espaço` / `Enter` |
| Mover no ringue | botão **Ações** | `A` |
| Assinatura / Finalizador | botões ⭐ e 💥 | `S` / `F` |
| Encerrar o turno | **Fim do turno** | `E` |
| Trocar de alvo | toque no oponente | `Tab` |
| Escapar do pin | toque quando o marcador estiver no verde | `Espaço` |
| Escapar da submissão | toque rápido | qualquer tecla, rápido |
| Pausa | ⏸ | `Esc` |

## 🧩 Modos

- **Modo Carreira** — criação de personagem completa, hub semanal (5 ações + dia de show),
  escada de federações (Quintal → Subsolo → Southern Iron → NWA/MLW/GCW → TNA/AEW/WWE),
  excursões ao Japão e ao México, testes em 3 etapas, contratos com negociação, call-ups,
  rivalidades, títulos, lesões, aposentadoria, Hall da Fama, Legado e **Nova Geração**.
  3 slots de save.
- **Modo Universo** — escolha as empresas ou junte todas num universo compartilhado com
  invasões. Calendário com shows semanais e eventos mensais, booking automático editável,
  cada luta pode ser **jogada ou simulada**, edição completa (lutadores, campeões, títulos,
  shows, arenas, rivalidades, duplas, facções, contratos, lesões, aposentadorias), draft anual,
  notícias, rankings, histórico de títulos, Hall da Fama e importação do lutador da carreira.
  3 slots de save.
- **Luta Normal** — empresa → divisão → lutadores → oponentes → tipo de luta → arena →
  regras → dificuldade. Dream matches entre empresas, CPU × CPU e **2 jogadores no mesmo aparelho**.
- **Tutorial** — 10 lições com o **Velho Tonhão**, treino dos minigames, luta contra o
  boneco de treino e glossário.
- **Coleção de Cartas** — galeria de todas as cartas desbloqueadas.

## 🃏 Combate em resumo

- Vida 100, **3 de energia** por turno, 5 cartas na mão. Energia que sobra vira **reserva**
  para cartas de **reação** no turno do oponente.
- **Fôlego**: cartas caras cansam; fôlego baixo enfraquece os golpes e, zerado, você fica Exausto.
- **Momentum**: 50 libera a ⭐ Assinatura, 100 libera o 💥 Finalizador. O **Hype** da torcida
  multiplica o momentum e pesa na nota.
- **Partes do corpo** (cabeça, braços, tronco, pernas), **posições** (centro, corner, cordas,
  topo, fora do ringue) e **status** (Atordoado, Caído, Sangrando/Corte, Cego, Furioso, Exausto,
  Membro Lesionado).
- **Juiz**: trapaças vistas enchem a Atenção do Juiz; 100 é desqualificação. Ele também pode
  ser nocauteado.
- **16 tipos de luta**: Simples, Tag Team, Trios, Triple Threat, Fatal 4-Way, Sem DQ/Hardcore,
  Jaula de Aço, Escada, Mesas, Last Man Standing, Submissão, Iron Man, Battle Royal,
  Rumble de 30, Ultimate X e Luta por Título.
- **Nota da luta** de 0 a 5 estrelas: variedade, viradas, near falls, reversões, hype e duração.
  Na carreira, a fama depende da nota, não só da vitória.
- **175 cartas** em 14 tipos e 5 raridades; quase todas têm versão melhorada (+).

## 🗂️ Organização do código

O `index.html` é **gerado**: o código-fonte fica separado em módulos dentro de `src/`,
e o script `build.js` junta tudo num arquivo só.

```bash
node build.js   # gera o index.html a partir de src/
```

| Arquivo | O que faz |
|---|---|
| `src/00_core.js` | utilitários, salvamento seguro, código de save, configurações |
| `src/01_i18n.js` | textos em português e inglês |
| `src/02_audio.js` | efeitos sonoros, torcida e narração |
| `src/03_music.js` | as 15 músicas geradas por código e o tocador |
| `src/10_cards.js` | banco de cartas, decks iniciais, regras de deck |
| `src/11_world.js` | empresas, brands, cinturões, elencos, eventos, federações, dicas |
| `src/20_art.js` | avatares, cenário das arenas e partículas |
| `src/21_ui.js` / `22_intro.js` | telas, transições de TV, modais, cenas, abertura |
| `src/30_combat.js` / `31_ai.js` / `32_combat_ui.js` | motor de combate, IA e interface da luta |
| `src/40_menu.js` / `42_exhibition.js` / `43_tutorial.js` | menu, configurações, Luta Normal, tutorial |
| `src/50_career.js` / `51_career_hub.js` / `52_career_contracts.js` | Modo Carreira |
| `src/60_universe.js` | Modo Universo |

## ✅ O que está pronto

Tudo das seções 1 a 20 do pedido: abertura D.F.B.G. PRODUCTIONS, transições, menu completo,
configurações (resolução, FPS, qualidade com opções individuais, 6 volumes, sangue,
dificuldade, velocidade, idioma, pular introdução, daltônico, tamanho do texto), tocador com
liga/desliga por faixa, ordem aleatória sem repetição, prévia, música do menu e importação de
MP3, os 5 gêneros com 15 faixas, combate completo, Luta Normal, tutorial, Carreira e Universo.

## ⚠️ Limitações conhecidas

- **Idioma**: o inglês cobre menus, configurações, pausa e HUD; os textos das cartas, da
  carreira e do universo continuam em português.
- **Elencos e campeões** são um retrato do cenário recente e podem estar desatualizados.
  Os campeões iniciais são definidos automaticamente; tudo pode ser editado no Modo Universo.
- **Narração** usa a voz do próprio navegador, então muda de aparelho para aparelho
  (e pode não existir em alguns).
- **Sair**: navegadores não deixam uma página fechar a própria aba, então o botão mostra uma
  tela de despedida.
- **Resolução de renderização** vale para o cenário (canvas); a interface é sempre nítida.
- O balanceamento foi ajustado com centenas de lutas simuladas, mas uma carreira longa ainda
  precisa de partidas reais para ajustes finos.

## 📜 Aviso

Jogo de fã, gratuito e sem fins lucrativos. Os nomes de empresas, eventos e lutadores reais
pertencem aos seus donos e aparecem só como referência; não há logos oficiais, fotos nem
afiliação.
