'use strict';
/* =========================================================
   11_world.js — empresas, brands, cinturões, elencos,
   eventos, tipos de luta, arenas, dicas e glossário.
   Tudo aqui é só o PONTO DE PARTIDA: o Modo Universo permite
   editar lutadores, campeões, títulos, shows e arenas.
   Jogo de fã sem fins lucrativos; sem logos oficiais nem fotos.
   ========================================================= */

/* ---------- Tipos de luta ---------- */
const MATCH_TYPES = {
  singles:    { n: 'Simples', d: 'Um contra um. Vence por pin, submissão, contagem ou DQ.', fmt: '1v1' },
  tag:        { n: 'Tag Team', d: 'Duplas. Só um de cada lado no ringue; troque com o Tag.', fmt: '2v2', tag: true },
  trios:      { n: 'Trios', d: 'Trios. Três de cada lado, troca com o Tag.', fmt: '3v3', tag: true },
  triple:     { n: 'Triple Threat', d: 'Três lutadores, todos contra todos. O primeiro pin vence.', fmt: 'ffa3' },
  fatal4:     { n: 'Fatal 4-Way', d: 'Quatro lutadores, todos contra todos.', fmt: 'ffa4' },
  hardcore:   { n: 'Sem DQ / Hardcore', d: 'Sem desqualificação nem contagem: armas liberadas.', fmt: '1v1', nodq: true },
  cage:       { n: 'Jaula de Aço', d: 'Vence por pin, submissão ou escapando da jaula.', fmt: '1v1', nodq: true, cage: true },
  ladder:     { n: 'Escada', d: 'Só vence quem subir na escada e pegar o objeto.', fmt: '1v1', nodq: true, ladder: true, noPin: true, noSub: true },
  tables:     { n: 'Mesas', d: 'Vence quem mandar o oponente através de uma mesa.', fmt: '1v1', nodq: true, tables: true, noPin: true, noSub: true },
  lms:        { n: 'Last Man Standing', d: 'Sem pin: derrube o oponente e ele precisa levantar antes do 10.', fmt: '1v1', nodq: true, lms: true, noSub: true },
  submission: { n: 'Submissão', d: 'Só vale desistência. Pins não contam.', fmt: '1v1', subOnly: true },
  ironman:    { n: 'Iron Man', d: 'Por tempo: quem tiver mais quedas no fim vence.', fmt: '1v1', ironman: true },
  battleroyal:{ n: 'Battle Royal', d: 'Todos no ringue. Elimine jogando por cima da corda.', fmt: 'ffaN', elim: true, noPin: true, noSub: true, nodq: true },
  rumble:     { n: 'Rumble de 30', d: '30 lutadores, um entra a cada rodada. Último no ringue vence.', fmt: 'rumble', rumble: true, elim: true, noPin: true, noSub: true, nodq: true },
  ultimatex:  { n: 'Ultimate X', d: 'X Division: atravesse os cabos e pegue o X.', fmt: 'ffa3', ladderX: true, noPin: true, noSub: true, nodq: true },
  title:      { n: 'Luta por Título', d: 'Simples valendo cinturão. O campeão mantém em DQ ou contagem.', fmt: '1v1', title: true }
};

/* ---------- Arenas ---------- */
const ARENAS = [
  { id: 'quintal', n: 'Quintal com Cerca', tier: 0 },
  { id: 'ginasio', n: 'Ginásio do Bairro', tier: 1 },
  { id: 'salao', n: 'Salão de Eventos', tier: 2 },
  { id: 'indie', n: 'Arena Indie Lotada', tier: 3 },
  { id: 'tv', n: 'Arena de TV', tier: 4 },
  { id: 'estadio', n: 'Estádio Lotado', tier: 5 }
];

/* ---------- Empresas e brands ---------- */
const COMPANIES = {
  WWE: { n: 'WWE', color: '#e11d48', brands: ['raw', 'smackdown', 'nxt', 'evolve', 'wweid'] },
  AEW: { n: 'AEW', color: '#d4a017', brands: ['aew', 'roh'] },
  TNA: { n: 'TNA', color: '#2563eb', brands: ['tna'] },
  INDIE: { n: 'Independentes', color: '#16a34a', brands: ['quintal', 'subsolo', 'southern', 'nwa', 'mlw', 'gcw', 'japao', 'mexico'] }
};
/* Brands: dia = dia do show semanal (0=dom … 6=sáb), tier visual da arena */
const BRANDS = {
  raw:       { n: 'Raw', company: 'WWE', day: 1, tier: 5, color: '#dc2626', show: 'Monday Night Raw' },
  smackdown: { n: 'SmackDown', company: 'WWE', day: 5, tier: 5, color: '#2563eb', show: 'Friday Night SmackDown' },
  nxt:       { n: 'NXT', company: 'WWE', day: 2, tier: 4, color: '#eab308', show: 'NXT' },
  evolve:    { n: 'Evolve', company: 'WWE', day: 3, tier: 4, color: '#a855f7', show: 'WWE Evolve' },
  wweid:     { n: 'WWE ID', company: 'WWE', day: 6, tier: 3, color: '#f97316', show: 'WWE ID Showcase', program: true },
  aew:       { n: 'AEW', company: 'AEW', day: 3, tier: 5, color: '#d4a017', show: 'Dynamite', show2: 'Collision', day2: 6 },
  roh:       { n: 'ROH', company: 'AEW', day: 4, tier: 4, color: '#b91c1c', show: 'Ring of Honor TV' },
  tna:       { n: 'TNA', company: 'TNA', day: 4, tier: 5, color: '#2563eb', show: 'Impact' },
  quintal:   { n: 'Liga do Quintal', company: 'INDIE', day: 0, tier: 0, color: '#65a30d', show: 'Domingão no Quintal' },
  subsolo:   { n: 'Arena Subsolo', company: 'INDIE', day: 6, tier: 1, color: '#78716c', show: 'Subsolo Sábado' },
  southern:  { n: 'Southern Iron Pro', company: 'INDIE', day: 6, tier: 2, color: '#b45309', show: 'Iron Tour' },
  nwa:       { n: 'NWA', company: 'INDIE', day: 2, tier: 3, color: '#a16207', show: 'NWA Powerrr' },
  mlw:       { n: 'MLW', company: 'INDIE', day: 6, tier: 3, color: '#0891b2', show: 'MLW Fusion' },
  gcw:       { n: 'GCW', company: 'INDIE', day: 5, tier: 3, color: '#4b5563', show: 'GCW Live' },
  japao:     { n: 'Excursão Japão', company: 'INDIE', day: 0, tier: 3, color: '#dc2626', show: 'Tóquio Strong Style' },
  mexico:    { n: 'Excursão México', company: 'INDIE', day: 5, tier: 3, color: '#16a34a', show: 'Arena Lucha CDMX' }
};

