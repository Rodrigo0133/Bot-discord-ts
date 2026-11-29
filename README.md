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
| Painel | Implementado no código | Publica os oito botões com o banner e o divisor de Natal. Ao arrancar, procura uma mensagem anterior do próprio bot e atualiza-a. Se não encontrar uma, publica o painel. |
| 1. Participar | Implementado no código | Atribui o cargo de participante e confirma no mesmo canal com uma resposta efémera. Se o membro já tiver o cargo, recebe uma mensagem a indicá-lo. O acesso aos outros canais depende das permissões configuradas no Discord. |
| 2. Plantação | Implementado no código | O botão abre o canal da plantação. Há uma mensagem pública no arranque e novas colheitas a intervalos aleatórios de 30 a 180 minutos. Cada participante pode colher uma vez na mensagem atual. A colheita base rende entre 100 e 1000 cenouras. O boost acrescenta 20%, com arredondamento para baixo. A confirmação é privada. Quando sai a próxima colheita, a mensagem anterior perde o botão e fica encerrada. O MongoDB guarda o saldo e impede créditos repetidos. |
| 3. Coleção | Implementado no código | Mostra o saldo, os boosts comprados e a posição individual no ranking numa resposta efémera. O ranking usa o saldo atual e, em caso de empate, o total ganho e a antiguidade no servidor. Com saldo zero, mostra «Sem classificação». |
| 4. Loja | Parcial | Abre um catálogo efémero com sete artigos. Permite comprar os cargos de Natal antigos, de Level e Xmas 26, assim como os dois boosts permanentes. Cada boost custa 10.000 cenouras e só pode ser comprado uma vez por participante. Os dois artigos de pets estão desativados. |
| 5. Rena | Implementado no código | Abre o painel privado «Rena da LCN» com o saldo, as cenouras dadas e a posição na classificação. Os botões dão 1, 50, 500 ou 5.000 cenouras. O MongoDB guarda os totais por participante. |
| 6. Querido Pai Natal… | Pendente | O botão mostra uma mensagem de teste. |
| 7. Missões Diárias | Pendente | O botão mostra uma mensagem de teste. |
| 8. Converter Moedas | Implementado no código | O participante escolhe quantas cenouras quer receber. O bot debita 100 moedas da carteira do UnbelievaBoat por cenoura e credita a Coleção. O limite é de 1.000 cenouras por dia, ou 1.500 com o boost. Renova às 08:00, hora de Lisboa. |

## Comando de administração

`/add-carrots pessoa:@membro quantidade:500` adiciona a quantidade indicada ao saldo e ao total ganho usado no ranking. As duas opções são obrigatórias e a quantidade deve ser um inteiro positivo. Só membros com o cargo `1542627361550508132` podem executar o comando. O bot regista-o no servidor do evento ao arrancar e responde em privado a quem o executa.

## Próximos passos

1. **Validar a conversão no Discord.** Os boosts da Loja e da Coleção já foram validados pelo programador. Testar uma conversão de 1 cenoura e confirmar que saem 100 moedas da carteira do UnbelievaBoat e entra 1 cenoura na Coleção. Verificar os limites diário normal e com boost.
2. **Restantes artigos da Loja.** As compras de cargos já foram testadas. O esboço indica 3.000 cenouras pelo pacote de cargos de Natal antigos e 3.000 pelo pacote de Level, com exclusão do Level 600. O pacote de Level contém os 20 cargos da roleta da `main`, do Level 1 ao Level 500. O bot recusa a compra sem cobrar se o membro já tiver um cargo do artigo. Se uma entrega ficar pendente, voltar a clicar no mesmo artigo retoma-a sem novo débito.
   - **Pets por concluir.** A referência da LCN é o catálogo de 20 espécies do UnbelievaBoat, com descoberta por raridade (Common 60%, Uncommon 28%, Rare 10%, Legendary 2%). A compra «Pet à escolha» permite escolher a espécie, e «Pet no nível máximo» destina-se a um pet que o membro já tem. A equipa pode fazer estas entregas com `/pet-manage give` e `/pet-manage set-level` do UnbelievaBoat. Falta decidir como encaminhar os pedidos da Loja para a equipa, ou se o bot de Natal terá pets próprios provisórios, sem ligação à coleção do UnbelievaBoat. [Guia de administração de pets](https://faq.unbelievaboat.com/dashboard/pets/)
3. **Rena.** Adicionar a imagem quando for fornecida. Usar a classificação guardada no MongoDB para apurar quem mais contribuiu e entregar a recompensa manualmente no final do evento. O esboço inclui o cargo Xmas 26 entre as recompensas.
4. **Querido Pai Natal…** Permitir que o participante escreva uma carta e escolha uma prenda para receber no dia de Natal. O painel atual anuncia uma única carta por participante. Confirmar as prendas disponíveis, a hora e o método de entrega.
5. **Missões Diárias.** Mostrar as missões, acompanhar o progresso e atribuir o bónus em cenouras. Confirmar as tarefas, as recompensas e a hora de renovação.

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

## Diferença entre o esboço e a Plantação testada

O esboço descreve uma colheita reservada ao primeiro membro a clicar, com uma espera de 10 segundos e um resultado público. Na versão testada, cada participante pode colher uma vez na mesma mensagem e recebe o resultado em privado. O intervalo base de 100 a 1000 cenouras por colheita coincide com o esboço.

## Configuração e verificação local

- Define `DISCORD_TOKEN` no ambiente ou num ficheiro `.env`. Define `MONGODB_URI` se usares uma instância diferente de `mongodb://127.0.0.1:27017/bot-natal`.
- Para a conversão, define `UNB_API_TOKEN` com um token de aplicação do UnbelievaBoat com acesso à economia do servidor do evento.
- Os IDs do canal do painel, do canal da plantação e do cargo de participante estão em `src/painel.ts`, `src/buttons/plantacao.ts` e `src/buttons/entrar.ts`, respetivamente. Confirma estes IDs e as permissões do bot e do cargo antes de testar num servidor.
- Com as dependências instaladas, usa `npm run dev` para arrancar em desenvolvimento. Para executar a versão compilada, usa `npm run build` e depois `npm start`.
- A verificação de tipos com `npm.cmd run build -- --noEmit` passou. O fluxo do painel até à Coleção e as compras de cargos da Loja foram testados no Discord.
