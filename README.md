# LCNXMAS · Evento de Natal 2026

Bot de Discord da LCN, desenvolvido em TypeScript na branch `bot-natal`. O painel dá acesso às atividades do evento. As cenouras ganhas na plantação ficam guardadas no MongoDB.

## Fluxo de trabalho no GitHub

1. Antes de cada alteração, lê este README e executa `git pull --ff-only origin bot-natal` na branch `bot-natal`. Se o pull atualizar o README, relê-o.
2. Verifica a alteração e faz um commit por cada alteração lógica concluída.
3. Logo após cada commit, executa `git push origin bot-natal` para publicar todos os commits locais pendentes da branch. Confirma que o push terminou com sucesso. Se houver um bloqueio, comunica-o.

## Estado atual

O estado abaixo descreve o código atual. O fluxo do painel até à Coleção e as compras de cargos da Loja foram testados pelo programador no Discord.

| Funcionalidade | Estado | Comportamento atual |
| --- | --- | --- |
| Painel | Implementado no código | Publica os oito botões com o banner e o divisor de Natal. Ao arrancar, procura uma mensagem anterior do próprio bot e atualiza-a. Se não encontrar uma, publica o painel. Uma falha ao iniciar a Plantação não desliga os botões do painel. |
| 1. Participar | Implementado no código | Atribui o cargo de participante e confirma no mesmo canal com uma resposta efémera. Se o membro já tiver o cargo, recebe uma mensagem a indicá-lo. O acesso aos outros canais depende das permissões configuradas no Discord. |
| 2. Plantação | Implementado no código | O botão abre o canal da plantação. O bot menciona @natal_26 em cada abertura, no arranque e depois a intervalos aleatórios de 30 a 180 minutos. Só o primeiro participante a concluir a colheita recebe cenouras. O bot retira o botão, mostra «A colher cenouras…» com o emoji Cenoura_26 e uma contagem decrescente de 10 segundos e identifica o vencedor na mensagem original. A colheita base rende entre 100 e 1000 cenouras. O boost acrescenta 20%, com arredondamento para baixo. O bot responde em privado com o resultado. Durante a contagem, a resposta privada mostra apenas o aviso de espera. Se o aviso persistir, consulta a Coleção. Se ninguém colher, a mensagem encerra quando sair a próxima colheita. O MongoDB guarda o saldo e impede créditos repetidos. |
| 3. Coleção | Implementado no código | Mostra o saldo, os boosts comprados e a posição individual no ranking numa resposta efémera. O ranking usa o saldo atual e, em caso de empate, o total ganho e a antiguidade no servidor. Com saldo zero, mostra «Sem classificação». |
| 4. Loja | Parcial | Abre um catálogo efémero com sete artigos. Permite comprar os cargos de Natal antigos, de Level e Xmas 26, assim como os dois boosts permanentes. Cada boost custa 10.000 cenouras e só pode ser comprado uma vez por participante. Os dois artigos de pets estão desativados. |
| 5. Rena | Implementado no código | Abre o painel privado «Rena da LCN» com o saldo, as cenouras dadas e a posição na classificação. Os botões dão 1, 50, 500 ou 5.000 cenouras. O MongoDB guarda os totais por participante. |
| 6. Querido Pai Natal… | Implementado no código | Abre um painel privado com o banner, a lista de prendas e o botão «Escrever Carta». Cada participante pode escolher uma única prenda e enviar uma carta. O MongoDB guarda a carta e o bot encaminha-a para o canal privado da equipa. |
| 7. Missões Diárias | Implementado no código | Sorteia uma missão diária por participante. O painel privado mostra o progresso e «✅ Já feita» após o crédito automático de 1.000 cenouras. A missão renova às 08:00, hora de Lisboa. |
| 8. Converter Moedas | Implementado no código | O participante escolhe quantas cenouras quer receber. O bot debita 100 moedas da carteira do UnbelievaBoat por cenoura e credita a Coleção. O limite é de 1.000 cenouras por dia, ou 1.500 com o boost. Renova às 08:00, hora de Lisboa. |

## Comando de administração

`/add-carrots pessoa:@membro quantidade:500` adiciona a quantidade indicada ao saldo e ao total ganho usado no ranking. As duas opções são obrigatórias e a quantidade deve ser um inteiro positivo. Só membros com pelo menos um destes cargos podem executar o comando: `1542627361550508132` ou `1057024650837753939`. O bot regista-o no servidor do evento ao arrancar e responde em privado a quem o executa.

## Testes e integração contínua