/* ---------- Cinturões (div: M, F, MT=dupla masc, FT=dupla fem, TR=trios, X=cruiser/X Division) ---------- */
const TITLES = [
  // WWE Raw
  ['wwe_whc', 'World Heavyweight Championship', 'raw', 'M', 10], ['wwe_ic', 'Intercontinental Championship', 'raw', 'M', 7],
  ['wwe_wtt', 'World Tag Team Championship', 'raw', 'MT', 6], ['wwe_wwc', "Women's World Championship", 'raw', 'F', 10],
  ['wwe_wic', "Women's Intercontinental Championship", 'raw', 'F', 7],
  // WWE SmackDown
  ['wwe_undisputed', 'Undisputed WWE Championship', 'smackdown', 'M', 10], ['wwe_us', 'United States Championship', 'smackdown', 'M', 7],
  ['wwe_tt', 'WWE Tag Team Championship', 'smackdown', 'MT', 6], ['wwe_wc', "WWE Women's Championship", 'smackdown', 'F', 10],
  ['wwe_wus', "Women's United States Championship", 'smackdown', 'F', 7],
  // WWE compartilhados
  ['wwe_wtag', "Women's Tag Team Championship", 'raw', 'FT', 6, true], ['wwe_speed', 'Speed Championship', 'smackdown', 'M', 5, true],
  ['wwe_wspeed', "Women's Speed Championship", 'smackdown', 'F', 5, true],
  // NXT
  ['nxt_ch', 'NXT Championship', 'nxt', 'M', 8], ['nxt_na', 'NXT North American Championship', 'nxt', 'M', 6],
  ['nxt_tt', 'NXT Tag Team Championship', 'nxt', 'MT', 5], ['nxt_w', "NXT Women's Championship", 'nxt', 'F', 8],
  ['nxt_wna', "NXT Women's North American Championship", 'nxt', 'F', 6],
  // Evolve
  ['evolve_ch', 'Evolve Championship', 'evolve', 'M', 5], ['evolve_w', "Evolve Women's Championship", 'evolve', 'F', 5],
  // AEW
  ['aew_world', 'AEW World Championship', 'aew', 'M', 10], ['aew_tnt', 'TNT Championship', 'aew', 'M', 7],
  ['aew_intl', 'International Championship', 'aew', 'M', 7], ['aew_cont', 'Continental Championship', 'aew', 'M', 7],
  ['aew_national', 'National Championship', 'aew', 'M', 6], ['aew_tt', 'AEW World Tag Team Championship', 'aew', 'MT', 6],
  ['aew_trios', 'AEW World Trios Championship', 'aew', 'TR', 5], ['aew_ww', "AEW Women's World Championship", 'aew', 'F', 10],
  ['aew_tbs', 'TBS Championship', 'aew', 'F', 7], ['aew_wtt', "AEW Women's World Tag Team Championship", 'aew', 'FT', 6],
  // ROH
  ['roh_world', 'ROH World Championship', 'roh', 'M', 8], ['roh_pure', 'ROH Pure Championship', 'roh', 'M', 6],
  ['roh_tv', 'ROH TV Championship', 'roh', 'M', 5], ['roh_tag', 'ROH Tag Team Championship', 'roh', 'MT', 5],
  ['roh_w', "ROH Women's Championship", 'roh', 'F', 7],
  // TNA
  ['tna_world', 'TNA World Championship', 'tna', 'M', 10], ['tna_x', 'X Division Championship', 'tna', 'X', 7],
  ['tna_intl', 'TNA International Championship', 'tna', 'M', 6], ['tna_tt', 'TNA World Tag Team Championship', 'tna', 'MT', 6],
  ['tna_ko', 'Knockouts World Championship', 'tna', 'F', 9], ['tna_kott', 'Knockouts World Tag Team Championship', 'tna', 'FT', 5],
  ['tna_kotv', 'Knockouts TV Championship', 'tna', 'F', 5],
  // Independentes
  ['q_papelao', 'Cinturão de Papelão do Quintal', 'quintal', 'M', 1], ['q_papelao_f', 'Cinturão Feminino do Quintal', 'quintal', 'F', 1],
  ['sub_ch', 'Subsolo Championship', 'subsolo', 'M', 2], ['sub_w', 'Subsolo Women\'s Championship', 'subsolo', 'F', 2],
  ['sip_hw', 'Southern Iron Heavyweight', 'southern', 'M', 3], ['sip_w', 'Southern Iron Women\'s', 'southern', 'F', 3], ['sip_tt', 'Southern Iron Tag', 'southern', 'MT', 2],
  ['nwa_world', 'NWA Worlds Heavyweight', 'nwa', 'M', 5], ['nwa_w', "NWA World Women's", 'nwa', 'F', 5],
  ['mlw_world', 'MLW World Heavyweight', 'mlw', 'M', 5], ['mlw_w', "MLW Women's World Featherweight", 'mlw', 'F', 4],
  ['gcw_world', 'GCW World Championship', 'gcw', 'M', 5], ['gcw_ultra', 'GCW Ultraviolent Championship', 'gcw', 'M', 4]
].map(([id, n, brand, div, prestige, shared]) => ({ id, n, brand, div, prestige, shared: !!shared }));

/* ---------- Grandes eventos mensais (editáveis no Universo) ---------- */
const EVENTS = {
  WWE: ['Royal Rumble', 'Elimination Chamber', "Saturday Night's Main Event", 'WrestleMania', 'Backlash', 'Money in the Bank', 'Night of Champions', 'SummerSlam', 'Wrestlepalooza', 'Crown Jewel', 'Survivor Series', "Saturday Night's Main Event"],
  NXT: ['New Year\'s Evil', 'Vengeance Day', 'Roadblock', 'Stand & Deliver', 'Battleground', 'Heatwave', 'Great American Bash', 'No Mercy', 'No Mercy', 'Halloween Havoc', 'Deadline', 'Deadline'],
  AEW: ['Maximum Carnage', 'Grand Slam Austrália', 'Revolution', 'Dynasty', 'Double or Nothing', 'Forbidden Door', 'All In', 'All Out', 'Grand Slam', 'WrestleDream', 'Full Gear', 'Worlds End'],
  ROH: ['Final Battle', 'Supercard of Honor', 'Supercard of Honor', 'Supercard of Honor', 'Death Before Dishonor', 'Death Before Dishonor', 'Death Before Dishonor', 'Death Before Dishonor', 'Final Battle', 'Final Battle', 'Final Battle', 'Final Battle'],
  TNA: ['Genesis', 'No Surrender', 'Sacrifice', 'Rebellion', 'Under Siege', 'Against All Odds', 'Slammiversary', 'Emergence', 'Victory Road', 'Bound for Glory', 'Turning Point', 'Final Resolution'],
  INDIE: ['Ano Novo de Porrada', 'Carnaval do Suplex', 'Março Sangrento', 'Páscoa Pesada', 'Maio Maluco', 'Arraiá do Suplex', 'Julho Selvagem', 'Agosto Brutal', 'Setembro de Aço', 'Halloween Hardcore', 'Novembro de Ferro', 'Natal Sem Regras']
};
const TOURNAMENTS = [
  { id: 'owen', n: 'Owen Hart Cup', company: 'AEW', month: 4 },
  { id: 'cc', n: 'Continental Classic', company: 'AEW', month: 11 }
];

