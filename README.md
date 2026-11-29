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
| 2. Plantação | Implementado no código | O botão abre o canal da plantação. Há uma mensagem pública no arranque e novas colheitas a intervalos aleatórios de 30 a 180 minutos. Cada participante pode colher uma vez na mensagem atual e recebe entre 100 e 1000 cenouras, com confirmação privada no próprio canal. Quando sai a próxima colheita, a mensagem anterior perde o botão e fica encerrada. O MongoDB guarda o saldo e impede créditos repetidos. |
| 3. Coleção | Parcial | Mostra saldo, boosts e ranking numa resposta efémera aos participantes. O ranking usa o saldo atual e, em caso de empate, o total ganho e a antiguidade no servidor. O campo de boosts mostra sempre «Nenhum». |
| 4. Loja | Parcial | Abre um catálogo efémero com sete artigos. As compras de cargos de Natal antigos, dos cargos de Level e do cargo Xmas 26 estão ligadas ao saldo em cenouras. Os outros artigos estão desativados. |
| 5. Rena | Pendente | O botão mostra uma mensagem de teste. |
| 6. Querido Pai Natal… | Pendente | O botão mostra uma mensagem de teste. |
| 7. Missões Diárias | Pendente | O botão mostra uma mensagem de teste. |
| 8. Converter Moedas | Pendente | O botão mostra uma mensagem de teste. |

## Comando de administração

`/add-carrots pessoa:@membro quantidade:500` adiciona a quantidade indicada ao saldo e ao total ganho usado no ranking. As duas opções são obrigatórias e a quantidade deve ser um inteiro positivo. Só membros com o cargo `1542627361550508132` podem executar o comando. O bot regista-o no servidor do evento ao arrancar e responde em privado a quem o executa.

## Próximos passos

1. **Boosts da Loja e da Coleção.** Implementar a compra e mostrar os boosts ativos na Coleção. O esboço da Coleção mostra o boost de cenouras (+20%) e o de conversão (+500). O catálogo atual descreve esses efeitos por boost comprado, respetivamente sobre a colheita e sobre o limite diário de conversão. Cada tipo tem o seu temporizador. As três fotografias não mostram as durações, e a nota da Loja remete para `#futuro-lcn`. Recuperar os dois tempos e confirmar como funcionam a acumulação e a expiração quando há compras repetidas. Aplicar o boost de conversão quando a troca de moedas estiver implementada.
2. **Restantes artigos da Loja.** As compras de cargos já foram testadas. O esboço indica 3.000 cenouras pelo pacote de cargos de Natal antigos e 3.000 pelo pacote de Level, com exclusão do Level 600. O pacote de Level contém os 20 cargos da roleta da `main`, do Level 1 ao Level 500. O bot recusa a compra sem cobrar se o membro já tiver um cargo do artigo. Se uma entrega ficar pendente, voltar a clicar no mesmo artigo retoma-a sem novo débito.
   - **Pets por concluir.** A referência da LCN é o catálogo de 20 espécies do UnbelievaBoat, com descoberta por raridade (Common 60%, Uncommon 28%, Rare 10%, Legendary 2%). A compra «Pet à escolha» permite escolher a espécie, e «Pet no nível máximo» destina-se a um pet que o membro já tem. A equipa pode fazer estas entregas com `/pet-manage give` e `/pet-manage set-level` do UnbelievaBoat. Falta decidir como encaminhar os pedidos da Loja para a equipa, ou se o bot de Natal terá pets próprios provisórios, sem ligação à coleção do UnbelievaBoat. [Guia de administração de pets](https://faq.unbelievaboat.com/dashboard/pets/)
3. **Rena.** Mostrar o painel efémero «Rena da LCN» com a imagem da rena, o saldo do membro e as cenouras que já deu. O esboço mostra botões de 50, 500 e 5.000 cenouras e um primeiro botão cujo valor precisa de confirmação. Debitar as cenouras, guardar o total por participante e atribuir a quem mais contribuiu as recompensas, incluindo o cargo Xmas 26. Confirmar a imagem, a data de apuramento, as restantes recompensas e a regra de desempate.
4. **Querido Pai Natal…** Permitir que o participante escreva uma carta e escolha uma prenda para receber no dia de Natal. O painel atual anuncia uma única carta por participante. Confirmar as prendas disponíveis, a hora e o método de entrega.
5. **Missões Diárias.** Mostrar as missões, acompanhar o progresso e atribuir o bónus em cenouras. Confirmar as tarefas, as recompensas e a hora de renovação.
6. **Converter Moedas.** Permitir trocar moedas por cenouras e aplicar o limite de 1000 cenouras por dia mostrado no esboço. Confirmar a origem do saldo de moedas, a taxa de câmbio e quando o limite reinicia.

## Diferença entre o esboço e a Plantação testada

O esboço descreve uma colheita reservada ao primeiro membro a clicar, com uma espera de 10 segundos e um resultado público. Na versão testada, cada participante pode colher uma vez na mesma mensagem e recebe o resultado em privado. O intervalo de 100 a 1000 cenouras por colheita coincide com o esboço.

## Configuração e verificação local

- Define `DISCORD_TOKEN` no ambiente ou num ficheiro `.env`. Define `MONGODB_URI` se usares uma instância diferente de `mongodb://127.0.0.1:27017/bot-natal`.
- Os IDs do canal do painel, do canal da plantação e do cargo de participante estão em `src/painel.ts`, `src/buttons/plantacao.ts` e `src/buttons/entrar.ts`, respetivamente. Confirma estes IDs e as permissões do bot e do cargo antes de testar num servidor.
- Com as dependências instaladas, usa `npm run dev` para arrancar em desenvolvimento. Para executar a versão compilada, usa `npm run build` e depois `npm start`.
- A verificação de tipos com `npm.cmd run build -- --noEmit` passou. O fluxo do painel até à Coleção e as compras de cargos da Loja foram testados no Discord.