Executa `npm test` para correr os testes automatizados com o test runner nativo do Node.js através do `tsx` já instalado no projeto. Os testes cobrem autorização e validação de quantidades, cálculo do boost, operações MongoDB da colheita e do crédito administrativo (com métodos do modelo simulados), mudança do dia do evento, sorteio determinístico das missões, parsing do webhook de economia e divisão de sessões de voz às 08:00. O GitHub Actions executa `npm ci`, `npm test` e `npm run build` em cada push e pull request para `bot-natal`.

## Deploy no Wispbyte (512 MB)

Desenvolve em `bot-natal`. Quando um push passa nos testes e na compilação, o job `publicar` volta a compilar com Node.js 22 no GitHub Actions e substitui o ramo `wispbyte` por um único commit. A mensagem desse commit identifica a versão de `bot-natal`. Os pull requests só executam as verificações.

O ramo `wispbyte` contém apenas `dist/`, `assets/`, `package.json`, `package-lock.json` e `index.js`. Não edites este ramo à mão, porque a próxima publicação substitui o seu conteúdo. O servidor instala apenas as dependências de produção e arranca o JavaScript já compilado.

| Definição no Wispbyte | Valor |
| --- | --- |
| Repositório | `Rodrigo0133/Bot-discord-ts` |
| Ramo | `wispbyte` |
| Deploy automático | A cada push para `wispbyte` |
| Node.js | 22 |
| Instalação | `npm ci --omit=dev` |
| Comando de deploy | Deixar vazio |
| Ficheiro de arranque | `index.js` |
| Manter ficheiros que não estão no repositório | Ativar para preservar o `.env` |

Configura `DISCORD_TOKEN` (bot do Discord), `MONGODB_URI` (MongoDB acessível a partir do servidor) e `UNB_API_TOKEN` (conversão de moedas) no ambiente do Wispbyte ou no `.env` do servidor. Nunca publiques o ficheiro nem os valores no GitHub.

Ao mudar do ZIP para o Git, inicia o primeiro deploy do ramo `wispbyte` e confirma no painel que a versão instalada corresponde ao último commit publicado. Mantém apenas uma instância do bot em execução.

## Próximos passos