/* ---------- Elenco inicial ----------
   [nome, gênero, brand, overall, estilo, alinhamento, finalizador, tipo, classe(C=cruiser)]
   Todos editáveis no Modo Universo. */
const ROSTER = [
  // WWE — Raw
  ['CM Punk', 'M', 'raw', 90, 'brawler', 'face', 'GTS', 'grapple'], ['Seth Rollins', 'M', 'raw', 89, 'showman', 'heel', 'Curb Stomp', 'strike'],
  ['Gunther', 'M', 'raw', 91, 'tecnico', 'heel', 'Sleeper Hold', 'sub'], ['Bron Breakker', 'M', 'raw', 86, 'powerhouse', 'heel', 'Spear', 'strike'],
  ['Bronson Reed', 'M', 'raw', 83, 'powerhouse', 'heel', 'Tsunami', 'aerial'], ['Dominik Mysterio', 'M', 'raw', 80, 'highflyer', 'heel', 'Frog Splash', 'aerial'],
  ['Penta', 'M', 'raw', 86, 'highflyer', 'face', 'Mexican Destroyer', 'grapple', 'C'], ['Jey Uso', 'M', 'raw', 84, 'brawler', 'face', 'Spear', 'strike'],
  ['LA Knight', 'M', 'raw', 84, 'showman', 'face', 'BFT', 'grapple'], ['Rey Mysterio', 'M', 'raw', 80, 'highflyer', 'face', '619', 'strike', 'C'],
  ['Finn Bálor', 'M', 'raw', 84, 'highflyer', 'heel', 'Coup de Grâce', 'aerial'], ['Dragon Lee', 'M', 'raw', 80, 'highflyer', 'face', 'Operation Dragon', 'grapple', 'C'],
  ['Chad Gable', 'M', 'raw', 80, 'tecnico', 'heel', 'Chaos Theory', 'grapple'], ['Rusev', 'M', 'raw', 82, 'powerhouse', 'face', 'Accolade', 'sub'],
  ['Sheamus', 'M', 'raw', 82, 'brawler', 'face', 'Brogue Kick', 'strike'], ['JD McDonagh', 'M', 'raw', 76, 'tecnico', 'heel', 'Devil Inside', 'grapple'],
  ['Rhea Ripley', 'F', 'raw', 88, 'powerhouse', 'face', 'Riptide', 'grapple'], ['Iyo Sky', 'F', 'raw', 87, 'highflyer', 'face', 'Over the Moonsault', 'aerial'],
  ['Becky Lynch', 'F', 'raw', 86, 'submission', 'heel', 'Dis-arm-her', 'sub'], ['Lyra Valkyria', 'F', 'raw', 82, 'tecnico', 'face', 'Nightwing', 'strike'],
  ['Bayley', 'F', 'raw', 82, 'tecnico', 'face', 'Rose Plant', 'grapple'], ['Asuka', 'F', 'raw', 85, 'tecnico', 'heel', 'Asuka Lock', 'sub'],
  ['Kairi Sane', 'F', 'raw', 80, 'highflyer', 'heel', 'Insane Elbow', 'aerial'], ['Liv Morgan', 'F', 'raw', 82, 'showman', 'heel', 'Oblivion', 'grapple'],
  ['Raquel Rodriguez', 'F', 'raw', 80, 'powerhouse', 'heel', 'Tejana Bomb', 'grapple'], ['Roxanne Perez', 'F', 'raw', 80, 'highflyer', 'heel', 'Pop Rox', 'grapple'],
  ['Stephanie Vaquer', 'F', 'raw', 86, 'tecnico', 'face', "Devil's Kiss", 'grapple'],
  // WWE — SmackDown
  ['Cody Rhodes', 'M', 'smackdown', 91, 'tecnico', 'face', 'Cross Rhodes', 'grapple'], ['Roman Reigns', 'M', 'smackdown', 92, 'powerhouse', 'face', 'Spear', 'strike'],
  ['Drew McIntyre', 'M', 'smackdown', 88, 'brawler', 'heel', 'Claymore', 'strike'], ['Randy Orton', 'M', 'smackdown', 88, 'tecnico', 'face', 'RKO', 'strike'],
  ['Sami Zayn', 'M', 'smackdown', 84, 'showman', 'face', 'Helluva Kick', 'strike'], ['Solo Sikoa', 'M', 'smackdown', 82, 'powerhouse', 'heel', 'Samoan Spike', 'strike'],
  ['Jacob Fatu', 'M', 'smackdown', 87, 'brawler', 'heel', 'Moonsault', 'aerial'], ['Damian Priest', 'M', 'smackdown', 84, 'brawler', 'face', 'South of Heaven', 'grapple'],
  ['Carmelo Hayes', 'M', 'smackdown', 82, 'highflyer', 'heel', 'Nothing But Net', 'aerial'], ['The Miz', 'M', 'smackdown', 76, 'showman', 'heel', 'Skull-Crushing Finale', 'grapple'],
  ['Aleister Black', 'M', 'smackdown', 84, 'brawler', 'heel', 'Black Mass', 'strike'], ['Shinsuke Nakamura', 'M', 'smackdown', 82, 'brawler', 'heel', 'Kinshasa', 'strike'],
  ['Rey Fénix', 'M', 'smackdown', 84, 'highflyer', 'face', 'Fénix Driver', 'grapple', 'C'], ['Trick Williams', 'M', 'smackdown', 85, 'showman', 'face', 'Trick Shot', 'strike'],
  ['Tama Tonga', 'M', 'smackdown', 78, 'brawler', 'heel', 'Gun Stun', 'strike'],
  ['Tiffany Stratton', 'F', 'smackdown', 84, 'highflyer', 'face', 'Prettiest Moonsault Ever', 'aerial'], ['Jade Cargill', 'F', 'smackdown', 86, 'powerhouse', 'face', 'Jaded', 'grapple'],
  ['Nia Jax', 'F', 'smackdown', 82, 'powerhouse', 'heel', 'Annihilator', 'aerial'], ['Charlotte Flair', 'F', 'smackdown', 87, 'tecnico', 'face', 'Figure Eight', 'sub'],
  ['Alexa Bliss', 'F', 'smackdown', 80, 'showman', 'face', 'Twisted Bliss', 'aerial'], ['Giulia', 'F', 'smackdown', 84, 'brawler', 'heel', 'Arrivederci', 'strike'],
  ['Chelsea Green', 'F', 'smackdown', 78, 'showman', 'heel', 'Unprettier', 'grapple'], ['Bianca Belair', 'F', 'smackdown', 86, 'powerhouse', 'face', 'KOD', 'grapple'],
  ['Naomi', 'F', 'smackdown', 82, 'highflyer', 'heel', 'Feel the Glow', 'strike'], ['Michin', 'F', 'smackdown', 76, 'brawler', 'face', 'Eat Defeat', 'grapple'],
  ['Piper Niven', 'F', 'smackdown', 78, 'powerhouse', 'heel', 'Piper Driver', 'grapple'],
  // WWE — NXT
  ['Oba Femi', 'M', 'nxt', 86, 'powerhouse', 'face', 'Fall From Grace', 'grapple'], ['Ethan Page', 'M', 'nxt', 80, 'showman', 'heel', 'Twisted Grin', 'grapple'],
  ["Je'Von Evans", 'M', 'nxt', 79, 'highflyer', 'face', 'OG Cutter', 'aerial', 'C'], ['Ricky Saints', 'M', 'nxt', 82, 'showman', 'face', 'Roshambo', 'grapple'],
  ["Tony D'Angelo", 'M', 'nxt', 78, 'brawler', 'heel', 'Forget About It', 'grapple'], ['Myles Borne', 'M', 'nxt', 74, 'tecnico', 'face', 'Borne Again', 'grapple'],
  ['Lexis King', 'M', 'nxt', 74, 'tecnico', 'heel', 'Coronation', 'grapple'], ['Shawn Spears', 'M', 'nxt', 75, 'tecnico', 'heel', 'C4', 'grapple'],
  ['Charlie Dempsey', 'M', 'nxt', 74, 'submission', 'heel', 'Dragon Suplex Hold', 'sub'], ['Josh Briggs', 'M', 'nxt', 74, 'powerhouse', 'face', 'Briggs Bomb', 'grapple'],
  ['Jacy Jayne', 'F', 'nxt', 80, 'showman', 'heel', 'Jacy Bomb', 'grapple'], ['Jordynne Grace', 'F', 'nxt', 85, 'powerhouse', 'face', 'Juggernaut Driver', 'grapple'],
  ['Sol Ruca', 'F', 'nxt', 82, 'highflyer', 'face', 'Sol Snatcher', 'aerial'], ['Kelani Jordan', 'F', 'nxt', 78, 'highflyer', 'face', 'Split Leg Moonsault', 'aerial'],
  ['Lola Vice', 'F', 'nxt', 78, 'brawler', 'face', 'Spinning Back Kick', 'strike'], ['Thea Hail', 'F', 'nxt', 74, 'submission', 'face', 'Kimura Lock', 'sub'],
  ['Zaria', 'F', 'nxt', 79, 'powerhouse', 'face', 'Zaria Bomb', 'grapple'], ['Izzi Dame', 'F', 'nxt', 76, 'powerhouse', 'heel', 'Dame Drop', 'grapple'],
  ['Blake Monroe', 'F', 'nxt', 78, 'showman', 'heel', 'Glamour Shot', 'strike'],
  // WWE — Evolve
  ['Jackson Drake', 'M', 'evolve', 72, 'highflyer', 'heel', 'Drake Driver', 'grapple', 'C'], ['Sean Legacy', 'M', 'evolve', 70, 'highflyer', 'face', 'Legacy Splash', 'aerial', 'C'],
  ['Keanu Carver', 'M', 'evolve', 68, 'powerhouse', 'face', 'Carver Bomb', 'grapple'], ['Kali Armstrong', 'F', 'evolve', 70, 'powerhouse', 'heel', 'Armstrong Slam', 'grapple'],
  ['Kendal Grey', 'F', 'evolve', 70, 'tecnico', 'face', 'Grey Lock', 'sub'], ['Wren Sinclair', 'F', 'evolve', 68, 'tecnico', 'face', 'Sinclair Clutch', 'sub'],
  // AEW
  ['MJF', 'M', 'aew', 90, 'showman', 'heel', 'Heatseeker', 'grapple'], ['Kenny Omega', 'M', 'aew', 91, 'highflyer', 'face', 'One-Winged Angel', 'grapple'],
  ['Will Ospreay', 'M', 'aew', 91, 'highflyer', 'face', 'Hidden Blade', 'strike'], ['Hangman Page', 'M', 'aew', 89, 'brawler', 'face', 'Buckshot Lariat', 'strike'],
  ['Darby Allin', 'M', 'aew', 84, 'hardcore', 'face', 'Coffin Drop', 'aerial', 'C'], ['Jon Moxley', 'M', 'aew', 87, 'hardcore', 'heel', 'Death Rider', 'grapple'],
  ['Kazuchika Okada', 'M', 'aew', 89, 'tecnico', 'heel', 'Rainmaker', 'strike'], ['Matt Jackson', 'M', 'aew', 83, 'highflyer', 'heel', 'BTE Trigger', 'strike'],
  ['Nick Jackson', 'M', 'aew', 83, 'highflyer', 'heel', 'BTE Trigger', 'strike'], ['Swerve Strickland', 'M', 'aew', 87, 'highflyer', 'face', 'Swerve Stomp', 'aerial'],
  ['Konosuke Takeshita', 'M', 'aew', 88, 'tecnico', 'heel', 'Raging Fire', 'grapple'], ['Kyle Fletcher', 'M', 'aew', 85, 'tecnico', 'heel', 'Grimstone', 'grapple'],
  ['Ricochet', 'M', 'aew', 84, 'highflyer', 'heel', 'Vertigo', 'grapple', 'C'], ['Claudio Castagnoli', 'M', 'aew', 85, 'powerhouse', 'heel', 'Neutralizer', 'grapple'],
  ['Orange Cassidy', 'M', 'aew', 80, 'showman', 'face', 'Orange Punch', 'strike', 'C'], ['Samoa Joe', 'M', 'aew', 84, 'brawler', 'face', 'Coquina Clutch', 'sub'],
  ['Powerhouse Hobbs', 'M', 'aew', 80, 'powerhouse', 'face', 'Town Business', 'grapple'], ['Brody King', 'M', 'aew', 82, 'powerhouse', 'face', 'Gonzo Bomb', 'grapple'],
  ['Bandido', 'M', 'aew', 84, 'highflyer', 'face', '21 Plex', 'grapple', 'C'], ['Mark Briscoe', 'M', 'aew', 80, 'hardcore', 'face', 'Froggy-Bow', 'aerial'],
  ['Mike Bailey', 'M', 'aew', 82, 'highflyer', 'face', 'Ultima Weapon', 'aerial', 'C'], ['Kevin Knight', 'M', 'aew', 78, 'highflyer', 'face', 'UFO Splash', 'aerial', 'C'],
  ['Adam Cole', 'M', 'aew', 82, 'showman', 'face', 'Panama Sunrise', 'aerial'], ['Christian Cage', 'M', 'aew', 80, 'showman', 'heel', 'Killswitch', 'grapple'],
  ['Jay White', 'M', 'aew', 84, 'tecnico', 'heel', 'Blade Runner', 'grapple'], ['Daniel Garcia', 'M', 'aew', 80, 'submission', 'heel', 'Dragon Tamer', 'sub'],
  ['Toni Storm', 'F', 'aew', 87, 'showman', 'face', 'Storm Zero', 'grapple'], ['Mercedes Moné', 'F', 'aew', 88, 'tecnico', 'heel', 'Moné Maker', 'grapple'],
  ['Kris Statlander', 'F', 'aew', 84, 'powerhouse', 'face', 'Saturday Night Fever', 'grapple'], ['Thekla', 'F', 'aew', 80, 'tecnico', 'heel', 'Thekla Lock', 'sub'],
  ['Jamie Hayter', 'F', 'aew', 85, 'brawler', 'face', 'Hayterade', 'strike'], ['Harley Cameron', 'F', 'aew', 74, 'showman', 'face', 'Harley Bomb', 'grapple'],
  ['Willow Nightingale', 'F', 'aew', 82, 'powerhouse', 'face', 'Babe with the Power', 'grapple'], ['Hikaru Shida', 'F', 'aew', 82, 'tecnico', 'face', 'Katana', 'strike'],
  ['Skye Blue', 'F', 'aew', 76, 'highflyer', 'heel', 'Skyfall', 'grapple'], ['Riho', 'F', 'aew', 78, 'highflyer', 'face', 'Tiger Feint Crush', 'aerial'],
  ['Megan Bayne', 'F', 'aew', 80, 'powerhouse', 'heel', 'Fate\'s Descent', 'grapple'], ['Queen Aminata', 'F', 'aew', 76, 'brawler', 'face', 'Aminata Kick', 'strike'],
  // ROH
  ['Athena', 'F', 'roh', 84, 'brawler', 'heel', 'O-Face', 'aerial'], ['Billie Starkz', 'F', 'roh', 76, 'highflyer', 'heel', 'Starkz Driver', 'grapple'],
  ['Red Velvet', 'F', 'roh', 74, 'highflyer', 'face', 'Final Slice', 'strike'], ['Yuka Sakazaki', 'F', 'roh', 78, 'highflyer', 'face', 'Magical Merry-Go-Round', 'grapple'],
  ['Komander', 'M', 'roh', 78, 'highflyer', 'face', 'Cielito Lindo', 'aerial', 'C'], ['Lee Moriarty', 'M', 'roh', 76, 'tecnico', 'heel', 'Border City Stretch', 'sub'],
  ['Atlantis Jr.', 'M', 'roh', 76, 'highflyer', 'face', 'Atlantida', 'sub', 'C'], ['Dalton Castle', 'M', 'roh', 74, 'showman', 'face', 'Bang-a-Rang', 'grapple'],
  ['Lee Johnson', 'M', 'roh', 72, 'showman', 'face', 'Big Shot', 'aerial'], ['Nick Wayne', 'M', 'roh', 76, 'highflyer', 'heel', 'Wayne\'s World', 'grapple', 'C'],
  // TNA
  ['Leon Slater', 'M', 'tna', 82, 'highflyer', 'face', 'Swanton 450', 'aerial', 'C'], ['Mike Santana', 'M', 'tna', 85, 'brawler', 'face', 'Spin the Block', 'strike'],
  ['Nic Nemeth', 'M', 'tna', 86, 'showman', 'heel', 'Danger Zone', 'strike'], ['Cedric Alexander', 'M', 'tna', 80, 'highflyer', 'face', 'Lumbar Check', 'grapple', 'C'],
  ['Mustafa Ali', 'M', 'tna', 81, 'highflyer', 'heel', '054', 'aerial', 'C'], ['Moose', 'M', 'tna', 83, 'powerhouse', 'heel', 'Spear', 'strike'],
  ['Frankie Kazarian', 'M', 'tna', 80, 'tecnico', 'heel', 'Flux Capacitor', 'grapple'], ['Matt Hardy', 'M', 'tna', 78, 'hardcore', 'face', 'Twist of Fate', 'strike'],
  ['Jeff Hardy', 'M', 'tna', 80, 'hardcore', 'face', 'Swanton Bomb', 'aerial'], ['Eddie Edwards', 'M', 'tna', 79, 'brawler', 'heel', 'Die Hard Driver', 'grapple'],
  ['Steve Maclin', 'M', 'tna', 80, 'brawler', 'face', 'KIA', 'grapple'], ['Trey Miguel', 'M', 'tna', 78, 'highflyer', 'face', 'Meteora', 'aerial', 'C'],
  ['Ace Austin', 'M', 'tna', 78, 'highflyer', 'heel', 'The Fold', 'grapple', 'C'], ['Chris Sabin', 'M', 'tna', 78, 'highflyer', 'face', 'Cradle Shock', 'grapple', 'C'],
  ['Joe Hendry', 'M', 'tna', 82, 'showman', 'face', 'Standing Ovation', 'grapple'], ['Jake Something', 'M', 'tna', 77, 'powerhouse', 'face', 'Into the Void', 'strike'],
  ['Eric Young', 'M', 'tna', 77, 'hardcore', 'heel', 'Piledriver', 'grapple'],
  ['Xia Brookside', 'F', 'tna', 76, 'showman', 'face', 'Broken Wings', 'grapple'], ['Masha Slamovich', 'F', 'tna', 84, 'brawler', 'heel', 'Snow Plow', 'grapple'],
  ['Tessa Blanchard', 'F', 'tna', 83, 'tecnico', 'heel', 'Buzzsaw DDT', 'grapple'], ['Ash by Elegance', 'F', 'tna', 76, 'showman', 'heel', 'Elegance Bomb', 'grapple'],
  ['Rosemary', 'F', 'tna', 78, 'hardcore', 'face', 'Red Wedding', 'grapple'], ['Lei Ying Lee', 'F', 'tna', 76, 'highflyer', 'face', 'Lee Splash', 'aerial'],
  ['Indi Hartwell', 'F', 'tna', 76, 'powerhouse', 'face', 'Hurts Donut', 'grapple'], ['Arianna Grace', 'F', 'tna', 72, 'showman', 'heel', 'Grace Note', 'grapple'],
  ['Jody Threat', 'F', 'tna', 75, 'brawler', 'face', 'Threat Level', 'strike']
];

/* ---------- Gerador de lutadores fictícios (circuito independente) ---------- */
const NAMEGEN = {
  M: ['Zé Marreta', 'Tigrão do Morro', 'Kid Laje', 'Bombadão', 'Mascarado da Feira', 'Professor Suplex', 'Toninho Trovão', 'Cachorro Louco', 'Rei do Asfalto', 'Barra Pesada', 'Jacaré Elétrico', 'Furacão Nordestino', 'Doutor Dor', 'Vira-Lata', 'El Gato Negro', 'Capitão Cotovelo', 'Lobo Solitário', 'Martelo de Ouro', 'Gigante do Brás', 'Relâmpago Kid', 'Ferrugem', 'Baby Face Silva', 'O Açougueiro', 'Caveira', 'Sombra Azul', 'Touro Bravo', 'Rick Rapadura', 'Dinamite Jr.', 'Tubarão', 'Mister Calvo'],
  F: ['Rainha do Gueto', 'Pantera Rosa', 'Lady Trovão', 'Furiosa', 'Gata Selvagem', 'Imperatriz', 'Aurora Boreal', 'Vespa', 'Lua Negra', 'Medusa', 'Dama de Ferro', 'Raio Laser', 'Valquíria', 'Dona Encrenca', 'Fênix', 'Jaguatirica', 'Princesa Pancada', 'Tempestade', 'Viúva Negra', 'Cobra Coral'],
  EN_M: ['Jack Steele', 'Rusty Nails', 'Danny Havoc', 'Brock Hollow', 'Chase Riot', 'Duke Draven', 'Max Mayhem', 'Tommy Blaze', 'Rex Ruin', 'Hank Hammer', 'Colt Cassidy', 'Vince Viper', 'Kyle Krusher', 'Shane Shadow', 'Luke Lariat', 'Marcus Kane', 'Big Earl', 'Johnny Static', 'Sid Savage', 'Ricky Riot'],
  EN_F: ['Roxy Rampage', 'Jenna Jett', 'Kat Krash', 'Madison Mayhem', 'Ivy Inferno', 'Brooke Breaker', 'Sasha Storm', 'Vicky Venom', 'Lacey Lockdown', 'Tara Tornado', 'Dakota Dare', 'Mia Menace'],
  JP_M: ['Kenji Takeda', 'Ryu Hayashi', 'Daisuke Mori', 'Shingo Arai', 'Taka Yamato', 'Hiro Kaneda'],
  MX_M: ['El Dragón Dorado', 'Místico Jr.', 'Rayo Azteca', 'El Halcón', 'Calavera Loca', 'Príncipe Maya'],
  MX_F: ['La Catrina', 'Reina Azteca', 'Luna Mágica']
};
const FIN_NAMES = { strike: ['Golpe Final', 'Chute do Juízo', 'Bomba Atômica', 'Martelada'], grapple: ['Destruidor', 'Bomba Final', 'Driver Mortal', 'Queda Livre'], aerial: ['Voo da Morte', 'Salto Final', 'Meteoro', 'Cometa'], sub: ['Chave Fatal', 'Trava Final', 'Garra', 'Laço'] };