1. **Validar a conversão no Discord.** Os boosts da Loja e da Coleção já foram validados pelo programador. Testar uma conversão de 1 cenoura e confirmar que saem 100 moedas da carteira do UnbelievaBoat e entra 1 cenoura na Coleção. Verificar os limites diário normal e com boost.
2. **Restantes artigos da Loja.** As compras de cargos já foram testadas. O esboço indica 3.000 cenouras pelo pacote de cargos de Natal antigos e 3.000 pelo pacote de Level, com exclusão do Level 600. O pacote de Level contém os 20 cargos da roleta da `main`, do Level 1 ao Level 500. O bot recusa a compra sem cobrar se o membro já tiver um cargo do artigo. Se uma entrega ficar pendente, voltar a clicar no mesmo artigo retoma-a sem novo débito.
   - **Pets por concluir.** A referência da LCN é o catálogo de 20 espécies do UnbelievaBoat, com descoberta por raridade (Common 60%, Uncommon 28%, Rare 10%, Legendary 2%). A compra «Pet à escolha» permite escolher a espécie, e «Pet no nível máximo» destina-se a um pet que o membro já tem. A equipa pode fazer estas entregas com `/pet-manage give` e `/pet-manage set-level` do UnbelievaBoat. Falta decidir como encaminhar os pedidos da Loja para a equipa, ou se o bot de Natal terá pets próprios provisórios, sem ligação à coleção do UnbelievaBoat. [Guia de administração de pets](https://faq.unbelievaboat.com/dashboard/pets/)
3. **Rena.** Adicionar a imagem quando for fornecida. Usar a classificação guardada no MongoDB para apurar quem mais contribuiu e entregar a recompensa manualmente no final do evento. O esboço inclui o cargo Xmas 26 entre as recompensas.
4. **Querido Pai Natal…** Usar as cartas do canal privado para entregar manualmente as prendas no dia 25 de dezembro.
5. **Validar as Missões Diárias no Discord.** Confirmar o progresso nas seis atividades, o crédito único e a renovação das 08:00.

## Missões Diárias

Só membros com o cargo de participante podem progredir e receber o prémio. Cada membro recebe uma das seis missões, sorteada para o dia. O bot credita automaticamente 1.000 cenouras ao concluir a missão. Tanto o valor do prémio como a meta de 100 números do contador são provisórios.

- Acumular duas horas em call, fora do canal AFK. O Discord tem de indicar uma sessão ativa em desktop com estado online ou ocupado. Estar em mute conta.
- Enviar «Bom Natal» no `chat-geral`.
- Fazer `/work`, `/slut` e `/crime` no UnbelievaBoat. O bot lê os três motivos no webhook do canal `economia-log`.
- Acumular 30 minutos de partilha por Go Live em calls do servidor.
- Enviar 100 números aceites pelo Counting no canal `contador`. Conta uma vez por mensagem com ✅ do próprio Counting.
- Estar numa call com mais três pessoas. Fica concluída assim que estiverem pelo menos quatro pessoas no mesmo canal, excluindo contas de bots.

O bot precisa de ler os três canais e de ter **Server Members Intent**, **Presence Intent** e **Message Content Intent** ativos no Discord Developer Portal. Se o webhook do UnbelievaBoat for recriado, atualiza o ID em `src/missoes-diarias.ts`.

## Cartas para o Pai Natal

O formulário aceita um único pedido por participante. As opções são um cargo exclusivo permitido, um pet, o nível máximo num pet que o membro já tem, até 500.000 moedas, o pacote de cargos de Level sem o Level 600 ou 1 Chicken. O cargo Xmas 26 e os cargos da equipa estão excluídos. A equipa confirma os detalhes dos pedidos antes da entrega manual.

O canal de destino tem o ID `1576988028855910542`. Deve ser privado, com permissões para o bot o ver, enviar mensagens e anexar embeds. Cada mensagem inclui o autor, o presente, a carta e uma referência. Se o destino estiver indisponível, voltar a abrir o painel da carta e clicar em «Verificar entrega» permite tentar entregar a carta guardada. Se uma entrega ficar por confirmar, a equipa pode procurar a referência no canal e na coleção `cartapainatals` antes de retomar qualquer envio.

## Conversões pendentes

Se o UnbelievaBoat confirmar o débito e o crédito no MongoDB falhar, abrir e submeter novamente o formulário permite retomar o crédito. Se o débito ficar por confirmar, o bot apresenta uma referência e suspende novas conversões desse participante. A equipa pode procurar a referência no registo de economia do UnbelievaBoat e no campo `conversoes.<ID do participante>.pendente` do documento da Plantação no MongoDB. Depois de confirmar o resultado, deve definir `estado` como `debitada` se o débito ocorreu ou limpar a pendência se ficou confirmado que não ocorreu.

## Classificação da Rena

O campo `cenourasRena` do documento da Plantação guarda o total dado por cada ID de utilizador do Discord. Totais iguais partilham a posição no painel. Para consultar a classificação completa no fim do evento, executa esta agregação na base de dados do bot, usando o ID do canal da Plantação como `_id`.

```javascript
db.plantacaonatals.aggregate([
  { $match: { _id: '1569124521917685781' } },
  { $project: { contribuicoes: { $objectToArray: { $ifNull: ['$cenourasRena', {}] } } } },
  { $unwind: '$contribuicoes' },
  { $project: { _id: 0, membro: '$contribuicoes.k', cenouras: '$contribuicoes.v' } },
  { $setWindowFields: { sortBy: { cenouras: -1 }, output: { posicao: { $rank: {} } } } },
  { $sort: { posicao: 1, membro: 1 } },
]);
```

## Vencedor da Plantação

O MongoDB só atribui o prémio se a mensagem ainda estiver aberta e não tiver vencedor. A mesma operação guarda o vencedor e credita o saldo, mesmo que haja cliques simultâneos. A contagem é pública. O crédito fica registado de imediato para garantir um único vencedor, mas o bot só revela a quantidade na resposta privada depois da contagem. Ao fim de 10 segundos, a mensagem passa a mostrar «Esta colheita terminou. @participante colheu as cenouras.» e a quantidade fica na resposta privada. A menção mantém-se quando a próxima colheita abrir.

O servidor deve ter um único cargo chamado natal_26 e permitir ao bot mencioná-lo. Se o nome estiver em falta ou duplicado, a colheita abre sem menção. O emoji Cenoura_26 é o mesmo da Loja.

## Configuração e verificação local

- Define `DISCORD_TOKEN` no ambiente ou num ficheiro `.env`. Define `MONGODB_URI` se usares uma instância diferente de `mongodb://127.0.0.1:27017/bot-natal`.
- Para a conversão, define `UNB_API_TOKEN` com um token de aplicação do UnbelievaBoat com acesso à economia do servidor do evento.
- O bot publica o painel e processa os seus botões e formulários no canal `1569122754605744208`, configurado em `src/painel.ts`. O canal da Plantação e o cargo de participante estão definidos em `src/buttons/plantacao.ts` e `src/buttons/entrar.ts`, respetivamente.
- Com as dependências instaladas, usa `npm run dev` para arrancar em desenvolvimento. Para executar a versão compilada, usa `npm run build` e depois `npm start`.
- A verificação de tipos com `npm.cmd run build -- --noEmit` passou. O fluxo do painel até à Coleção e as compras de cargos da Loja foram testados no Discord.