/* ---------- Federações da carreira (escada) ---------- */
const FEDS = {
  quintal:  { brand: 'quintal', tier: 0, fame: 0, pay: 40, arena: 'quintal', travel: 5, desc: 'Festas, feiras e lona velha. O cachê é quase nada.', shows: ['Festa do Seu Zé', 'Feira de Domingo', 'Aniversário do Juninho', 'Quermesse da Paróquia', 'Churrasco da Rua 7'] },
  subsolo:  { brand: 'subsolo', tier: 1, fame: 250, pay: 100, arena: 'ginasio', travel: 15, desc: 'Ginásios para 100 a 300 pessoas.', shows: ['Subsolo Sábado', 'Noite do Ginásio', 'Porrada no Porão'] },
  southern: { brand: 'southern', tier: 2, fame: 800, pay: 200, arena: 'salao', travel: 40, desc: 'Turnês regionais e o seu primeiro cinturão de verdade.', shows: ['Iron Tour: Interior', 'Iron Tour: Litoral', 'Iron Tour: Capital'] },
  nwa:      { brand: 'nwa', tier: 3, fame: 1700, pay: 480, arena: 'indie', travel: 80, desc: 'Tradição e lutas técnicas. Público exigente.', shows: ['NWA Powerrr', 'NWA Hard Times'] },
  mlw:      { brand: 'mlw', tier: 3, fame: 1700, pay: 450, arena: 'indie', travel: 80, desc: 'Estilo de TV, muito ritmo e lutas pesadas.', shows: ['MLW Fusion', 'MLW Battle Riot'] },
  gcw:      { brand: 'gcw', tier: 3, fame: 1700, pay: 420, arena: 'indie', travel: 70, desc: 'Deathmatch e caos. Ótimo para hardcore.', shows: ['GCW Live', 'GCW Tournament of Survival'], hardcore: true },
  japao:    { brand: 'japao', tier: 3, fame: 1200, pay: 350, arena: 'indie', travel: 0, excursion: 'japan', desc: 'Excursão ao Japão: strong style e cartas exclusivas.', shows: ['Tóquio Strong Style'] },
  mexico:   { brand: 'mexico', tier: 3, fame: 1200, pay: 300, arena: 'indie', travel: 0, excursion: 'mexico', desc: 'Excursão ao México: lucha libre e cartas exclusivas.', shows: ['Arena Lucha CDMX'] },
  roh:      { brand: 'roh', tier: 4, fame: 3000, pay: 900, arena: 'tv', travel: 0, company: 'AEW', desc: 'Ring of Honor, ligada à AEW.' },
  evolve:   { brand: 'evolve', tier: 4, fame: 0, pay: 800, arena: 'tv', travel: 0, company: 'WWE', desc: 'Evolve: o primeiro degrau da WWE.' },
  nxt:      { brand: 'nxt', tier: 4, fame: 0, pay: 1200, arena: 'tv', travel: 0, company: 'WWE', desc: 'NXT: a base da WWE.' },
  tna:      { brand: 'tna', tier: 5, fame: 3500, pay: 1800, arena: 'estadio', travel: 0, company: 'TNA', desc: 'TNA Impact.' },
  collision:{ brand: 'aew', tier: 5, fame: 5500, pay: 2500, arena: 'estadio', travel: 0, company: 'AEW', desc: 'AEW Collision.', show: 'Collision' },
  dynamite: { brand: 'aew', tier: 5, fame: 7000, pay: 4000, arena: 'estadio', travel: 0, company: 'AEW', desc: 'AEW Dynamite.', show: 'Dynamite' },
  raw:      { brand: 'raw', tier: 5, fame: 6000, pay: 4500, arena: 'estadio', travel: 0, company: 'WWE', desc: 'Monday Night Raw.' },
  smackdown:{ brand: 'smackdown', tier: 5, fame: 6000, pay: 4500, arena: 'estadio', travel: 0, company: 'WWE', desc: 'Friday Night SmackDown.' }
};
const TRYOUTS = {
  TNA: { fame: 3500, rating: 2.5, attr: 300, house: 'Moose', place: 'tna', pass: 2.5 },
  AEW: { fame: 5500, rating: 3.0, attr: 340, house: 'Kyle Fletcher', place: 'roh', pass: 3.0 },
  WWE: { fame: 6000, rating: 3.0, attr: 340, house: 'Ethan Page', place: 'evolve', pass: 3.0 }
};
const FAME_RANKS = [[0, 'Desconhecido'], [500, 'Promessa Local'], [1500, 'Nome Regional'], [3000, 'Sensação Indie'], [5000, 'Estrela Nacional'], [7500, 'Superestrela'], [9500, 'Lenda']];
function fameRank(f) { let r = FAME_RANKS[0][1]; for (const [v, n] of FAME_RANKS) if (f >= v) r = n; return r; }

/* ---------- Dicas da tela de carregamento ---------- */
const TIPS = [
  'Guarde energia no fim do turno: ela vira reserva para cartas de REAÇÃO no turno do oponente.',
  'Com 50 de momentum você libera a Assinatura. Com 100, o Finalizador.',
  'Repetir a mesma carta várias vezes derruba a nota da luta. Varie os golpes!',
  'Perder um lutaço também dá fama. A nota da luta importa mais que a vitória.',
  'Dano nas pernas faz os aéreos errarem mais. Dano nos braços enfraquece os agarrões.',
  'Escapar de um pin na contagem de 2 (near fall) faz a torcida explodir.',
  'Heels têm acesso a mais trapaças, mas cuidado com a Atenção do Juiz: 100 é desqualificação.',
  'O ícone acima do oponente mostra o tipo da próxima ação dele. Prepare a reação certa!',
  'Estude as fitas do próximo oponente em casa para ver as cartas do deck dele.',
  'Treinar demais com pouco fôlego aumenta o risco de lesão.',
  'Na luta de Escada, pins não valem: suba e pegue o objeto!',
  'Fora do ringue o juiz conta até 10. Volte antes do fim da contagem!',
  'Submissões ficam mais perigosas quanto mais dano tiver acumulado na parte atacada.',
  'Nas cordas, o juiz obriga a soltar a submissão (menos em lutas sem DQ).',
  'Olheiros aparecem na plateia sem avisar. Toda luta pode ser a sua chance.',
  'Lutas virais (4,5 estrelas ou mais) dão um bônus enorme de fama.',
  'O Finalizador deixa o oponente Caído e dá +40% de chance no pin seguinte.',
  'Com Sangue desligado, o efeito aparece como "Corte" e nada fica vermelho.',
  'Atordoado não pode usar reações e sofre mais dano de golpes.',
  'Cego tem 50% de chance de errar o próximo golpe.',
  'Exausto compra 1 carta a menos. Use Recuperar o Fôlego!',
  'No Tag Team, a Hot Tag traz o parceiro com +1 de energia e +20 de momentum.',
  'Na Battle Royal, jogue o oponente das cordas por cima da corda para eliminar.',
  'A casa pode virar mansão: cada upgrade traz bônus de recuperação.',
  'Contrato exclusivo paga mais, mas impede datas no circuito independente.',
  'Pedir demais na negociação aumenta o risco de a oferta ser retirada.',
  'Velho Tonhão diz: "Ringue bom é ringue que range!"',
  'Conversar no vestiário melhora relações. Amigos viram duplas; inimigos, rivais.',
  'A Excursão ao Japão e ao México ensina cartas que não existem em nenhuma loja.',
  'No Modo Universo você pode jogar ou simular cada luta do card.'
];

const GLOSSARY = [
  ['Face', 'O mocinho. A torcida torce por ele.'], ['Heel', 'O vilão. A torcida vaia, e ele adora.'],
  ['Turn', 'Troca de alinhamento: face vira heel ou vice-versa.'], ['Pin', 'Segurar os ombros do oponente no chão até o juiz contar 3.'],
  ['Near fall', 'Quando o lutador escapa do pin no "2,9". Faz a torcida explodir.'], ['Kickout', 'Escapar do pin.'],
  ['Submissão', 'Chave que faz o oponente desistir (bater na lona).'], ['Rope break', 'Chegar nas cordas obriga o atacante a soltar a chave.'],
  ['Finalizador', 'O golpe mais forte do lutador, que costuma encerrar a luta.'], ['Assinatura', 'Golpe marcante, mas que normalmente não encerra a luta.'],
  ['Spot', 'Um momento planejado e marcante da luta.'], ['Highspot', 'Spot arriscado e espetacular, geralmente aéreo.'],
  ['Hot tag', 'A troca dramática para o parceiro descansado entrar pegando fogo.'], ['Heat', 'Reação negativa da torcida. Bastidores: atrito com a diretoria.'],
  ['Pop', 'Explosão de aplausos da torcida.'], ['Booker', 'Quem decide as lutas e os resultados.'],
  ['Card', 'A lista de lutas de um show.'], ['Main event', 'A luta principal, a última da noite.'],
  ['PLE / PPV', 'Grande evento especial (antes vendido como pay-per-view).'], ['Promo', 'Discurso no microfone para vender uma rivalidade.'],
  ['Feud', 'Rivalidade entre lutadores.'], ['Gimmick', 'O personagem do lutador.'], ['Kayfabe', 'Manter a história como se fosse real.'],
  ['Botch', 'Erro de execução de um golpe.'], ['Squash', 'Luta rápida e dominante de um lado só.'],
  ['DQ', 'Desqualificação por quebrar as regras.'], ['Contagem fora', 'Ficar fora do ringue até o juiz contar 10.'],
  ['Strong style', 'Estilo japonês com golpes duros e realistas.'], ['Lucha libre', 'Estilo mexicano, aéreo e acrobático, com máscaras.'],
  ['Cruiserweight', 'Lutadores mais leves e rápidos.'], ['X Division', 'Divisão da TNA focada em velocidade e voos, não em peso.'],
  ['Tryout', 'Teste de avaliação para entrar numa empresa.'], ['Call-up', 'Subir do território de desenvolvimento para o elenco principal.'],
  ['Juiz nocauteado (ref bump)', 'O juiz cai e não pode contar nada por um tempo.'], ['Run-in', 'Alguém invade a luta para atacar ou ajudar.']
];

/* ---------- Cria o registro de um lutador a partir da tabela do elenco ---------- */
function statsFromOvr(ovr, style, seed) {
  const r = mulberry32(seed);
  const base = STYLES[style] ? STYLES[style].stats : STYLES.brawler.stats;
  const st = {};
  const mean = avg(Object.values(base));
  for (const k in base) st[k] = clamp(Math.round(ovr + (base[k] - mean) * 0.9 + (r() * 10 - 5)), 20, 99);
  return st;
}
function ovrOf(st) { return Math.round(avg(Object.values(st))); }
function makeWrestler(row) {
  const [name, gender, brand, ovr, style, align, fin, fk, wc] = row;
  const seed = hashStr(name);
  const sigK = { brawler: 'strike', tecnico: 'grapple', highflyer: 'aerial', powerhouse: 'grapple', submission: 'sub', hardcore: 'grapple', showman: 'strike' }[style] || 'strike';
  return {
    id: 'w_' + (seed % 1e9).toString(36), name, nick: '', gender, brand, company: BRANDS[brand] ? BRANDS[brand].company : 'INDIE',
    style, align, wclass: wc === 'C' || (gender === 'M' && style === 'highflyer' && ovr < 82) ? 'C' : 'H',
    stats: statsFromOvr(ovr, style, seed), fin: { n: fin, k: fk }, sig: { n: STYLES[style].sig, k: sigK },
    look: Art.lookFromSeed(seed, gender, style), song: TRACKS[seed % TRACKS.length].id,
    injured: 0, retired: false, w: 0, l: 0, pts: 0, team: null, faction: null, contract: 52 + (seed % 104), salary: Math.round(ovr * ovr * 3)
  };
}
function genIndieWrestler(brandId, gender, ovrMin, ovrMax, used) {
  const pools = brandId === 'japao' ? [NAMEGEN.JP_M] : brandId === 'mexico' ? (gender === 'F' ? [NAMEGEN.MX_F] : [NAMEGEN.MX_M])
    : brandId === 'quintal' || brandId === 'subsolo' ? [NAMEGEN[gender]] : gender === 'F' ? [NAMEGEN.F, NAMEGEN.EN_F] : [NAMEGEN.M, NAMEGEN.EN_M];
  let name, g = 0;
  do { name = pick(pick(pools)); g++; } while (used.has(name) && g < 40);
  if (used.has(name)) name += ' ' + ['II', 'Jr.', 'Neto', 'Filho'][randi(0, 3)];
  used.add(name);
  const style = brandId === 'gcw' ? pick(['hardcore', 'hardcore', 'brawler']) : brandId === 'mexico' ? 'highflyer' : brandId === 'japao' ? pick(['brawler', 'tecnico', 'powerhouse']) : pick(ALL);
  const ovr = randi(ovrMin, ovrMax);
  const fk = pick(['strike', 'grapple', 'aerial', 'sub']);
  const w = makeWrestler([name, gender, brandId, ovr, style, chance(.5) ? 'face' : 'heel', pick(FIN_NAMES[fk]), fk]);
  w.id = uid('w');
  return w;
}

/* ---------- Monta um mundo novo (usado pelo Universo e pela Carreira) ---------- */
function buildWorld({ companies = ['WWE', 'AEW', 'TNA'], indies = false } = {}) {
  const W = { wrestlers: {}, titles: {}, brands: {}, teams: {}, factions: {}, rivalries: [], news: [], hof: [], arenas: deepClone(ARENAS), week: 1, month: 1, year: 2026, shows: [], history: [], events: deepClone(EVENTS) };
  for (const id in BRANDS) {
    const b = BRANDS[id];
    if (b.company === 'INDIE' ? !indies : !companies.includes(b.company)) continue;
    W.brands[id] = Object.assign({ id }, deepClone(b));
  }
  for (const row of ROSTER) {
    if (!W.brands[row[2]]) continue;
    const w = makeWrestler(row);
    W.wrestlers[w.id] = w;
  }
  if (indies) {
    const used = new Set();
    const spec = { quintal: [30, 44, 10, 4], subsolo: [38, 52, 10, 5], southern: [45, 60, 10, 5], nwa: [55, 72, 10, 5], mlw: [55, 72, 10, 5], gcw: [52, 70, 10, 4], japao: [60, 76, 8, 0], mexico: [58, 74, 7, 3] };
    for (const b in spec) {
      const [mn, mx, nm, nf] = spec[b];
      for (let i = 0; i < nm; i++) { const w = genIndieWrestler(b, 'M', mn, mx, used); W.wrestlers[w.id] = w; }
      for (let i = 0; i < nf; i++) { const w = genIndieWrestler(b, 'F', mn, mx, used); W.wrestlers[w.id] = w; }
    }
  }
  for (const t of TITLES) {
    if (!W.brands[t.brand]) continue;
    W.titles[t.id] = Object.assign({}, t, { holder: null, since: 1, history: [] });
  }
  // Duplas automáticas por brand (para os cinturões de dupla)
  for (const bid in W.brands) {
    for (const g of ['M', 'F']) {
      const ws = Object.values(W.wrestlers).filter(w => w.brand === bid && w.gender === g);
      shuffle(ws);
      const nTeams = Math.min(3, Math.floor(ws.length / 4));
      for (let i = 0; i < nTeams; i++) {
        const a = ws[i * 2], b = ws[i * 2 + 1];
        const id = uid('t');
        const nm = g === 'M' ? pick(['Os Brutos', 'Irmãos de Aço', 'Dupla Dinâmica', 'Os Imparáveis', 'Trem Bala', 'Raça Pura', 'Os Rebeldes', 'Máquina de Guerra']) : pick(['As Poderosas', 'Duplo Impacto', 'Rainhas do Caos', 'As Implacáveis', 'Fúria Dupla']);
        W.teams[id] = { id, n: nm + (Object.values(W.teams).some(t => t.n === nm) ? ' ' + (i + 2) : ''), members: [a.id, b.id], brand: bid };
        a.team = id; b.team = id;
      }
    }
  }
  autoChampions(W);
  return W;
}
function brandPool(W, brand, div) {
  const ws = Object.values(W.wrestlers).filter(w => !w.retired && (w.brand === brand));
  if (div === 'M') return ws.filter(w => w.gender === 'M');
  if (div === 'F') return ws.filter(w => w.gender === 'F');
  if (div === 'X') return ws.filter(w => w.gender === 'M' && w.wclass === 'C');
  return ws;
}
function autoChampions(W) {
  for (const id in W.titles) {
    const t = W.titles[id];
    if (t.holder) continue;
    if (t.div === 'MT' || t.div === 'FT') {
      const g = t.div[0];
      const teams = Object.values(W.teams).filter(tm => tm.brand === t.brand && tm.members.length === 2 && W.wrestlers[tm.members[0]] && W.wrestlers[tm.members[0]].gender === g);
      if (teams.length) t.holder = pick(teams).id;
    } else if (t.div === 'TR') {
      const ws = brandPool(W, t.brand, 'M'); if (ws.length >= 3) { const tr = shuffle(ws.slice()).slice(0, 3); const tid = uid('t'); W.teams[tid] = { id: tid, n: 'Trio Imbatível', members: tr.map(w => w.id), brand: t.brand }; t.holder = tid; }
    } else {
      let ws = brandPool(W, t.brand, t.div).sort((a, b) => ovrOf(b.stats) - ovrOf(a.stats));
      const taken = new Set(Object.values(W.titles).filter(x => x.holder && x.div === t.div).map(x => x.holder));
      ws = ws.filter(w => !taken.has(w.id));
      const idx = t.prestige >= 9 ? 0 : t.prestige >= 7 ? randi(0, 3) : randi(2, 7);
      if (ws.length) t.holder = (ws[Math.min(idx, ws.length - 1)]).id;
    }
  }
}
function holderName(W, t) {
  if (!t.holder) return 'Vago';
  if (W.teams[t.holder]) return W.teams[t.holder].n;
  if (W.wrestlers[t.holder]) return W.wrestlers[t.holder].name;
  return 'Vago';
}
